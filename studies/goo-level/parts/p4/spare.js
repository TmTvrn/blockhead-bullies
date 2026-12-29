// The slinger's sponge when it lies about: a cube one can lift and stuff back into his spoon. It breathes, so that hands find it.

const { sin } = Math;

export const spare = (ctx, t) => {
  const K = ctx.shape;
  const c = t.cube;
  const g = ctx.moving(t.partId, [
    K.soft(
      'foam',
      'cube',
      (x, y, z) =>
        K.brick(x, y, z, 0, 0.44, 0, 0.86, 0.86, 0.86, 0.17) +
        0.08 * (K.noise(x * 2.7 + 3, y * 2.7, z * 2.7) - 0.5) +
        0.035 * K.noise(x * 7, y * 7, z * 7),
      [
        [-0.54, -0.08, -0.54],
        [0.54, 0.96, 0.54],
      ],
      0.075,
    ),
  ]);
  g.position.set(c.x, c.y, c.z);
  return {
    tick(_, time) {
      g.visible = c.on;
      if (!c.on) return;
      const q = c.squash;
      const b = c.age > 0.6 ? 0.03 * sin(time * 4) : 0;
      g.position.set(c.x, c.y, c.z);
      g.rotation.y = c.yaw;
      g.scale.set(1 + 0.25 * q - b, 1 - 0.45 * q + b, 1 + 0.25 * q - b);
    },
  };
};
