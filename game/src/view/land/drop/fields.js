// The quilt itself: plain cloth, and on it the printed fields.
import { PRINT } from '../print.js';
import { cut, inset, middle, paint, rounded, shade, without } from '../shape.js';

const { ceil, hypot, sin, cos, floor, min, max, PI } = Math;
const GRID = 30;
const CELL = 40;
// How far the plain cloth runs on.
const FAR = 1100;
// So far to the side the haze has eaten every print and every rim.
export const PLAIN = 165;

export function layCloth({ box: [bx, ex, bz, ez], books, lie, inkAt, bend, ground, punch }) {
  for (let z = bz; z < ez; z += GRID) for (let x = bx; x < ex; x += GRID) {
    const k = paint(inkAt(x + GRID / 2, z + GRID / 2).base);
    const n = bend(x + GRID / 2, z + GRID / 2) > 0.02 ? 3 : 1;
    const s = GRID / n;
    for (let i = 0; i < n * n; i++) {
      const [u, w] = [x + (i % n) * s, z + floor(i / n) * s];
      for (const p of punch([[u, w], [u + s, w], [u + s, w + s], [u, w + s]])) books.at(x, z, true).flat(p, ground(0, 1.6), k);
    }
  }
  // Around it, plain cloth all the way to the horizon.
  for (const p of without([[bx - FAR, bz - FAR], [ex + FAR, bz - FAR], [ex + FAR, ez + FAR], [bx - FAR, ez + FAR]], [[bx, bz], [ex, bz], [ex, ez], [bx, ez]])) {
    books.at(1e5, 1e5, true).flat(p, (x, z) => lie(min(ex, max(bx, x)), min(ez, max(bz, z))) - 0.4, paint(inkAt(...middle(p)).base));
  }
}

// Soft cells round scattered seeds, in districts.
export function layFields({ box: [bx, ex, bz, ez], books, look, inkAt, bend, ground, punch, roll, seed }) {
  const seeds = [];
  const nx = ceil((ex - bx) / CELL);
  const nz = ceil((ez - bz) / CELL);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    seeds.push([bx + (i + 0.5 + (j % 2 ? 0.25 : -0.25) + (roll() - 0.5) * 0.55) * CELL, bz + (j + 0.5 + (roll() - 0.5) * 0.55) * CELL]);
  }
  const prints = [PRINT.fields, PRINT.orchard, PRINT.ponds, PRINT.scales];
  seeds.forEach((s, n) => {
    const [a, b, c, d] = [roll(), roll(), roll(), roll()];
    let p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [s[0] + u * CELL * 1.2, s[1] + v * CELL * 1.2]);
    for (let j = max(0, n - nx * 3); j < min(seeds.length, n + nx * 3); j++) {
      const dx = seeds[j][0] - s[0];
      const dz = seeds[j][1] - s[1];
      const l = hypot(dx, dz);
      if (j === n || l > CELL * 2.6) continue;
      p = cut(p, dx / l, dz / l, (dx * (s[0] + dx / 2) + dz * (s[1] + dz / 2)) / l);
      if (p.length < 3) return;
    }
    p = inset(p, 1.4);
    if (p.length < 3) return;
    p = rounded(rounded(p));
    // A ragged border, so one act's ink runs into the next.
    const ink = inkAt(s[0] + (a - 0.5) * 50, s[1] + (b - 0.5) * 50);
    const mood = sin(s[0] * 0.0165 + seed) * cos(s[1] * 0.0135 + seed * 2) + (c - 0.5) * 0.5;
    const set = mood > 0.7 ? ink.warm : mood < -0.6 ? ink.light : ink.field;
    const k = paint(set[floor(d * set.length)]);
    const print = ink.cloud ? PRINT.fans : prints[floor(a * 97) % 4];
    const lay = { turn: ink.cloud ? 0 : b * PI, x: s[0], z: s[1] };
    const flat = look(...s).d > PLAIN && !bend(...s);
    for (const q of punch(p)) if (flat) books.at(...s).flat(q, ground(0.55, 0.8), shade(k, 0.9));
    else books.at(...s).tiled(q, ground(0.55, 0.8), k, print, ink.cloud ? 24 : 18, lay);
  });
}
