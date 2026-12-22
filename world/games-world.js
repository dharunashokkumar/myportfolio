/* games-world.js: the three games that are played on the island itself, and a football.
   each lives in its own file and is installed on its own, so one that breaks leaves the others. */
import bowling from './gw-bowl.js';
import herd from './gw-herd.js';
import climb from './gw-climb.js';
import football from './gw-ball.js';

export default function install(G) { for (const f of [bowling, football, herd, climb]) { try { f(G); } catch (e) { console.error('[games-world]', e); } } }
