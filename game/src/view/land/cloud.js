// Clouds are stage flats: a straight foot, a scalloped top, a ring in each lobe.
import { valley } from '../../core/palette.js';
import { chance, paint } from './shape.js';

const { abs, sin, cos, PI } = Math;

export function cutCloud(sheet, x, y, z, s, seed) {
  const roll = chance(seed);
  const pale = paint(valley.cloud);
  const deep = paint(valley.cloudDeep);
  const lobes = [];
  for (let u = -s; u < s;) {
    const r = s * (0.17 + 0.23 * roll()) * (1 - 0.45 * abs(u / s));
    lobes.push([u + r * 0.8, r]);
    u += r * 1.35;
  }
  const at = (a, b, d) => [x + a, y + b, z + d - b * 0.3];
  const half = (cx, r, d, k) => {
    for (let i = 0; i < 10; i++) {
      const [a, b] = [i, i + 1].map((n) => n * PI / 10);
      sheet.tri(at(cx, 0, d), at(cx + cos(a) * r, sin(a) * r, d), at(cx + cos(b) * r, sin(b) * r, d), k);
    }
  };
  lobes.forEach(([cx, r], i) => {
    const d = (i % 2) * s * 0.02;
    half(cx - s * 0.04, r * 1.12, d - s * 0.05, deep);
    half(cx, r, d, pale);
    half(cx, r * 0.68, d + 0.2, deep);
    half(cx, r * 0.5, d + 0.4, pale);
  });
  const pill = (a, b, top, h, d, k) => {
    const r = h / 2;
    sheet.quad(at(a, top, d), at(a, top - h, d), at(b, top - h, d), at(b, top, d), k);
    for (const [c, g] of [[a, -1], [b, 1]]) for (let i = 0; i < 6; i++) {
      const [p, q] = [i, i + 1].map((n) => (n / 6 - 0.5) * PI).map((w) => at(c + g * cos(w) * r, top - r + sin(w) * r, d));
      if (g > 0) sheet.tri(at(c, top - r, d), p, q, k);
      else sheet.tri(at(c, top - r, d), q, p, k);
    }
  };
  const a = lobes[0][0] - lobes[0][1];
  const b = lobes.at(-1)[0] + lobes.at(-1)[1];
  pill(a - s * 0.2, b + s * 0.1, 0.1, s * 0.1, 0.6, pale);
  pill(a + s * 0.1, b + s * 0.32, -s * 0.1, s * 0.08, 0.5, deep);
}
