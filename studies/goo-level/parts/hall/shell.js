// The shell of the hall, bay by bay: riveted plates, ribs, belts, catwalks, and in every bay windows, pipes, a waterfall or tanks.
import { KIND } from './kit.js';
import { VIOLET, PLUM, LILAC, WALL, SLATE, INK, BRASS, SLIME, AMBER } from './colors.js';
import { tank } from './tank.js';
import { matrix, onWall, flange, rnd, wall, BAY } from './places.js';

const { PI, floor, max, min, sqrt, abs } = Math;

// What each of ten bays in a row is for. A wheel is hung up by wheels.js.
const USE = [windows, pipes, windows, waterfall, windows, null, greatWindows, pipes, windows, wallTanks];

export function shellBays(hall) {
  for (let i = 0; i < 50; i++) {
    const s0 = i * BAY;
    const sm = s0 + BAY / 2;
    const m = hall.mass(`w${floor(((i + 0.5) * 8) / 50)}`).at();
    plates(m, i, s0);
    ribs(m, s0);
    belts(m, sm);
    catwalks(hall, m, i, sm);
    USE[i % 10]?.(hall, m, i, sm);
  }
}

// The shell leans in under the roof: height -> [in, y]
const lean = (y) => (y < 86 ? [0, y] : [26 * (1 - sqrt(max(0, 1 - ((y - 86) / 26) ** 2))), y]);

// Three belts of plates, the roof slope above.
function plates(m, i, s0) {
  m.ink(i % 2 ? WALL : '#735c9c', KIND.plates);
  for (const [y0, y1, ny] of [
    [0, 44, 8],
    [44, 86, 8],
    [86, 104, 4],
    [104, 111.9, 4],
  ])
    m.sheet(
      (u, v) => {
        const y = y0 + (y1 - y0) * v;
        const [in_, h] = lean(y);
        const [x, z] = wall(s0 + BAY * u, in_);
        return [x, h, z, s0 + BAY * u, y];
      },
      3,
      ny,
    );
}

// Between two bays, from the pit into the roof, with a lighter shoe and a collar at each catwalk.
function ribs(m, s0) {
  m.ink(PLUM);
  rib(m, s0, 0, 2.1, 1.05, 0, 86, 7);
  rib(m, s0, 0, 2.1, 1.05, 86, 111.9, 8);
  m.ink(VIOLET);
  rib(m, s0, 2.1, 0.5, 0.5, 0, 86, 7);
  rib(m, s0, 2.1, 0.5, 0.5, 86, 111.9, 8);
  m.at(onWall(s0));
  for (const y of [20, 45, 73, 88]) m.ink(y === 88 ? BRASS : LILAC).box(0, y, 1.5, 3.1, 1.5, 3.1, 0.2);
}

// One stretch of a rib: o in from the wall, d deep, w half its width.
function rib(m, s0, o, d, w, y0, y1, n) {
  for (const [a, b, c, e] of [
    [-w, w, d, d],
    [w, w, d, -0.2],
    [-w, -w, -0.2, d],
  ])
    m.sheet(
      (u, v) => {
        const y = y0 + (y1 - y0) * v;
        const [in_, h] = lean(y);
        const [x, z] = wall(s0 + a + (b - a) * u, in_ + o + c + (e - c) * u);
        return [x, h, z];
      },
      1,
      n,
    );
}

function belts(m, sm) {
  m.at(onWall(sm));
  m.ink(VIOLET).box(0, 30, 0.6, BAY, 1.4, 1.2, 0.25).box(0, 59.5, 0.6, BAY, 1.2, 1.1, 0.25);
  m.ink(BRASS).box(0, 86.5, 0.7, BAY, 0.9, 1.3, 0.2);
}

// At 46 and 74, with rail, posts, brackets and little lamps.
function catwalks(hall, m, i, sm) {
  for (const y of [46, 74]) {
    m.at(onWall(sm));
    m.ink(SLATE).box(0, y, 3.1, BAY + 0.2, 0.35, 3, 0.08);
    m.ink(BRASS, 0, 0.05)
      .box(0, y + 1.25, 4.5, BAY + 0.2, 0.13, 0.13)
      .box(0, y + 0.72, 4.5, BAY + 0.2, 0.09, 0.09);
    for (let j = -2; j <= 2; j++) m.box((j * BAY) / 5, y + 0.65, 4.5, 0.12, 1.3, 0.12);
    m.ink(PLUM);
    for (const j of [-1, 1]) m.box(j * 4, y - 1, 1.6, 0.4, 0.4, 3.4);
    if (i % 2 === (y === 46 ? 0 : 1)) {
      m.ink(AMBER, KIND.lamp, 1.5).box(0, y - 0.45, 4.2, 0.6, 0.5, 0.6, 0.1);
      const [x, z] = wall(sm, 4.2);
      hall.halo(x, y - 0.5, z, 2.6, '#ff9430', 0.7);
      hall.lamp(x, y - 1, z, 11, '#ff9430', 1.1);
    }
  }
}

function windows(hall, m, i, sm) {
  const k = rnd(i + 3);
  warmWindow(hall, m, sm, 50, 8.6, 6.8, 0.35, i * 7 + 40);
  if (k > 0.35) warmWindow(hall, m, sm, 33, 8, 7, 0.35, i * 11 + 9);
  if (k < 0.75) for (const x of [-3, 3]) warmWindow(hall, m, sm + x, 77.4, 4, 4.4, 0.35, i * 5 + x + 71);
  m.at(onWall(sm));
  m.ink(INK).box(0, 10, 0.5, 8, 14, 1, 0.2);
}

function greatWindows(hall, m, i, sm) {
  warmWindow(hall, m, sm, 49.5, 9.5, 20, 0.4, i * 13);
  warmWindow(hall, m, sm, 10, 8.6, 12, 0.4, i * 17);
}

// One arched window with frame and sill.
function warmWindow(hall, m, s, y, w, h, in_, seed) {
  const X = w / 2;
  m.at(onWall(s, y, in_));
  m.ink('#ffffff', KIND.window, (seed % 97) / 17);
  const arch = (u) => h - X * 0.75 * (1 - sqrt(1 - min(1, max(0, abs(u) - 0.45) / 0.55) ** 2));
  m.sheet(
    (u, v) => {
      const a = u * 2 - 1;
      return [a * X, v * arch(a), 0, a, (v * arch(a)) / h];
    },
    16,
    1,
  );
  m.ink(LILAC, 0, 0.05)
    .tube(
      [
        [-X - 0.2, 0, 0.1],
        [-X - 0.2, h + 0.2, 0.1],
        [X + 0.2, h + 0.2, 0.1],
        [X + 0.2, 0, 0.1],
      ],
      0.42,
      8,
      X * 1.0,
    )
    .box(0, -0.35, 0.5, w + 1.6, 0.6, 1.3, 0.12);
  const [x, z] = wall(s, 1.6);
  hall.halo(x, y + h * 0.45, z, h * 0.95, '#ff8a2a', 0.42);
  hall.lamp(x, y + h * 0.4, z, h * 2.1, '#ff9a3c', 1.5);
}

function pipes(hall, m, i, sm) {
  m.at(onWall(sm));
  for (const [x, r, c] of [
    [-4, 1.3, VIOLET],
    [-0.9, 0.9, LILAC],
    [1.7, 1.5, PLUM],
    [4.6, 0.75, BRASS],
  ]) {
    m.ink(c).tube(
      [
        [x, 0, 2.2 + r],
        [x, 40 + 9 * rnd(i + x), 1 + r],
        [x + 0.01, 84, 1 + r],
        [x, 97, 9 + r],
      ],
      r,
      12,
      5,
    );
    for (const y of [12, 38, 66, 80]) {
      const q = m.m;
      m.at(q.clone().multiply(matrix(x, y, y < 38 ? 2.2 + r - (y / 40) * 1.2 : 1 + r)));
      flange(m, r, 0, 0.9, c === VIOLET ? LILAC : VIOLET);
      m.at(q);
    }
  }
  m.ink(SLIME, KIND.slime, 0.9).tube(
    [
      [-2.5, 24, 1.6],
      [-2.5, 58, 1.6],
    ],
    0.55,
    10,
  );
}

function waterfall(hall, m, i, sm) {
  const k = rnd(i + 3);
  const y = 62 + 14 * k;
  m.at(onWall(sm, y).multiply(matrix(0, 0, 0, 0, PI / 2)));
  m.ink(VIOLET).drum(
    [
      [4, -1],
      [4, 5],
      [4.6, 5],
      [4.6, 6.4],
      [3.3, 6.4],
      [3.1, 3],
    ],
    28,
  );
  m.ink('#14210a', 0, 0.4).disc(3.2, 3.2, 24);
  m.at(onWall(sm));
  m.ink('#9cf01a', KIND.fall, 0.85).sheet(
    (u, v) => {
      const a = u * 2 - 1;
      const t = v;
      return [
        a * (2.9 - 0.7 * (1 - t) * (1 - a * a * 0.4)),
        y - 1.4 + (t > 0.93 ? (1.0 * (t - 0.93)) / 0.07 : 0) - ((0.93 - min(t, 0.93)) / 0.93) * (y - 2),
        6.6 + 1.6 * sqrt(1 - min(1, t)) + 0.9 * (1 - a * a),
        u,
        v * y,
      ];
    },
    10,
    14,
  );
  const [x, z] = wall(sm, 9);
  hall.halo(x, y - 6, z, 13, '#8fe010', 0.28);
  hall.halo(x, 5, z, 16, '#a8ff20', 0.35);
  hall.lamp(x, y - 8, z, 24, '#a4ff20', 0.9);
  hall.lamp(x, y - 34, z, 24, '#a4ff20', 0.8);
}

function wallTanks(hall, m, i, sm) {
  for (const [x, r, h] of [
    [-3.6, 2.7, 13],
    [3.4, 2.4, 17],
  ]) {
    const [a, b] = wall(sm + x, 6.4);
    m.at();
    tank(hall, m, a, 50, b, r, h, 0.45 + 0.4 * rnd(i + x), 3);
    m.at(matrix(a, 0, b))
      .ink(PLUM)
      .drum(
        [
          [1.6, 0],
          [1.2, 44],
          [r, 48],
        ],
        12,
      );
    m.at(onWall(sm))
      .ink(VIOLET)
      .tube(
        [
          [x, 50 + h + 1.2, 6.4],
          [x, 50 + h + 5, 6.4],
          [x, 50 + h + 5, 0],
        ],
        0.7,
        10,
      );
  }
}
