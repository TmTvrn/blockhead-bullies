// The same without the big forearm: what the stump, the little hand and the feet do by the second.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { during, hit } from './pose.js';
const { PI, abs, cos, max, sin } = Math;
export const SHAKES_BARE = {
  // Shock makes the stump wag; the mitt shakes; then two and a half circles from the shoulder, each wider.
  windbare(P, s) {
    const w = during(s, 0.93, 1.3);
    P.vy += 0.45 * w * sin(s * 24);
    P.vz += 0.2 * w * cos(s * 24);
    const m = during(s, 1.48, 1.84);
    P.sy += 0.32 * m * sin(s * 34);
    P.sz += 0.18 * m * cos(s * 34);
    P.by += 0.04 * m * sin(s * 34);
    const g = ease((s - 1.86) / 0.2) * (1 - ease((s - 3.04) / 0.2));
    if (g > 0) {
      const a = 11.5 * (s - 1.86) + 1.2 * (s - 1.86) ** 2,
        R = 1.1 + 1.5 * clamp01((s - 1.86) / 0.8);
      P.sx = mix(P.sx, 3.1, g);
      P.sy = mix(P.sy, 2.3 + R * cos(a), g);
      P.sz = mix(P.sz, 0.3 + R * sin(a), g);
      P.by += 0.07 * g * cos(a);
      P.bz += 0.07 * g * sin(a);
      P.crz -= 0.05 * g * cos(a);
    }
  },
  recoverbare(P, s) {
    const w = during(s, 0.98, 2.05, 0.12),
      a = s * 27;
    P.sy += 0.75 * w * sin(a);
    P.sx += 0.35 * w * cos(a);
    P.gp += 0.5 * w * sin(a - 0.8);
    P.hz += 0.12 * w * sin(s * 13.5);
    P.vy += 0.3 * w * sin(s * 27 + 2);
    for (const i of [0, 1]) P['y' + i] += 0.45 * w * max(0, sin(s * 13.5 + i * PI));
    P.brz += 0.07 * w * sin(s * 13.5);
    P.by += 0.08 * w * abs(sin(s * 13.5)); // from one foot to the other
    const c = during(s, 2.14, 3.8);
    P.sy += 0.05 * c * sin(s * 31);
    P.gp += 0.1 * c * sin(s * 31);
    const l = during(s, 4.5, 5.3);
    P.sy += 0.06 * l * sin(s * 29);
    P.crz += 0.02 * l * sin(s * 29);
    P.hz += 0.1 * l * sin(s * 8);
    if (s > 4.1) P.by += 0.18 * hit(s, 4.1, 0.1) * abs(sin((s - 4.1) * 20));
  },
  windshotbare(P, s) {
    const w = during(s, 1.18, 1.5);
    P.vy += 0.12 * w * sin(s * 30);
    const q = during(s, 1.5, 1.72);
    P.hx += 0.05 * q * sin(s * 26);
  },
  recovershotbare(P, s) {
    const w = during(s, 0.02, 1.0, 0.1),
      a = s * 14;
    P.y0 += 0.3 * w * max(0, sin(a));
    P.y1 += 0.3 * w * max(0, -sin(a));
    P.hz += 0.1 * during(s, 0.3, 0.95) * sin(s * 9);
    P.look = 0.7 * during(s, 0.3, 0.9) * sin(s * 9);
  },
  laughbare(P, s) {
    const w = during(s, 0, 1.52);
    P.by += 0.05 * w * abs(sin(s * 17));
    P.sy += 0.3 * w * sin(s * 17);
    P.hz += 0.05 * w * sin(s * 8);
    const k = during(s, 1.8, 2.5);
    P.by += 0.07 * k * abs(sin(s * 15));
    P.sy += 0.5 * k * abs(sin(s * 15));
    P.hx += 0.05 * k * sin(s * 30);
  },
  fidgetbare(P, s) {
    const rub = during(s, 0.98, 2.04, 0.12);
    P.ux += 0.22 * rub * sin(s * 19);
    P.uy += 0.2 * rub * cos(s * 19);
    P.hz += 0.05 * rub * sin(s * 9.5);
    const w = during(s, 3.1, 4.0, 0.15);
    P.vy += 0.2 * w * sin(s * 12);
    P.vx += 0.15 * w * cos(s * 12);
    const f = during(s, 6.2, 7.2);
    P.sy += 0.05 * f * sin(s * 30);
  },
};
