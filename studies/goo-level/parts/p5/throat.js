// The throat of a lung: a horn on a bent pipe that comes out of the slime.
import * as T from 'three';
import { lathe, many, spray } from '../../view/shapes/melted.js';

const { sin, PI, cos, exp, min } = Math;

function hornOf(ctx, t, m) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const id = t.partId;
  b.turned(
    [
      [0.42, -0.9],
      [0.55, -0.9, 0.8],
      [0.6, -0.5],
      [0.78, 0.1],
      [1.12, 0.62],
      [1.5, 0.86, 0.6],
      [1.62, 0.95, 1],
      [1.6, 1.08, 1],
      [1.46, 1.12, 0.8],
      [1.1, 0.86],
      [0.74, 0.32],
      [0.5, -0.3],
      [0.44, -0.9],
    ],
    44,
    {},
  );
  const horn = ctx.moving(id, [
    b.take('violet'),
    lathe(
      K,
      'amber',
      [
        [1.52, 1.05],
        [1.5, 1.13, 1],
        [1.38, 1.07, 1],
        [1.24, 0.92],
      ],
      44,
    ),
    lathe(
      K,
      'dark',
      [
        [0, -0.2],
        [0.52, -0.2],
        [0.52, -0.16],
        [0, -0.16],
      ],
      24,
    ),
  ]);
  m.decompose(horn.position, horn.quaternion, horn.scale);
  return horn;
}

// The bent pipe goes down below the lowest the slime ever stands.
function pipeDown(ctx, t, m) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const id = t.partId;
  const back = new T.Vector3(0, -0.8, 0).applyMatrix4(m);
  const end = new T.Vector3(0, -1.6, 0).applyMatrix4(m);
  const low = (t.pool.wave?.low ?? t.pool.y) - 2.5;
  b.hose(
    [
      [back.x, back.y, back.z],
      [end.x, end.y, end.z],
      [end.x + (end.x - back.x) * 0.7, end.y - 1.1, end.z + (end.z - back.z) * 0.7],
      [end.x + (end.x - back.x) * 0.8, low, end.z + (end.z - back.z) * 0.8],
    ],
    0.44,
    18,
    { steps: 26 },
  );
  ctx.still(id, [b.take('violet')]);
}

// Eight lamps round its neck.
function lampsRound(ctx, t, m) {
  const { shape: K } = ctx;
  const id = t.partId;
  const list = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * 2 * PI;
    return m
      .clone()
      .multiply(K.at(1.62 * sin(a), 1.0, 1.62 * cos(a), 0, a, 0))
      .multiply(K.at(0, 0, 0, PI / 2, 0, 0));
  });
  const foot = lathe(
    K,
    'black',
    [
      [0, -0.04],
      [0.17, -0.04, 1],
      [0.17, 0.05, 1],
      [0, 0.06],
    ],
    12,
  );
  const lamps = many(
    ctx,
    id,
    [
      lathe(
        K,
        'amber',
        [
          [0, 0.03],
          [0.14, 0.03],
          [0.13, 0.13],
          [0.06, 0.18],
          [0, 0.18],
        ],
        12,
      ),
    ],
    8,
  );
  for (const a of list) ctx.still(id, [foot], a);
  return { lamps, list };
}

// The throat of a lung: a horn on a bent pipe that comes out of the slime. It gulps when something is squirted into it, and eight lamps on its lip
// go out one by one as long as the slime stays up. A band round its neck swells while the lung draws breath.
export const throat = (ctx, t) => {
  const { shape: K } = ctx;
  const S = spray(ctx);
  const m = K.at(t.at.x, t.at.y - 0.5, t.at.z, 0, t.yaw, 0).multiply(K.at(0, 0, 0, 0.62, 0, 0));
  const horn = hornOf(ctx, t, m);
  pipeDown(ctx, t, m);
  const { lamps, list } = lampsRound(ctx, t, m);
  let lit = -1;
  let blow = 0;
  return {
    tick(dt, time) {
      const p = t.pool;
      const g = t.gulp;
      const n = p.phase === 'rise' ? min(8, Math.ceil(p.p * 8)) : p.phase === 'high' ? Math.ceil(8 * (1 - p.p)) : 0;
      if (n !== lit) {
        lit = n;
        for (let i = 0; i < n; i++) lamps.put(i, list[i]);
        lamps.show(n);
      }
      const k = g < 1.2 ? sin(g * 13) * exp(-g * 3.4) : 0;
      const w = 0.02 * sin(time * 2.2) + 0.2 * k + (t.sigh ?? 0) * (0.1 + 0.04 * sin(time * 31));
      horn.scale.set(1 + w, 1 - w * 0.8, 1 + w);
      if (t.sigh > 0 && dt && (blow -= dt) < 0) {
        blow = 0.045;
        const a = time * 9;
        for (const q of [0, PI])
          S(t.at.x + 0.8 * sin(a + q), t.at.y + 0.6, t.at.z + 0.8 * cos(a + q), 1, {
            vy: 16,
            vx: -1.2 * cos(a + q),
            vz: 1.2 * sin(a + q),
            spread: 0.6,
            size: 0.27,
            life: 1.1,
          });
      }
      if (g < 0.5 && dt) S(t.at.x, t.at.y + 0.4, t.at.z, 2, { vy: 3, spread: 1.3, size: 0.13, life: 0.7 });
    },
  };
};
