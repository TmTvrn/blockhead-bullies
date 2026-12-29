// The acid gutter and the five overflow tubes over it.

import { brass, many } from '../../view/shapes/melted.js';

const { sin, exp, max } = Math;

// The gutter: acid signs, the pipe it comes from, and the lamp that goes from sick green to amber when it is dry.
export const gutter = (ctx, t) => {
  const { shape: K } = ctx;
  const id = t.partId;
  const { x, z } = t.at;
  const y = 57.2;
  const b = new K.Board();
  b.hose(
    [
      [x + 6.1, y + 0.9, z - 0.2],
      [x + 6.1, y + 2.1, z - 0.4],
      [x + 6.6, y + 2.7, z - 1.2],
      [x + 8, y + 2.8, z - 2.6],
    ],
    0.42,
    18,
    { steps: 22 },
  );
  b.turned(
    [
      [0.42, -0.25],
      [0.6, -0.2, 1],
      [0.6, 0.1, 1],
      [0.42, 0.14],
    ],
    28,
    { at: K.at(x + 6.1, y + 1.15, z - 0.2) },
  );
  ctx.still(id, [b.take('violet')]);
  for (const q of [-3.6, 2.6]) ctx.props?.mark?.(id, { at: [x + q, y + 0.36, z + 1.5], size: 0.86 });
  const pour = ctx.slime.stream(id, {
    from: [x + 6.1, y + 0.9, z - 0.2],
    to: [x + 5.7, y + 0.9, z],
    r: 0.24,
    on: true,
  });
  const l = ctx.light(id, '#b6ff2a', 10, [x, y + 1.6, z], 9);
  const wet = l.color.clone();
  const dry = wet.clone().set('#ffb256');
  return {
    tick() {
      pour.on = !t.dry;
      pour.at(x + 6.1, max(y, t.pool.y), z - 0.1);
      l.color.copy(t.dry ? dry : wet);
    },
  };
};

// Five overflow tubes over the gutter, cut to five lengths: they swing and ring.
export const tubes = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx;
  const id = t.partId;
  const n = t.tubes.length;
  const b = new K.Board();
  const top = t.at.y + 4.1;
  const z = t.at.z;
  b.box(t.at.x, top + 0.12, z, 8.4, 0.22, 0.26, { bevel: 0.05 });
  for (const s of [-4, 4]) b.box(t.at.x + s, top - 1.9, z - 0.1, 0.22, 4.2, 0.22, { bevel: 0.05 });
  ctx.still(id, [b.take('violet')]);
  b.turned(
    [
      [0.17, -1],
      [0.22, -0.985, 1],
      [0.22, -0.9, 1],
      [0.19, -0.88],
      [0.19, -0.1],
      [0.22, -0.08, 1],
      [0.22, 0, 1],
      [0, 0.02],
    ],
    20,
    {},
  );
  b.turned(
    [
      [0.17, -1],
      [0.17, -0.1],
      [0, -0.1],
    ].reverse(),
    14,
    {},
  );
  const all = many(ctx, id, [b.take('brass')], n);
  return {
    tick() {
      t.tubes.forEach((o, i) => {
        const k = o.t < 3 ? 0.3 * exp(-o.t * 1.6) * sin(o.t * 11) : 0;
        all.set(i, o.x, top, o.z, 1, 1.9 + i * 0.36, 1, 0, -k);
      });
      all.show(n);
      all.done();
    },
  };
};
