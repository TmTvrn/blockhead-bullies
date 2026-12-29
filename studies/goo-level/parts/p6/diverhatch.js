// The diver's hatch on the glass of the tank, and the bell he bobs in behind it.

import { bolts, brass, lathe, spray } from '../../view/shapes/melted.js';

const { PI, sin, cos, exp } = Math;

function hatchFrame(ctx, t, at) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const q = PI / 2;
  const id = t.partId;
  b.turned(
    [
      [0.86, -0.42],
      [1.2, -0.42, 0.6],
      [1.22, -0.1, 1],
      [1.1, 0.04, 1],
      [0.9, 0.06, 0.8],
      [0.86, -0.3],
    ],
    40,
    { at: K.at(0, 0, 0, q, 0, 0) },
  );
  for (const y of [-0.4, 0.4]) b.box(-1.16, y, 0.06, 0.3, 0.24, 0.26, { bevel: 0.05 });
  ctx.still(
    id,
    [
      b.take('violet'),
      lathe(
        K,
        'dark',
        [
          [0, -0.25],
          [0.88, -0.25],
          [0.88, -0.2],
          [0, -0.2],
        ],
        28,
        K.at(0, 0, 0, q, 0, 0),
      ),
      ...bolts(
        K,
        Array.from({ length: 8 }, (_, i) => {
          const a = ((i + 0.5) / 8) * 2 * PI;
          return K.at(1.06 * sin(a), 1.06 * cos(a), 0.05, q, 0, 0);
        }),
        0.08,
      ),
    ],
    at,
  );
}

function hatchDoor(ctx, t, at) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const q = PI / 2;
  const id = t.partId;
  const out = [];
  b.turned(
    [
      [0, 0],
      [0.86, 0, 0.6],
      [0.92, 0.08, 1],
      [0.88, 0.17, 1],
      [0.6, 0.27, 0.5],
      [0, 0.32],
    ],
    40,
    { at: K.at(1.1, 0, 0, q, 0, 0) },
  );
  for (const y of [-0.4, 0.4]) b.box(0.22, y, 0.12, 0.6, 0.18, 0.14, { bevel: 0.04 });
  b.turned(
    [
      [0, 0.2],
      [0.14, 0.2],
      [0.14, 0.52, 1],
      [0, 0.55],
    ],
    18,
    { at: K.at(1.1, 0, 0, q, 0, 0) },
  );
  for (let i = 0; i < 3; i++)
    b.box(1.1, 0, 0.47, 0.98, 0.13, 0.12, {
      bevel: 0.05,
      at: K.at(1.1, 0, 0, 0, 0, (i * PI) / 3).multiply(K.at(-1.1, 0, 0)),
    });
  out.push(
    b.take('brass'),
    lathe(
      K,
      'amber',
      [
        [0.5, 0.17],
        [0.53, 0.3, 1],
        [0.6, 0.3, 1],
        [0.64, 0.17],
      ],
      36,
      K.at(1.1, 0, 0, q, 0, 0),
    ),
  );
  const hinge = ctx.moving(id, out);
  at.clone()
    .multiply(K.at(-1.1, 0, 0.02))
    .decompose(hinge.position, hinge.quaternion, hinge.scale);
  hinge.userData.y = t.yaw;
  return hinge;
}

// A brass bell with a glass belly; he sits in it.
function diversBell(ctx, t) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const id = t.partId;
  b.turned(
    [
      [0.4, -0.9],
      [0.62, -0.84, 1],
      [0.62, -0.7, 1],
      [0.5, -0.62],
      [0.3, -0.72],
      [0, -0.74],
    ],
    26,
    {},
  );
  b.turned(
    [
      [0, 0.8],
      [0.26, 0.78, 1],
      [0.26, 0.92, 1],
      [0.1, 0.96],
      [0, 0.96],
    ],
    20,
    {},
  );
  b.hose(
    [
      [0.12, 0.92, 0],
      [0.1, 1.14, 0],
      [-0.1, 1.14, 0],
      [-0.12, 0.92, 0],
    ],
    0.045,
    8,
    { steps: 12 },
  );
  const bell = ctx.moving(id, [
    b.take('brass'),
    lathe(
      K,
      'clear',
      Array.from({ length: 17 }, (_, i) => {
        const a = -1.05 + (i / 16) * 2.35;
        return [0.86 * cos(a), 0.86 * sin(a) + 0.02];
      }),
      32,
    ),
  ]);
  return bell;
}

// The diver's hatch: a round brass door on the glass of the tank, and he himself in a ball of glass that bobs on the slime behind the pane.
export const diverhatch = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx;
  const id = t.partId;
  const S = spray(ctx);
  const at = K.at(t.at.x, t.at.y, t.at.z, 0, t.yaw, 0);
  hatchFrame(ctx, t, at);
  const hinge = hatchDoor(ctx, t, at);
  const bell = diversBell(ctx, t);
  const l = ctx.light(id, '#ffc15a', 9, [t.at.x, t.at.y + 1.4, t.at.z], 7);
  let n = 0;
  return {
    tick(dt, time) {
      const o = t.open;
      const wob = t.t > 0 ? 0.12 * exp(-t.t * 2.4) * sin(t.t * 17) : 0;
      hinge.rotation.set(0, hinge.userData.y - 1.95 * o - wob, 0);
      bell.visible = t.t < 0;
      bell.position.set(t.bell.x, t.bell.y, t.bell.z);
      bell.rotation.set(0.07 * sin(time * 1.4), t.bell.a, 0.09 * sin(time * 1.1));
      l.on = t.t < 0 ? 0.7 + 0.3 * sin(time * 2.4) : 1;
      const pull = o > 0.06 && t.t < 0;
      const gush = t.t >= 0 && t.t < 1.1;
      if ((pull || gush) && (n -= dt) < 0) {
        n = pull ? 0.12 : 0.03;
        const sx = sin(t.yaw);
        const sz = cos(t.yaw);
        S(
          t.at.x + sx * 0.3 + (pull ? 0.8 * sz : 0),
          t.at.y - 0.2,
          t.at.z + sz * 0.3 - (pull ? 0.8 * sx : 0),
          pull ? 2 : 5,
          {
            vx: sx * (pull ? 2 : 8),
            vz: sz * (pull ? 2 : 8),
            vy: 2,
            spread: pull ? 1 : 2.2,
            size: pull ? 0.1 : 0.22,
            life: 1,
          },
        );
      }
    },
  };
};
