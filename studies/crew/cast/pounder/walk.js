// On his feet: he walks on a crutch, the crutch is his fist; and he runs on the spot.
import { ease, mix } from '../../../../game/src/core/math.js';
const { PI, cos, max, min, sin } = Math;
const WALK = 2.9,
  BEAT = 1.15,
  DUTY = 0.58; // units per second, seconds per step, how much of it a sole stands
// What a blow has really taken (kit/burst.js).
export const noArm = ({ J }) => !!J.fore.userData.off,
  bareHand = ({ J }) => !!J.glove.userData.off;

export function walk(him, t, m) {
  const { P } = him,
    v = him.speed ?? m * WALK,
    a = (v * BEAT * DUTY) / 2,
    up = min(1, m * 1.4),
    step = (from, lift, c) => {
      const u = (((t / BEAT + from) % 1) + 1) % 1;
      if (u < DUTY) return [c + a * (1 - (2 * u) / DUTY), 0, 0];
      const s = (u - DUTY) / (1 - DUTY);
      return [c - a * cos(PI * s), lift * up * sin(PI * s), sin(2 * PI * s) * 0.4 * up, s];
    };
  const F = step(0, 0.8, 1.5),
    carried = F[3];
  if (carried !== undefined)
    F[1] =
      0.8 *
      up *
      (carried < 0.55
        ? ease(carried / 0.55)
        : carried < 0.8
          ? 1 - 0.06 * sin(((carried - 0.55) / 0.25) * PI)
          : 1 - ((carried - 0.8) / 0.2) ** 2); // heaved up, carried, dropped
  const alone = noArm(him),
    L = alone ? step(0, 0.42, -0.4) : step(0.44, 0.42, -0.35),
    R = alone ? step(0.5, 0.42, -0.4) : step(0.54, 0.42, -0.5); // fist first, then both feet swing through, one a little late
  [P.wz, P.wy] = F;
  [P.z0, P.y0, P.p0] = L;
  [P.z1, P.y1, P.p1] = R;
  const q = (t / BEAT) * 2 * PI,
    s = (x) => sin(q - x);
  P.by += up * (0.06 + 0.13 * s(0.2));
  P.bz += 0.12 * up * s(3.6);
  P.brx += up * (0.1 + 0.1 * s(0.4));
  P.crx += up * 0.16 * s(-0.6);
  P.brz += up * 0.09 * s(0.6);
  P.crz += up * 0.07 * s(0.2);
  P.cry += up * 0.26 * s(3.4);
  P.hz -= up * 0.05 * s(0.4);
  P.hx += up * 0.07 * s(-0.2);
  if (alone) {
    P.vx = -0.45;
    P.vy = -1;
    P.vz = 0.1 + 0.55 * up * s(0.3);
  } // no crutch: left, right, and the stump swings along
  // The little one marches along, very important.
  P.sx = mix(P.sx, 1.75, up);
  P.sy = mix(P.sy, 1.25 + 0.55 * s(3.4), up);
  P.sz = mix(P.sz, 1.35 + 0.95 * s(3.4), up);
  P.gc = 1;
  P.mood = 'smug';
  P.brow = -0.3;
}
// He wants to run. The fist does not come along; the little arm waves for help, and the feet run on the spot.
export function runOnTheSpot(P, s) {
  const on = ease((s - 0.25) / 0.12) * (1 - ease((s - 1.44) / 0.08));
  P.look = sin(s * 11) * 0.8 * on;
  P.hy += 0.35 * sin(s * 5.5) * on;
  P.sx += 0.6 * sin(s * 17) * on;
  P.sy += 0.25 * cos(s * 34) * on;
  for (const i of [0, 1])
    if (on > 0) {
      const a = s * 26 + i * PI;
      P['y' + i] += (0.06 + 0.34 * max(0, sin(a))) * on;
      P['z' + i] += 0.42 * cos(a) * on;
      P['p' + i] = 0.5 * cos(a) * on;
    }
}
