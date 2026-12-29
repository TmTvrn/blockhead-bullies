// What the rollers of the hall are made of: the drums of steel and of sponge, their cheeks, the slime at the nip.
// All of them are instanced: `share` hands out one place in the pool of a part.

import { lampAt } from '../../view/shapes/fittings.js';
import { TAU, share } from '../../view/shapes/instanced.js';
import { barrel } from '../../view/shapes/shade.js';

const { PI, sin, cos, abs, max, hypot } = Math;

export const R = 0.88;

export const HUB = 0.57;

// ---- shapes. A drum lies along z, two metres from hub to hub per unit of `len`.
export const LEN = 4.7;
const SHADOW = barrel(R + 0.02, LEN / 2 + 0.12);

const drumParts = (K) => {
  const board = new K.Board();
  const up = K.at(0, 0, 0, PI / 2, 0, 0);
  const h = LEN / 2;
  const out = [];
  board.turned(
    [
      [0, -h],
      [R - 0.1, -h, 0.5],
      [R - 0.05, -h + 0.04, 1],
      [R - 0.05, h - 0.04, 1],
      [R - 0.1, h, 0.5],
      [0, h],
    ],
    44,
    { at: up },
  );
  out.push({ ...board.take('steel', 'drum'), kind: 'brushed' });
  // Ten bars of rubber: they grip, and they show that it turns.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    board.box(0, R - 0.035, 0, 0.17, 0.09, LEN - 0.5, { bevel: 0.03, at: K.at(0, 0, 0, 0, 0, a) });
  }
  out.push(board.take('black', 'bars'));
  for (const s of [-1, 1]) {
    board.turned(
      [
        [0, h - 0.02],
        [R + 0.03, h - 0.02, 0.8],
        [R + 0.06, h + 0.02, 1],
        [R + 0.06, h + 0.09, 1],
        [R + 0.02, h + 0.13, 0.7],
        [0.62, h + 0.13],
        [0.58, h + 0.08, 0.4],
        [0.4, h + 0.08, 0.3],
        [0.36, h + 0.15, 1],
        [0.32, h + 0.18, 0.8],
        [0, h + 0.18],
      ],
      22,
      { at: K.at(0, 0, 0, (s * PI) / 2, 0, 0) },
    );
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      board.turned(
        [
          [0, 0],
          [0.07, 0],
          [0.07, 0.04, 1],
          [0.05, 0.07, 0.6],
          [0, 0.07],
        ],
        6,
        { at: K.at(sin(a) * 0.49, cos(a) * 0.49, s * (h + 0.08), (s * PI) / 2, 0, 0) },
      );
    }
  out.push(board.take('violet', 'caps'));
  return out;
};

// A sponge roller to climb: soft, orange, dented all over. Steel ones bite, sponge ones do not.
const spongeRoll = (K) => {
  const h = LEN / 2;
  const violetBoard = new K.Board();
  const out = [
    K.skin(
      'foam',
      'roll',
      (u, v) => {
        const a = u * TAU;
        const z = (v - 0.5) * (LEN - 0.1);
        const e = Math.min(1, (h - 0.05 - abs(z)) / 0.16);
        const n = K.noise(cos(a) * 2.2 + 5, sin(a) * 2.2 + 5, z * 1.7);
        const pit = K.noise(cos(a) * 3.4 + 9, sin(a) * 3.4 + 2, z * 2.6 + 4);
        const r =
          (R + 0.03) * (0.86 + 0.14 * Math.sqrt(max(0, 1 - (1 - e) ** 2))) +
          0.05 * (n - 0.5) -
          (0.12 * max(0, pit - 0.66)) / 0.34;
        return [cos(a) * r, sin(a) * r, z];
      },
      40,
      24,
      true,
    ),
  ];
  for (const s of [-1, 1])
    violetBoard.turned(
      [
        [0, h - 0.08],
        [R - 0.06, h - 0.08, 0.8],
        [R - 0.02, h - 0.03, 1],
        [R - 0.02, h + 0.06, 1],
        [R - 0.08, h + 0.1, 0.7],
        [0.4, h + 0.1],
        [0.36, h + 0.16, 1],
        [0, h + 0.18],
      ],
      36,
      { at: K.at(0, 0, 0, (s * PI) / 2, 0, 0) },
    );
  out.push(violetBoard.take('violet'));
  return out;
};

// Goo that is squeezed out at the nip, across the whole belt. It says: here it goes in.
const beadParts = (K) => [
  K.soft(
    'slime',
    'bead',
    (x, y, z) => {
      const e = abs(z) - 2.05;
      const r = 0.14 + 0.07 * K.noise(z * 2.3 + 5, 1, 2) + 0.03 * sin(z * 7);
      return (hypot(x * (1 + 0.3 * sin(z * 3)), y * 1.15, max(0, e)) - r) * 0.8;
    },
    [
      [-0.32, -0.26, -2.35],
      [0.32, 0.26, 2.35],
    ],
    0.1,
  ),
];

export const drum = (ctx, id) => share(ctx, id, 'drum', drumParts, 9, { shadow: SHADOW });

export const roll = (ctx, id) => share(ctx, id, 'roll', spongeRoll, 4, { shadow: SHADOW });

export const bead = (ctx, id) => share(ctx, id, 'bead', beadParts, 7, { shadow: false });

// ---- the frame of a roller: a stout cheek on each side, bearing, gears, lamp
export function cheeks(ctx, id, x, y, z, half, { high: tall = 1.75, deep = 1.5, lamps = true } = {}) {
  const K = ctx.shape;
  const board = new K.Board();
  const out = [];
  const low = (s) => (id === 'p3' && s < 0 ? 1.2 : tall); // in part 3 one looks from the north: that side is low
  for (const s of [-1, 1]) {
    const high = low(s);
    const e = z + s * (half + 0.36);
    const arc = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * PI;
      arc.push([0.46 * cos(a), high - 0.46 + 0.46 * sin(a)]);
    }
    board.plate(
      [
        [-0.98, -deep],
        [0.98, -deep],
        [0.98, -deep + 0.42],
        [0.62, -0.35],
        [0.56, 0.6],
        ...arc,
        [-0.56, 0.6],
        [-0.62, -0.35],
        [-0.98, -deep + 0.42],
      ],
      -0.17,
      0.17,
      { bevel: 0.05, at: K.at(x, y, e) },
    );
    board.box(x, y - deep + 0.2, e + s * 0.24, 1.7, 0.3, 0.26, { bevel: 0.05 });
    board.box(x, y - 0.62, e + s * 0.22, 0.24, 0.9, 0.2, { bevel: 0.04 });
    ctx.still(id, [board.take('violet')]);
    board.turned(
      [
        [0, 0],
        [0.4, 0, 0.5],
        [0.4, 0.06, 1],
        [0.34, 0.1, 0.8],
        [0.24, 0.11],
        [0.22, 0.2, 1],
        [0, 0.2],
      ],
      32,
      { at: K.at(x, y + HUB, e + s * 0.16, (s * PI) / 2, 0, 0) },
    );
    for (const [q, u] of [
      [-0.72, -deep + 0.24],
      [0.72, -deep + 0.24],
      [0, high - 0.24],
    ])
      board.turned(
        [
          [0, 0],
          [0.085, 0],
          [0.085, 0.04, 1],
          [0.05, 0.08, 0.7],
          [0, 0.08],
        ],
        16,
        { at: K.at(x + q, y + u, e + s * (u < 0 ? 0.36 : 0.16), (s * PI) / 2, 0, 0) },
      );
    out.push(e);
  }
  ctx.still(id, [board.take('steel')]);
  return {
    lamps: lamps ? [-1, 1].map((s) => lampAt(ctx, id, x, y + low(s) + 0.08, z + s * (half + 0.36))) : [],
    e: out,
  };
}

export const calmOr = (ctx, time, f) => ctx.calm || sin(time * f * 2) > -0.1;
