// The bursting seam: a riveted band on the glass with a row of brass lids. They rattle, one after the other flies off, and out it comes.

import { brass, face, lathe, many, spray } from '../../view/shapes/melted.js';
import { beamSkin } from './jet.js';

const { PI, sin, cos, max, min, floor, abs } = Math;

// A riveted band along the glass.
function band(ctx, t) {
  const id = t.partId;
  const q = t.seams;
  const n = q.length;
  const { shape: K } = ctx;
  const { x: X, z: Z } = t.at;
  const step = (9.3 * PI) / 180;
  const line = (u) => {
    const g = u * n - 0.5;
    const f = max(0, min(n - 1.001, g));
    const i = floor(f);
    return [q[0].yaw - g * step, q[i].y + (q[i + 1].y - q[i].y) * (f - i)];
  };
  ctx.still(
    id,
    [
      [0.42, 0.13, 'violet'],
      [0.16, 0.19, 'steel'],
    ].map(([h, out, kind]) =>
      face(
        K.skin(
          kind,
          'band',
          (u, v) => {
            const [a, y] = line(u);
            const o = (v - 0.5) * 2;
            const r = 10.02 + out * (1 - o ** 8);
            return [X + r * sin(a), y + o * h, Z + r * cos(a)];
          },
          90,
          8,
        ),
        4 * 91 + 45,
        [sin(line(0.5)[0]), 0, cos(line(0.5)[0])],
      ),
    ),
  );
}

function holesAndCollars(ctx, t) {
  const { shape: K } = ctx;
  const id = t.partId;
  const q = t.seams;
  const collar = new K.Board();
  const holes = [];
  for (const s of q) {
    const at = K.at(s.x, s.y, s.z, 0, s.yaw, 0).multiply(K.at(0, 0, 0, PI / 2, 0, 0));
    collar.turned(
      [
        [0.42, -0.05],
        [0.78, -0.02, 0.6],
        [0.8, 0.14, 1],
        [0.7, 0.26, 1],
        [0.52, 0.26, 0.8],
        [0.46, 0.12],
      ],
      26,
      { at },
    );
    holes.push(
      lathe(
        K,
        'dark',
        [
          [0.47, 0.14],
          [0, 0.14],
        ],
        20,
        at,
      ),
    );
  }
  ctx.still(id, [collar.take('violet'), ...holes]);
}

function lidsOn(ctx, t) {
  const id = t.partId;
  const { shape: K } = ctx;
  const q = t.seams;
  const n = q.length;
  const lids = many(
    ctx,
    id,
    [
      lathe(
        K,
        'brass',
        [
          [0, 0],
          [0.66, 0, 0.6],
          [0.68, 0.1, 1],
          [0.6, 0.2, 1],
          [0.3, 0.24],
          [0.22, 0.4, 1],
          [0, 0.42],
        ],
        24,
      ),
    ],
    n,
  );
  return lids;
}

export const seams = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx;
  const id = t.partId;
  const q = t.seams;
  const n = q.length;
  const S = spray(ctx);
  band(ctx, t);
  holesAndCollars(ctx, t);
  const lids = lidsOn(ctx, t);
  const beams = many(ctx, id, [beamSkin(K)], n);
  let drip = 0;
  return {
    tick(dt, time) {
      let m = 0;
      for (let i = 0; i < n; i++) {
        const s = q[i];
        const c = sin(s.yaw);
        const d = cos(s.yaw);
        const f = s.t;
        const r = 0.24 + (f ? 0.3 + 11 * f : 0.05 * s.warn * abs(sin(time * 34 + i)));
        if (f < 2)
          lids.set(
            i,
            s.x + c * r,
            s.y + (f ? 5 * f - 11 * f * f : 0),
            s.z + d * r,
            1,
            1,
            1,
            s.yaw + 0.12 * s.warn * sin(time * 41 + i),
            PI / 2 + f * 9,
            0,
          );
        else lids.set(i, 0, -50, 0, 0.001);
        if (s.k > 0.04)
          beams.set(
            m++,
            s.x + c * 0.2,
            s.y,
            s.z + d * 0.2,
            s.k * (1 + 0.08 * sin(time * 40 + i)),
            s.k,
            5.2 * s.k,
            s.yaw,
          );
        if (s.warn > 0.3 && Math.random() < dt * 9 * s.warn)
          S(s.x + c * 0.4, s.y - 0.5, s.z + d * 0.4, 1, { vx: c * 2, vz: d * 2, spread: 0.8, size: 0.1, life: 0.6 });
      }
      if ((drip -= dt) < 0 && m) {
        drip = 0.05;
        const s = q[floor(Math.random() * n)];
        if (s.k > 0.3)
          S(s.x + sin(s.yaw) * 4.6 * s.k, s.y - 0.4, s.z + cos(s.yaw) * 4.6 * s.k, 4, {
            vx: sin(s.yaw) * 5,
            vz: cos(s.yaw) * 5,
            vy: 1,
            spread: 1.6,
            size: 0.2,
            life: 0.9,
          });
      }
      lids.show(n);
      lids.done();
      beams.show(m);
      beams.done();
    },
  };
};
