// The pit: a ribbed shaft one sees only from inside, a sieve as big as a square for a floor, mouths of pipes in its wall.
import { HOLE, PIT as C, TAPS } from './places.js';
import { TAU, ring, shell } from './round.js';

const { sin, cos, PI, exp } = Math;
const { x: X, z: Z } = HOLE;
const id = 'pit';
const top = C.top;
const R = C.r + 0.25;

// => the slime that pours out of the mouths
export function pitShaft(ctx, bolts) {
  const K = ctx.shape;
  const at = K.at(C.x, 0, C.z);
  // `moving`: view/engine/chunks.js would make it coarse
  ctx.moving(id, [shell(K, 'violet', 'shaft', ribbed, 6, top, 72, 100)]).applyMatrix4(at);
  ceiling(ctx);
  sieve(ctx, bolts);
  const pours = mouths(ctx);
  tapPipes(ctx);
  return pours;
}

function ribbed(v) {
  const y = 6 + (top - 6) * v;
  const u = (((y / 3.4) % 1) + 1) % 1;
  return R - 0.62 * exp(-(((u - 0.5) / 0.13) ** 2));
}

function ceiling(ctx) {
  const K = ctx.shape;
  ctx.still(
    id,
    [
      K.skin(
        'black',
        'ceiling',
        (u, v) => {
          const a = u * TAU;
          const dx = X - C.x;
          const dz = Z - C.z;
          const r0 = HOLE.r + 0.3;
          const x = dx + sin(a) * r0;
          const z = dz + cos(a) * r0;
          const k = v;
          return [x + (sin(a) * (R + 0.3) - x) * k, top, z + (cos(a) * (R + 0.3) - z) * k];
        },
        64,
        6,
        true,
      ),
    ],
    K.at(C.x, 0, C.z),
  );
}

function sieve(ctx, bolts) {
  const K = ctx.shape;
  const b = new K.Board();
  const holes = [];
  const m = K.at(C.x, C.y, C.z, -PI / 2, 0, 0);
  for (const [r, n, l, off] of [
    [2.6, 8, 0.55, 0],
    [5.0, 14, 0.62, 0.2],
    [7.4, 20, 0.7, 0],
  ])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + off;
      const h = (l / r) * 0.8;
      const w = 0.17;
      const e = [];
      for (let j = 0; j <= 5; j++) {
        const q = a - h + (j / 5) * 2 * h;
        e.push([cos(q) * (r + w), sin(q) * (r + w)]);
      }
      for (let j = 5; j >= 0; j--) {
        const q = a - h + (j / 5) * 2 * h;
        e.push([cos(q) * (r - w), sin(q) * (r - w)]);
      }
      holes.push(e);
    }
  b.plate(ring(C.floor - 0.35, 96), -0.3, 0, { bevel: 0.05 }, holes);
  ctx.still(id, [b.take('floor')], m);
  b.plate(ring(C.floor - 0.4, 64), -0.5, -0.42, { bevel: 0.01 });
  ctx.still(id, [b.take('dark')], m);
  ctx.still(
    id,
    [
      ((q) => {
        b.turned(q, 96, {});
        return b.take('violet');
      })([
        [C.floor - 0.5, -4.6],
        [C.floor + 0.02, -4.6],
        [C.floor + 0.02, -0.12, 0.6],
        [C.floor - 0.08, 0.02, 1],
        [C.floor - 0.34, 0.02, 1],
        [C.floor - 0.4, -0.05],
      ]),
    ],
    K.at(C.x, C.y, C.z),
  );
  for (let i = 0; i < 24; i++)
    K.screw(bolts, C.x + sin((i / 24) * TAU) * (C.floor - 0.8), C.y, C.z + cos((i / 24) * TAU) * (C.floor - 0.8), 0.13);
  b.plate(ring(R + 0.2, 72), -0.3, 0, { bevel: 0.05 });
  ctx.still(id, [b.take('violet')], K.at(C.x, C.y - 2.62, C.z, -PI / 2, 0, 0));
}

// A big mouth of a pipe in the wall. => where slime would run out of it
function mouth(ctx, a, y, r, out = 0.9) {
  const K = ctx.shape;
  const q = K.at(C.x + sin(a) * (R - 0.35), y, C.z + cos(a) * (R - 0.35), 0, a + PI, 0).multiply(
    K.at(0, 0, 0, PI / 2, 0, 0),
  );
  const b = new K.Board();
  b.turned(
    [
      [r, -0.8],
      [r + 0.42, -0.8],
      [r + 0.42, out - 0.2, 1],
      [r + 0.3, out, 1],
      [r + 0.1, out, 1],
      [r, out - 0.12, 0.6],
      [r - 0.08, -0.8],
    ],
    44,
    {},
  );
  ctx.still(id, [b.take('violet')], q);
  b.turned(
    [
      [r + 0.05, 0],
      [0.4, -0.1],
      [0, -0.1],
    ].reverse(),
    40,
    { at: K.at(0, -0.4, 0) },
  );
  b.turned(
    [
      [0, 0.0],
      [r + 0.02, 0.0],
      [r + 0.02, 0.05],
      [0, 0.05],
    ],
    40,
    { at: K.at(0, out - 0.4, 0) },
  );
  ctx.still(id, [b.take('dark')], q);
  for (let i = 0; i < 8; i++) {
    const s = [];
    K.screw(s, sin((i / 8) * TAU) * (r + 0.26), out - 0.02, cos((i / 8) * TAU) * (r + 0.26), 0.1);
    ctx.still(id, s, q);
  }
  return [C.x + sin(a) * (R - out - 0.45), y - r + 0.05, C.z + cos(a) * (R - out - 0.45)];
}

// Two of them still drip, the biggest is his bedroom.
function mouths(ctx) {
  mouth(ctx, PI, C.y + 3.4, 3.3, 0.7);
  const pours = [
    [PI - 1.05, C.y + 9.4, 0.95],
    [PI + 1.0, C.y + 7.6, 0.8],
  ].map(([a, y, r]) => {
    const p = mouth(ctx, a, y, r, 1.2);
    return ctx.slime.stream(id, { from: p, to: [p[0], C.y - 0.5, p[2]], r: 0.24, on: true });
  });
  mouth(ctx, PI - 0.55, C.y + 14, 0.7);
  mouth(ctx, PI + 0.6, C.y + 13.2, 1.1);
  return pours;
}

// The taps of the pit hang on pipes from the wall.
function tapPipes(ctx) {
  const K = ctx.shape;
  for (const [x, z] of TAPS) {
    const a = Math.atan2(x - C.x, z - C.z);
    const b = new K.Board();
    const w = R - 0.4;
    b.hose(
      [
        [x, C.y + 4.8, z],
        [x, C.y + 5.4, z],
        [x + sin(a) * 0.5, C.y + 5.8, z + cos(a) * 0.5],
        [C.x + sin(a) * w, C.y + 5.8, C.z + cos(a) * w],
      ],
      0.22,
      16,
      {},
    );
    ctx.still(id, [b.take('steel')]);
  }
}
