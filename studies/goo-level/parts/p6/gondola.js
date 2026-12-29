// The window cleaner's basket on its brass rail along the tank.

import { brass, lathe, tube } from '../../view/shapes/melted.js';

const { PI, sin, cos, min, max, abs } = Math;

// The rail lies along the tank.
function railRound(ctx, t) {
  const id = t.partId;
  const { shape: K } = ctx;
  const b = new K.Board();
  const D = PI / 180;
  const X = 0;
  const Z = -130;
  const line = [];
  const y0 = t.at.y - 0.95;
  for (let i = 0; i <= 14; i++) {
    const a = (-300 - (t.from - 6 + ((t.to - t.from + 12) * i) / 14)) * D;
    line.push([X + 10.9 * sin(a), y0, Z + 10.9 * cos(a)]);
    if (i % 3 === 1) b.box(0, y0, 10.5, 0.24, 0.24, 0.95, { bevel: 0.06, at: K.at(X, 0, Z, 0, a, 0) });
  }
  ctx.still(id, [tube(K, 'brass', line, 0.13, 10), b.take('violet')]);
  return y0;
}

// Two wheels on the rail, a fork round the basket.
function carriage(ctx, t, arc) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const id = t.partId;
  b.box(0, 0.02, -1.62, 1.7, 0.2, 0.42, { bevel: 0.06 });
  for (const x of [-0.62, 0.62])
    b.turned(
      [
        [0, -0.1],
        [0.2, -0.1, 0.8],
        [0.28, -0.1, 1],
        [0.17, 0, 0.3],
        [0.28, 0.1, 1],
        [0, 0.1],
      ],
      22,
      { at: K.at(x, 0.16, -1.8) },
    );
  const fork = arc(2.55, 3.5, 0.02);
  const ends = [fork[0], fork[16]];
  for (const [x, , z] of ends)
    b.turned(
      [
        [0, -0.16],
        [0.17, -0.12, 1],
        [0.17, 0.12, 1],
        [0, 0.18],
      ],
      16,
      { at: K.at(x, 0.02, z) },
    );
  const car = ctx.moving(id, [b.take('violet'), tube(K, 'brass', fork, 0.1, 9)]);
  return { ends, car };
}

function hangers(ctx, t, ends) {
  const id = t.partId;
  const { shape: K } = ctx;
  const ropes = ends.map(() =>
    ctx.moving(id, [
      lathe(
        K,
        'steel',
        [
          [0.035, 0],
          [0.035, 1],
        ],
        6,
      ),
    ]),
  );
  return ropes;
}

function basketOf(ctx, t, arc) {
  const id = t.partId;
  const { shape: K } = ctx;
  const bow = arc(2.14, 2.7, 1.02);
  const g = ctx.moving(id, [
    tube(
      K,
      'brass',
      [
        [bow[0][0], 0, bow[0][2]],
        [bow[0][0], 0.8, bow[0][2]],
        ...bow,
        [bow[16][0], 0.8, bow[16][2]],
        [bow[16][0], 0, bow[16][2]],
      ],
      0.075,
      9,
    ),
    lathe(
      K,
      'amber',
      [
        [0, -1.12],
        [0.2, -1.08],
        [0.3, -0.9],
        [0.26, -0.6],
        [0, -0.6],
      ],
      18,
    ),
  ]);
  return g;
}

// The window cleaner's basket on its brass rail along the tank. It hangs low on two ropes until the last round is on.
export const gondola = (ctx, t) => {
  brass(ctx);
  const y0 = railRound(ctx, t);
  const arc = (r, span, y) =>
    Array.from({ length: 17 }, (_, i) => {
      const a = PI + (i / 16 - 0.5) * span;
      return [r * sin(a), y, r * cos(a)];
    });
  const { ends, car } = carriage(ctx, t, arc);
  const ropes = hangers(ctx, t, ends);
  const g = basketOf(ctx, t, arc);
  return {
    tick(dt, time) {
      const { x, z, top } = t.solid;
      g.position.set(x, top + (t.go ? 0.015 * sin(time * 38) : 0), z);
      g.rotation.y = car.rotation.y = t.a;
      car.position.set(x, y0, z);
      ropes.forEach((o, i) => {
        const [ex, , ez] = ends[i];
        const c = cos(t.a);
        const s = sin(t.a);
        const y = top - 0.3;
        o.position.set(x + ex * c + ez * s, min(y, y0), z + ez * c - ex * s);
        o.scale.y = max(0.05, abs(y - y0));
      });
    },
  };
};
