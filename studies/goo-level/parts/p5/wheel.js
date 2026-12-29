// The big wheel in the east lung. Its pans are solids of their own.

import { bolts, face, smooth, spray } from '../../view/shapes/melted.js';

const { sin, PI, cos, exp, min, max } = Math;

// Two rims with spokes, slats between them, an axle with two caps.
function wheelBody(ctx, t) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const id = t.partId;
  const R = t.arm;
  const out = [];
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
  return g;
}

// What it hangs on: two legs out of the slime.
function legs(ctx, t) {
  const id = t.partId;
  const { shape: K } = ctx;
  const b = new K.Board();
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
}

function wallSpout(ctx, t) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const sx = t.at.x - 7.2;
  const sy = 59.2;
  const sz = t.at.z;
  const id = t.partId;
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
}

export const wheel = (ctx, t) => {
  const { shape: K } = ctx;
  const id = t.partId;
  const g = wheelBody(ctx, t);
  legs(ctx, t);
  // The spout in the dam pours on it as long as the slime behind it stands high enough.
  const sx = t.at.x - 7.2;
  const sy = 59.2;
  const sz = t.at.z;
  wallSpout(ctx, t);
  const fall = ctx.moving(id, [stream(K, 0.5, 5.8, 1.5)]);
  fall.position.set(sx + 1.4, sy, sz);
  const S = spray(ctx);
  let n = 0;
  return {
    tick(dt, time) {
      g.rotation.z = t.a;
      const y = t.west.y;
      const k = smooth((y - 58.4) / 1.4);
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
        const a = u * 2 * PI;
        const q = v * (1.1 + h);
        const x = q < 1.1 ? q * 0.9 : 0.99 + (far - 0.9) * (1 - exp(-(q - 1.1) * 0.9));
        const y = q < 1.1 ? -0.05 * q * q : -0.06 - (q - 1.1) ** 1.3 * (h / h ** 1.3);
        const t = min(1, max(0, (q - 0.8) / 1.3));
        const f = 1 + 0.12 * cos(5 * a + q * 0.7) + 0.07 * cos(8 * a - q * 1.3);
        const w = r * f * (1 - 0.32 * smooth(q / 3.4) + 0.5 * smooth((q - h) / 1.1));
        const nx = sin((t * PI) / 2);
        const ny = cos((t * PI) / 2);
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
