// Up there: the deck round the hole, a machine like the press room beside it, and the pipe that feeds the tap.
import { trim } from '../../view/shapes/fittings.js';
import { HOLE } from './places.js';
import { TAU, ring, shell } from './round.js';

const { sin, cos, PI } = Math;
const { x: X, y: Y, z: Z } = HOLE;
const up = 'drain';

// They run round the grate instead of over it.
function seams(ctx) {
  const { shape: K } = ctx;
  const b = new K.Board();
  for (const s of [-1, 1]) {
    b.box(s * 3.35, 0, 0, 0.045, 0.014, 6.8, { bevel: 0.004 });
    b.box(s * 4.35, 0, 0, 1.9, 0.014, 0.045, { bevel: 0.004 });
    for (const q of [-1, 1])
      b.box(s * 2.75, 0, q * 2.75, 0.045, 0.014, 1.5, {
        bevel: 0.004,
        at: K.at(s * 0.1, 0, q * 0.1, 0, (s * q * PI) / 4, 0)
          .multiply(K.at(-s * 2.75, 0, -q * 2.75))
          .premultiply(K.at(s * 2.65, 0, q * 2.65)),
      });
  }
  b.turned(
    [
      [2.86, -0.01],
      [2.86, 0.007],
      [2.905, 0.007],
      [2.905, -0.01],
    ].reverse(),
    56,
    {},
  );
  ctx.still(up, [b.take('dark')], K.at(X, Y, Z));
}

// Warm light behind the bars: a lit band round the throat. Over it an amber ring with screws.
function rim(ctx) {
  const { shape: K } = ctx;
  const b = new K.Board();
  b.turned(
    [
      [HOLE.r + 0.12, -1.9],
      [HOLE.r - 0.02, -1.8, 1],
      [HOLE.r - 0.02, -1.0, 1],
      [HOLE.r + 0.12, -0.9],
    ].reverse(),
    48,
    {},
  );
  ctx.still(up, [b.take('lamp')], K.at(X, Y, Z));
  b.turned(
    [
      [HOLE.r + 0.06, 0.0],
      [HOLE.r + 0.5, 0.0, 0.2],
      [HOLE.r + 0.5, 0.05, 1],
      [HOLE.r + 0.42, 0.09, 1],
      [HOLE.r + 0.12, 0.09, 1],
      [HOLE.r + 0.06, 0.05, 1],
    ],
    56,
    {},
  );
  const list = [b.take('amber')];
  for (let i = 0; i < 12; i++)
    K.screw(list, sin((i / 12) * TAU) * (HOLE.r + 0.28), 0.08, cos((i / 12) * TAU) * (HOLE.r + 0.28), 0.07);
  ctx.still(up, list, K.at(X, Y, Z));
}

// The pipe one falls through, from inside and from outside.
function throat(ctx) {
  const { shape: K } = ctx;
  const b = new K.Board();
  ctx.still(up, [shell(K, 'lilac', 'throat', HOLE.r + 0.1, -9, -0.1, 40, 6)], K.at(X, Y, Z));
  ctx.still('drainpipe', [shell(K, 'violet', 'pipe', HOLE.r + 0.7, -9, -1.2, 40, 2, true)], K.at(X, Y, Z));
  for (let i = 1; i < 4; i++) {
    b.turned(
      [
        [HOLE.r + 0.7, -0.2],
        [HOLE.r + 1, -0.12, 1],
        [HOLE.r + 1, 0.12, 1],
        [HOLE.r + 0.7, 0.2],
      ],
      40,
      { at: K.at(0, -1.2 - i * 2.6, 0) },
    );
  }
  ctx.still('drainpipe', [b.take('black')], K.at(X, Y, Z));
}

// The pipe that feeds the tap.
function feedPipe(ctx) {
  const { shape: K } = ctx;
  const b = new K.Board();
  b.hose(
    [
      [X + 3.9, Y - 0.2, Z - 3],
      [X + 3.9, Y + 6.2, Z - 3],
      [X + 3.2, Y + 7.1, Z - 2.5],
      [X + 0.6, Y + 7.1, Z - 0.4],
      [X, Y + 6.6, Z],
      [X, Y + 5.6, Z],
    ],
    0.27,
    18,
    {},
  );
  ctx.still(up, [b.take('violet')]);
  for (const [x, y, z] of [
    [X + 3.9, Y + 0.1, Z - 3],
    [X + 3.9, Y + 3, Z - 3],
  ])
    b.turned(
      [
        [0.27, 0],
        [0.42, 0.02, 1],
        [0.42, 0.2, 1],
        [0.27, 0.22],
      ],
      24,
      { at: K.at(x, y, z) },
    );
  ctx.still(up, [b.take('black')]);
}

export function deckRound(ctx) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const m = K.at(X, Y, Z, -PI / 2, 0, 0);
  const hole = [ring(HOLE.r + 0.12)];
  const W = 5.5;
  const S_ = 3.6;
  const N_ = 3.7;
  const cut = 0.45;
  const deck = (o) => [
    [-W + o + cut, -S_ + o],
    [W - o - cut, -S_ + o],
    [W - o, -S_ + o + cut],
    [W - o, N_ - o - cut],
    [W - o - cut, N_ - o],
    [-W + o + cut, N_ - o],
    [-W + o, N_ - o - cut],
    [-W + o, -S_ + o + cut],
  ];
  b.plate(deck(0), -0.34, 0, { bevel: 0.07 }, hole);
  ctx.still(up, [b.take('floor')], m);
  b.plate(deck(0.1), -3.2, -0.32, { bevel: 0.12 }, hole);
  ctx.still(up, [b.take('violet')], m);
  // a machine like the press room beside it: lilac lip, ribs, bolts, portholes. The seams run round the grate instead of over it
  trim(
    ctx,
    { partId: up, poly: deck(0).map(([a, c]) => [a, -c]), x: X, z: Z, top: Y, depth: 3.2 },
    { plate: 30, sides: 'new' },
  );
  seams(ctx);
  rim(ctx);
  throat(ctx);
  feedPipe(ctx);
  ctx.set(up, 'foam-chunks', { at: [X - 4, Y, Z - 2.6], yaw: 0.6, size: 0.8 });
  ctx.set(up, 'slime-barrel', { at: [X - 4.5, Y, Z + 2.8], yaw: 1, size: 0.72 });
  ctx.slime.edge(up, [X - 5.4, Y - 3.1, Z + 3.5], [X + 5.4, Y - 3.1, Z + 3.5], { every: 0.6, long: 0.7 });
}
