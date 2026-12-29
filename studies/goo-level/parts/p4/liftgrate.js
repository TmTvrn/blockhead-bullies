// The grate across the shaft: two striped leaves like a level crossing. The left one has a lever; the little sponge hangs on it in a stirrup.

import { stripes } from '../../view/shapes/fittings.js';
import { many, pose } from '../../view/shapes/instanced.js';
import { brass } from '../../view/shapes/melted.js';
import { linkParts } from './chain.js';

const { cos, sin, PI, min, max } = Math;

// The stirrup of the little sponge, and the chain up to the lever.
function stirrup(ctx, t) {
  const K = ctx.shape;
  const b = new K.Board();
  const id = t.partId;
  b.turned(
    [
      [0, -0.2],
      [0.6, -0.2, 0.6],
      [0.86, -0.1, 1],
      [0.86, 0.02, 1],
      [0.8, 0.05, 0.6],
      [0.7, -0.03],
      [0, -0.03],
    ],
    32,
    {},
  );
  b.hose(
    [
      [0.84, 0, 0],
      [0.9, 0.9, 0],
      [0.62, 1.75, 0],
      [0, 2, 0],
      [-0.62, 1.75, 0],
      [-0.9, 0.9, 0],
      [-0.84, 0, 0],
    ],
    0.055,
    8,
    { steps: 30 },
  );
  const dish = ctx.moving(id, [b.take('brass')]);
  return dish;
}

export const liftgrate = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape;
  const id = t.partId;
  const b = new K.Board();
  const { x, y, z } = t.at;
  const w = 2.28;
  const half = 2.12;
  const D = t.D;
  const leaf = (lever) => {
    for (let i = 0; i < 4; i++) b.box(-1.44 + i * 0.96, 0, w / 2, 0.15, 0.15, w, { bevel: 0.04 });
    for (const q of [0.06, w - 0.1]) b.box(0, 0, q, 2 * half, 0.2, 0.2, { bevel: 0.05 });
    if (lever) {
      b.box(0, 0, 0, 4.2, 0.24, 0.24, { bevel: 0.08 });
      b.box(D.x - x, 0, -0.62, 0.2, 0.24, 1.3, { bevel: 0.06 });
      b.turned(
        [
          [0, -0.16],
          [0.2, -0.16, 1],
          [0.2, 0.16, 1],
          [0, 0.16],
        ],
        18,
        { at: K.at(D.x - x, 0, -1.2, 0, 0, PI / 2) },
      );
    }
    const o = [b.take('brass')];
    for (const s of [-1, 1])
      o.push(...stripes(K, w - 0.06, 0.4, K.at(s * (half + 0.02), 0.02, w / 2, 0, (s * PI) / 2, 0)));
    return o;
  };
  const A = ctx.moving(id, leaf(true));
  const B = ctx.moving(id, leaf(false));
  for (const g of [A, B]) g.rotation.order = 'YXZ';
  A.position.set(x, y, z - w);
  B.position.set(x, y, z + w);
  B.rotation.y = PI;
  const dish = stirrup(ctx, t);
  const n = 16;
  const links = many(ctx, id, linkParts(K), n, { shadow: false, ball: [D.x, y - 1.5, D.z, 4] });
  let last = -1;
  let sw = 0;
  let sv = 0;
  return {
    tick(dt, time) {
      const a = 1.5 * t.u + 0.06 * t.knock * sin(time * 50);
      const up = 0.12 * t.knock * (1 - t.u);
      const down = 0.55 * max(0, t.u - 0.75) * 4;
      A.rotation.x = B.rotation.x = -a;
      A.position.y = B.position.y = y + up - down * 0.3;
      sv += (-sw * 30 - sv * 2.2 + (D.squeezed < 0.1 ? 6 : 0)) * min(dt, 0.05);
      sw += sv * min(dt, 0.05);
      dish.position.set(D.x, D.y, D.z);
      dish.rotation.y = 0.5 + sw * 0.1;
      const ly = y + up - down * 0.3 - 1.2 * sin(a);
      const lz = z - w - 1.2 * cos(a);
      const from = D.y + 2;
      const key = ly + D.y;
      if (key === last) return;
      last = key;
      const L = ly - from;
      for (let i = 0; i < n; i++) {
        const q = (i + 0.4) * 0.24;
        if (q < L)
          links.put(i, pose(D.x, from + q, D.z + ((lz - D.z) * q) / max(0.2, L), 0, i & 1 ? PI / 2 : 0, 0, 0.8));
        else links.hide(i);
      }
      links.done();
    },
  };
};
