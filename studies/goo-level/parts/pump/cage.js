// The cage nobody locked.

const { sin } = Math;

export const cage = (ctx, t) => {
  const K = ctx.shape;
  const id = t.partId;
  const { x, y, z } = t.at;
  const b = new K.Board();
  const m = K.at(x, y, z);
  b.box(0, 0.06, 0, 1.7, 0.12, 1.6, { bevel: 0.04 });
  b.box(0, 1.9, 0, 1.7, 0.14, 1.6, { bevel: 0.05 });
  ctx.still(id, [b.take('violet')], m);
  for (const [a, c, n, dx, dz] of [
    [-0.78, -0.72, 6, 0.31, 0],
    [-0.78, -0.72, 5, 0, 0.36],
    [-0.78, 0.72, 6, 0.31, 0],
  ])
    for (let i = 0; i < n; i++)
      b.turned(
        [
          [0.045, 0.1],
          [0.045, 1.86],
        ],
        10,
        { at: K.at(a + i * dx, 0, c + i * dz) },
      );
  ctx.still(id, [b.take('steel')], m);
  // no lock: the door leans open a hand's breadth all the time
  for (let i = 0; i < 5; i++)
    b.turned(
      [
        [0.045, -0.86],
        [0.045, 0.86],
      ],
      10,
      { at: K.at(0, 0, 0.1 + i * 0.32) },
    );
  for (const s of [-1, 1]) b.box(0, s * 0.84, 0.74, 0.09, 0.09, 1.46, { bevel: 0.02 });
  const door = ctx.moving(id, [b.take('steel')]);
  door.position.set(x + 0.8, y + 0.98, z - 0.72);
  return {
    tick(_, time) {
      door.rotation.y = 0.16 + 0.02 * sin(time * 1.3) + t.open * 1.5;
    },
  };
};
