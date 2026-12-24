# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Static personal portfolio website for **dharun.dev**. Pure HTML, CSS, and vanilla JavaScript — no build tools, no frameworks, no package manager, no dependencies.

> Domain note: `dharunashokkumar.com` is the previous domain (retired July 2026). Never reference it anywhere on the site — including the former `archive.dharunashokkumar.com` subdomain, whose links were deliberately removed in July 2026.

## Development

There is no build step, linter, or test suite. Three ways to develop:

- Open any `.html` file directly in a browser.
- Use VS Code **Live Server** (port `5501`, set in `.vscode/settings.json`).
- Serve the root with any static server (e.g. `python -m http.server 5501`).

Deployment is whatever pushes the repo root to `dharun.dev` (treat the working tree as the deployable artifact — no transform happens).

## Architecture

### Top-level pages (site sections)
`index.html`, `projects.html`, `explainers.html`, `reflections.html`, `resume.html`, `about.html`, `contact.html`, `opensource.html`, `homelab.html`, `now.html`, `uses.html`, `colophon.html`, `changelog.html`, `galley.html`, `vault.html` (behind a riddle), `404.html`.

The header nav stays at seven items (home, projects, reflections, resume, about, contact, box world). The last one goes to `/world/`, the portfolio as a small open-world game: plain ES modules and WebGL2, no library, no build. It opens with stars, two film shots and the logo (`world/stars.js`, `world/intro.js`), and draws its own light, grass, sea and textures in shaders. Its files share one `?v=` in `world/index.html` (links, preloads and the import map); after any change to `world/*.js` or `world.css`, run `check-site.cjs` and put in the value it prints. Read `world/CONTRACT.md` before changing it; a new project also goes in the `#plain` list in `world/index.html`, in `INFO` in `world/village.js`, and gets a walk-in building in one of the district files (`dslabs`, `indiaapi`, `workshops`, `workshops-west`, `library`, `harbour`, `places`), made with the kit in `world/deco.js`. `world/nav.js` draws the way to it: keep its door clear. Everything else is reached from the home page's "around the site" list, the footer, and in-page links.

- The PDF preview/download (embedded `<object>` + download buttons) lives in a `<details>` inside `resume.html`; there is no separate preview page.
- `reflections.html` is the index page: a list of post links (`ol.titles`). Individual reflections are standalone pages in `reflections/` (e.g. `clearing-engine.html`), each one `main > article`; copy an existing one. **Adding a reflection:** create `reflections/<slug>.html`, add a `<li>` to `ol.titles` on `reflections.html`, add a `blogPost` entry to that page's JSON-LD, and add the URL to `sitemap.xml`. Then see **AI & machine-readable surface** below for the feed and llms steps, add a line to the changelog, and give it a "read next" `nav.related` block and a share image.
- `explainers.html` indexes `explainers/`: posts that answer one question someone would type, with a worked example from a real project. Schema `TechArticle`, `og:type` article. **Adding an explainer:** create `explainers/<slug>.html` (first paragraph `p.answer` is the complete, quotable answer; a demo or ASCII diagram; "where it breaks"; margin notes; `nav.related`; the `p.cite-as` line), write its plain-text twin `explainers/<slug>.txt` and link it with `<link rel="alternate" type="text/plain">`, add it to `explainers.html`, `feed.xml` (bump the feed `<updated>`), `sitemap.xml`, both llms files, `txt/explainers.txt`, `txt/index.json` and the changelog.
- Margin notes (styled in `css/read.css`, post pages only): `<span class="sidenote-ref" aria-hidden="true"></span><small class="sidenote"><span class="note-kind">note</span> …</small>` right after the sentence, inside the paragraph. Kinds are told apart by the label only: `note`, `later, yyyy-mm-dd` (an addition after publishing — bump `dateModified` and show an "updated" date), `from the code`.
- `projects/` holds individual project write-ups as standalone HTML pages; each entry on `projects.html` shows that project's own ink drawing from `img/ink/` (the same one its page uses). `projects/ds-labs.html` (D's Labs, https://labs.dharun.dev) is the main project and is first everywhere: home work item 01, the first card, first in both llms files. The old lab-platform URL 301s to it via `_redirects`; never mention the old name on the site. **Adding a project:** the page, a card + `ItemList` entry on `projects.html`, `sitemap.xml`, both llms files, `txt/projects.txt`, `txt/index.json`, a share image and a changelog line.
- Standing pages to keep fresh: `now.html` (first of each month — update the home page's "right now" excerpt too), `changelog.html` + `changelog.xml` (every ship; the home page shows the latest three lines), `homelab.html` incidents (within a day of an outage). Every one shows a visible "updated" date.

### `galley/` — interactive experiments
Standalone single-file experiments (CPU architecture explorer, shader wallpapers, organic loaders, htop widget, year-in-pixels, satisfying buttons, etc.). Each is self-contained (its own inline CSS/JS) and is linked from `galley.html`. **Adding a new experiment:** drop the file in `galley/` and add a link card on `galley.html`. They are not auto-discovered.

> Historical note: this directory used to be called `explorer/`; it was renamed to `galley/` in commit `529ec58`. If you see old references, update them.

### Shared front-end assets
- **The site was redrawn on 2026-12-23** (dark only, one ink at a time). The older sheets (`base`, `layout`, `components`, `responsive`, `modules`, `editorial`, `notes`, `bento`, `dark`, `live`, `marker-chart`, `resume`, `opensource`) and `js/theme.js` are gone.
- Two shared stylesheets, linked first on every page, in this order: `css/type.css` (the Merriweather `@font-face` blocks, variable weight 300–900) and `css/ink.css` (tokens, ink dots, header, box world button, footer, shell, riddle, "read next", print). Then only what the page needs, in this order: `css/read.css` (posts, demos, project pages), `css/parts.css` (charts and live parts), `css/pages.css` (one block per top-level page). Link each one with `?v=`; **never use `@import`** (it hides files from the preload scanner). `css/fonts.css` stays only because `world/` links it.
- **Inks.** `<html data-ink="…">` picks one of seven accents (cobalt, ember, moss, lagoon, rose, violet, marigold), set in `css/ink.css`, the inline script at the top of each `<head>`, and `js/ink.js`; change all three together. A refresh or a new visit picks a random one that differs from the last (`localStorage.ink`); following links keeps it (`sessionStorage`). `js/ink.js` draws the dots into `[data-inks]`. There is no light theme.
- **Ink drawings**, `img/ink/`: made by `python scripts/ink/draw.py [names]` (needs numpy, fonttools, imagemagick and the global `ink-stamp-collage` skill). Each is one WebP whose coloured areas are transparent, so `img.ink { background: var(--accent) }` shows the ink through and one file serves all seven. Always write `class="ink"`, `alt`, `width` and `height`. `<name>-sm.webp` is 520px wide for lists; `img/ink/galley/` holds the stamps on `galley.html`. Never put `border-radius` or a filter on them.
- **The film** (home page, `#film`): `media/one-drop-of-ink.mp4`, made in `Desktop/portfolio-film` (its README has the rebuild steps). It never plays by itself. `js/film.js` puts `img/ink/film.webp` over it as a poster in the current ink; the plain cobalt poster is `media/one-drop-of-ink.webp` (no JavaScript, and the `VideoObject` thumbnail). `/media/*` is cached for 30 days, so a new cut needs a new filename. Cloudflare Pages refuses files over 25 MB.
- **Box world button** (`.bw` in the header): the one thing that moves by itself. It stops for `prefers-reduced-motion`.
- **Header and footer.** The header sticks (`--head` in `css/ink.css` is its height while stuck; under 1020px only the row of links stays). Anything else that sticks, and every in-page link, is offset by `--head`. Every page except home and the vault ends with the whole site as four lists (`nav.index` in the footer): a new top-level page goes in there on every page, and in the home page's "around the site".
- **Contents list.** `.toc` on posts, and on project pages with four or more headings, is a `<details>`: folded on small screens, always open on wide ones through `::details-content`. `js/ink.js` marks the part being read with `aria-current`. Give each `h2` an `id`.
- **Project posters** must fit the window: the drawing shrinks first, then the tag line goes on short screens. The `NN / 12 →` in the crumb links to the next project, so adding a project means changing the count and the neighbour's link.
- **Tables on phones:** a table with sentences in it gets `class="stack"`, made for three columns (when, what, the fix); a table of numbers stays a table in `.scroll`.
- **Every page has its own layout**, on purpose: home = wide hero, feed and side rail; projects = contact sheet; reflections = title list with a sticky drawing; explainers = q/a; about = git log; contact = postcard; now = sunflower clock; uses = pegboard; colophon = type specimen; homelab = rack; stats = newspaper; science = lab notebook; resume = open sections and a year track (the pdf is in a `<details>`); open source = branches off a trunk; changelog = thread; galley = stamp sheet. Project pages have a sticky poster that swaps sides from one project to the next; posts are one reading column with a table of contents and margin notes. A new top-level page gets a layout of its own too.
- Live charts: `js/marker-chart.js` draws them in the current ink (it reads CSS variables), fed by `js/stats.js`, `js/science.js` and `js/home-live.js` from `/api/stats` and `/api/science`. Static text stays in place if a fetch fails, and each script gives up after a time limit. `functions/api/stats.js` runs its queries side by side with time limits and serves a part's last good copy, marked stale, when that part fails.
- Things to try, drawn by `js/sk.js`: `js/trace.js` and `js/refresh.js` (india api), `js/map.js` and `js/power.js` (homelab), `js/gitlog.js` (about; every date is real, the hashes are made up and the page says so). Each leaves the page's own text in place without JavaScript, and motion stops for `prefers-reduced-motion`.
- `js/` — small deferred scripts, each loaded only by the pages that use it, and every one leaves a readable page with JavaScript off: `shell.js` (the in-page terminal; every page), `riddle.js` (the home-page lock), `steps-demo.js` (d's labs), `clearing-demo.js`, `vm-demo.js`, `cost-ticket.js` (rates copied from the backtester's verified schedule, dated on the page), `asof-demo.js`. Write output with `textContent`, never `innerHTML` with user input.
- **Changing a CSS or JS file that is already deployed:** `_headers` lets browsers keep `/css/*` and `/js/*` for a day and serve them stale for a week, and Cloudflare's edge caches them too, so an edited file under the same URL keeps serving the old copy. Bump its `?v=` on every page that links it (e.g. `css/ink.css?v=2`; `type.css` and `ink.css` also have their `?v=` in `_headers`). `check-site.cjs` ignores the query string.
- `fonts/` — the four self-hosted Merriweather `.woff2` files (latin and latin-ext, roman and italic). They are Google's own files, unmodified; `css/type.css` declares them. Only latin and latin-ext are kept — no page that loads the global system contains a character in the cyrillic or vietnamese ranges. `_headers` caches them `immutable` for a year, so a different cut must land under a **new filename**. Every page also `<link rel="preload">`s `merriweather-latin-normal.woff2`, the roman body face.
- `img/` — site imagery (`main.webp`, `lpulogo.webp` (the university's logo, used on the resume), still-life PNGs, etc.). `main.webp` is 1024×1024 and must stay that size: it is the home page's `og:image`/`twitter:image` and those `og:image:width`/`height` tags say 1024. Every other indexable page has its own 1200×630 share image in `img/og/<path-with-dashes>.png` (still the older white look: Merriweather, the title, one line of detail, the domain), made once by a throwaway script and committed — nothing is generated at deploy. (Lighthouse calls it oversized for its 371px slot; that assumes a 1× display and is wrong for the 2–3× phones that actually load it.) `img/lpulogo.jpeg` is kept only because the read-only `design-system/` snapshots reference it — live pages use `img/lpulogo.webp`.
- `img/sketch/` and `img/icon/` — the older marker sketches. The site pages no longer use them, but `world/` uses `img/sketch/`, so keep it.
- `files/dharun-ashokkumar-resume.pdf` — the downloadable resume.
- `favicon/favicon.png` — referenced from every page's `<head>`.

### `design-system/` — the original brand bundle
This is a **Claude Design** handoff bundle for the older, light site. It still holds for voice and lowercase; for colour, layout and drawings follow the rules below.

- `design-system/README.md` — handoff bundle overview ("read this first").
- `design-system/chats/chat1.md`, `chat2.md`, `chat3.md` — original design conversations explaining intent. Skim before making non-obvious visual choices.
- `design-system/project/README.md` — full visual + content rules (colors, type, spacing, voice, iconography).
- `design-system/project/SKILL.md` — fast-orientation summary; matches a user-invocable skill named `dharun-ashokkumar-design`.
- `design-system/project/colors_and_type.css` — design tokens (CSS custom properties). Import this first; don't reinvent the scale.
- `design-system/project/reference/` — read-only snapshot of upstream pages. **Do not edit** — treat as ground truth.
- `design-system/project/ui_kits/portfolio/` — JSX recreation of the components (`App.jsx`, `Chrome.jsx`, `Pages.jsx`, `Icons.jsx`, `kit.css`). Clone components from here rather than rebuilding nav/header/thumblist/infobox/contact-grid/top-slider.
- `design-system/project/assets/`, `bundle/`, `preview/` — supporting assets and a self-contained preview build.

## Design system rules (enforced summary)

- **One dark sheet, one light ink, one coloured ink at a time.** The ink strip, nav, hero, page and footer are all the same black (`--sheet`, also the black inside the drawings). Never give a section or card its own shade: separate big parts with a thin light `--rule`, small ones with `--line`. Use the tokens in `css/ink.css` (`--accent`, `--ink`, `--sheet`, `--line` …), never a raw colour. No second accent, no gradients, shadows or tints beyond the token mixes. Text on the accent is dark.
- **Drawings are ink-stamp collages**, not marker sketches: worn flat shapes, a silhouette that flips where it crosses the colour, and a thin textbook diagram.
- **No emoji** in rendered copy. Use Unicode arrows (`→`, `↗`, `↑`, `▼`/`▲`) and the inline SVGs in `design-system/project/ui_kits/portfolio/Icons.jsx`.
- **Animation: almost none.** Hover colour changes, the box world button, and demos the reader starts. No shimmer, parallax or scroll-driven effects.
- Every page uses Merriweather and lowercase. There is no per-page font escape hatch.
- **Voice:** first-person, lowercase, contractions ok, short sentences, no marketing verbs.

## Conventions

- All visible text is lowercase (enforced by `text-transform: lowercase` on `<html>`). Author copy in lowercase; don't rely on CSS to fix capitalization (it won't catch alt text, titles, or JSON-LD).
- Every page shares the same ink strip, header/nav and footer, and the same `<head>` start: the inline ink script, a `preload` for the roman body font, then `type.css` and `ink.css`. Copy them verbatim from an existing page, with the right relative prefix.
- Analytics is **self-hosted Umami** at `stats.dharun.dev` (since 2026-11-17). Every page carries one tag right after `<meta charset>`: `<script defer fetchpriority="low" src="https://stats.dharun.dev/script.js" data-website-id="a07fc9bd-d4ac-432f-90f6-6250e475eff6" data-domains="dharun.dev" data-exclude-search="true"></script>` — copy it into new pages (there is no shared layout). `data-domains` keeps localhost and `*.pages.dev` previews out of the counts. Cloudflare Web Analytics (the beacon the Pages project injected at the edge) is switched off in Pages → Metrics → Web Analytics and must not come back; `check-site.cjs` fails on a missing Umami tag or any `cloudflareinsights` reference. There is no CSP; if one is added, allow `https://stats.dharun.dev` in `script-src` and `connect-src`. Google Analytics (`G-6EGD879ZLL`, and before it `G-DGWHDZMCF6`) was removed from every page in November 2026 and must not be reintroduced.
- Every indexable page also carries a `<script type="speculationrules">` block (prerender same-origin links on hover; excludes `/vault`, `/galley*`, `/world*`, `/txt/*`, `*.txt`, `*.xml`, `/files/*`), feed `<link rel="alternate">`s for `feed.xml` and `changelog.xml`, `nav.related` "read next" links on posts and projects, and the footer line `terminal · curl -L dharun.dev · colophon`. Copy them from an existing page.
- Structured data: the one full `Person` node (`@id` `https://dharun.dev/#person`) lives on `index.html`, as the `mainEntity` of its `ProfilePage`. Every other page refers to it with `{"@id": "https://dharun.dev/#person"}` — never a second, slightly different copy. The one exception is a `ProfilePage`'s `mainEntity` (`resume.html`, `opensource.html`): Google rejects a bare `@id` there ("invalid object type for field mainEntity", December 2026), so those carry a short `{"@type": "Person", "@id", "name", "alternateName", "url"}` with the same values as the full node. A `VideoObject`'s `uploadDate` is a full date-time with an offset (`2026-12-01T00:00:00+05:30`), never a bare date. No FAQ markup unless the questions are visible on the page. Positioning sentence, used for the Person description, llms files and bios: *dharun ashokkumar builds backend and infrastructure software in rust, go and c, and runs d's labs: browser lab environments served from a server at home.* He is described as an open-source contributor — never a Linux Foundation member or maintainer. The LFX-funded trip to Mumbai (June 2026) is real and stays.
- Contact: visible copy uses `me@dharun.dev` and `dharun.dak@gmail.com`.
- SEO: structured data (Schema.org JSON-LD), Open Graph, and Twitter Card meta are present on key pages; `sitemap.xml` and `robots.txt` live at root. **New content pages (projects, reflections, explainers) must be added to `sitemap.xml` manually**, with a real `lastmod`. Titles follow `<what the page is> · dharun ashokkumar`.
- **Run `node scripts/check-site.cjs` before every commit.** It reads files only (no dependencies) and fails on: pages missing from the sitemap, missing/out-of-order stylesheets or font preload, broken local references and share images, JSON-LD that doesn't parse, missing canonical/OG/Twitter/feed tags, posts or projects missing from their index, the feed or the llms files, a feed `<updated>` that doesn't match its newest entry, duplicate titles/descriptions, and banned strings (the retired domain, either GA tag, the old lab-platform name, the membership claim, the old email, `@import` statements). Long titles and uppercase copy are warnings.

## AI & machine-readable surface

The site is meant to be read, quoted and cited by AI assistants, not just ranked by search engines. Four root files carry that, and **all of them are maintained by hand — nothing is generated at build time, because there is no build**:

- `llms.txt` — the [llmstxt.org](https://llmstxt.org) entry point: an H1, a blockquote summary, then linked sections (start here / projects / reflections / contact / optional). Keep it to one screen of scannable links.
- `llms-full.txt` — the whole profile in a single fetch, so a model never has to stitch pages together. Numbered sections, plain assertions, and a closing Q&A block phrased the way people actually ask. **Every claim in it must already be true on a real page** — it is a mirror, not a place to add new facts.
- `feed.xml` — Atom feed for `reflections/` and `explainers/`. `changelog.xml` is a second Atom feed, one entry per changelog line. Explainers also have `.txt` twins next to them (listed in `llms.txt`), served `text/plain` and CORS-open.
- `feed.xml` ordering: Newest entry first. `<updated>` on the feed must match the newest entry's `<updated>`.
- `<key>.txt` — IndexNow key file (the filename is the key, and the file contains only that key). Used to push URL changes to Bing/Copilot, Yandex and Seznam. See below.

Discovery is wired three ways: `robots.txt` names the AI crawlers explicitly and lists both `sitemap.xml` and `feed.xml` as sitemaps; every indexable page carries `<link rel="alternate">` tags for the feed and `llms.txt`; `_headers` pins the content types (`text/plain` for the llms files, `application/atom+xml` for the feed) and opens CORS on them so browser-side agents can fetch without a proxy.

**Adding a reflection** now also means: add an `<entry>` to `feed.xml`, bump the feed's `<updated>`, and add the post to the reflections list in both `llms.txt` and `llms-full.txt`. **Adding a project** means adding it to the projects list in both llms files. Bump `Last updated:` in `llms-full.txt` whenever it changes.

**Pinging IndexNow** after a deploy (instant recrawl for Bing/Copilot, Yandex, Seznam — Google ignores it):

```sh
KEY=$(basename "$(ls *.txt | grep -E '^[0-9a-f]{32}\.txt$')" .txt)
curl -sS "https://api.indexnow.org/indexnow?url=https://dharun.dev/&key=$KEY"
```

Submit a changed page by swapping the `url=` value. One URL per request on that endpoint; the JSON bulk endpoint takes a list.

## Git

- **No AI attribution in commits.** Do not add a `Co-Authored-By` trailer (or any "Generated with Claude" / AI mention) to commit messages or PR bodies.
- Work is committed directly to `main` (trunk-based; the repo root deploys to dharun.dev). Only commit or push when asked.

## Terminal mode

- `txt/` holds hand-written 72-column plain-text versions of the main pages, `txt/man-dharun.txt` (the about page as a man page), `txt/index.json` (the shell's hand-kept page list, `whoami` and `uptime` text) and `txt/index.html` (the no-JavaScript landing the footer "terminal" link falls back to). Keep them in step with the HTML pages.
- `functions/_middleware.js` is the site's only server-side code: a Cloudflare Pages Function that returns the matching text file when the `User-Agent` starts with curl, Wget or HTTPie. `_routes.json` keeps it off asset paths. Advertise it as `curl -L dharun.dev` — Cloudflare redirects plain HTTP to HTTPS, and curl doesn't follow redirects without `-L`.
- `js/shell.js` opens a bordered panel with a prompt on `` ` ``, on the footer link, or when the reader types `sudo`. Commands come from `txt/index.json`.
- Also at the root: `humans.txt`, `.well-known/security.txt` (bump `Expires` yearly), and a 404 that reads like a one-line text adventure.

## Vault (riddle-gated page)

`vault.html` is hidden behind a riddle on the home page. The lock icon (`#secret-lock`, `data-riddle-open`) opens a small form from `js/riddle.js`; the answer is a word printed in the home-server reflection. The script SHA-256s the lowercase answer, compares it to `ANSWER_SHA256` in `js/riddle.js`, and on a match sets `sessionStorage.vault_access = 'granted'` and goes to `/vault`. Without JavaScript the lock is a plain link to `/vault`, which sends you home.

**To change the riddle:** edit the question in `js/riddle.js` and replace `ANSWER_SHA256` with the hex SHA-256 of the new lowercase answer. Never write the answer itself in a comment. It's a toy and says so in its own source — do not treat the vault as security.
