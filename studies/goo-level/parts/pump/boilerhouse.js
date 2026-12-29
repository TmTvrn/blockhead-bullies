// The pump room from outside: a big toy boiler house. Paneled walls, a round gutter with brackets, and on the roof three long glass vaults with slime simmering
// under them, two riveted tank domes at the back and the lab's amber lanterns on the corners. Nothing at the near edges is higher than y 58.7: part 6 looks over it.
import { panel } from '../../view/engine/surfaces.js';
import { brass, face, lathe } from '../../view/shapes/melted.js';
import { acidSign } from '../../view/shapes/rooms.js';
import { DOOR } from './places.js';

const { sin, cos, PI, round } = Math;
const id = 'pumpshell';

const arc = (r, h, n = 14) => Array.from({ length: n + 1 }, (_, i) => [r * cos((i / n) * PI), h * sin((i / n) * PI)]);

export function boilerHouse(ctx) {
  brass(ctx);
  walls(ctx);
  gutter(ctx);
  roofPlates(ctx);
  for (let i = 0; i < 3; i++) vault(ctx, i);
  domes(ctx);
  lanterns(ctx);
  front(ctx);
}

function walls(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  const side = K.at(78.6, 44, -143, 0, -PI / 2, 0);
  const wall = (m, w, h) => {
    const nx = round(w / 4.4);
    const a = w / nx;
    for (let i = 0; i < nx; i++)
      for (const [y0, y1] of [
        [0, 8.2],
        [8.2, h],
      ]) {
        b.box(-w / 2 + (i + 0.5) * a, (y0 + y1) / 2, 0, a - 0.07, y1 - y0 - 0.07, 0.3, { bevel: 0.08, at: m });
        b.box(-w / 2 + (i + 0.5) * a, (y0 + y1) / 2, 0.12, a - 1.1, y1 - y0 - 1.1, 0.3, { bevel: 0.12, at: m });
      }
  };
  wall(side, 27, 13.2);
  wall(K.at(93, 44, -126.2, 0, 0, 0), 20.6, 13.2);
  ctx.still(id, [b.take(panel(ctx))]);
}

// Two posts, a round gutter from each, held by brass brackets.
function gutter(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  for (const s of [-1, 1])
    b.turned(
      [
        [0, 0],
        [0.62, 0],
        [0.62, 13.3, 0.6],
        [0.78, 13.35, 1],
        [0.78, 13.7, 1],
        [0.5, 13.95, 0.8],
        [0, 14.05],
      ],
      28,
      { at: K.at(78.4, 44, -143 + s * 13.4) },
    );
  b.hose(
    [
      [78.0, 57.35, -155.6],
      [78.0, 57.35, -130.6],
    ],
    0.36,
    18,
    { steps: 4 },
  );
  b.hose(
    [
      [83.5, 57.35, -125.8],
      [105.4, 57.35, -125.8],
    ],
    0.36,
    18,
    { steps: 4 },
  );
  ctx.still(id, [b.take('violet')]);
  const ring = (m) =>
    b.turned(
      [
        [0.36, -0.13],
        [0.45, -0.1, 1],
        [0.45, 0.1, 1],
        [0.36, 0.13],
      ],
      20,
      { at: m },
    );
  for (let i = 0; i < 6; i++) ring(K.at(78.0, 57.35, -153.6 + i * 4.3, PI / 2, 0, 0));
  for (let i = 0; i < 7; i++) ring(K.at(84.4 + i * 3.4, 57.35, -125.8, 0, 0, PI / 2));
  ctx.still(id, [b.take('brass')]);
}

// Its corner over the thrower's basket stays open.
function roofPlates(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  b.box(92.3, 57.27, -143.7, 27, 0.4, 26.4, { bevel: 0.14 });
  b.box(94.6, 57.27, -128.4, 22.4, 0.4, 4.4, { bevel: 0.14 });
  for (let i = 0; i < 5; i++)
    for (const [z, d] of [
      [-155.2, 3.0],
      [-146.7, 3.3],
      [-138.1, 3.3],
      [-131.7, 1.8],
    ])
      b.box(81.65 + i * 5.32, 57.42, z, 5.24, 0.24, d, { bevel: 0.07 });
  for (let i = 0; i < 4; i++) b.box(86.2 + i * 5.5, 57.42, -128.4, 5.42, 0.24, 3.9, { bevel: 0.07 });
  ctx.still(id, [b.take(panel(ctx))]);
}

// Kerb, ends, glass, and the slime inside with fat bubbles, brass hoops.
function vault(ctx, i) {
  const K = ctx.shape;
  const b = new K.Board();
  const z = -151 + i * 8.6;
  const x0 = 84.6;
  const x1 = 100.4;
  const l = x1 - x0;
  b.box((x0 + x1) / 2, 57.6, z, l + 0.9, 0.44, 4.9, { bevel: 0.15 });
  ctx.still(id, [b.take('lilac')]);
  for (const x of [x0, x1])
    b.plate([[2.2, 0], ...arc(2.2, 1.5), [-2.2, 0]].slice(1, -1), -0.16, 0.16, {
      bevel: 0.05,
      at: K.at(x, 57.7, z, 0, PI / 2, 0),
    });
  ctx.still(id, [b.take('violet')]);
  ctx.still(id, [
    face(
      K.skin('clear', 'vault', (u, v) => [x0 + l * u, 57.72 + 1.42 * sin(v * PI), z + 2.1 * cos(v * PI)], 4, 14),
      7 * 5 + 2,
      [0, 1, 0],
    ),
    face(
      K.skin(
        'slime',
        'bed',
        (u, v) => [x0 + l * u, 57.84 + 0.16 * K.noise(u * 9, v * 2, i * 5), z + (v - 0.5) * 4],
        34,
        8,
      ),
      4 * 35 + 17,
      [0, 1, 0],
    ),
  ]);
  for (let j = 0; j < 7; j++) {
    const r = 0.32 + (0.42 * ((j * 7 + i * 3) % 5)) / 4;
    b.turned(
      Array.from({ length: 7 }, (_, q) => [r * cos(((q / 6) * PI) / 2), r * 0.85 * sin(((q / 6) * PI) / 2)]),
      16,
      { at: K.at(x0 + 1.3 + j * 2.2, 57.86, z + (((j * 3 + i) % 4) - 1.5) * 0.75) },
    );
  }
  ctx.still(id, [b.take('slime')]);
  for (let j = 1; j < 5; j++)
    b.hose(
      arc(2.14, 1.46, 10).map(([a, c]) => [x0 + (l * j) / 5, 57.72 + c, z + a]),
      0.085,
      8,
      { steps: 12 },
    );
  ctx.still(id, [b.take('brass')]);
}

function domes(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  for (const [x, z, r] of [
    [103.2, -147, 1.5],
    [103.2, -138.4, 1.5],
  ]) {
    b.turned(
      [
        [r + 0.25, 0],
        [r + 0.25, 0.3, 1],
        [r, 0.42, 0.6],
        [r, 1.1],
        [r * 0.92, 1.6],
        [r * 0.7, 2.05],
        [r * 0.36, 2.35],
        [0, 2.45],
      ],
      36,
      { at: K.at(x, 57.5, z) },
    );
    ctx.still(id, [b.take(panel(ctx))]);
    b.turned(
      [
        [r, 0.9],
        [r + 0.08, 0.93, 1],
        [r + 0.08, 1.1, 1],
        [r, 1.13],
      ],
      36,
      { at: K.at(x, 57.5, z) },
    );
    b.turned(
      [
        [0.4, 2.3],
        [0.4, 2.55, 1],
        [0.24, 2.66, 0.7],
        [0, 2.7],
      ],
      20,
      { at: K.at(x, 57.5, z) },
    );
    ctx.still(id, [b.take('brass')]);
  }
}

// A brass foot and collar, a dome of amber glass.
function lanterns(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  const spots = [
    [80.0, -153.4],
    [80.0, -133.4],
    [86.6, -127.6],
    [98.6, -127.6],
  ];
  for (const [x, z] of spots) {
    b.turned(
      [
        [0, 0],
        [0.42, 0],
        [0.42, 0.1, 1],
        [0.3, 0.17, 0.7],
        [0.3, 0.3],
        [0.36, 0.34, 1],
        [0.36, 0.42, 1],
        [0.28, 0.44],
      ],
      28,
      { at: K.at(x, 57.5, z) },
    );
    ctx.still(id, [b.take('brass')]);
    b.turned(
      [
        [0.29, 0.42],
        [0.31, 0.6],
        [0.27, 0.82],
        [0.16, 0.97],
        [0, 1.02],
      ],
      28,
      { at: K.at(x, 57.5, z) },
    );
    ctx.still(id, [b.take('amber')]);
  }
  for (const i of [1, 2]) ctx.light(id, '#ffb256', 14, [spots[i][0], 59, spots[i][1]], 9);
}

// The sign, two portholes, and a dark back for the round door.
function front(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  acidSign(ctx, id, K.at(93, 52, -125.68), 1.3);
  for (const x of [87.2, 98.8]) {
    const m = K.at(x, 52, -125.86, PI / 2, 0, 0);
    ctx.still(id, [
      lathe(
        K,
        'brass',
        [
          [1.15, 0],
          [1.55, 0, 0.6],
          [1.55, 0.2, 1],
          [1.38, 0.32, 1],
          [1.2, 0.24, 0.8],
          [1.15, 0.02],
        ],
        36,
        m,
      ),
      lathe(
        K,
        'amber',
        [
          [1.18, 0.04],
          [0, 0.04],
        ],
        28,
        m,
      ),
    ]);
    b.box(x, 52, -125.76, 0.12, 2.3, 0.1, { bevel: 0.03 });
    b.box(x, 52, -125.76, 2.3, 0.12, 0.1, { bevel: 0.03 });
    ctx.still(id, [b.take('brass')]);
  }
  const back = new K.Board();
  back.box(79.7, DOOR.y + 1.8, DOOR.z, 0.2, 3.9, 4, { bevel: 0.02 });
  ctx.still(id, [back.take('dark')]);
}
