// What a track cannot say: shaking, rubbing, tapping, all by the second. s = second of the clip, t = time, bare = the glove is off.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { WAY } from './clips-end.js';
import { PEG } from './model.js';
import { GRASP } from './numbers.js';
import { EASE, bump, during, hit } from './pose.js';
import { BURST, GLOVE, LATCH, OVER, THUMP } from './times.js';
const { abs, cos, exp, max, min, sin } = Math;
// The slap hurts: he shakes the bare hand while he is already flying.
function sting(P, k, s) {
  P.sy += 0.55 * k * sin(s * 44);
  P.sx += 0.3 * k * cos(s * 44);
  P.gp += 0.6 * k * sin(s * 44 - 0.8);
  P.gc *= 1 - k;
}
export const SHAKES = {
  wind(P, s) {
    if (s > 2.6) {
      const g = min(1, (s - 2.6) / 0.42) * (1 - ease((s - 3.1) / 0.18)),
        a = (s - 2.6) * 13;
      P.sx += g * (0.5 + 0.3 * sin(a));
      P.sz += g * (0.5 + 1.0 * g) * sin(a);
      P.sy += g * (0.5 + 1.1 * g) * cos(a);
      P.brz += 0.09 * g * sin(s * 9);
      P.x1 += 0.2 * g * sin(s * 13);
      P.wx += 0.35 * g * sin(s * 9 - 0.8);
    }
  },
  strikeshot(P, s, t, bare) {
    if (bare) sting(P, ease((s - 0.1) / 0.08), s);
  },
  recovershot(P, s, t, bare) {
    if (bare) sting(P, 1 - ease((s - 0.3) / 0.35), s + 0.42);
  },
  recover(P, s) {
    if (s > 0) {
      const r = hit(s, 0, 0.12);
      P.by += 0.25 * r * abs(sin(s * 24));
    }
    if (s > 3.2 && s < 4.62) {
      const w = during(s, 3.2, 4.62),
        a = w * P.shake,
        b = w * min(1, P.shake * 2);
      P.bx += 0.03 * sin(s * 40) * a;
      P.crz += 0.05 * sin(s * 33) * a;
      P.sy += 0.5 * sin(s * 19) * b;
      P.sx += 0.4 * cos(s * 19) * b;
    }
    if (s > THUMP) {
      const u = s - THUMP;
      P.wy += 0.5 * abs(sin(u * 13)) * exp(-u * 9) * (u < 0.5);
      const j = hit(s, THUMP, 0.13);
      P.by += 0.3 * j * abs(sin(u * 15));
      P.y0 += 0.55 * j * abs(sin(u * 17));
      P.y1 += 0.4 * j * abs(sin(u * 14));
      P.hx += 0.3 * j * sin(u * 22);
      P.sy += 0.8 * j * abs(sin(u * 16));
    }
    if (s > OVER) P.by -= 0.12 * hit(s, OVER, 0.08);
    if (s > 5.3 && s < 5.95) {
      const w = during(s, 5.3, 5.95, 0.12);
      P.hz += 0.22 * w * sin(s * 7);
      P.look = 0.7 * w * sin(s * 7);
    }
    const round = bump(s, 6.3, 6.42, 6.44, 6.58);
    P.sx += 0.9 * round;
    P.sz += 0.9 * round;
  },
  windshot(P, s) {
    const low = bump(s, 1.81, 1.875, 1.88, 1.905);
    P.sy -= 1.6 * low;
    P.sz += 2.8 * low;
  },
  fidget(P, s) {
    const rub = during(s, 0.96, 2.04, 0.12) + during(s, 2.9, 3.26, 0.12);
    if (rub > 0) {
      P.qx += 0.42 * rub * sin(s * 19);
      P.qz += 0.3 * rub * cos(s * 19);
      P.crz += 0.025 * rub * sin(s * 19);
      P.hz += 0.05 * rub * sin(s * 9.5);
    }
    const g = bump(s, 7.22, 7.36, 8.0, 8.12);
    if (g > 0) {
      P.oy += 0.16 * g * sin(s * 37);
      P.oz += 0.1 * g * cos(s * 29);
      P.wx += 0.14 * g * sin(s * 26);
      P.crz += 0.05 * g * sin(s * 26);
      P.by += 0.07 * g * abs(sin(s * 18));
      for (let i = 0; i < 4; i++) P['c' + i] = mix(P['c' + i], 0.45 + 0.35 * sin(s * 23 + i * 1.3), g);
    }
    const away = bump(s, 3.2, 3.32, 3.38, 3.56);
    P.sx += 1.2 * away;
    P.sz += 1.6 * away;
    P.sy += 0.18 * during(s, 8.6, 9.4) * abs(sin(s * 12));
  },
  laugh(P, s) {
    if (s < 1.52) {
      const w = during(s, 0, 1.52);
      P.by += 0.05 * w * abs(sin(s * 17));
      P.sy += 0.3 * w * sin(s * 17);
      P.hz += 0.05 * w * sin(s * 8);
    }
    P.sz += 0.22 * during(s, 2.25, 2.8) * abs(sin(s * 15));
    if (s > 1.95) P.crx += 0.05 * sin(s * 26) * hit(s, 1.95, 0.5);
  },
  stun(P, s) {
    if (s > 0.3 && s < 2.15) {
      const w = bump(s, 0.3, 0.6, 1.8, 2.15),
        a = s * 5.2;
      const m = s * 4.1;
      P.hz += 0.24 * w * sin(m + 0.9);
      P.hx += 0.14 * w * cos(a);
      P.bx += 0.55 * w * sin(m);
      P.bz += 0.4 * w * cos(m);
      P.brz -= 0.2 * w * sin(m);
      P.brx += 0.12 * w * cos(m);
      P.crz -= 0.1 * w * sin(m - 0.5);
      P.by += w * (0.07 + 0.09 * sin(a));
      P.look = sin(a) * w;
      P.up = cos(a) * w; // He tries to catch one of the stars.
      const g = s * 2.6;
      P.sx = mix(P.sx, 2.2 + 0.4 * sin(g), w);
      P.sy = mix(P.sy, 3.9 + 0.25 * sin(s * 9), w);
      P.sz = mix(P.sz, 0.9 + 0.5 * cos(g), w);
      P.gc = mix(P.gc, clamp01(0.5 + 2.2 * sin(s * 9)), w);
      P.gp = mix(P.gp, 0, w);
    }
  },
  disarmed(P, s) {
    if (s > LATCH) {
      const u = s - LATCH,
        T1 = 0.42;
      P.dy =
        u < T1 ? 0.35 * (1 - (u / T1) ** 2) + 0.5 * (1 - u / T1) : 0.35 * abs(sin((u - T1) * 9)) * exp(-(u - T1) * 5);
      P.dc = 0.5 * exp(-u * 2.2) * sin(u * 7);
      const o = clamp01((s - 0.7) / 0.5);
      P.off = o;
    }
    if (s > 0.35 && s < 0.9) {
      const w = during(s, 0.35, 0.9, 0.12);
      P.sx += 0.6 * w * sin(s * 26);
      P.sy += 0.6 * w * cos(s * 26);
      P.brz += 0.04 * w * sin(s * 30);
    }
    if (s > 2.44 && s < 2.95) {
      const w = during(s, 2.44, 2.95);
      P.vy += 0.5 * w * sin(s * 22);
      P.vz += 0.2 * w * cos(s * 22);
    }
    if (s > 3.05 && s < 4) {
      const w = during(s, 3.05, 4);
      P.by += 0.1 * w * abs(sin(s * 12));
      P.brz += 0.04 * w * sin(s * 12);
    }
    if (s > GLOVE) {
      const u = s - GLOVE;
      P.lx = 2.9 + 1.5 * (1 - exp(-u * 2.2));
      P.lz = 1.8 - 0.4 * (1 - exp(-u * 2.2));
      P.ly = max(0, 3.2 + 3.4 * u - 13 * u * u);
      if (u > 0.65) P.ly = 0.7 * abs(sin((u - 0.65) * 7)) * exp(-(u - 0.65) * 4);
      const k = 1 - exp(-u * 3);
      P.la = 1.6 + 4.5 * (1 - k);
      P.lb = 2.2;
      P.lc = 3.2 * (1 - k);
    }
    if (s > 4.6 && s < 5.5) P.dg = mix(P.dg, 0.35 + 0.35 * sin(s * 16), during(s, 4.6, 5.5));
  },
  surrender(P, s, t) {
    P.off = 1;
    const a = P.shake;
    P.hx += 0.02 * a * sin(t * 47);
    P.crz += 0.03 * a * sin(t * 41);
    P.px += 0.05 * a * sin(t * 53);
    P.shake = 0;
    P.by += 0.02 * sin(t * 4);
  },
  helps(P, s) {
    // The step goes round his left side, always on the outside, till it is behind his barrel, and the next one comes the same way. The hand has hold of it all the time.
    const u = ease((s - 2.72) / 0.66) - ease((s - 3.52) / 0.72);
    if (u <= 0) return;
    let i = 0;
    while (i < WAY.length - 2 && u > WAY[i + 1][0]) i++;
    const [a, A] = [WAY[i], WAY[i + 1]],
      [b, B] = [WAY[max(0, i - 1)], WAY[min(WAY.length - 1, i + 2)]],
      k = clamp01((u - a[0]) / (A[0] - a[0])),
      at = (n) => {
        const m0 = (A[n] - b[n]) / 2,
          m1 = (B[n] - a[n]) / 2,
          k2 = k * k,
          k3 = k2 * k;
        return a[n] * (2 * k3 - 3 * k2 + 1) + A[n] * (3 * k2 - 2 * k3) + m0 * (k3 - 2 * k2 + k) + m1 * (k3 - k2);
      };
    P.ux = at(1);
    P.uy = at(2);
    P.uz = at(3);
    P.ja = at(4);
    const c = cos(P.ja),
      d = sin(P.ja);
    P.jx = P.ux - (GRASP[0] * c + GRASP[2] * d) - PEG[0];
    P.jz = P.uz - (GRASP[2] * c - GRASP[0] * d) - PEG[2];
    P.jy = max(0, P.uy - GRASP[1]);
  },
  die(P, s) {
    P.br = s > BURST ? s - BURST : -1;
    P.off = 1;
    if (s > 2.3) P.th = EASE.back(clamp01((s - 2.3) / 0.25));
  },
};
SHAKES.windthin = SHAKES.wind;
