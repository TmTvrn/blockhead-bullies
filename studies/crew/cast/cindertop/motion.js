// The physics of his dance, worked out once and looked up afterwards, so that a pose stays a pure function of time.
// By s (seconds since the release): x, z where the point stands; lx, lz how far his axis leans to that side; a = angle of the skirt; w = its speed.
//   0 .. LOOP     the spin throws him round one wide loop and he leans into it like a skater
//   .. TOPPLE     the skirt slows down: the slower it gets the wider and faster his axis goes round (precession)
//   .. STILL      the rim hits the floor. A cone on its side: it rolls round its own tip, and the skirt turns back by exactly what the circle asks for
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { RIM } from './model.js';
const { sin, cos, PI, exp, floor, min, hypot } = Math, TAU = 2 * PI, FINE = 240;
export const LOOP = 1.9, TOPPLE = 3.55, STILL = 5.5, FULL = 30, RADIUS = 1.75;
const BACK = 1 - hypot(RIM, 2.0) / RIM; // turns of the skirt against the body for each turn round the circle
const keys = ['x', 'z', 'lx', 'lz', 'a', 'w', 'f', 'th'];
export const dance = (() => {
  const n = Math.round(STILL * FINE), make = (k) => {
    const o = Object.fromEntries(keys.map((q) => [q, new Float32Array(n + 1)])); let a = 0, f = 0;
    const F = new Float32Array(n + 1), rate = (s) => 3.2 + 3.4 * ease((s - 1.4) / (TOPPLE - 1.4)), D = STILL - TOPPLE; // where his axis points: it ends on his back, face to the sky
    for (let i = n; i >= 0; i--) { const s = i / FINE; F[i] = s >= TOPPLE ? PI - TAU * (1 - (s - TOPPLE) / D) ** 2 : F[i + 1] - rate(s) / FINE; }
    for (let i = 0; i <= n; i++) {
      const s = i / FINE, q = clamp01(s / LOOP), way = TAU * (0.35 * q + 0.65 * q * q * (3 - 2 * q)), on = ease(s / 0.3) * (1 - ease((s - LOOP + 0.45) / 0.45)), wide = 0.05 * ease(s / 0.4) + 0.4 * clamp01((s - 1.6) / (TOPPLE - 1.6)) ** 2.2 + 0.7 * ease((s - TOPPLE + 0.1) / 0.16);
      const w = s < TOPPLE ? k * FULL * ease(s / 0.24) * (s > 1.35 ? exp(-(s - 1.35) / 0.95) : 1) : BACK * ((F[min(n, i + 1)] - F[i]) * FINE); a += w / FINE; f = F[i];
      const row = { x: RADIUS * sin(way), z: RADIUS * (1 - cos(way)), lx: -0.24 * on * sin(way) + wide * sin(f), lz: 0.24 * on * cos(way) + wide * cos(f), a, w, f, th: wide }; for (const q of keys) o[q][i] = row[q];
    } return o;
  };
  const end = (o) => o.a[n], one = end(make(1)), two = end(make(1.02)), want = TAU * Math.round(one / TAU); return make(1 + (0.02 * (want - one)) / (two - one)); // comes to rest with the buckle on top
})();
export const look = (s, o = {}) => { const x = clamp01(s / STILL) * (dance.x.length - 1), i = min(dance.x.length - 2, floor(x)), k = x - i; for (const q of keys) o[q] = dance[q][i] + (dance[q][i + 1] - dance[q][i]) * k; return o; };

// Disarmed: the skirt with two blades. It runs up, limps, and its heavy side drags his axis round with it.
export const LIMP = 2.35;
export const limp = (() => { const n = Math.round(LIMP * FINE), a = new Float32Array(n + 1); let v = 0; for (let i = 0; i <= n; i++) { a[i] = v; const s = i / FINE; v += (15 * ease(s / 0.5) * (1 - 0.35 * ease((s - 1.2) / 1.1))) / FINE; } return a; })();
export const limpAt = (s) => { const x = clamp01(s / LIMP) * (limp.length - 1), i = min(limp.length - 2, floor(x)); return limp[i] + (limp[i + 1] - limp[i]) * (x - i); };
