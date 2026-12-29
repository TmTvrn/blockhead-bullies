// Acid: two tanks, pipes to the press, one sign.
import { acidSign } from '../../view/shapes/rooms.js';
import { ROOM as R } from './places.js';

const id = 'pump';
const Y = R.y;

export function acidTanks(ctx) {
  const K = ctx.shape;
  tank(ctx, 102.6, -152.8, 1.7, 7.4);
  tank(ctx, 82.2, -152.6, 1.5, 6);
  acidSign(ctx, id, K.at(101.96, Y + 3.4, -150.8, 0, -0.3, 0), 0.62);
  acidSign(ctx, id, K.at(82.6, Y + 2.9, -151.0, 0, 0.3, 0), 0.55);
  acidSign(ctx, id, K.at(92, Y + 9.6, R.z0 + 0.95), 0.95);
  acidPipes(ctx);
  warnings(ctx);
}

function tank(ctx, x, z, r, h) {
  const K = ctx.shape;
  const b = new K.Board();
  const m = K.at(x, Y, z);
  b.turned(
    [
      [r + 0.22, 0],
      [r + 0.22, 0.7, 1],
      [r + 0.05, 0.85, 0.7],
      [0, 0.85],
    ],
    48,
    {},
  );
  b.turned(
    [
      [0, h],
      [r + 0.2, h],
      [r + 0.24, h + 0.12, 1],
      [r + 0.24, h + 0.5, 1],
      [r * 0.6, h + 1.0, 0.8],
      [0, h + 1.1],
    ],
    48,
    {},
  );
  const v = b.take('violet');
  b.turned(
    [
      [r - 0.1, 0.8],
      [r - 0.1, h * 0.78],
      [0, h * 0.78],
    ],
    40,
    {},
  );
  const s = b.take('slime');
  b.turned(
    [
      [r, 0.8],
      [r, h],
    ],
    48,
    {},
  );
  const c = b.take('clear');
  for (const y of [0.34, 0.66])
    b.turned(
      [
        [r, -0.14],
        [r + 0.14, -0.1, 1],
        [r + 0.14, 0.1, 1],
        [r, 0.14],
      ],
      48,
      { at: K.at(0, h * y, 0) },
    );
  ctx.still(id, [v, s, c, b.take('black')], m);
}

function acidPipes(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  b.hose(
    [
      [102.6, Y + 8, -152.8],
      [102.6, Y + 10.8, -152.8],
      [101.6, Y + 11.8, -153.4],
      [97.2, Y + 11.8, -154.4],
      [96.4, Y + 11.2, -154.8],
      [96.4, Y + 10, -156],
    ],
    0.42,
    20,
    {},
  );
  b.hose(
    [
      [82.2, Y + 6.8, -152.6],
      [82.2, Y + 9.8, -152.6],
      [83, Y + 10.8, -153.2],
      [86.6, Y + 10.8, -154.4],
      [87.6, Y + 10.4, -154.8],
      [87.6, Y + 10, -156],
    ],
    0.36,
    20,
    {},
  );
  b.hose(
    [
      [R.x1 - 0.7, Y + 4.4, -136],
      [R.x1 - 0.7, Y + 4.4, -144],
      [R.x1 - 0.7, Y + 5.2, -145],
      [R.x1 - 0.7, Y + 12, -145],
    ],
    0.3,
    18,
    {},
  );
  ctx.still(id, [b.take('violet')]);
  b.hose(
    [
      [R.x0 + 0.5, Y + 6.2, -143],
      [R.x0 + 0.5, Y + 6.2, -150],
    ],
    0.16,
    14,
    {},
  );
  b.hose(
    [
      [R.x0 + 0.5, Y + 6.8, -143],
      [R.x0 + 0.5, Y + 6.8, -150],
    ],
    0.16,
    14,
    {},
  );
  ctx.still(id, [b.take('amber')]);
}

// Low plates that warn at the channel, on the lip.
function warnings(ctx) {
  const K = ctx.shape;
  for (const x of [84.6, 98.5]) {
    const b = new K.Board();
    b.box(0, 0.45, 0, 0.12, 0.9, 0.12, { bevel: 0.03 });
    ctx.still(id, [b.take('steel')], K.at(x, Y, -134.5));
    acidSign(ctx, id, K.at(x, Y + 1.15, -134.45, -0.25, 0, 0), 0.4);
  }
}
