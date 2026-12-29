// A roller over a belt, in steel or in a coat of sponge.

import { gear, small } from '../../view/shapes/fittings.js';
import { pose, share } from '../../view/shapes/instanced.js';
import { HUB, LEN, R, bead, calmOr, cheeks, drum, spongeRoll } from './roller.js';

const { PI, sin, max, hypot, min } = Math;

const plumeParts = (K) => [
  K.soft(
    'slime',
    'plume',
    (x, y, z) => {
      const h = y / 1.6;
      const bend = 0.45 * h * h;
      const d = hypot(x + bend, z + 0.1 * sin(h * 4)) - (0.24 - 0.15 * h + 0.05 * sin(h * 9));
      let a = y < 1.45 ? d : hypot(x + bend, y - 1.45, z) - 0.1;
      a = K.melt(a, K.ball(x, y, z, -0.52, 1.72, 0.02, 0.15), 0.22);
      a = K.melt(a, K.ball(x, y, z, -0.12, 1.25, 0.16, 0.1), 0.12);
      return max(a, -y - 0.05) * 0.8;
    },
    [
      [-0.85, -0.05, -0.45],
      [0.4, 1.95, 0.45],
    ],
    0.11,
  ),
];

const plume = (ctx, id) => share(ctx, id, 'plume', plumeParts, 8, { shadow: false });

export const wringer = (ctx, t) => {
  const id = t.partId;
  const { x, y, z } = t.at;
  const half = t.wide / 2;
  const D = t.soft ? share(ctx, id, 'roll', spongeRoll, 4) : drum(ctx, id);
  const d = D.take();
  const B = bead(ctx, id);
  const k = B.take();
  const wet = ctx.L.things.some((o) => o.view === 'belt' && o.bumps.length && o.rollers.includes(x) && o.at.z === z);
  const F = wet && plume(ctx, id);
  const f = wet && F.take(4);
  const G = gear(ctx, id);
  const H = small(ctx, id);
  const g = G.take();
  const h = H.take();
  const c = cheeks(ctx, id, x, y, z, half);
  let jolt = 0;
  return {
    tick(dt, time) {
      const a = (t.speed * time) / R;
      const side = z + half + 0.36 + 0.36;
      jolt = max(0, t.ouch * 2);
      const shake = jolt * 0.05 * sin(time * 70);
      D.m.put(d, pose(x, y + HUB + shake, z, 0, 0, t.dir * a, 1, 1, t.wide / LEN - 0.03));
      D.m.done();
      G.m.put(g, pose(x, y + HUB, side, 0, 0, t.dir * a));
      G.m.done();
      H.m.put(h, pose(x + 0.42 * t.dir, y + HUB - 0.7, side, 0, 0, (-t.dir * a * 14) / 9 + 0.2));
      H.m.done();
      B.m.put(
        k,
        pose(
          x - t.dir * 0.52,
          y - 0.02 + 0.03 * sin(time * 5),
          z,
          0,
          0,
          t.dir * time * 1.5,
          1 + 0.18 * sin(time * 3.1) + t.near * 0.35,
          1 + 0.15 * sin(time * 4.3),
          1,
        ),
      );
      B.m.done();
      if (wet) {
        const q = t.squirt > 0 ? sin(min(1, (0.62 - t.squirt) / 0.62) * PI) ** 0.6 : 0;
        for (let i = 0; i < 4; i++) {
          if (q)
            F.m.put(
              f + i,
              pose(
                x - t.dir * 0.45,
                y + 0.3,
                z + (i - 1.5) * 1.12,
                0,
                (t.dir > 0 ? 0 : PI) + (i - 1.5) * 0.3,
                0,
                1 + 0.2 * q,
                q * (1.35 + 0.22 * sin(i * 2.3)),
                1 + 0.2 * q,
              ),
            );
          else F.m.hide(f + i);
        }
        F.m.done();
      }
      const on = t.near < 0.35 || calmOr(ctx, time, 9);
      c.lamps[0]?.set(on);
      c.lamps[1]?.set(on);
    },
  };
};
