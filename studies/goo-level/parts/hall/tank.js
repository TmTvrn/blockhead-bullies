// A tank: glass with glowing slime, violet feet and cap, bands.
import { KIND } from './kit.js';
import { VIOLET, PLUM, LILAC, SLIME } from './colors.js';
import { matrix, bolt } from './places.js';

const { sin, cos, PI, max } = Math;

// h: how high the glass is, fill 0..1: how much of it the slime takes.
export function tank(hall, m, x, y, z, r, h, fill, bands) {
  m.at(matrix(x, y, z));
  const n = r > 6 ? 40 : 24;
  const b = r * 0.14;
  const feet = r > 6 ? 8 : 4;
  m.ink(VIOLET).drum(
    [
      [r * 0.86, -r * 0.9],
      [r * 1.16, -r * 0.4],
      [r * 1.16, 0],
      [r * 1.04, b],
      [r * 1.04, b * 2],
    ],
    n,
  );
  m.ink(SLIME, KIND.slime, 0.8).drum(
    [
      [r, 0],
      [r, h * fill],
    ],
    n,
  );
  m.ink('#d8ff62', KIND.lamp, 0.62).drum(
    [
      [r * 1.004, h * fill - 0.16],
      [r * 1.004, h * fill + 0.1],
    ],
    n,
  );
  m.ink('#5b6a96', 0, 0.28).drum(
    [
      [r, h * fill],
      [r, h],
    ],
    n,
  );
  m.ink(LILAC);
  for (let i = 1; i < bands; i++) {
    const at = (h * i) / bands;
    m.drum(
      [
        [r, at - 0.35],
        [r * 1.05, at - 0.2],
        [r * 1.05, at + 0.2],
        [r, at + 0.35],
      ],
      n,
    );
  }
  m.ink(PLUM);
  for (let i = 0; i < feet; i++) {
    const a = (i / feet) * 2 * PI + 0.3;
    m.at(matrix(x + sin(a) * r * 1.03, y + h / 2, z + cos(a) * r * 1.03, a)).box(0, 0, 0, r * 0.09, h, r * 0.09);
  }
  m.at(matrix(x, y, z));
  m.ink(VIOLET).drum(
    [
      [r, h - b],
      [r * 1.12, h],
      [r * 1.12, h + b],
      [r * 0.98, h + b * 1.6],
      [r * 0.8, h + r * 0.34],
      [r * 0.45, h + r * 0.52],
      [r * 0.24, h + r * 0.56],
      [r * 0.24, h + r * 0.8],
      [r * 0.34, h + r * 0.82],
      [r * 0.34, h + r * 0.92],
      [0, h + r * 0.95],
    ],
    n,
  );
  m.ink(LILAC, 0, 0.1);
  bolt(m, r * 1.12, r > 6 ? 18 : 10, h + b, r * 0.07);
  hall.halo(x, y + h * fill * 0.55, z, max(r * 1.9, h * 0.5), '#7fd010', 0.13);
  hall.lamp(x, y + 2, z, r * 3.2 + 6, '#a4ff20', 0.55);
}
