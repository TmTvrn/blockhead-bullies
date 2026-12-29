// A turntable under every sponge of the exam, with a spout that shows where it squirts; its arrow burns while it is worth a punch.
// Each has its own field of the lid, framed in brass; the frame lights up when its third of the wheel is done.

import { brass, face, lathe } from '../../view/shapes/melted.js';

const { PI, cos, sin, hypot, atan2 } = Math;

function tableFoot(ctx, t) {
  const id = t.partId;
  const { shape: K } = ctx;
  const { x, y, z } = t.at;
  ctx.still(
    id,
    [
      lathe(
        K,
        'violet',
        [
          [1.3, 0],
          [1.72, 0, 0.5],
          [1.74, 0.08, 1],
          [1.66, 0.13, 1],
          [1.4, 0.13, 0.8],
          [1.34, 0.02],
        ],
        48,
      ),
    ],
    K.at(x, y, z),
  );
}

// The table itself, and its spout: an open trough that narrows, inside and outside.
function turntable(ctx) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const out = [];
  b.turned(
    [
      [0, 0.02],
      [1.36, 0.02],
      [1.36, 0.06, 1],
      [0, 0.07],
    ],
    44,
    {},
  );
  for (const s of [-1, 1])
    b.hose(
      [
        [s * 0.5, 0.04, 1.42],
        [s * 0.5, 0.5, 1.5],
        [s * 0.42, 0.72, 1.6],
      ],
      0.075,
      10,
      { steps: 10 },
    );
  out.push(b.take('violet'));
  // the spout: an open trough that narrows, inside and outside
  for (const [r0, y0, d] of [
    [0.52, 0.62, 1],
    [0.58, 0.56, -1],
  ])
    out.push(
      face(
        K.skin(
          'brass',
          'spout',
          (u, v) => {
            const r = r0 - 0.2 * v;
            const th = (u - 0.5) * 3.5;
            return [r * sin(th), y0 + r * (1 - cos(th)) + 0.1 * v, 1.22 + 1.15 * v];
          },
          18,
          6,
        ),
        3 * 19 + 9,
        [0, d, 0],
      ),
    );
  return out;
}

function railFrame(ctx, f0, f1, kind, w, h) {
  const { shape: K } = ctx;
  const D = PI / 180;
  const r0 = 2.95;
  const r1 = 8.72;
  const line = [];
  for (let i = 0; i <= 14; i++) line.push([r1, f0 + ((f1 - f0) * i) / 14]);
  for (let i = 0; i <= 8; i++) line.push([r0, f1 - 6 - ((f1 - f0 - 12) * i) / 8]);
  line.push(line[0]);
  const c = new K.Board();
  for (let i = 1; i < line.length; i++) {
    const [p, a] = line[i - 1];
    const [q_, e] = line[i];
    const x0 = p * sin(a * D);
    const z0 = p * cos(a * D);
    const x1 = q_ * sin(e * D);
    const z1 = q_ * cos(e * D);
    c.box(0, 0, 0, w, h, hypot(x1 - x0, z1 - z0) + w * 0.9, {
      bevel: 0.008,
      at: K.at((x0 + x1) / 2, h / 2, (z0 + z1) / 2, 0, atan2(x1 - x0, z1 - z0), 0),
    });
  }
  return c.take(kind);
}

function arrows(ctx, t, kind, h) {
  const { shape: K } = ctx;
  const id = t.partId;
  const c = new K.Board();
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1])
      c.box(0, 0, 0, 0.56, 0.03, 0.17, { bevel: 0.01, at: K.at(s * 0.19, h, 2.1 + i * 0.5, 0, s * 0.75, 0) });
  return ctx.moving(id, [c.take(kind)]);
}

export const stand = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx;
  const id = t.partId;
  const { x, y, z } = t.at;
  tableFoot(ctx, t);
  const out = turntable(ctx);
  const S0 = t.sponge.deg;
  const [f0, f1] = S0 < 0 ? [-104, -26] : S0 < 1 ? [-10, 79] : [95, 150];
  ctx.still(id, [railFrame(ctx, f0, f1, 'brass', 0.15, 0.022)], K.at(0, y, -130));
  const done = ctx.moving(id, [railFrame(ctx, f0, f1, 'amber', 0.1, 0.034)]);
  done.position.set(0, y, -130);
  const g = ctx.moving(id, out);
  const off = arrows(ctx, t, 'dark', 0.018);
  const on = arrows(ctx, t, 'amber', 0.024);
  for (const o of [g, off, on]) o.position.set(x, y, z);
  return {
    tick(dt, time) {
      g.rotation.y = off.rotation.y = on.rotation.y = t.yaw;
      off.visible = !ctx.L.flags.drained;
      done.visible = t.sponge.task.done;
      on.visible = off.visible && t.lit > 0.5 && (time * 2.4) % 1 < 0.72;
    },
  };
};
