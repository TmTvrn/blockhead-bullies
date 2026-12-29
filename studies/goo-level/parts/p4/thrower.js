// The blocks of the thrower: in the air, over his head, and in the basket.

import { TAU, many, pose } from '../../view/shapes/instanced.js';
import { blockParts } from '../shared/block.js';

const { min, cos, sin, floor, round } = Math;

function basket(ctx, t) {
  const K = ctx.shape;
  const b = new K.Board();
  const id = t.partId;
  const bx = 80.4;
  const by = t.at.y;
  const bz = -128.5;
  for (const y of [0.12, 0.95, 1.75])
    b.turned(
      [
        [1.38, y - 0.1],
        [1.5, y - 0.1, 1],
        [1.5, y + 0.1, 1],
        [1.38, y + 0.1, 1],
        [1.38, y - 0.1],
      ],
      40,
      { at: K.at(bx, by, bz) },
    );
  b.turned(
    [
      [0, 0.02],
      [1.4, 0.02],
      [1.4, 0.08],
      [0, 0.08],
    ],
    40,
    { at: K.at(bx, by, bz) },
  );
  ctx.still(id, [b.take('violet')]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    b.hose(
      [
        [bx + sin(a) * 1.44, by, bz + cos(a) * 1.44],
        [bx + sin(a) * 1.44, by + 1.85, bz + cos(a) * 1.44],
      ],
      0.05,
      8,
      { steps: 1 },
    );
  }
  ctx.still(id, [b.take('steel')]);
  return { bx, by, bz };
}

// Where the blocks lie in it.
function pileIn(t) {
  const bx = 80.4;
  const by = t.at.y;
  const bz = -128.5;
  const pile = [];
  for (let i = 0; i < 11; i++) {
    const lay = floor(i / 4);
    const a = i * 1.7 + lay;
    pile.push([
      bx + sin(a) * (i === 10 ? 0 : 0.68),
      by + 0.55 + lay * 0.8,
      bz + cos(a) * (i === 10 ? 0 : 0.68),
      a * 1.3,
    ]);
  }
  return pile;
}

export const slinger = (ctx, t) => {
  const K = ctx.shape;
  const id = t.partId;
  const n = 26;
  const air = many(ctx, id, blockParts(K), n, { ball: [t.at.x + 3, t.at.y + 3, -107, 26] });
  const { L } = ctx;
  t.always = false;
  basket(ctx, t);
  const pile = pileIn(t);
  let left = 11;
  return {
    tick(dt, time) {
      let i = 0;
      const show = (x, y, z, rx, ry, k = 1, sy = k) => {
        if (i < n) air.put(i++, pose(x, y, z, rx, ry, 0, k, sy, k));
      };
      for (const o of t.shots) {
        const u = min(1, o.t / o.time);
        const h = o.hop ? 2.4 : o.mean ? 8.5 : 5.5;
        const z = o.from[2] + (o.to[2] - o.from[2]) * u;
        show(
          o.from[0] + (o.to[0] - o.from[0]) * u,
          o.from[1] + (o.to[1] - o.from[1]) * u + 4 * h * u * (1 - u) + 0.5 * u,
          z,
          o.time * u * 6,
          u * 2,
          o.spot ? 1.15 : 1,
        );
      }
      for (const s of L.shots) if (s.kind === 'cube') show(s.x, s.y, s.z, s.age * 9, s.yaw ?? 0, 0.8);
      const c = L.s.hero.carry;
      if (c?.kind === 'cube') show(c.x, c.y + 0.2, c.z, 0, c.yaw ?? 0, 0.8 + 0.02 * sin(time * 12));
      left += ((t.over ? 3 : 11) - left) * min(1, dt * 2);
      pile.slice(0, round(left)).forEach(([x, y, z, r]) => show(x, y, z, 0, r, 0.72));
      for (; i < n; i++) air.hide(i);
      air.done();
    },
  };
};
