// Prop Imp. The warning, flight and catch cue all use one circular skating
// lane. Only the two boots touch the ground, so the whole pass is jumpable.
import { ARENA, clampSym, ease, wrapAngle } from '../core/math.js';

const { PI, sin, cos, hypot, atan2, acos, min, max, abs, sqrt, sign } = Math;
const TURN = 2 * PI;
const HALF_W = ARENA.w / 2;
const HALF_D = ARENA.d / 2;
export const SKATE = { boot: 0.94, lap: 1.44, lock: 0.63 };

export function planOrbit(a, h) {
  const q = (a.orbit ??= {});
  const d = hypot(a.x - h.x, a.z - h.z);
  // A tighter loop catches a player tucked into a corner without driving
  // the Imp through the walls. Keep a safe hole even on the smallest lap.
  const corner = hypot(HALF_W - h.r - abs(h.x), HALF_D - h.r - abs(h.z));
  const r = min(3.55, 2.57 + corner, max(2.52, d / 2));
  q.r = r;
  const w = HALF_W - a.r - r;
  const b = HALF_D - a.r - r;
  const x = h.x - r * sin(a.yaw);
  const z = h.z - r * cos(a.yaw);
  q.x = clampSym(x, w);
  q.z = clampSym(z, b);
  // If a rail pushed the centre onto Pip, move the centre inwards on
  // that axis until the boots will just skirt the original marker.
  const gap = hypot(q.x - h.x, q.z - h.z);
  if (gap > r + 0.68) {
    // On parallel approaches against a wall, slide the ring along that
    // wall until the boots can reach Pip. Stay inside both bounds.
    const nx = clampSym(h.x, w);
    const nz = clampSym(h.z, b);
    const near = hypot(nx - h.x, nz - h.z);
    const t = near >= r + 0.68 || gap === near ? 0 : (r + 0.68 - near) / (gap - near);
    q.x = nx + (q.x - nx) * t;
    q.z = nz + (q.z - nz) * t;
  } else if (gap < r - 0.01) {
    const dz = sqrt(max(0, r * r - (q.x - h.x) ** 2));
    const zIn = h.z - sign(h.z || 1) * dz;
    if (abs(z - q.z) > abs(x - q.x) && abs(zIn) <= b) {
      q.z = zIn;
    } else {
      const dx = sqrt(max(0, r * r - (q.z - h.z) ** 2));
      const side = sign(q.x - h.x) || 1;
      q.x = h.x + (abs(h.x + side * dx) <= w ? side : -side) * dx;
    }
  }
  const target = atan2(h.x - q.x, h.z - q.z);
  const side = wrapAngle(atan2(a.x - q.x, a.z - q.z) - target);
  q.dir = a.cycle % 2 ? 1 : -1;
  a.swing = q.dir;
  q.start = target + (sign(side) || q.dir) * max(abs(side), 1.17);
  q.fromX = a.x;
  q.fromZ = a.z;
  q.fromYaw = a.yaw;
}

export function bankIntoOrbit(a) {
  const q = a.orbit;
  const blend = ease((1 - ((1 - a.p) * a.duration) / a.lockTime) / 0.84);
  a.x = q.fromX + (q.x + sin(q.start) * q.r - q.fromX) * blend;
  a.z = q.fromZ + (q.z + cos(q.start) * q.r - q.fromZ) * blend;
  a.yaw = q.fromYaw + wrapAngle(q.start + q.dir * PI / 2 - q.fromYaw) * blend;
}

export function skate(f, a) {
  const q = a.orbit;
  const angle = q.start + q.dir * TURN * a.p;
  a.x = q.x + q.r * sin(angle);
  a.z = q.z + q.r * cos(angle);
  a.yaw = angle + q.dir * PI / 2;
  f.contact(a, a, SKATE.boot, true);
  if (a.phase === 'strike' && a.p === 1) f.event('land', a, '', 0.62);
}

export function skateIn(a, h) {
  const q = a.orbit;
  const dx = h.x - q.x;
  const dz = h.z - q.z;
  const d = hypot(dx, dz);
  const reach = SKATE.boot + h.r;
  if (d === 0 || q.r === 0 || abs(d - q.r) > reach || a.contacts.has(h)) return Infinity;
  const wind = a.phase === 'wind';
  const p = wind ? 0 : a.p;
  const angle = atan2(dx, dz) - q.start - q.dir * TURN * p;
  const ahead = (((q.dir * angle) % TURN) + TURN) % TURN;
  const half = acos(clampSym((d * d + q.r * q.r - reach * reach) / (2 * d * q.r), 1));
  // A hit at the seam can be just behind the current centre of the boots.
  const arc = ahead > TURN - half ? 0 : max(0, ahead - half);
  if (arc > TURN * (1 - p)) return Infinity;
  return (wind ? (1 - a.p) * a.duration : 0) + (arc * SKATE.lap) / TURN;
}
