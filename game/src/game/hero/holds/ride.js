// Hanging from the boots of an Imp who had other plans.
import { wrapAngle } from '../../../core/math.js';
import { setState } from '../body.js';
import { dropMitts, sendHome } from '../mitts.js';

const { min } = Math;

export function startRide(s, imp) {
  const h = s.hero;
  h.taxi = imp;
  h.floor = null;
  h.sway = 0;
  imp.rider = true;
  setState(h, 'ride');
  dropMitts(s, 'boots', imp);
  s.emit({ type: 'zip', x: h.x, y: h.y + 1, z: h.z, yaw: h.yaw });
  s.learn('grab');
}

export function ride(s, h, dt) {
  const a = h.taxi;
  h.sway = (h.sway || 0) + (s.stick.across * 3.4 - (h.sway || 0) * 1.1) * dt * 2.2;
  a.pull = h.sway;
  h.x = a.x;
  h.y = a.y - 2.02;
  h.z = a.z;
  h.vx = a.vx;
  h.vz = a.vz;
  h.vy = 0;
  h.yaw += wrapAngle(a.course - h.yaw) * min(1, dt * 6);
  if (a.arrived || (s.buffer.jump > 0 && h.age > 0.5)) {
    s.buffer.jump = 0;
    h.sway = 0;
    a.rider = false;
    sendHome(s);
    h.air = 0.1;
    h.spent = false;
    h.cut = true;
    h.vy = a.arrived ? 2 : 7;
    setState(h, 'air');
  }
}
