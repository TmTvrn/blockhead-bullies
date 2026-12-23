// The words the gags are written in. Every gag is a loop with a beginning, a
// twist and an end, written as a function of its own clock:
//   play(t, foe, hum, prop)   foe(i, {x, y, z, yaw, phase | act, p, move, mode})
//                             hum(i, {x, y, z, yaw, act, p, squash, spin, roll})
// in metres round the middle of the scene, z towards whoever is watching.
// The objects are reused, so read them at once. `cues` are the noises.
import { ease, hop, mix, wrapAngle } from '../../../core/math.js';
import { ACTS, HOLD } from '../teasing.js';

const { sin, cos, min, max } = Math;
const F = { x: 0, y: 0, z: 0, yaw: 0, phase: '', act: '', p: 0, move: 0, mode: '' };
const H = { x: 0, y: 0, z: 0, yaw: 0, act: '', p: 0, squash: 0, spin: 0, roll: 0 };
const P = { x: 0, y: 0, z: 0, yaw: 0, spin: 0 };
const V = { x: 0, y: 0, z: 0 };

const FEEL = { laugh: 1.7, gasp: 0.55, panic: 1.15, fume: 0.95, ouch: 0.34, stun: 1.7, squash: 0.3, notice: 0.42 };
export const over = (t, a, b) => max(0, min(1, (t - a) / (b - a)));
export const bump = (t, at, wide) => max(0, 1 - Math.abs(t - at) / wide);

export function does(foe, i, x, y, z, yaw, what, p = 0, move = 0, mode = '') {
  const act = what in ACTS;
  F.x = x;
  F.y = y;
  F.z = z;
  F.yaw = yaw;
  F.act = act ? what : '';
  F.phase = act ? 'act' : what;
  F.p = max(0, min(1, p));
  F.move = move;
  F.mode = mode;
  foe(i, F);
}

// A feeling that began at t0. The long ones may repeat.
export const feels = (foe, i, x, z, yaw, what, since) => does(foe, i, x, 0, z, yaw, what, what === 'laugh' ? (since / 1.7) % 1 : since / FEEL[what]);

export function is(hum, i, x, y, z, yaw, act, squash = 0, roll = 0, spin = 0, p = 0) {
  H.x = x;
  H.y = y;
  H.z = z;
  H.yaw = yaw;
  H.act = act;
  H.p = p;
  H.squash = squash;
  H.roll = roll;
  H.spin = spin;
  hum(i, H);
}

export function lay(prop, name, x, y, z, yaw = 0, spin = 0) {
  P.x = x;
  P.y = y;
  P.z = z;
  P.yaw = yaw;
  P.spin = spin;
  prop?.(name, P);
}

// Where a bully's act happens, seen from the scene.
export function spot(kind, act, x, z, yaw) {
  const [a, b, c] = HOLD[kind][act];
  V.x = x + c * sin(yaw) + a * cos(yaw);
  V.y = b;
  V.z = z + c * cos(yaw) - a * sin(yaw);
  return V;
}

// The toss, stretched to fit a throw at `out` that was caught at `got`.
export const { time: TOSS, out: OUT, hit: HIT } = ACTS.toss;
export const KEEP = (1 - HIT + OUT) * TOSS;
export function juggle(t, got, out) {
  if (t < got + (1 - HIT) * TOSS) return max(0.5, HIT + (t - got) / TOSS);
  if (t < out) return max(0, OUT + (t - out) / TOSS);
  return min(0.5, OUT + (t - out) / TOSS);
}

// Off the edge, head over heels, and a little later back over it.
export function tumble(foe, i, x, z, dx, dz, from, u) {
  const turn = wrapAngle(Math.atan2(dx, dz) - from) * ease(u / 0.2);
  does(foe, i, x + dx * 6 * u, 1.6 * hop(min(1, u * 1.4)) - 13 * max(0, u - 0.3) ** 2 * 2, z + dz * 6 * u, from + turn, 'thrown', u);
}
export function climb(foe, i, x, z, dx, dz, yaw, u) {
  const k = ease(u);
  does(foe, i, x + dx * 1.7 * (1 - k), mix(-4.5, 0, min(1, u * 1.5)) + 1.3 * hop(max(0, (u - 0.4) / 0.6)), z + dz * 1.7 * (1 - k), yaw, 'ouch', 0.4);
}
