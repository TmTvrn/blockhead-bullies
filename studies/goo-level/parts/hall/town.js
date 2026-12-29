// The machine town in the empty middle of the hall: great tanks, towers, pipes and bridges between them.
import { KIND } from './kit.js';
import { VIOLET, PLUM, LILAC, SLATE, BRASS, SLIME, AMBER } from './colors.js';
import { tank } from './tank.js';
import { matrix, bolt, rnd } from './places.js';

const { sin, cos, PI, hypot, floor, atan2 } = Math;

// The five great tanks and a sixth: x, y, z, radius, height, how full.
export const TANKS = [
  [64, 14, -42, 10, 44, 0.72],
  [40, 12, -56, 6, 30, 0.55],
  [88, 12, -56, 6.5, 40, 0.8],
  [44, 12, -28, 6.5, 26, 0.6],
  [90, 12, -26, 8, 28, 0.5],
  [104, 12, -8, 6, 34, 0.7],
];
// Towers: x, z, height, width.
const TOWERS = [
  [52, -20, 34, 8],
  [76, -22, 48, 9],
  [30, -44, 38, 7],
  [100, -42, 58, 9],
  [74, -62, 42, 7],
  [34, -20, 22, 7],
];

export function machineTown(hall) {
  const town = hall.mass('town');
  for (const t of TANKS) greatTank(hall, town, t);
  links(town);
  for (const t of TOWERS) tower(hall, town, t);
  bridges(town);
}

// On a foot, with a gallery round its belly and four lamps under it.
function greatTank(hall, town, [x, y, z, r, h, f]) {
  const out = r * 1.12;
  const high = y + h * 0.42;
  town.at();
  tank(hall, town, x, y, z, r, h, f, 4);
  town
    .at(matrix(x, 0, z))
    .ink(PLUM)
    .drum(
      [
        [r * 1.3, 0],
        [r * 1.3, 6],
        [r, 8],
        [r * 0.9, y - r * 0.6],
      ],
      24,
    );
  town.ink(SLATE).drum(
    [
      [out, high],
      [out + 2.4, high],
      [out + 2.4, high + 0.3],
      [out, high + 0.3],
    ],
    32,
  );
  town.ink(BRASS, 0, 0.05).drum(
    [
      [out + 2.3, high + 1.4],
      [out + 2.42, high + 1.4],
      [out + 2.42, high + 1.55],
      [out + 2.3, high + 1.55],
    ],
    32,
  );
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 2 * PI;
    town.box(sin(a) * (out + 2.35), high + 0.8, cos(a) * (out + 2.35), 0.12, 1.3, 0.12);
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + x;
    const X = sin(a) * (out + 1.6);
    const Z = cos(a) * (out + 1.6);
    town.ink(AMBER, KIND.lamp, 1.5).box(X, high - 0.5, Z, 0.6, 0.6, 0.6, 0.1);
    hall.halo(x + X, high - 0.6, z + Z, 2.8, '#ff9430', 0.6);
    hall.lamp(x + X, high - 2, z + Z, 12, '#ff9430', 1);
  }
}

function links(town) {
  link(
    town,
    [
      [64, 66, -42],
      [64, 74, -42],
      [40, 74, -42],
      [40, 46, -56],
    ],
    1.7,
  );
  link(
    town,
    [
      [88, 60, -56],
      [88, 70, -56],
      [70, 70, -46],
      [64, 64, -42],
    ],
    1.3,
    LILAC,
  );
  link(
    town,
    [
      [44, 30, -34],
      [44, 30, -50],
    ],
    1.5,
    SLIME,
    true,
  );
  link(
    town,
    [
      [54, 24, -42],
      [90, 24, -34],
    ],
    1.6,
    SLIME,
    true,
  );
  link(
    town,
    [
      [90, 46, -26],
      [90, 58, -26],
      [104, 58, -8],
      [104, 50, -8],
    ],
    1.3,
  );
  link(
    town,
    [
      [40, 8, -56],
      [40, 5, -28],
      [90, 5, -26],
    ],
    2.4,
    PLUM,
  );
}

// A pipe from one to the other, painted or of glass with slime in it.
function link(town, pts, r, c = VIOLET, glass) {
  town
    .at()
    .ink(c, glass ? KIND.slime : 0, glass ? 1 : 0)
    .tube(pts, r, 14);
}

function tower(hall, town, [x, z, h, w]) {
  const r = w * 0.62;
  town.at(matrix(x, 0, z));
  town.ink(SLATE).drum(
    [
      [r, 0],
      [r, h],
    ],
    28,
  );
  town.ink(VIOLET);
  for (let y = 6; y < h - 2; y += 8.4)
    town.drum(
      [
        [r, y - 0.6],
        [r + 0.5, y - 0.35],
        [r + 0.5, y + 0.35],
        [r, y + 0.6],
      ],
      28,
    );
  town.drum(
    [
      [r, h - 1],
      [r + 0.9, h - 0.6],
      [r + 0.9, h + 0.5],
      [r * 0.9, h + 1.2],
      [r * 0.5, h + 2.6],
      [r * 0.32, h + 2.8],
      [r * 0.32, h + 6],
      [r * 0.46, h + 6.3],
      [r * 0.46, h + 7.4],
      [0, h + 7.6],
    ],
    28,
  );
  town.ink(LILAC, 0, 0.1);
  bolt(town, r + 0.9, 14, h, 0.4);
  portholes(hall, town, x, z, h, r);
  hall.lamp(x, h * 0.5, z, 14, '#ff9a3c', 0.5);
}

// Warm round windows in some places of five rows.
function portholes(hall, town, x, z, h, r) {
  for (let f = 0; f < 5; f++) {
    const a = (f / 5) * 2 * PI + x;
    for (let j = 0; j < floor(h / 8.4) - 1; j++) {
      if (rnd(x + f * 7 + j * 3) < 0.5) continue;
      const y = 10.2 + j * 8.4;
      town.at(matrix(x + sin(a) * (r - 0.05), y, z + cos(a) * (r - 0.05), a));
      town
        .ink(LILAC)
        .at(town.m.clone().multiply(matrix(0, 0, 0, 0, PI / 2)))
        .drum(
          [
            [1.3, -0.3],
            [1.95, -0.3],
            [1.95, 0.45],
            [1.5, 0.6],
            [1.3, 0.3],
          ],
          24,
        );
      town.at(matrix(x + sin(a) * (r - 0.05), y, z + cos(a) * (r - 0.05), a));
      porthole(town, 1.4, rnd(x + j + f) * 5.6);
      hall.halo(x + sin(a) * (r + 1), y, z + cos(a) * (r + 1), 3.8, '#ff8a2a', 0.42);
    }
  }
}

function porthole(m, r, seed) {
  m.ink('#fff', KIND.window, seed);
  const o = m.v(0, 0, 0.1, 0, 0, 1, 0, 0.42);
  const n = 24;
  for (let j = 0; j <= n; j++) {
    const a = (j / n) * 2 * PI;
    m.v(sin(a) * r, cos(a) * r, 0.1, 0, 0, 1, sin(a) * 0.98, 0.42 + cos(a) * 0.4);
  }
  for (let j = 0; j < n; j++) m.I.push(o, o + 2 + j, o + 1 + j);
}

function bridges(town) {
  for (const [a, b] of [
    [
      [52, 34, -24],
      [44, 34, -30],
    ],
    [
      [60, 33.5, -20],
      [72, 33.5, -22],
    ],
    [
      [76, 47, -26],
      [100, 47, -40],
    ],
  ]) {
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const l = hypot(dx, dz);
    town.at(matrix((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2, atan2(dx, dz)));
    town.ink(SLATE).box(0, 0, 0, 2.6, 0.4, l + 4);
    town.ink(BRASS, 0, 0.05);
    for (const s of [-1, 1]) {
      town.box(s * 1.2, 1.3, 0, 0.13, 0.13, l + 4);
      for (let j = 0; j <= l; j += 3) town.box(s * 1.2, 0.7, j - l / 2, 0.12, 1.2, 0.12);
    }
  }
}
