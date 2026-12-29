// Loose sponges to carry: a dry cube, and a coat of slime that grows on it as it gets wet.
import { many, pose } from '../../view/shapes/rooms.js';

const { max, sin, min } = Math;

export const blocks = (ctx, t) => {
  const K = ctx.shape;
  const parts = [
    K.soft(
      'foam',
      'block',
      (x, y, z) =>
        K.brick(x, y, z, 0, 0.48, 0, 1.0, 0.94, 1.0, 0.2) +
        0.09 * (K.noise(x * 2.3 + 4, y * 2.3, z * 2.3) - 0.5) +
        0.035 * K.noise(x * 7, y * 7, z * 7),
      [
        [-0.62, -0.1, -0.62],
        [0.62, 1.08, 0.62],
      ],
      0.07,
    ),
  ];
  const coat = [
    K.soft(
      'slime',
      'coat',
      (x, y, z) => {
        const a =
          K.brick(x, y, z, 0, 0.48, 0, 1.06, 1.0, 1.06, 0.24) + 0.09 * (K.noise(x * 2.3 + 4, y * 2.3, z * 2.3) - 0.5);
        return max(a, -(y - 0.52 - 0.3 * (K.noise(x * 3.1 + 9, z * 3.1, 2) - 0.35)));
      },
      [
        [-0.66, 0, -0.66],
        [0.66, 1.14, 0.66],
      ],
      0.07,
    ),
  ];
  const dry = many(ctx, t.partId, parts, 8);
  const wet = many(ctx, t.partId, coat, 8);
  return {
    tick(_, time) {
      let n = 0;
      let w = 0;
      for (const b of t.list) {
        if (b.mode === 'eaten') continue;
        const jaw = b.mode === 'throat';
        const q = b.squash;
        const f = 1 + 0.16 * b.w + (b.pulled ? 0.05 * sin(time * 40 + b.i) : 0);
        const sy = f * (1 - 0.45 * q);
        const sx = f * (1 + 0.22 * q);
        const m = pose(
          b.x,
          b.y - (b.mode === 'held' ? 0.05 : 0) + (jaw ? 0.4 : 0),
          b.z,
          b.mode === 'air' || b.mode === 'flown' ? b.yaw : 0,
          b.yaw,
          0,
          sx,
          sy,
          sx,
        );
        dry.put(n++, m);
        if (b.w > 0.12) {
          const k = min(1, b.w * 1.3);
          wet.put(
            w++,
            pose(
              b.x,
              b.y + (1 - k) * 0.5 * sy,
              b.z,
              b.mode === 'flown' ? b.yaw : 0,
              b.yaw,
              0,
              sx * (0.94 + 0.06 * k),
              sy * (0.55 + 0.45 * k),
              sx * (0.94 + 0.06 * k),
            ),
          );
        }
      }
      dry.show(n);
      wet.show(w);
    },
  };
};
