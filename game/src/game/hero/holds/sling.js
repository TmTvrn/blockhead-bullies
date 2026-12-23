// Between two posts with the yarn in both hands, and the flight after it.
import { ease, mix } from '../../../core/math.js';
import { floorAt } from '../../course/solids.js';
import { PIP, SLING } from '../../tuning.js';
import { land, setState } from '../body.js';
import { dropMitts, sendHome } from '../mitts.js';

const { sin, atan2, max, min, floor } = Math;
const under = {};

export function startSling(s, gate) {
  const h = s.hero;
  h.gate = gate;
  h.stretch = 0;
  h.vx = h.vy = h.vz = 0;
  setState(h, 'sling');
  dropMitts(s, 'post', gate);
}

// Walk back between the posts while the yarn stretches. Let go to fly.
export function sling(s, h, dt) {
  const g = h.gate;
  const load = h.stretch;
  if (s.input.handHeld) {
    h.stretch = min(1, load + dt / SLING.load);
    if (floor(load * 6) !== floor(h.stretch * 6)) {
      s.emit({ type: 'slingPull', x: h.x, y: h.y, z: h.z, power: h.stretch });
    }
  }
  const back = ease(h.stretch) * (g.back ?? SLING.back) + 0.03 * sin(70 * s.time) * h.stretch;
  h.x = g.x - g.dx * back;
  h.z = g.z - g.dz * back;
  h.y = g.y;
  h.yaw = atan2(g.dx, g.dz);
  if (s.input.handHeld) return;
  if (g.duel && h.stretch < 0.92) {
    h.stretch = max(0, load - dt * 0.8);
    return;
  }
  if (h.stretch < SLING.least) {
    sendHome(s);
    h.stretch = 0;
    setState(h, 'ground');
    return;
  }
  h.flight = { x: h.x, y: h.y, z: h.z, to: g.to, arc: g.arc, time: g.time };
  g.release?.();
  h.stretch = 0;
  h.floor = null;
  h.air = 0;
  h.spent = false;
  sendHome(s);
  setState(h, 'fly');
  s.emit({ type: 'slingGo', x: g.x, y: g.y + 1, z: g.z, yaw: h.yaw });
  s.learn('sling');
}

export function fly(s, h, dt) {
  const { x, y, z, to, arc, time } = h.flight;
  const u = min(1, h.age / time);
  const px = h.x;
  const py = h.y;
  const pz = h.z;
  h.x = mix(x, to.x, u);
  h.z = mix(z, to.z, u);
  h.y = mix(y, to.y, u) + 4 * arc * u * (1 - u);
  h.vx = (h.x - px) / dt;
  h.vy = (h.y - py) / dt;
  h.vz = (h.z - pz) / dt;
  h.air = h.age;
  if (u < 1) return;
  const f = floorAt(s.solids, h.x, h.z, h.y, PIP.foot, 0.6, under);
  h.vx *= 0.35;
  h.vz *= 0.35;
  h.cut = true;
  if (f) land(s, h, f.solid, f.y);
  else setState(h, 'air');
}
