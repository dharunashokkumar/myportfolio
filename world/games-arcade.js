/* games-arcade.js: the arcade hall and the three games inside it. */
import hall from './ga-hall.js';
import stack from './ga-stack.js';
import runner from './ga-runner.js';
import blackout from './ga-blackout.js';

export default function install(G) {
  let at = {}; try { at = hall(G); } catch (e) { console.error('[arcade hall]', e); }          // the games still run without the building
  for (const [id, f] of Object.entries({ stack, runner, blackout })) f(G, at[id] || { x: 91, z: 0 });
}
