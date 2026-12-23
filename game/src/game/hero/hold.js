// Taking hold of something. Each of these puts Pip into the state that goes
// with it (see states.js).
import { CABLE, SWING } from '../tuning.js';
import { dropMitts, oneHand } from './mitts.js';
import { setState } from './body.js';

const { atan2, hypot, max } = Math;

export function startZip(s, grip) {
  const h = s.hero;
  const dx = grip.x - h.x;
  const dz = grip.z - h.z;
  const l = hypot(dx, dz) || 1;
  h.zip = { grip, dx: dx / l, dz: dz / l };
  h.floor = null;
  h.yaw = atan2(dx, dz);
  grip.held = true;
  setState(h, 'zip');
  dropMitts(s, 'latch', grip);
  s.emit({ type: 'zip', x: h.x, y: h.y + 0.9, z: h.z, yaw: h.yaw });
  s.learn('grab');
}

export function startSwing(s, z) {
  const h = s.hero;
  const hook = z.grip;
  const along = (h.x - hook.x) * z.dx + (h.z - hook.z) * z.dz;
  const a = atan2(along, hook.y - h.y);
  const speed = max(SWING.enter, hypot(h.vx, h.vz) * 0.5);
  h.swing = { hook, dx: z.dx, dz: z.dz, a, w: speed / SWING.yarn, x: h.x, y: h.y, z: h.z, free: false, hop: false };
  h.vx *= 0.5;
  h.vy *= 0.5;
  h.vz *= 0.5;
  setState(h, 'swing');
  s.emit({ type: 'hook', x: hook.x, y: hook.y, z: hook.z, yaw: h.yaw });
}

export function startCable(s, cable, at) {
  const h = s.hero;
  const l = cable.at(at, { cable, s: at });
  const along = h.vx * l.dx + h.vy * l.dy + h.vz * l.dz;
  Object.assign(l, { v: max(CABLE.from, along), ox: h.x - l.x, oy: h.y + CABLE.drop - l.y, oz: h.z - l.z });
  h.line = l;
  h.floor = null;
  h.spent = false;
  h.soar = false;
  // The hand on the outside of the bend stays free to punch.
  setState(h, 'cable');
  oneHand(s, s.mitts.find((m) => m.phase === 'dock' || m.phase === 'back' || m.phase === 'latch') || s.mitts[0], 'cable');
  s.emit({ type: 'cable', x: h.x, y: l.y, z: h.z, yaw: atan2(l.dx, l.dz) });
  s.learn('cable');
}

// One tap in the air: the fist flies, holds on, and Pip comes after it.
export function follow(s, foe) {
  startZip(s, {
    kind: 'foe', foe, held: false,
    get x() { return foe.x; },
    get y() { return foe.y + foe.h * 0.6; },
    get z() { return foe.z; },
  });
}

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

export function startSling(s, gate) {
  const h = s.hero;
  h.gate = gate;
  h.stretch = 0;
  h.vx = h.vy = h.vz = 0;
  setState(h, 'sling');
  dropMitts(s, 'post', gate);
}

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
