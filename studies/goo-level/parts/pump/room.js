// The pump room from inside: floor, channel, walls, the recess with the press, his mirror, and the corridor behind the round door.
import { DOOR, ROOM as R } from './places.js';

const { sin, cos, PI, round } = Math;
const TAU = PI * 2;
const id = 'pump';
const Y = R.y;
// How high the walls go.
const TOP = 67;
const cx = (R.x0 + R.x1) / 2;
const cz = (R.z0 + R.z1) / 2;
const W = R.x1 - R.x0;
const D = R.z1 - R.z0;

export function roomInside(ctx) {
  floorPlates(ctx);
  channel(ctx);
  wornFloor(ctx);
  longWalls(ctx);
  walls(ctx);
  pillars(ctx);
  recess(ctx);
  rail(ctx);
  roofBeams(ctx);
}

// Big plates with black joints.
function floorPlates(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  const nx = 8;
  const nz = 7;
  const a = W / nx;
  const c = 22 / nz;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++)
      b.box(R.x0 + (i + 0.5) * a, Y - 0.15, -156 + (j + 0.5) * c, a - 0.05, 0.3, c - 0.05, { bevel: 0.045 });
  ctx.still(id, [b.take('floor')]);
  b.box(cx, Y - 0.6, -145, W, 0.8, 22, { bevel: 0.02 });
  ctx.still(id, [b.take('dark')]);
  b.box(cx, Y - 1.8, -133.95, W, 3.4, 0.3, { bevel: 0.05 });
  b.box(cx, Y - 0.12, -134.0, W, 0.36, 0.5, { bevel: 0.1 });
  ctx.still(id, [b.take('violet')]);
}

// Bottom, ends, a line as high as the acid used to stand.
function channel(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  b.box(cx, 48.15, -132, W + 1, 0.3, 4.2, { bevel: 0.03 });
  b.box(cx, 48.45, -129.8, W + 1, 0.6, 0.36, { bevel: 0.12 });
  ctx.still(id, [b.take('violet')]);
  for (const [x, z, y] of [
    [87, -132.6, 0.4],
    [97.5, -131.4, 1.2],
  ])
    ctx.set(id, 'slime-puddle', { at: [x, 48.31, z], yaw: y, size: 0.7 });
  for (let i = 0; i < 9; i++) b.box(R.x0 + 2 + i * 3, 48.33, -132, 0.16, 0.1, 3.8, { bevel: 0.03 });
  ctx.still(id, [b.take('black')]);
}

// What the ways of the spray have worn into the floor: a line of steel from post to post, and a cream disc under every shield.
function wornFloor(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  for (const x of [86, 92, 98]) b.box(x, Y + 0.004, -145.4, 0.09, 0.03, 11.6, { bevel: 0.01 });
  for (const z of [-147, -141]) b.box(93.6, Y + 0.004, z, 21, 0.03, 0.09, { bevel: 0.01 });
  ctx.still(id, [b.take('steel')]);
  for (const [x, z] of [
    [98, -147],
    [92, -147],
    [92, -141],
    [86, -141],
    [98, -141],
    [86, -147],
  ])
    b.turned(
      [
        [1.2, 0],
        [1.2, 0.022, 0.5],
        [1.05, 0.024],
        [1.05, 0],
      ],
      48,
      { at: K.at(x, Y, z) },
    );
  ctx.still(id, [b.take('cream')]);
}

// On the left a wainscot and a shelf of barrels, on the right the same wainscot.
function longWalls(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  const x = R.x0;
  b.box(x + 0.12, Y + 0.9, -149, 0.24, 1.8, 11, { bevel: 0.08 });
  b.box(x + 0.2, Y + 1.85, -149, 0.42, 0.16, 11.2, { bevel: 0.05 });
  b.box(R.x1 - 0.12, Y + 0.9, -140, 0.24, 1.8, 11, { bevel: 0.08 });
  b.box(R.x1 - 0.2, Y + 1.85, -140, 0.42, 0.16, 11.2, { bevel: 0.05 });
  b.box(x + 0.5, Y + 4.4, -146.8, 1.0, 0.14, 4.6, { bevel: 0.04 });
  for (const z of [-148.6, -145]) b.box(x + 0.4, Y + 4.1, z, 0.8, 0.5, 0.14, { bevel: 0.04 });
  ctx.still(id, [b.take('lilac')]);
  for (let i = 0; i < 9; i++)
    for (const X of [x + 0.26, R.x1 - 0.26])
      b.box(X, Y + 0.9, (X < 90 ? -153.8 : -144.8) + i * 1.2, 0.06, 1.3, 0.8, { bevel: 0.03 });
  ctx.still(id, [b.take('violet')]);
  for (let i = 0; i < 4; i++)
    ctx.set(id, 'slime-barrel', { at: [x + 0.55, Y + 4.47, -148.4 + i * 1.05], yaw: i * 1.3, size: 0.4 });
}

function walls(ctx) {
  const K = ctx.shape;
  plates(ctx, K.at(cx, Y, R.z0), W, TOP - Y, 'wall', 3.6, [92 - cx - 4.6, 92 - cx + 4.6, 9]);
  plates(ctx, K.at(R.x0, Y, cz - 6.4, 0, PI / 2, 0), D - 13.6, TOP - Y);
  plates(ctx, K.at(R.x0, Y + 4.4, cz + 5.0, 0, PI / 2, 0), 13.6, TOP - Y - 4.4);
  plates(ctx, K.at(R.x1, Y, cz, 0, -PI / 2, 0), D, TOP - Y);
}

// A wall w wide and h high out of plates with screws. hole: [from, to, how high] stays open.
function plates(ctx, m, w, h, kind = 'wall', step = 3.4, hole) {
  const K = ctx.shape;
  const b = new K.Board();
  const nx = round(w / step);
  const ny = round(h / 3.6);
  const a = w / nx;
  const c = h / ny;
  const nuts = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const x0 = -w / 2 + i * a;
      const y0 = j * c;
      const x = x0 + a / 2;
      const y = y0 + c / 2;
      if (hole && x0 + a > hole[0] && x0 < hole[1] && y0 < hole[2]) continue;
      b.box(x, y, -0.1, a - 0.05, c - 0.05, 0.2, { bevel: 0.05 });
      for (const s of [-1, 1]) K.screw(nuts, x + s * (a / 2 - 0.28), y + c / 2 - 0.3, 0, 0.09, PI / 2, 0, 0);
    }
  ctx.still(id, [b.take(kind), ...nuts], m);
}

function pillars(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  for (const [x, z] of [
    [R.x0 + 0.3, R.z0 + 0.3],
    [R.x1 - 0.3, R.z0 + 0.3],
  ]) {
    b.box(x, Y + 8, z, 1.0, 16, 1.0, { bevel: 0.12 });
  }
  for (const x of [87.0, 97.0]) b.box(x, Y + 5, R.z0 + 0.15, 0.9, 10, 1.1, { bevel: 0.14 });
  b.box(92, Y + 9.6, R.z0 + 0.2, 11.4, 1.3, 1.4, { bevel: 0.18 });
  b.box(cx, Y + 0.35, R.z0 + 0.12, W, 0.7, 0.35, { bevel: 0.08 });
  b.box(R.x1 - 0.15, Y + 0.35, cz, 0.35, 0.7, D, { bevel: 0.08 });
  ctx.still(id, [b.take('violet')]);
}

// Where the press stands: base, back, cheeks.
function recess(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  b.box(92, Y + 1, -157.6, 9.2, 2, 4, { bevel: 0.12 });
  ctx.still(id, [b.take('violet')]);
  b.box(92, Y + 2.08, -157.8, 6, 0.2, 3.2, { bevel: 0.05 });
  ctx.still(id, [b.take('steel')]);
  b.box(92, Y + 5, -160.4, 10, 10, 0.4, { bevel: 0.05 });
  for (const s of [-1, 1]) b.box(92 + s * 4.8, Y + 5, -158, 0.5, 10, 5, { bevel: 0.05 });
  ctx.still(id, [b.take('black')]);
  for (const s of [-1, 1]) {
    b.turned(
      [
        [0.62, 0],
        [0.62, 6.6],
        [0.74, 6.6, 1],
        [0.74, 7, 1],
        [0, 7],
      ],
      28,
      { at: K.at(92 + s * 3.7, Y + 2, -157.4) },
    );
  }
  ctx.still(id, [b.take('lilac')]);
}

// He rolls on it, between two stops.
function rail(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  for (const dz of [-0.75, 0.75]) b.box(92, Y + 0.05, -152.3 + dz, 15.6, 0.1, 0.16, { bevel: 0.03 });
  for (const x of [84.1, 99.9]) b.box(x, Y + 0.3, -152.3, 0.35, 0.6, 2.1, { bevel: 0.08 });
  ctx.still(id, [b.take('steel')]);
  for (let i = 0; i < 13; i++) b.box(84.8 + i * 1.2, Y + 0.02, -152.3, 0.3, 0.05, 2.2, { bevel: 0.01 });
  ctx.still(id, [b.take('black')]);
}

// Seen from below against the dark.
function roofBeams(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  for (let i = 0; i < 4; i++) b.box(cx, Y + 14.2, R.z0 + 2.5 + i * 4.2, W, 0.7, 0.5, { bevel: 0.08 });
  ctx.still(id, [b.take('black')]);
}

// He has polished one plate of the wall so long that it shines.
export function mirror(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  b.plate(
    Array.from({ length: 44 }, (_, i) => [cos((i / 44) * TAU) * 1.5, sin((i / 44) * TAU) * 2.1]),
    0,
    0.12,
    { bevel: 0.05 },
  );
  ctx.still(id, [b.take('amber')], K.at(83.0, Y + 4.9, R.z0 + 0.05));
  b.plate(
    Array.from({ length: 44 }, (_, i) => [cos((i / 44) * TAU) * 1.3, sin((i / 44) * TAU) * 1.88]),
    0.1,
    0.16,
    { bevel: 0.02 },
  );
  ctx.still(id, [b.take('steel')], K.at(83.0, Y + 4.9, R.z0 + 0.05));
}

// The ledge over the soft thing by the exit, and the corridor behind the round door.
export function ledgeAndCorridor(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  b.box(85.6, 54.85, -128.6, 6, 0.3, 4.4, { bevel: 0.06 });
  ctx.still(id, [b.take('floor')]);
  b.box(85.6, 54.3, -128.7, 5.8, 0.8, 4.1, { bevel: 0.1 });
  ctx.still(id, [b.take('violet')]);
  b.box(77.7, DOOR.y - 0.15, DOOR.z, 4.6, 0.3, 3.8, { bevel: 0.05 });
  ctx.still('pumpout', [b.take('floor')]);
  for (const s of [-1, 1]) b.box(77.9, DOOR.y + 1.8, DOOR.z + s * 2.15, 3.9, 3.7, 0.3, { bevel: 0.05 });
  b.box(77.9, DOOR.y - 0.9, DOOR.z, 4.2, 1.2, 4.6, { bevel: 0.1 });
  ctx.still('pumpout', [b.take('violet')]);
}

export function hangingLamps(ctx) {
  const K = ctx.shape;
  for (const x of [87, 97]) {
    const b = new K.Board();
    b.turned(
      [
        [0.06, 0],
        [0.06, 5.6],
      ],
      8,
      {},
    );
    ctx.still(id, [b.take('black')], K.at(x, Y + 9, -147));
    b.turned(
      [
        [0.85, 0],
        [0.9, 0.05, 1],
        [0.35, 0.7, 0.5],
        [0.16, 0.95],
        [0, 0.95],
      ],
      32,
      {},
    );
    ctx.still(id, [b.take('violet')], K.at(x, Y + 8.2, -147));
    b.turned(
      [
        [0, -0.12],
        [0.3, -0.02],
        [0.42, 0.14],
        [0, 0.2],
      ],
      20,
      {},
    );
    ctx.still(id, [b.take('lamp')], K.at(x, Y + 8.2, -147));
  }
}
