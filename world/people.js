/* people.js: one boxy figure, used for the player and everyone else.
   the player is the figure from the home page: white t-shirt, cardboard box on the head. */
import { Group, damp } from './engine.js';

export function makePerson(o = {}) {
  const skin = o.skin || '#a9714d', shirt = o.shirt || '#f4f2ec', legs = o.legs || '#5d6874', shoe = o.shoe || '#3f3c3a';
  const g = new Group(), body = g.group(0, .78, 0), hipL = body.group(-.14, 0, 0), hipR = body.group(.14, 0, 0);
  for (const h of [hipL, hipR]) { h.box(.23, .62, .26, legs, 0, -.33, 0); h.box(.24, .14, .36, shoe, 0, -.71, .04); }
  const chest = body.group(0, 0, 0);
  chest.box(.6, .66, .36, shirt, 0, .33, 0);
  const armL = chest.group(-.39, .58, 0), armR = chest.group(.39, .58, 0);
  for (const a of [armL, armR]) { a.box(.19, .28, .24, shirt, 0, -.1, 0); a.box(.15, .4, .18, skin, 0, -.42, 0); }
  const neck = chest.group(0, .66, 0), hat = neck.group(0, 0, 0);
  if (o.head === 'plain') {                                  // everyone else: a normal square head
    neck.box(.46, .46, .44, skin, 0, .27, 0); neck.box(.5, .16, .48, o.hair || '#3a322d', 0, .5, 0); neck.box(.5, .3, .12, o.hair || '#3a322d', 0, .36, -.2);
    neck.box(.06, .09, .02, '#2e2a28', -.1, .27, .225, { ink: 0 }); neck.box(.06, .09, .02, '#2e2a28', .1, .27, .225, { ink: 0 }); hat.y = .58;
  } else {                                                   // the cardboard box
    const card = o.card || '#cf9f68', dark = o.cardDark || '#b98750', tape = o.tape || '#e3c594';
    neck.box(.72, .8, .66, card, 0, .42, 0); neck.box(.16, .012, .67, tape, 0, .822, 0, { ink: .3 }); neck.box(.16, .2, .012, tape, 0, .73, .332, { ink: .3 });
    neck.box(.73, .015, .67, dark, 0, .2, 0, { ink: 0 });
    neck.box(.05, .26, .6, dark, -.41, .08, 0, { rz: -.42 }); neck.box(.05, .26, .6, dark, .41, .08, 0, { rz: .42 });
    const eL = neck.box(.09, .12, .02, '#3b2f26', -.15, .46, .331, { ink: 0 }), eR = neck.box(.09, .12, .02, '#3b2f26', .15, .46, .331, { ink: 0 });
    g.eyes = [eL, eR]; hat.y = .82;
  }
  Object.assign(g, { body, chest, neck, hat, armL, armR, hipL, hipR, phase: 0, t: Math.random() * 9, squash: 0, pose: null });
  return g;
}

/* call every frame. speed in m/s. set g.pose = 'sit' | 'wave' | 'cheer' | 'carry' to override the arms */
export function animatePerson(g, dt, speed = 0, grounded = true, vy = 0) {
  g.t += dt; g.phase += dt * (4 + speed * 1.35) * (speed > .1 ? 1 : 0);
  const k = Math.min(1, speed / 6), s = Math.sin(g.phase), sw = s * (.35 + k * .65) * (speed > .1 ? 1 : 0), d = (o, p, v, q = 14) => { o[p] = damp(o[p], v, q, dt); };
  g.squash = damp(g.squash, 0, 9, dt); const sq = 1 - g.squash * .3; g.body.sy = sq; g.body.sx = g.body.sz = 1 + g.squash * .18;
  if (g.pose === 'sit') { d(g.hipL, 'rx', -1.45); d(g.hipR, 'rx', -1.45); d(g.armL, 'rx', -1.05); d(g.armR, 'rx', -1.05); d(g.chest, 'rx', 0); g.body.y = .78; }
  else if (!grounded) { d(g.hipL, 'rx', vy > 0 ? -.7 : .35); d(g.hipR, 'rx', vy > 0 ? .3 : -.35); d(g.armL, 'rx', vy > 0 ? -2.5 : -2.9); d(g.armR, 'rx', vy > 0 ? -2.5 : -2.9); d(g.chest, 'rx', .08); }
  else { d(g.hipL, 'rx', sw, 30); d(g.hipR, 'rx', -sw, 30); d(g.armL, 'rx', -sw * .9, 30); d(g.armR, 'rx', sw * .9, 30); d(g.chest, 'rx', k * .16); g.body.y = .78 * sq + Math.abs(Math.cos(g.phase)) * .06 * k + (speed < .1 ? Math.sin(g.t * 2) * .008 : 0); }
  if (g.pose === 'wave') { g.armR.rx = -2.9; g.armR.rz = Math.sin(g.t * 9) * .4; } else if (g.pose === 'cheer') { g.armL.rx = g.armR.rx = -2.8 + Math.sin(g.t * 12) * .25; } else if (g.pose === 'carry') { g.armL.rx = g.armR.rx = -1.5; } else g.armR.rz = damp(g.armR.rz, 0, 10, dt);
  g.neck.rz = Math.sin(g.t * .9) * .03 + s * .03 * k; g.neck.rx = -k * .1;
  if (g.eyes) { const b = g.t % 3.7 < .12; for (const e of g.eyes) if ((e.h < .1) !== b) e.set({ h: b ? .02 : .12 }); }
}
