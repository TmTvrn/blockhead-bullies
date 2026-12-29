// The sluice: a shutter between two walls, and beside it the glass whose sponge lifts it when it drinks.
import { brass } from '../../view/shapes/lacquer.js';

const { PI, cos, sin } = Math;
const TAU = PI * 2;
const HIGH = 4.4; // the shutter
const GLASS = 5.9; // how high the glass is

// The wall beside the shutter: a heavy plate with a frame, ribs and a round window.
export const sluiceWall = (K, wall) => {
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  const amberBoard = new K.Board();
  const steelBoard = new K.Board();
  const high = wall.depth;
  const wide = wall.w;
  violetBoard.box(0, -high / 2, 0, wide, high, wall.d * 0.7, { bevel: 0.08 });
  for (const y of [-0.22, -high + 0.25]) violetBoard.box(0, y, 0, wide + 0.12, 0.44, wall.d + 0.1, { bevel: 0.09 });
  for (const x of [-wide / 2 + 0.16, wide / 2 - 0.16])
    violetBoard.box(x, -high / 2, 0, 0.32, high - 0.6, wall.d, { bevel: 0.07 });
  for (const side of [-1, 1]) {
    const window = K.at(0, -high * 0.4, side * wall.d * 0.35, side > 0 ? PI / 2 : -PI / 2, 0, 0);
    brassBoard.turned(
      [
        [0.42, 0],
        [0.58, 0.02, 1],
        [0.6, 0.1, 0.4],
        [0.5, 0.16, 1],
        [0.42, 0.12],
      ],
      32,
      { at: window },
    );
    amberBoard.turned(
      [
        [0.44, 0.03],
        [0.3, 0.1],
        [0, 0.13],
      ],
      24,
      { at: window },
    );
  }
  for (const side of [-1, 1])
    for (const y of [-0.22, -high + 0.25])
      for (const x of [-wide * 0.36, wide * 0.36])
        steelBoard.turned(
          [
            [0.1, 0],
            [0.1, 0.03, 1],
            [0.06, 0.06, 0.4],
            [0, 0.065],
          ],
          12,
          { at: K.at(x, y, side * (wall.d / 2 + 0.045), (side * PI) / 2, 0, 0) },
        );
  return [violetBoard.take('violet'), brassBoard.take('brass'), amberBoard.take('amber'), steelBoard.take('steel')];
};

// The shutter with its round pane, and the arm that sits on the sponge in the glass.
export const shutter = (K) => {
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  const steelBoard = new K.Board();
  const clearBoard = new K.Board();
  const middle = K.at(0, 0, -0.16);
  violetBoard.plate(
    [
      [-1.85, -HIGH],
      [1.85, -HIGH],
      [1.85, 0],
      [-1.85, 0],
    ],
    0,
    0.32,
    { bevel: 0.05, at: middle },
    [Array.from({ length: 32 }, (_, i) => [0.62 * cos((i * TAU) / 32), -1.6 + 0.62 * sin((i * TAU) / 32)])],
  );
  for (const y of [-0.3, -2.75, -3.45]) violetBoard.box(0, y, 0, 3.6, 0.26, 0.52, { bevel: 0.06 });
  brassBoard.box(0, -HIGH + 0.13, 0, 3.74, 0.3, 0.56, { bevel: 0.07 });
  for (const side of [-1, 1])
    brassBoard.turned(
      [
        [0.6, 0],
        [0.8, 0.02, 1],
        [0.82, 0.12, 0.4],
        [0.7, 0.18, 1],
        [0.6, 0.14],
      ],
      32,
      { at: K.at(0, -1.6, side * 0.14, (side * PI) / 2, 0, 0) },
    );
  clearBoard.turned(
    [
      [0, -0.03],
      [0.62, -0.03],
      [0.62, 0.03],
      [0, 0.03],
    ],
    32,
    { at: K.at(0, -1.6, 0, PI / 2, 0, 0) },
  );
  // the arm that sits on the sponge in the glass
  brassBoard.hose(
    [
      [1.5, -HIGH + 0.25, 0.2],
      [2.2, -HIGH + 0.32, 1.1],
      [2.7, -HIGH + 0.32, 1.55],
    ],
    0.13,
    12,
    {},
  );
  violetBoard.turned(
    [
      [0, -HIGH],
      [0.7, -HIGH, 1],
      [0.76, -HIGH + 0.05, 1],
      [0.76, -HIGH + 0.18, 1],
      [0.3, -HIGH + 0.26],
      [0.2, -HIGH + 0.5, 1],
      [0, -HIGH + 0.52],
    ],
    32,
    { at: K.at(2.7, 0, 1.55) },
  );
  steelBoard.box(0, 0.12, 0, 0.5, 0.3, 0.3, { bevel: 0.05 });
  return [violetBoard.take('violet'), brassBoard.take('brass'), steelBoard.take('steel'), clearBoard.take('clear')];
};

// The glass on its violet foot, with brass rings.
function addGlass(K, at, violetBoard, brassBoard, clearBoard) {
  clearBoard.turned(
    [
      [0.92, 0.12],
      [1, 0.12],
      [1, GLASS, 1],
      [0.92, GLASS, 1],
      [0.92, 0.12],
    ],
    40,
    { at },
  );
  violetBoard.turned(
    [
      [0, 0],
      [1.28, 0],
      [1.3, 0.06, 1],
      [1.3, 0.2, 1],
      [1.02, 0.3],
      [0, 0.3],
    ],
    40,
    { at },
  );
  brassBoard.turned(
    [
      [1, 0.28],
      [1.1, 0.3, 1],
      [1.1, 0.42, 1],
      [1, 0.44],
    ],
    40,
    { at },
  );
  for (const h of [GLASS - 0.16, GLASS * 0.5])
    brassBoard.turned(
      [
        [0.98, h],
        [1.07, h + 0.02, 1],
        [1.07, h + 0.12, 1],
        [0.98, h + 0.14],
      ],
      40,
      { at },
    );
}

// Guide posts, a yoke and a wheel on top; the glass with its sponge.
export const sluice = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape;
  const { x, y, z } = t.at;
  const { pot } = t;
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  const clearBoard = new K.Board();
  for (const side of [-1, 1]) {
    violetBoard.box(x + side * 2.05, y + 3.9, z, 0.42, 7.8, 0.72, { bevel: 0.07 });
    brassBoard.box(x + side * 2.05, y + 3.9, z + 0.37, 0.1, 7.4, 0.05, { bevel: 0.015 });
    brassBoard.box(x + side * 2.05, y + 3.9, z - 0.37, 0.1, 7.4, 0.05, { bevel: 0.015 });
  }
  violetBoard.box(x, y + 7.95, z, 5, 0.6, 0.95, { bevel: 0.1 });
  brassBoard.box(x, y + 7.58, z, 4.6, 0.1, 0.8, { bevel: 0.03 });
  violetBoard.turned(
    [
      [0.3, 8.2],
      [0.55, 8.24, 1],
      [0.6, 8.5],
      [0.4, 8.7, 1],
      [0, 8.75],
    ],
    28,
    { at: K.at(x, y, z) },
  );
  addGlass(K, K.at(pot.x, y, pot.z), violetBoard, brassBoard, clearBoard);
  ctx.still(t.partId, [violetBoard.take('violet'), brassBoard.take('brass'), clearBoard.take('clear')]);
  ctx.light(t.partId, '#ffb35a', 14, [x, y + 5, z + 2.5], 11);
  ctx.on('sluice', (e) => {
    for (const beside of [-1.6, 0, 1.6])
      ctx.fx?.emit?.('puff', { x: e.x + beside, y: y + 0.6, z: z + 0.5, kind: 'steam', n: 5 });
  });
  return {};
};
