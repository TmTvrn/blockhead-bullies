// One tick of Pip. The hands live in mitts.js and hands.js.
import { floorAt } from '../course/solids.js';
import { sendHome } from './mitts.js';
import { clap, spill } from './blows.js';
import { isFree, setState } from './body.js';
import { moveFree, trackSafe } from './run.js';
import { states } from './states.js';

const { max } = Math;

const under = {};

export function tickPip(s, dt) {
  const h = s.hero;
  h.age += dt;
  h.land += dt;
  h.handup += dt;
  h.clap += dt;
  h.caught += dt;
  h.punch[0] += dt;
  h.punch[1] += dt;
  h.inv = max(0, h.inv - dt);
  h.flat = max(0, h.flat - dt);
  h.aim = max(0, (h.aim || 0) - dt);
  h.charged = max(0, h.charged - dt);
  h.clapWait = max(0, (h.clapWait || 0) - dt);
  if (s.buffer.clap > 0 && h.clapWait <= 0 && isFree(h) && !h.carry) clap(s, h);
  if (isFree(h)) moveFree(s, h, dt);
  else states[h.state](s, h, dt);
  trackSafe(s, h, dt);
  const f = floorAt(s.solids, h.x, h.z, h.y, 0.12, 0.3, under);
  h.groundY = f ? f.y : h.y - 60;
  h.below = f ? f.solid : null;
  const drop = s.killY();
  if (h.y < drop && h.state !== 'fall' && h.state !== 'dead' && h.state !== 'fly') {
    h.hp--;
    h.falls = (h.falls || 0) + 1;
    if (h.carry) spill(s, h);
    sendHome(s, true);
    setState(h, 'fall');
    s.emit({ type: 'fall', x: h.x, y: h.y, z: h.z });
  }
}
