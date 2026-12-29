// The old duck: a foam body with two dark eyes. She wobbles when she is squeezed.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { max, sin, hypot } = Math;

export const duck = (ctx, t) => {
  const K = ctx.shape;
  const { ball, melt } = K;
  const g = ctx.moving(t.partId, [
    K.soft(
      'foam',
      'duck',
      (x, y, z) => {
        let d = melt(hypot(x, (y - 0.8) * 1.25, z * 0.8) - 1.05, ball(x, y, z, 0.05, 2.0, 0.75, 0.66), 0.35);
        d = melt(d, hypot(x * 1.2, y - 1.25, z + 1.4) - 0.36, 0.4);
        return (
          max(d, -y) * 0.8 + 0.07 * (K.noise(x * 2.7, y * 2.7, z * 2.7) - 0.5) + 0.04 * K.noise(x * 6, y * 6, z * 6)
        );
      },
      [
        [-1.3, -0.05, -1.9],
        [1.3, 2.8, 1.6],
      ],
      0.09,
    ),
    K.soft(
      'amber',
      'bill',
      (x, y, z) => hypot(x * 0.7, (y - 1.9) * 2.4, z - 1.55) - 0.36,
      [
        [-0.6, 1.6, 1.1],
        [0.6, 2.2, 2.0],
      ],
      0.06,
    ),
    K.own(
      'black',
      'eyes',
      mergeGeometries([-1, 1].map((s) => new T.SphereGeometry(0.1, 14, 10).translate(s * 0.4 + 0.05, 2.2, 1.24))),
    ),
  ]);
  g.position.set(t.at.x, t.at.y - 0.05, t.at.z);
  return {
    tick(_, time) {
      const q = t.wob * t.wob * sin((1 - t.wob) * 26 + 1.57) * 0.3;
      g.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5);
      g.rotation.set(0.04, 1.9, 0.12 + q * 0.3 + 0.01 * sin(time * 0.7));
    },
  };
};
