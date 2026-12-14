// GET /api/stats — the public numbers behind /stats: the home server, india api and github.
//
// Homelab and india api numbers come from my grafana (grafana.dharun.dev), through its
// query api, with a viewer-only service-account token. The queries are fixed below; nothing
// from the request reaches them, so this can't be used to ask prometheus anything else.
// Only totals leave: no addresses, no hostnames, no keys, no query strings.
// GitHub numbers come from github's public api.
//
// Each of the three parts fails on its own: if grafana is down, github still shows.
// The whole answer is cached at the edge for 15 minutes. Every upstream call has a time
// limit, and the queries inside a part run side by side, so a cold answer stays quick.
// The last good copy of each part is kept for a week: when a part fails, that copy is
// served instead, marked stale with the time it was fetched, rather than a blank.
//
// Pages environment variables (Settings → Variables and Secrets):
//   GRAFANA_TOKEN     secret. a service account with the viewer role.
//   GRAFANA_PROM_UID  the uid of the prometheus data source (Connections → Data sources).
//   GRAFANA_URL       optional, default https://grafana.dharun.dev
//   GITHUB_TOKEN      optional secret. a fine-grained token with no permissions at all
//                     (public data only). Without it the calendar is the last 90 days of
//                     public events instead of the year, and the shared rate limit applies.
const GH_USER = 'dharunashokkumar';
const TTL = 900;
const HOUR = 3600;
const NOT_ENDPOINTS = 'health|docs|rate_limited|account|account_page|other|preflight|og_image|probe|samples|placeholder';
const DAY = 86400;
const GRAFANA_MS = 8000;
const GITHUB_MS = 6000;

function json(body, status = 200, ttl = TTL) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': ttl ? `public, max-age=${ttl}` : 'no-store',
      'access-control-allow-origin': '*',
      'x-robots-tag': 'noindex',
    },
  });
}

const round = (v, d = 1) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : null);

// ---------- grafana ----------

// Runs PromQL through grafana's /api/ds/query. Each query is { id, expr, range: true|false }.
// Range queries come back as [[unix seconds, value], ...]; instant ones as
// [{ labels, value }, ...] (one per series).
async function grafana(env, queries, { from, step }) {
  const base = (env.GRAFANA_URL || 'https://grafana.dharun.dev').replace(/\/$/, '');
  const ds = { type: 'prometheus', uid: env.GRAFANA_PROM_UID };
  const body = {
    from: `now-${from}s`,
    to: 'now',
    queries: queries.map((q) => ({
      refId: q.id,
      datasource: ds,
      expr: q.expr,
      range: !!q.range,
      instant: !q.range,
      interval: `${step}s`,
      intervalMs: step * 1000,
      maxDataPoints: Math.ceil(from / step) + 1,
    })),
  };
  const res = await fetch(`${base}/api/ds/query`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.GRAFANA_TOKEN}`,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(GRAFANA_MS),
  });
  if (!res.ok) throw new Error(`grafana ${res.status}`);
  const out = await res.json();
  const parsed = {};
  for (const q of queries) {
    const frames = out.results?.[q.id]?.frames || [];
    const series = frames.map((fr) => {
      const fields = fr.schema?.fields || [];
      const vi = fields.findIndex((f) => f.type === 'number' || (f.name !== 'Time' && f.name !== 'time'));
      const ti = fields.findIndex((f) => f.type === 'time' || f.name === 'Time');
      return {
        labels: fields[vi]?.labels || {},
        times: fr.data?.values?.[ti] || [],
        values: fr.data?.values?.[vi] || [],
      };
    });
    if (q.range) {
      const s = series[0];
      parsed[q.id] = s ? s.times.map((t, i) => [Math.round(t / 1000), round(s.values[i], 2)]) : [];
    } else {
      parsed[q.id] = series.map((s) => ({ labels: s.labels, value: s.values[s.values.length - 1] }));
    }
  }
  return parsed;
}

const one = (rows) => (rows && rows.length && Number.isFinite(rows[0].value) ? rows[0].value : null);
const int = (rows) => { const v = one(rows); return v == null ? null : Math.round(v); };
const top = (rows, label, n, skip = []) =>
  (rows || [])
    .map((r) => ({ k: r.labels[label] || 'unknown', v: Math.round(r.value) }))
    .filter((r) => r.v > 0 && !skip.includes(r.k))
    .sort((a, b) => b.v - a.v)
    .slice(0, n);

async function homelab(env) {
  const [week, now] = await Promise.all([grafana(env, [
    { id: 'cpu', range: true, expr: '100 * (1 - avg(rate(node_cpu_seconds_total{mode="idle"}[1h])))' },
    { id: 'mem', range: true, expr: '100 * (1 - sum(node_memory_MemAvailable_bytes) / sum(node_memory_MemTotal_bytes))' },
    { id: 'netin', range: true, expr: 'sum(rate(node_network_receive_bytes_total{device="vmbr0"}[1h])) * 8 / 1e6' },
    { id: 'netout', range: true, expr: 'sum(rate(node_network_transmit_bytes_total{device="vmbr0"}[1h])) * 8 / 1e6' },
  ], { from: 7 * DAY, step: 2 * HOUR }), grafana(env, [
    { id: 'boot', expr: 'max(node_boot_time_seconds)' },
    { id: 'gup', expr: 'sum(pve_up{id=~"(lxc|qemu)/.*"})' },
    { id: 'gall', expr: 'count(pve_up{id=~"(lxc|qemu)/.*"})' },
    { id: 'tup', expr: 'count(up == 1)' },
    { id: 'tall', expr: 'count(up)' },
    { id: 'cores', expr: 'count(node_cpu_seconds_total{mode="idle"})' },
    { id: 'memtotal', expr: 'sum(node_memory_MemTotal_bytes) / 2^30' },
  ], { from: HOUR, step: 60 })]);
  const boot = one(now.boot);
  return {
    ok: true,
    uptime_s: boot ? Math.round(Date.now() / 1000 - boot) : null,
    guests_up: int(now.gup),
    guests_total: int(now.gall),
    targets_up: int(now.tup),
    targets_total: int(now.tall),
    cores: int(now.cores),
    mem_gb: one(now.memtotal) == null ? null : Math.ceil(one(now.memtotal)),
    cpu: week.cpu,
    mem: week.mem,
    net_in: week.netin,
    net_out: week.netout,
  };
}

async function api(env) {
  // route "health" is the uptime checks knocking; leave it out of everything.
  const [month, week, totals] = await Promise.all([grafana(env, [
    { id: 'perday', range: true, expr: 'sum(increase(api_http_requests_total{route!="health"}[1d]))' },
  ], { from: 30 * DAY, step: DAY }), grafana(env, [
    { id: 'p50', range: true, expr: '1000 * histogram_quantile(0.5, sum by (le) (rate(api_http_request_duration_seconds_bucket{route!="health"}[3h])))' },
    { id: 'p95', range: true, expr: '1000 * histogram_quantile(0.95, sum by (le) (rate(api_http_request_duration_seconds_bucket{route!="health"}[3h])))' },
  ], { from: 7 * DAY, step: 3 * HOUR }), grafana(env, [
    { id: 'lifetime', expr: 'sum(api_lifetime_requests_total{route!="health"})' },
    { id: 'kinds', expr: 'sum by (kind) (increase(api_requests_by_origin_total[30d]))' },
    { id: 'countries', expr: 'sum by (country) (increase(api_requests_by_country_total[30d]))' },
    { id: 'states', expr: 'count(sum by (state) (increase(api_requests_by_state_total{state!="unknown"}[30d])) > 0)' },
    // routes that aren't an endpoint someone called: the site's own pages, refusals, preflights
    { id: 'routes', expr: 'topk(8, sum by (route) (increase(api_http_requests_total{route!~"' + NOT_ENDPOINTS + '"}[30d])))' },
    { id: 'attacks', expr: 'sum(increase(api_attack_requests_total[30d]))' },
    { id: 'limited', expr: 'sum(increase(api_rate_limited_total[30d]))' },
  ], { from: HOUR, step: 60 })]);
  const countries = top(totals.countries, 'country', 1000, ['unknown']);
  return {
    ok: true,
    lifetime: Math.round(one(totals.lifetime) || 0),
    per_day: month.perday.map(([t, v]) => [t, Math.round(v || 0)]),
    p50_ms: week.p50,
    p95_ms: week.p95,
    // "own" is my own checks, so it isn't a visitor.
    kinds: top(totals.kinds, 'kind', 8, ['own']),
    countries: countries.slice(0, 8),
    countries_count: countries.length,
    states_count: Math.round(one(totals.states) || 0),
    routes: top(totals.routes, 'route', 8).map((r) => ({ k: r.k.replace(/_/g, ' '), v: r.v })),
    attacks_30d: Math.round(one(totals.attacks) || 0),
    limited_30d: Math.round(one(totals.limited) || 0),
  };
}

// ---------- github ----------

async function gh(env, path, init = {}) {
  const headers = {
    accept: 'application/vnd.github+json',
    'user-agent': 'dharun.dev-stats',
    'x-github-api-version': '2022-11-28',
    ...(init.headers || {}),
  };
  if (env.GITHUB_TOKEN) headers.authorization = `Bearer ${env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com${path}`, { ...init, headers, signal: AbortSignal.timeout(GITHUB_MS) });
  if (!res.ok) throw new Error(`github ${res.status}`);
  return res.json();
}

function languages(repos) {
  const count = {};
  for (const r of repos) if (r.language) count[r.language] = (count[r.language] || 0) + 1;
  return Object.entries(count).map(([k, v]) => ({ k: k.toLowerCase(), v })).sort((a, b) => b.v - a.v).slice(0, 8);
}

async function github(env) {
  const [user, repos] = await Promise.all([
    gh(env, `/users/${GH_USER}`),
    gh(env, `/users/${GH_USER}/repos?per_page=100&sort=pushed`),
  ]);
  const own = repos.filter((r) => !r.fork && !r.archived);
  const out = {
    ok: true,
    since: user.created_at,
    followers: user.followers,
    public_repos: own.length,
    forks: repos.length - own.length,
    stars: own.reduce((s, r) => s + r.stargazers_count, 0),
    languages: languages(own),
    recent: own.slice(0, 6).map((r) => ({
      name: r.name.toLowerCase(),
      url: r.html_url,
      pushed: r.pushed_at,
      lang: r.language ? r.language.toLowerCase() : null,
    })),
    calendar: null,
  };

  if (env.GITHUB_TOKEN) {
    // a year of contributions, the same calendar github shows on the profile.
    const q = `query($u:String!){user(login:$u){contributionsCollection{
      totalCommitContributions totalPullRequestContributions totalIssueContributions totalPullRequestReviewContributions
      contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
    const r = await gh(env, '/graphql', { method: 'POST', body: JSON.stringify({ query: q, variables: { u: GH_USER } }) });
    const c = r.data?.user?.contributionsCollection;
    if (c) {
      out.calendar = {
        span: 'year',
        kind: 'contributions',
        total: c.contributionCalendar.totalContributions,
        commits: c.totalCommitContributions,
        prs: c.totalPullRequestContributions,
        issues: c.totalIssueContributions,
        reviews: c.totalPullRequestReviewContributions,
        days: c.contributionCalendar.weeks.flatMap((w) => w.contributionDays.map((d) => [d.date, d.contributionCount])),
      };
    }
  }
  if (!out.calendar) {
    // no token: count public events per day. github keeps 90 days of them, at most 300.
    const pages = await Promise.all([1, 2, 3].map((p) =>
      gh(env, `/users/${GH_USER}/events/public?per_page=100&page=${p}`).catch(() => [])));
    const events = pages.flat();
    const perDay = {};
    for (const e of events) {
      const d = (e.created_at || '').slice(0, 10);
      if (d) perDay[d] = (perDay[d] || 0) + 1;
    }
    // at the 300-event cap the oldest day is only partly counted, and the days before it
    // not at all: start the calendar the day after it rather than draw false zeros.
    const oldest = events.length >= 300 ? Object.keys(perDay).sort()[0] : null;
    const days = [];
    for (let i = 90; i >= 0; i--) {
      const d = new Date(Date.now() - i * DAY * 1000).toISOString().slice(0, 10);
      if (!oldest || d > oldest) days.push([d, perDay[d] || 0]);
    }
    out.calendar = { span: `${days.length} days`, kind: 'events', total: days.reduce((s, d) => s + d[1], 0), days };
  }
  return out;
}

// ---------- handler ----------

async function part(fn, env, needs) {
  if (needs && !needs.every((k) => env[k])) return { ok: false, reason: 'not configured' };
  try {
    return await fn(env);
  } catch (e) {
    return { ok: false, reason: String(e.message || e).slice(0, 60) };
  }
}

// the last good copy of one part, kept a week, served when that part fails this time.
const lastKey = (request, name) => new Request(new URL(`/api/stats/last-good/${name}`, request.url).toString());

async function withLastGood(cache, request, name, fresh, waitUntil) {
  if (fresh.ok) {
    waitUntil(cache.put(lastKey(request, name), json({ ...fresh, at: new Date().toISOString() }, 200, 7 * DAY)));
    return fresh;
  }
  const kept = await cache.match(lastKey(request, name));
  if (!kept) return fresh;
  return { ...(await kept.json()), stale: true, reason: fresh.reason };
}

export async function onRequestGet({ request, env, waitUntil }) {
  const cache = caches.default;
  const key = new Request(new URL('/api/stats', request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;

  const grafanaKeys = ['GRAFANA_TOKEN', 'GRAFANA_PROM_UID'];
  const fresh = await Promise.all([
    part(homelab, env, grafanaKeys),
    part(api, env, grafanaKeys),
    part(github, env),
  ]);
  const [lab, india, git] = await Promise.all(['homelab', 'api', 'github'].map((name, i) =>
    withLastGood(cache, request, name, fresh[i], waitUntil)));
  const body = { status: 'ok', fetched: new Date().toISOString(), homelab: lab, api: india, github: git };
  const anyOk = lab.ok || india.ok || git.ok;
  const allFresh = fresh.every((p) => p.ok);
  // a partial or stale answer is cached for 5 minutes, so a fixed outage shows up soon.
  const res = json(anyOk ? body : { ...body, status: 'error' }, anyOk ? 200 : 502,
    allFresh ? TTL : (anyOk ? 300 : 0));
  if (anyOk) waitUntil(cache.put(key, res.clone()));
  return res;
}
