// A mitten holds on to something and Pip comes after it.
import { mix } from '../../../core/math.js';
import { CABLE, FLOW, FOLLOW, MITT, SWING } from '../../tuning.js';
import { fling, NEVER, setState } from '../body.js';
import { dropMitts, sendHome } from '../mitts.js';
import { startSwing } from './swing.js';
import { startCable, wire } from './cable.js';
import { startRide } from './ride.js';

const { atan2, hypot, min } = Math;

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

export function zip(s, h, dt) {
  const z = h.zip;
  if (h.age < 0.06) {
    h.vx *= 0.9;
    h.vz *= 0.9;
    h.vy *= 0.86;
    h.y += h.vy * dt;
    return undefined;
  }
  const { kind } = z.grip;
  const tx = z.grip.x;
  const ty = z.grip.y - (kind === 'cable' ? CABLE.drop : 1.08);
  const tz = z.grip.z;
  const dx = tx - h.x;
  const dy = ty - h.y;
  const dz = tz - h.z;
  const gap = hypot(dx, dy, dz);
  const v = min(MITT.zip, MITT.zipMin + 95 * (h.age - 0.06));
  // The arms are long. He is swinging well before he gets there.
  if (kind === 'hook' && hypot(z.grip.x - h.x, z.grip.y - h.y, z.grip.z - h.z) <= SWING.yarn) return startSwing(s, z);
  if (kind === 'foe' && (z.grip.foe.dead || z.grip.foe.ghost || h.age > 0.9)) {
    sendHome(s);
    h.air = 0.1;
    return setState(h, 'air');
  }
  if (gap > v * dt + (kind === 'foe' ? 0.7 : 0.12)) {
    h.vx = dx / gap * v;
    h.vy = dy / gap * v;
    h.vz = dz / gap * v;
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    h.z += h.vz * dt;
    return undefined;
  }
  if (kind === 'foe') return kick(s, z);
  if (kind === 'cable') {
    z.grip.held = false;
    return startCable(s, z.grip.cable, z.grip.cable.near(tx, z.grip.y, tz, wire).s);
  }
  if (z.grip.kind === 'boots') {
    z.grip.held = false;
    return startRide(s, z.grip.foe);
  }
  // Arrive, swing over the top and let go.
  const m = s.stick.m > 0.4 ? 0.65 : 0;
  let fx = mix(z.dx, s.stick.x, m);
  let fz = mix(z.dz, s.stick.z, m);
  const l = hypot(fx, fz) || 1;
  fx /= l;
  fz /= l;
  h.x = tx;
  h.y = ty;
  h.z = tz;
  const far = MITT.fling * (1 + 0.5 * FLOW.legs * s.flow);
  h.vx = fx * far;
  h.vz = fz * far;
  h.vy = MITT.flingUp;
  h.yaw = atan2(fx, fz);
  h.air = 0.1;
  h.spent = false;
  h.cut = true;
  h.handup = NEVER;
  z.grip.held = false;
  z.grip.age = 0;
  sendHome(s);
  setState(h, 'air');
  s.emit({ type: 'fling', x: tx, y: z.grip.y, z: tz, yaw: h.yaw });
  return undefined;
}

// The fist got there first. The rest of Pip arrives boots forward and uses
// what is left as a step.
function kick(s, z) {
  const h = s.hero;
  const { foe } = z.grip;
  const { dx, dz } = z;
  const m = s.stick.m > 0.4 ? 0.75 : 0;
  const fx = mix(dx, s.stick.x, m);
  const fz = mix(dz, s.stick.z, m);
  const l = hypot(fx, fz) || 1;
  foe.hit(s, { dmg: 3, big: true, kind: 'kick', yaw: atan2(dx, dz), x: foe.x, y: foe.y + foe.h * 0.6, z: foe.z });
  h.vx = fx / l * FOLLOW.on;
  h.vz = fz / l * FOLLOW.on;
  h.vy = FOLLOW.up;
  s.emit({ type: 'follow', x: foe.x, y: foe.y + foe.h * 0.6, z: foe.z, yaw: h.yaw });
  fling(s, h, 'foe');
  s.learn('follow');
}
