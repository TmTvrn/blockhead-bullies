// A hand wheel on a bent post. It turns when it is punched.

const { sin, cos, exp } = Math;

export const pitvalve = (ctx, t) => {
  const K = ctx.shape;
  const { x, y, z } = t.at;
  const f = y - 1.3;
  const b = new K.Board();
  const m = K.at(x, f, z, 0, t.yaw ?? 0, 0);
  b.hose(
    [
      [0, 0, -0.2],
      [0, 0.9, -0.2],
      [0, 1.22, -0.12],
      [0, 1.3, 0.12],
    ],
    0.16,
    16,
    {},
  );
  b.turned(
    [
      [0.5, 0],
      [0.48, 0.12, 1],
      [0.24, 0.18, 0.7],
      [0.17, 0.3],
    ],
    32,
    { at: K.at(0, 0, -0.2) },
  );
  ctx.still(t.partId, [b.take('violet')], m);
  const v = ctx.bring(t.partId, 'valve');
  v.root.position.set(x + sin(t.yaw ?? 0) * 0.1, y, z + cos(t.yaw ?? 0) * 0.1);
  v.root.rotation.y = t.yaw ?? 0;
  v.root.scale.setScalar(0.82);
  let a = 0;
  let w = 0;
  return {
    tick(dt) {
      if (t.spun !== undefined) {
        if (t.spun < 0.05) w = 14;
        t.spun += dt;
      }
      w *= exp(-2.4 * dt);
      a += w * dt;
      if (v.nodes.wheel) v.nodes.wheel.rotation.z = a;
    },
  };
};
