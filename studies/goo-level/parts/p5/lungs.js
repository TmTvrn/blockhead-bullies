// Pictures of the things of parts 5, 6 and the way home. Owner: helper 4. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
// skins: { <skin>: (shape, solid, ctx) => parts around the solid's middle, y 0 = its top }. Tools: p56-kit.js.

import * as T from 'three';
import { bolts, face, lathe, many, smooth, spray } from '../../view/shapes/melted.js';
import { ringBolts } from '../../view/shapes/lids.js';

const { sin, PI, abs, cos, exp, min, max } = Math;

export const V = (x, y, z) => new T.Vector3(x, y, z);

// ---- part 5
// The lamp over the room that says when it draws breath: a big round eyelid of a lamp, green slime light when it comes, plain when it goes.
export const breath = (ctx, t) => {
  const { L, shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    S = spray(ctx);
  b.turned(
    [
      [0, 0.9],
      [1.5, 0.9, 0.6],
      [1.7, 0.7, 1],
      [1.7, 0.1, 1],
      [1.45, 0, 0.6],
      [1.35, 0.1],
      [1.2, 0.5],
      [0, 0.55],
    ],
    48,
    {},
  );
  b.turned(
    [
      [0, 0.8],
      [0.5, 0.8],
      [0.4, 1.5, 0.7],
      [0.18, 1.7],
      [0.18, 14],
      [0, 14],
    ],
    24,
    {},
  );
  ctx.still(id, [b.take('violet')], K.at(t.at.x, 73, t.at.z));
  const bulb = ctx.moving(id, [
    lathe(
      K,
      'amber',
      [
        [0, -0.3],
        [0.5, -0.24],
        [0.9, -0.05],
        [1.15, 0.25],
        [1.2, 0.5],
        [0, 0.5],
      ],
      40,
    ),
  ]);
  bulb.position.set(t.at.x, 73, t.at.z);
  const l = ctx.light(id, '#ffb14a', 0, [t.at.x, 71.5, t.at.z], 34);
  let bub = 0;
  return {
    tick(dt, time) {
      const p = L.breath.p;
      bulb.scale.set(1, 0.4 + 1.6 * p, 1);
      l.power = 40 * p * (0.7 + 0.3 * sin(time * 16));
      if (p > 0 && L.breath.up && (bub -= dt) < 0) {
        bub = 0.09;
        const a = Math.random() * 2 * PI,
          r = 4 + Math.random() * 15;
        const x = t.at.x + abs(r * sin(a)) + 1,
          z = t.at.z + r * cos(a);
        if (t.east.inside(x, z)) S(x, t.east.y, z, 5, { vy: 3.4, spread: 1.1, size: 0.16, life: 0.8 });
      }
    },
  };
};

export const wheel = (ctx, t) => {
  const { shape: K } = ctx,
    id = t.partId,
    R = t.arm,
    b = new K.Board(),
    out = [];
  ctx.still;
  for (const z of [-1.95, 1.95]) {
    const at = K.at(0, 0, z);
    for (const [r0, r1] of [
      [R - 0.42, R - 0.08],
      [R * 0.46, R * 0.52],
    ])
      b.turned(
        [
          [r0, -0.12, 0.8],
          [r1, -0.12, 0.8],
          [r1, 0.12, 0.8],
          [r0, 0.12, 0.8],
          [r0, -0.12, 0.8],
        ],
        72,
        { at: at.clone().multiply(K.at(0, 0, 0, PI / 2, 0, 0)) },
      );
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI;
      b.box(0, R * 0.48, 0, i % 2 ? 0.2 : 0.34, R * 0.84, 0.16, {
        bevel: 0.05,
        at: at.clone().multiply(K.at(0, 0, 0, 0, 0, a)),
      });
    }
  }
  out.push(b.take('violet'));
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 2 * PI;
    b.box(0, R - 0.5, 0, 0.09, 0.95, 3.5, {
      bevel: 0.03,
      at: K.at(0, 0, 0, 0, 0, a).multiply(K.at(0, 0, 0, 0.0, 0, 0)),
    });
  }
  out.push(b.take('lilac'));
  b.turned(
    [
      [0, -2.5],
      [0.34, -2.5, 1],
      [0.34, 2.5, 1],
      [0, 2.5],
    ],
    28,
    { at: K.at(0, 0, 0, PI / 2, 0, 0) },
  );
  out.push(b.take('steel'));
  for (const z of [-1, 1])
    b.turned(
      [
        [0, 0],
        [1, 0, 0.7],
        [1, 0.16, 1],
        [0.62, 0.34, 0.8],
        [0.5, 0.36],
        [0, 0.36],
      ],
      36,
      { at: K.at(0, 0, z * 2.05, (z * PI) / 2, 0, 0) },
    );
  out.push(
    b.take('violet'),
    ...bolts(
      K,
      [-1, 1].flatMap((z) =>
        Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * 2 * PI;
          return K.at((R - 0.25) * sin(a), (R - 0.25) * cos(a), z * 2.07, (z * PI) / 2, 0, 0);
        }),
      ),
      0.12,
    ),
  );
  const g = ctx.moving(id, out);
  g.position.set(t.at.x, t.at.y, t.at.z);
  // What it hangs on: two legs out of the slime.
  for (const z of [-2.7, 2.7]) {
    b.box(0, -6, z, 0.8, 13.4, 0.5, { bevel: 0.1 });
    b.turned(
      [
        [0, -0.32],
        [0.85, -0.32, 1],
        [0.85, 0.32, 1],
        [0, 0.32],
      ],
      32,
      { at: K.at(0, 0, z, PI / 2, 0, 0) },
    );
  }
  ctx.still(id, [b.take('violet')], K.at(t.at.x, t.at.y, t.at.z));
  // The spout in the dam pours on it as long as the slime behind it stands high enough.
  const sx = t.at.x - 7.2,
    sy = 59.2,
    sz = t.at.z;
  b.turned(
    [
      [0.62, 0],
      [0.9, 0, 0.6],
      [0.95, 0.1, 1],
      [0.95, 0.4, 1],
      [0.78, 0.5, 0.6],
      [0.78, 1.3],
      [0.9, 1.36, 1],
      [0.9, 1.66, 1],
      [0.62, 1.7, 0.6],
      [0.6, 0.1],
    ],
    36,
    { at: K.at(sx, sy, sz, 0, 0, -PI / 2) },
  );
  ctx.still(id, [
    b.take('violet'),
    ...bolts(
      K,
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * 2 * PI;
        return K.at(sx + 0.4, sy + 0.86 * sin(a), sz + 0.86 * cos(a), 0, 0, -PI / 2);
      }),
      0.08,
    ),
  ]);
  const fall = ctx.moving(id, [stream(K, 0.5, 5.8, 1.5)]);
  fall.position.set(sx + 1.4, sy, sz);
  const S = spray(ctx);
  let n = 0;
  return {
    tick(dt, time) {
      g.rotation.z = t.a;
      const y = t.west.y,
        k = smooth((y - 58.4) / 1.4);
      fall.visible = k > 0.02;
      fall.scale.set(0.5 + 0.5 * k, 1, 0.25 + 0.75 * k * (1 + 0.05 * sin(time * 9)));
      if (k > 0.3 && (n -= dt) < 0) {
        n = 0.12;
        S(sx + 2.8, sy - 4.6, sz + (Math.random() - 0.5) * 1.2, 3, {
          vy: 2.4,
          vx: 1,
          spread: 1.6,
          size: 0.13,
          life: 0.6,
        });
      }
    },
  };
};

// Slime that comes out of a hole along +x and falls: r its half width, h how deep, far how far out.
function stream(K, r, h, far) {
  return face(
    K.skin(
      'slime',
      'stream',
      (u, v) => {
        const a = u * 2 * PI,
          q = v * (1.1 + h),
          x = q < 1.1 ? q * 0.9 : 0.99 + (far - 0.9) * (1 - exp(-(q - 1.1) * 0.9)),
          y = q < 1.1 ? -0.05 * q * q : -0.06 - (q - 1.1) ** 1.3 * (h / h ** 1.3),
          t = min(1, max(0, (q - 0.8) / 1.3)),
          f = 1 + 0.12 * cos(5 * a + q * 0.7) + 0.07 * cos(8 * a - q * 1.3),
          w = r * f * (1 - 0.32 * smooth(q / 3.4) + 0.5 * smooth((q - h) / 1.1)),
          nx = sin((t * PI) / 2),
          ny = cos((t * PI) / 2);
        return [x + nx * w * 0.8 * sin(a), y + ny * w * 0.8 * sin(a), w * 1.15 * cos(a)];
      },
      36,
      40,
      true,
    ),
    36 * 0 + 9,
    [0, 1, 0],
  );
}

// The throat of a lung: a horn on a bent pipe that comes out of the slime. It gulps when something is squirted into it, and eight lamps on its lip
// go out one by one as long as the slime stays up. A band round its neck swells while the lung draws breath.
export const throat = (ctx, t) => {
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    S = spray(ctx),
    m = K.at(t.at.x, t.at.y - 0.5, t.at.z, 0, t.yaw, 0).multiply(K.at(0, 0, 0, 0.62, 0, 0));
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
  const back = V(0, -0.8, 0).applyMatrix4(m),
    end = V(0, -1.6, 0).applyMatrix4(m),
    low = (t.pool.wave?.low ?? t.pool.y) - 2.5;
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
  const list = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * 2 * PI;
      return m
        .clone()
        .multiply(K.at(1.62 * sin(a), 1.0, 1.62 * cos(a), 0, a, 0))
        .multiply(K.at(0, 0, 0, PI / 2, 0, 0));
    }),
    foot = lathe(
      K,
      'black',
      [
        [0, -0.04],
        [0.17, -0.04, 1],
        [0.17, 0.05, 1],
        [0, 0.06],
      ],
      12,
    ),
    lamps = many(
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
  let lit = -1,
    blow = 0;
  return {
    tick(dt, time) {
      const p = t.pool,
        g = t.gulp,
        n = p.phase === 'rise' ? min(8, Math.ceil(p.p * 8)) : p.phase === 'high' ? Math.ceil(8 * (1 - p.p)) : 0;
      if (n !== lit) {
        lit = n;
        for (let i = 0; i < n; i++) lamps.put(i, list[i]);
        lamps.show(n);
      }
      const k = g < 1.2 ? sin(g * 13) * exp(-g * 3.4) : 0,
        w = 0.02 * sin(time * 2.2) + 0.2 * k + (t.sigh ?? 0) * (0.1 + 0.04 * sin(time * 31));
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

export const stirrer = (ctx, t) => {
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    out = [];
  b.turned(
    [
      [0, -0.75],
      [1, -0.75, 0.8],
      [1.1, -0.6, 1],
      [1.1, -0.2, 1],
      [0.8, 0, 0.8],
      [0.6, 0.06],
      [0.52, 0.5, 1],
      [0.3, 0.62, 0.6],
      [0, 0.62],
    ],
    40,
    {},
  );
  for (let i = 0; i < 3; i++) {
    const m = K.at(0, 0, 0, 0, (i * 2 * PI) / 3, 0);
    b.box(0, -0.62, t.long / 2, 0.42, 0.26, t.long - 0.6, { bevel: 0.08, at: m });
    b.box(0, -0.86, t.long * 0.55, 0.12, 0.5, t.long * 0.7, { bevel: 0.03, at: m });
  }
  out.push(
    b.take('violet'),
    lathe(
      K,
      'steel',
      [
        [0, -12],
        [0.34, -12],
        [0.34, -0.7],
        [0, -0.7],
      ],
      24,
    ),
    ...ringBolts(K, 0.95, -0.18, 9, 0.07),
  );
  const g = ctx.moving(id, out);
  return {
    tick() {
      g.position.set(t.at.x, t.pool.y + 0.6, t.at.z);
      g.rotation.y = t.a;
    },
  };
};
