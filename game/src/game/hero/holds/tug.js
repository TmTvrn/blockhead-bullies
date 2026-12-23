// Heels in, both mittens on the knob.
import { ease } from '../../../core/math.js';
import { TUG } from '../../tuning.js';
import { setState } from '../body.js';
import { dropMitts, sendHome } from '../mitts.js';

const { atan2, hypot, max, min } = Math;

export function startTug(s, target) {
  const h = s.hero;
  const dx = target.x - h.x;
  const dz = target.z - h.z;
  const l = hypot(dx, dz) || 1;
  h.tugging = { target, p: 0, dx: dx / l, dz: dz / l, x: h.x, z: h.z, pull: target.pull, done: target.done };
  h.vx = h.vy = h.vz = 0;
  setState(h, 'tug');
  dropMitts(s, 'latch', target);
  s.emit({ type: 'tug', x: target.x, y: target.y, z: target.z });
}

// Heels in, both mittens on the knob. Pulling away helps.
export function tug(s, h, dt) {
  const t = h.tugging;
  const push = -(s.stick.x * t.dx + s.stick.z * t.dz);
  t.p = min(1, t.p + dt / TUG.time * (1 + 0.7 * max(0, push)));
  h.stretch = t.p;
  h.yaw = atan2(t.dx, t.dz);
  const back = 0.5 * ease(t.p);
  h.x = t.x - t.dx * back;
  h.z = t.z - t.dz * back;
  t.pull?.(t.p);
  if (t.p < 1) return;
  h.stretch = 0;
  h.vx = -t.dx * 3;
  h.vz = -t.dz * 3;
  sendHome(s);
  // A knob can be caught in mid-air as well.
  setState(h, h.floor ? 'ground' : 'air');
  s.emit({ type: 'yank', x: t.target.x, y: t.target.y, z: t.target.z, yaw: h.yaw });
  s.learn('grab');
  t.done();
}
