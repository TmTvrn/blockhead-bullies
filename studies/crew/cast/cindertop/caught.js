// The little one in the tangle, `u` seconds into the round: it struggles, the rope that runs out spins it like a top, it is free and dizzy, admires the ring, and jumps in.
import * as T from 'three';
import { clamp01, ease, hop as arc, mix } from '../../../../game/src/core/math.js';
import { blend, hop, walk } from '../../kit/little.js';
import { TANGLE, TAU } from './numbers.js';
import { AGAIN, CAUGHT, LEAP, TOTAL, WOUND } from './times.js';
const { PI, abs, atan2, cos, exp, hypot, max, sin } = Math;

export const SIZE = 1.5;
const LOOKS = 0.25, // which way it looks: at us, and a little at him
  EDGE = [-1.75, 2.25], // where the ring is when it lands on it
  WAY = atan2(EDGE[0] - TANGLE.x, EDGE[1] - TANGLE.z) * 0.35, // how it looks while it runs there
  FREE = WOUND[1] - 0.5,
  GLAD = 4.5;
// Only for the length of one call.
const M = new T.Matrix4(),
  q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  Y = new T.Vector3(0, 1, 0),
  Z = new T.Vector3(0, 0, 1),
  v = new T.Vector3();

const base = (o) => ({ x: TANGLE.x, y: 0, z: TANGLE.z, yaw: LOOKS, size: SIZE, mood: 'open', mouth: 0.4, ...o });
// It pulls with all it has; nothing. A breath, once more. `turned`: how far the rope has turned it.
function struggles(u, turned) {
  const n = (u + 0.35) % 1.1,
    pulls = n > 0.35 ? 1 : 0,
    fast = clamp01(turned / 2);
  return base({
    yaw: LOOKS + turned,
    y: 0.1 * abs(sin(u * 13)) * pulls * (1 - fast) + 0.06 * fast,
    rz: mix(0.13 * sin(u * 13) * pulls, 0.1 * sin(u * 9), fast),
    sq: 0.07 * sin(u * 26) * pulls * (1 - fast),
    mood: fast > 0.5 || !pulls ? 'wide' : 'squeezed',
    mouth: fast > 0.5 ? 1 : -0.9,
    look: [0.7, 0.7],
    arms: [mix(0.9, 1.9, fast), 0.6, mix(0.9, 1.9, fast), 0.6],
  });
}
// The world goes on turning.
function dizzy(u) {
  const s = u - FREE,
    k = 1 - ease((s - 0.75) / 0.45);
  return base({
    x: TANGLE.x + 0.25 * sin(s * 7) * k,
    z: TANGLE.z + 0.15 * (1 - cos(s * 7)) * k,
    yaw: LOOKS + 1.4 * (1 - exp(-s * 6)) * exp(-s * 3),
    y: 0.17 * k,
    rx: 0.2 * sin(s * 9) * k,
    rz: 0.3 * cos(s * 9 - 1.5) * k,
    look: [0.9 * sin(s * 15) * k + 0.6 * (1 - k), 0.9 * cos(s * 15) * k],
    mood: k > 0.2 ? 'wide' : 'open',
    mouth: k > 0.2 ? -0.5 : 0.8,
    arms: [1.3, 0.2 * sin(s * 11), 1.3, 0],
    ...(k > 0.05 && { step: s * 3, amp: 0.14 * k }),
  });
}
// Look at that!
function admires(u) {
  const j = (u - GLAD) / 0.38;
  return base({ yaw: LOOKS + 0.55, look: [0.3, -0.1], mouth: 1, ...(j < 2 ? hop(j, 0.6) : {}) });
}
// A run, and in with both feet.
function leaps(u) {
  const run = clamp01((u - LEAP + 0.25) / 0.25),
    k = clamp01((u - LEAP) / (CAUGHT - LEAP)),
    far = 0.35 * run + 0.65 * k;
  return base({
    x: mix(TANGLE.x, EDGE[0], far),
    z: mix(TANGLE.z, EDGE[1], far),
    yaw: mix(LOOKS + 0.55, WAY, run),
    ...walk(run * hypot(EDGE[0] - TANGLE.x, EDGE[1] - TANGLE.z), SIZE, 0.2),
    y: 1.15 * arc(k),
    mood: k > 0.05 ? 'squeezed' : 'open',
    mouth: 1,
    arms: [mix(0.5, 2.8, ease(k * 4)), 0, mix(0.5, 2.8, ease(k * 4)), 0],
  });
}
// The rope has its feet, and back it goes, over and over.
function tumbles(u) {
  const k = clamp01((u - CAUGHT) / (AGAIN - CAUGHT)),
    a = TAU * ease(k);
  q.setFromAxisAngle(Y, mix(WAY, LOOKS, k)).multiply(q2.setFromAxisAngle(Z, a));
  v.set(0, -0.5 * SIZE, 0).applyQuaternion(q);
  v.x += mix(EDGE[0], TANGLE.x, k);
  v.z += mix(EDGE[1], TANGLE.z, k);
  v.y += SIZE * (0.5 * abs(cos(a)) + 0.46 * abs(sin(a))) + 0.12 * max(0, sin(PI * k)) + 0.5 * arc(k);
  M.makeRotationFromQuaternion(q).setPosition(v);
  return base({ x: 0, z: 0, yaw: LOOKS * k, m: M, mood: 'wide', mouth: 1, arms: [2.2, 0, 2.2, 0] });
}
// Oh. It has to laugh; then it begins to pull again.
function again(u) {
  const s = u - AGAIN,
    laugh = s < 0.8 ? 1 : 0;
  return base({
    sq: 0.2 * arc(clamp01(s / 0.18)) + 0.05 * laugh * sin(u * 30),
    look: [0.7, 0.8],
    mood: s < 0.25 ? 'wide' : laugh ? 'squeezed' : 'open',
    mouth: laugh,
    arms: [0.9, 0.6, 0.9, 0.6],
  });
}
export function kid(u, turned) {
  if (u < FREE) return struggles(u, turned);
  if (u < GLAD) return dizzy(u);
  if (u < LEAP - 0.25) return admires(u);
  if (u < CAUGHT) return leaps(u);
  if (u < AGAIN) return tumbles(u);
  return blend(again(u), struggles(0, 0), ease((u - TOTAL.helps + 0.15) / 0.15));
}
