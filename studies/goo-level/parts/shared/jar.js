// jar: thing { friend, target }. A little one sits in it. Hit it: the glass bursts (view/fx.js), the lid flies off spinning.
const { sin, cos, PI, min, max, hypot } = Math;

export const jar = (ctx, t) => {
  const K = ctx.shape;
  const { at } = t;
  const g = ctx.moving(t.partId, glass(K));
  const l = ctx.moving(t.partId, lidParts(K));
  g.position.set(at.x, at.y, at.z);
  l.position.set(at.x, at.y + 1.66, at.z);
  let age = -1;
  return {
    tick(dt, time) {
      const dead = t.target.dead;
      if (dead && age < 0) age = 0;
      if (!dead) {
        age = -1;
        const d = hypot(ctx.L.me.x - at.x, ctx.L.me.z - at.z);
        const k = d < 9 && !ctx.calm ? 0.02 * max(0, sin(time * 9.4)) : 0;
        g.rotation.z = k;
        l.rotation.set(0, 0, k * 2);
        l.position.y = at.y + 1.66 + k;
      }
      g.visible = !dead;
      l.visible = !dead || age < 1.5;
      if (dead && age < 1.5) {
        age += dt;
        l.position.set(at.x + age * 1.4, at.y + 1.66 + 7 * age - 9 * age * age, at.z + age * 0.9);
        l.rotation.set(age * 9, 0, age * 6);
        l.scale.setScalar(max(0.001, min(1, (1.5 - age) * 3)));
      }
    },
  };
};

function glass(K) {
  const board = new K.Board();
  const out = [];
  board.turned(
    [
      [0.6, 0.1],
      [0.7, 0.1, 0.4],
      [0.74, 0.18, 1],
      [0.74, 1.34, 0.3],
      [0.66, 1.52, 0.5],
      [0.58, 1.56, 0.8],
      [0.58, 1.66, 1],
      [0.54, 1.66, 0.8],
      [0.54, 1.54],
      [0.62, 1.49],
      [0.69, 1.32],
      [0.69, 0.2],
      [0.6, 0.14],
    ],
    40,
    {},
  );
  out.push(board.take('clear'));
  board.turned(
    [
      [0, 0],
      [0.82, 0],
      [0.84, 0.05, 1],
      [0.8, 0.13, 1],
      [0, 0.13],
    ],
    36,
    {},
  );
  out.push(board.take('violet'));
  for (let i = 0; i < 3; i++) K.screw(out, sin(i * 2.1) * 0.78, 0.11, cos(i * 2.1) * 0.78, 0.045);
  return out;
}

function lidParts(K) {
  const lid = new K.Board();
  const cap = [];
  lid.turned(
    [
      [0, 0],
      [0.64, 0],
      [0.66, 0.03, 1],
      [0.66, 0.17, 1],
      [0.6, 0.22, 0.6],
      [0.14, 0.24],
      [0, 0.24],
    ],
    32,
    {},
  );
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * PI;
    lid.box(sin(a) * 0.665, 0.1, cos(a) * 0.665, 0.04, 0.13, 0.03, { bevel: 0.01, at: K.at(0, 0, 0) });
  }
  cap.push(lid.take('violet'));
  for (const [x, z] of [
    [0, 0],
    [0.26, 0.1],
    [-0.2, 0.22],
    [-0.1, -0.28],
    [0.22, -0.2],
  ]) {
    lid.turned(
      [
        [0, 0.236],
        [0.05, 0.236],
        [0.05, 0.245],
        [0, 0.245],
      ],
      12,
      { at: K.at(x, 0, z) },
    );
  }
  cap.push(lid.take('dark'));
  return cap;
}
