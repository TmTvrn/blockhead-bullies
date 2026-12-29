// Cobra: the spit in the air and the two puddles.
import * as T from 'three';
import { many, pose } from '../../view/shapes/rooms.js';

const { sin, cos, min, hypot, atan2, max } = Math;

export const spit = (ctx, t) => {
  const f = t.boss ?? t.foe ?? t.at;
  const K = ctx.shape;
  const id = t.partId;
  const pud = many(
    ctx,
    id,
    [
      K.soft(
        'slime',
        'puddle',
        (x, y, z) => {
          const a = atan2(x, z);
          const r = 0.92 + 0.1 * sin(a * 3 + 1) + 0.06 * sin(a * 5);
          return hypot(max(0, hypot(x, z) - r + 0.1), y * 1.0) - 0.09;
        },
        [
          [-1.2, -0.12, -1.2],
          [1.2, 0.14, 1.2],
        ],
        0.07,
      ),
    ],
    2,
  );
  const drops = many(ctx, id, [{ kind: 'slime', geometry: new T.SphereGeometry(1, 14, 10) }], 16);
  return {
    tick() {
      let n = 0;
      let k = 0;
      for (const p of f.extra.puddles ?? []) {
        if (!(p.t < 2.8)) continue;
        const u = min(1, p.t / 0.18);
        const v = p.t < 2.2 ? 1 : max(0, 1 - (p.t - 2.2) / 0.6);
        const r = p.r * u * v;
        if (r > 0.03) pud.put(n++, pose(p.x, p.y + 0.02, p.z, 0, p.x, 0, r, 0.6 + 0.4 * v, r));
      }
      if (f.phase === 'strike' && f.age < 0.34) {
        const a = f.extra.aim;
        const hx = f.x + sin(f.yaw) * 1.0;
        const hz = f.z + cos(f.yaw) * 1.0;
        for (const s of [-1, 1])
          for (let i = 0; i < 7; i++) {
            const u = f.age / 0.3 - i * 0.07;
            if (u < 0 || u > 1) continue;
            const ox = cos(f.yaw) * s * 0.35 * (1 - u);
            const oz = -sin(f.yaw) * s * 0.35 * (1 - u);
            drops.put(
              k++,
              pose(
                hx + (a.x - hx) * u + ox,
                f.y + 2.3 * (1 - u) + 2.4 * u * (1 - u),
                hz + (a.z - hz) * u + oz,
                0,
                f.yaw,
                0,
                0.17 - i * 0.015,
                0.17 - i * 0.015,
                0.3,
              ),
            );
          }
      }
      pud.show(n);
      drops.show(k);
    },
  };
};
