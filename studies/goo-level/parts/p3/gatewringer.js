// The wringer that opens and closes: a portal, the drum hangs in a yoke on two pistons.

import { gear, lampAt, small, stripes } from '../../view/shapes/fittings.js';
import { pose, share } from '../../view/shapes/instanced.js';
import { HUB, LEN, R, bead, calmOr, drum } from './roller.js';

const { PI, sin } = Math;

// The portal.
function hood(ctx, t) {
  const K = ctx.shape;
  const board = new K.Board();
  const { x, y, z } = t.at;
  const id = t.partId;
  const half = t.wide / 2;
  for (const s of [-1, 1]) {
    const e = z + s * (half + 0.42);
    board.box(x, y + 5.55, e, 1.6, 1.5, 0.5, { bevel: 0.07 });
    if (s < 0) continue; // it hangs from its far side only: from the north one sees right under it
    for (const q of [-1, 1]) {
      board.box(x + q * 0.72, y + 2.3, e, 0.26, 7.8, 0.5, { bevel: 0.07 });
      board.box(x + q * 0.72, y + 5.1, e + 0.1, 0.36, 2.6, 0.7, { bevel: 0.09 });
    }
    board.box(x, y - 0.75, e, 1.5, 1.3, 0.5, { bevel: 0.07 });
    board.box(x, y - 1.35, e, 2.1, 0.5, 0.8, { bevel: 0.07 });
  }
  // The box on top is hollow: the yoke goes up into it.
  for (const s of [-1, 1]) board.box(x + s * 0.72, y + 5.45, z, 0.22, 1.5, t.wide + 1.3, { bevel: 0.06 });
  board.box(x, y + 6.3, z, 1.8, 0.36, t.wide + 1.7, { bevel: 0.08 });
  ctx.still(id, [board.take('violet')]);
}

// Stripes, the two pistons on top, bolts and rails.
function hoodTrim(ctx, t) {
  const id = t.partId;
  const K = ctx.shape;
  const board = new K.Board();
  const { x, y, z } = t.at;
  const half = t.wide / 2;
  for (const s of [-1, 1]) {
    ctx.still(id, stripes(K, t.wide - 0.3, 0.34, K.at(x + s * 0.86, y + 4.98, z, 0, (s * PI) / 2, 0)));
    for (const e of [-1.4, 1.4])
      board.turned(
        [
          [0, 0],
          [0.34, 0, 0.5],
          [0.36, 0.05, 1],
          [0.36, 0.7, 1],
          [0.3, 0.78, 0.7],
          [0.14, 0.8],
          [0.12, 0.95, 0.7],
          [0, 0.95],
        ],
        28,
        { at: K.at(x, y + 6.45, z + e) },
      );
  }
  ctx.still(id, [board.take('black')]);
  for (const s of [-1, 1])
    for (const [q, u] of s < 0
      ? [
          [-0.4, 5.55],
          [0.4, 5.55],
        ]
      : [
          [-0.72, 0.9],
          [0.72, 0.9],
          [-0.72, 2.4],
          [0.72, 2.4],
          [0, 5.55],
          [0, -0.7],
        ])
      board.turned(
        [
          [0, 0],
          [0.09, 0],
          [0.09, 0.04, 1],
          [0.05, 0.08, 0.7],
          [0, 0.08],
        ],
        16,
        { at: K.at(x + q, y + u, z + s * (half + 0.67), (s * PI) / 2, 0, 0) },
      );
  for (const s of [1]) board.box(x, y + 2.3, z + s * (half + 0.14), 0.34, 4.9, 0.07, { bevel: 0.02 });
  ctx.still(id, [board.take('steel')]);
}

// What the drum hangs in, with its two rods.
function takeYoke(ctx, t) {
  const id = t.partId;
  const K = ctx.shape;
  const board = new K.Board();
  const half = t.wide / 2;
  const Y = share(
    ctx,
    id,
    'yoke' + t.wide,
    () => {
      board.box(0, 1.42, 0, 1.02, 0.74, t.wide - 0.35, { bevel: 0.07 });
      for (const s of [-1, 1]) board.box(0, 0.5, s * (half - 0.06), 0.62, 1.7, 0.16, { bevel: 0.05 });
      const v = board.take('violet');
      for (const e of [-1.4, 1.4])
        board.turned(
          [
            [0.17, 1.7],
            [0.17, 5.4],
          ],
          20,
          { at: K.at(0, 0, e) },
        );
      return [v, board.take('steel')];
    },
    4,
  );
  return Y;
}

function hoodLamps(ctx, t) {
  const id = t.partId;
  const { x, y, z } = t.at;
  const half = t.wide / 2;
  const lamps = [-1, 1].flatMap((s) =>
    [-1, 1].map((e) =>
      lampAt(
        ctx,
        id,
        x + s * (e < 0 ? 0.85 : 0.87),
        y + (e < 0 ? 5.6 : 3.05),
        z + e * (half + (e < 0 ? 0.2 : 0.42)),
        0,
        (-s * PI) / 2,
      ),
    ),
  );
  return lamps;
}

export const gatewringer = (ctx, t) => {
  const id = t.partId;
  const { x, y, z } = t.at;
  const half = t.wide / 2;
  const D = drum(ctx, id);
  const d = D.take();
  const B = bead(ctx, id);
  const k = B.take();
  const G = gear(ctx, id);
  const g = G.take();
  const H = small(ctx, id);
  const h = H.take();
  hood(ctx, t);
  hoodTrim(ctx, t); // rails
  const Y = takeYoke(ctx, t);
  const yoke = Y.take();
  const lamps = hoodLamps(ctx, t);
  const l = ctx.light(id, '#ff9a2e', 26, [x, y + 3.4, z], 11);
  return {
    tick(dt, time) {
      const up = t.solid.top - 1.45;
      const a = (t.speed * time) / R;
      const shake = t.ouch * 0.08 * sin(time * 70);
      Y.m.put(yoke, pose(x, up + HUB - 0.55 + shake, z));
      Y.m.done();
      D.m.put(d, pose(x, up + HUB + shake, z, 0, 0, t.dir * a, 1, 1, t.wide / LEN - 0.09));
      D.m.done();
      G.m.put(g, pose(x, y + 2.4, z + half + 0.82, 0, 0, t.dir * a));
      G.m.done();
      H.m.put(h, pose(x + 0.45, y + 1.72, z + half + 0.82, 0, 0, (-t.dir * a * 14) / 9));
      H.m.done();
      if (t.open < 0.1)
        B.m.put(
          k,
          pose(
            x - t.dir * 0.52,
            y - 0.02,
            z,
            0,
            0,
            t.dir * time * 1.5,
            1.1 + 0.18 * sin(time * 3.1),
            1 + 0.15 * sin(time * 4.3),
            1,
          ),
        );
      else B.m.hide(k);
      B.m.done();
      const on = t.warn ? calmOr(ctx, time, 7) : t.open < 0.5;
      for (const q of lamps) q.set(on);
      l.on = on ? 1 : 0.12;
    },
  };
};
