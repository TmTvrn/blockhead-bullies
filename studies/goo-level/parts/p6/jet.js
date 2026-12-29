// The nozzles in the wall of the tank and their jets.

import { bolts, brass, face, lathe, spray } from '../../view/shapes/melted.js';

const { PI, sin, cos, sqrt, max, min } = Math;

// A rope of slime 1 m long along +z, to be stretched: thick, knotty, round at its end.
export const beamSkin = (K, r = 0.36) =>
  face(
    K.skin(
      'slime',
      'jet',
      (u, v) => {
        const a = u * 2 * PI;
        const z = v * 5.4;
        const w =
          r *
          (0.94 + 0.36 * v + 0.14 * sin(z * 2.3) + 0.19 * cos(3 * a + z * 1.4) + 0.14 * cos(5 * a - z * 2.1)) *
          (v > 0.94 ? sqrt(max(0, 1 - ((v - 0.94) / 0.06) ** 2)) : 1);
        return [w * cos(a), w * sin(a) - 0.02 * z * z, v];
      },
      18,
      20,
      true,
    ),
    6 * 19,
    [1, 0, 0],
  );

// The one that sweeps has a brass snout on a ball, so one sees which way it will go.
function brassSnout(ctx, t) {
  const { shape: K } = ctx;
  const id = t.partId;
  const b = new K.Board();
  b.turned(
    [
      [0.3, -0.1],
      [0.5, 0.1, 0.6],
      [0.44, 0.45],
      [0.36, 0.8, 0.7],
      [0.46, 0.86, 1],
      [0.46, 1.02, 1],
      [0.34, 1.06, 1],
      [0.3, 0.8],
    ],
    30,
    { at: K.at(0, 0, 0, PI / 2, 0, 0) },
  );
  for (const x of [-0.5, 0.5]) b.box(x, 0, 0.42, 0.12, 0.16, 0.5, { bevel: 0.04 });
  brass(ctx);
  const snout = ctx.moving(id, [b.take('brass')]);
  snout.position.set(t.at.x, t.at.y, t.at.z);
  return snout;
}

function nozzle(ctx, t) {
  const { shape: K } = ctx;
  const q = PI / 2;
  const id = t.partId;
  const b = new K.Board();
  b.turned(
    [
      [0.34, -0.3],
      [0.86, -0.3, 0.6],
      [0.9, -0.2, 1],
      [0.9, -0.02, 1],
      [0.7, 0.06, 0.8],
      [0.62, 0.1],
      [0.62, 0.34, 0.8],
      [0.72, 0.4, 1],
      [0.72, 0.56, 1],
      [0.6, 0.62, 0.8],
      [0.42, 0.62, 0.8],
      [0.4, 0.1],
    ],
    36,
    { at: K.at(0, 0, 0, q, 0, 0) },
  );
  const at = K.at(t.at.x, t.at.y, t.at.z, 0, t.yaw, 0);
  ctx.still(
    id,
    [
      b.take('violet'),
      lathe(
        K,
        'dark',
        [
          [0, 0.1],
          [0.41, 0.1],
          [0.41, 0.14],
          [0, 0.14],
        ],
        28,
        K.at(0, 0, 0, q, 0, 0),
      ),
      lathe(
        K,
        'steel',
        [
          [0.42, 0.6],
          [0.44, 0.66, 1],
          [0.54, 0.66, 1],
          [0.58, 0.6],
        ],
        36,
        K.at(0, 0, 0, q, 0, 0),
      ),
      ...bolts(
        K,
        Array.from({ length: 6 }, (_, i) => K.at(0.79 * sin((i * PI) / 3), 0.79 * cos((i * PI) / 3), -0.01, q, 0, 0)),
        0.07,
      ),
    ],
    at,
  );
}

function swelling(ctx, t) {
  const id = t.partId;
  const { shape: K } = ctx;
  const ball = ctx.moving(id, [
    face(
      K.skin(
        'slime',
        'swell',
        (u, v) => {
          const a = u * 2 * PI;
          const p = (v - 0.5) * PI;
          return [cos(p) * cos(a), cos(p) * sin(a), sin(p)];
        },
        16,
        10,
        true,
      ),
      5 * 17,
      [1, 0, 0],
    ),
  ]);
  return ball;
}

export const jet = (ctx, t) => {
  const { shape: K } = ctx;
  const id = t.partId;
  nozzle(ctx, t);
  const beam = ctx.moving(id, [beamSkin(K)]);
  const ball = swelling(ctx, t);
  const S = spray(ctx);
  const LONG = 5.4 * t.long;
  let k = 0;
  let n = 0;
  beam.position.set(t.at.x, t.at.y, t.at.z);
  const snout = t.swing ? brassSnout(ctx, t) : null;
  return {
    tick(dt, time) {
      k += ((t.on ? 1 : 0) - k) * min(1, dt * (t.on ? 16 : 9));
      const yaw = t.yaw + t.turn;
      const sx = sin(yaw);
      const sz = cos(yaw);
      beam.visible = k > 0.03;
      const w = 1 + 0.07 * sin(time * 41);
      beam.rotation.set(0, yaw, 0);
      if (snout) snout.rotation.y = yaw;
      beam.scale.set(w * (0.5 + 0.5 * k), w * (0.5 + 0.5 * k), LONG * k * (t.weak ? 0.5 : 1));
      const s = t.on ? 0.42 : t.warn * (0.44 + 0.05 * sin(time * 38));
      ball.visible = !snout && (t.warn > 0 || k > 0.1);
      ball.position.set(t.at.x + sx * 0.5, t.at.y, t.at.z + sz * 0.5);
      ball.rotation.y = yaw;
      ball.scale.set(s, s, s * (1 + 0.5 * t.warn));
      if (t.on && (n -= dt) < 0) {
        n = 0.06;
        const f = LONG * 0.8 * k * (t.weak ? 0.5 : 1);
        S(t.at.x + sx * f, t.at.y - 0.3 * min(1, t.long * 2), t.at.z + sz * f, t.long < 1 ? 2 : 3, {
          vx: sx * (t.long < 1 ? -2 : 6),
          vz: sz * (t.long < 1 ? -2 : 6),
          vy: 1,
          spread: 1.5,
          size: 0.17,
          life: 0.8,
        });
      }
    },
  };
};
