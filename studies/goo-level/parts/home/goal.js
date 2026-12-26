// The goal: an old round pressure door, in sight from the first second. Owner: D.
import * as T from 'three';
import {
  melted,
  lathe,
  tube,
  box,
  bolts,
  drips,
  many,
  spray,
  brass,
  face,
  rnd,
  smooth,
} from '../../view/shapes/melted.js';
const { sin, cos, PI, max, min, abs, hypot, floor, exp, atan2 } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z);
// Everything here belongs to part 1 (it is beside the start), so what stands still is joined with the rest of the level.
export const goal = (ctx, t) => {
  brass(ctx);
  const { shape: K, L } = ctx,
    id = 'p1',
    b = new K.Board(),
    q = PI / 2,
    at = K.at(t.at.x, t.at.y, t.at.z, 0, t.yaw, 0),
    Y = 2.25,
    mid = K.at(0, Y, 0, q, 0, 0),
    W = (x, y, z) => V(x, y, z).applyMatrix4(at);
  // Wall piece, thick ring, inner ring, tongue.
  b.turned(
    [
      [2.15, -2.4],
      [3.3, -2.4],
      [3.3, -0.1, 0.8],
      [3.15, 0.08, 1],
      [2.95, 0.12, 0.6],
      [2.15, 0.12],
    ],
    72,
    { at: mid },
  );
  ctx.still(id, [b.take('violet')], at);
  b.turned(
    [
      [2.02, -1.6],
      [2.4, -1.6],
      [2.4, 0.1],
      [2.72, 0.14, 1],
      [2.78, 0.26, 1],
      [2.72, 0.42, 1],
      [2.36, 0.5, 1],
      [2.1, 0.44, 1],
      [2.02, 0.3, 0.7],
    ],
    72,
    { at: mid },
  );
  ctx.still(
    id,
    [
      b.take('brass'),
      ...bolts(
        K,
        Array.from({ length: 16 }, (_, i) => {
          const a = ((i + 0.5) / 16) * 2 * PI;
          return K.at(2.55 * sin(a), Y + 2.55 * cos(a), 0.44, q, 0, 0);
        }),
        0.14,
      ),
    ],
    at,
  );
  b.hose(
    [
      [-3, 0.6, -0.5],
      [-3.7, 1, -0.4],
      [-3.8, 2.6, -0.5],
      [-3.3, 4.2, -0.6],
      [-2.3, 5, -0.8],
    ],
    0.22,
    16,
    { steps: 24 },
  );
  ctx.still(id, [b.take('black')], at);
  b.box(0, -0.06, 1.2, 3, 0.2, 2.2, { bevel: 0.05 });
  ctx.still(id, [b.take('steel')], at);
  b.box(0, 0.02, 0.1, 3.2, 0.24, 0.5, { bevel: 0.06 });
  ctx.still(id, [b.take('brass')], at);
  // Two lanterns on posts.
  for (const x of [-3.7, 3.7]) {
    b.turned(
      [
        [0, 0],
        [0.4, 0, 0.7],
        [0.4, 0.14, 1],
        [0.12, 0.24],
        [0.1, 2.1],
        [0.3, 2.2, 1],
        [0.3, 2.3, 1],
        [0, 2.32],
      ],
      24,
      { at: K.at(x, 0, 1.6) },
    );
    b.turned(
      [
        [0, 2.98],
        [0.4, 2.98, 1],
        [0.36, 3.1, 0.8],
        [0.1, 3.3, 0.6],
        [0.08, 3.42],
        [0, 3.44],
      ],
      24,
      { at: K.at(x, 0, 1.6) },
    );
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 2 * PI;
      b.box(x + 0.26 * sin(a), 2.64, 1.6 + 0.26 * cos(a), 0.05, 0.72, 0.05, { bevel: 0.01 });
    }
    ctx.still(
      id,
      [
        b.take('brass'),
        lathe(
          K,
          'amber',
          [
            [0, 2.34],
            [0.2, 2.36],
            [0.24, 2.6],
            [0.2, 2.9],
            [0, 2.94],
          ],
          20,
          K.at(x, 0, 1.6),
        ),
      ],
      at,
    );
  }
  // The glass beside it: as full as the lab. When it is empty, the door opens.
  const gx = 3.45,
    gh = 3.4;
  b.turned(
    [
      [0, 0.02],
      [0.62, 0.02, 0.6],
      [0.62, 0.3, 1],
      [0.5, 0.42, 1],
      [0.38, 0.44],
    ],
    32,
    { at: K.at(gx, 0, 0.1) },
  );
  b.turned(
    [
      [0.38, gh + 0.4],
      [0.5, gh + 0.42, 1],
      [0.56, gh + 0.7, 1],
      [0.3, gh + 0.95, 0.8],
      [0, gh + 1],
    ],
    32,
    { at: K.at(gx, 0, 0.1) },
  );
  ctx.still(
    id,
    [
      b.take('violet'),
      lathe(
        K,
        'clear',
        [
          [0.41, 0.42],
          [0.41, gh + 0.44],
        ],
        36,
        K.at(gx, 0, 0.1),
      ),
    ],
    at,
  );
  for (let i = 0; i < 5; i++)
    b.turned(
      [
        [0.4, -0.035],
        [0.45, -0.03, 1],
        [0.45, 0.03, 1],
        [0.4, 0.035],
      ],
      30,
      { at: K.at(gx, 0.9 + i * 0.68, 0.1) },
    );
  ctx.still(id, [b.take('brass')], at);
  b.hose(
    [
      [gx, gh + 1, 0.1],
      [gx, gh + 1.5, 0],
      [gx - 0.6, gh + 1.9, -0.3],
      [1.6, 5.1, -0.8],
    ],
    0.14,
    12,
    { steps: 16 },
  );
  ctx.still(id, [b.take('violet')], at);
  const fill = ctx.moving(id, [
    lathe(
      K,
      'slime',
      [
        [0, 0],
        [0.37, 0],
        [0.37, 0.96, 0.6],
        [0.33, 1, 1],
        [0, 1],
      ],
      28,
    ),
  ]);
  fill.position.copy(W(gx, 0.42, 0.1));
  // Behind it: a warm tunnel, bright at its end.
  ctx.still(
    id,
    [
      face(
        K.skin(
          'cream',
          'tunnel',
          (u, v) => {
            const a = u * 2 * PI,
              r = 2.06 - 0.1 * v + 0.05 * (floor(v * 5.999) % 2);
            return [r * sin(a), Y + r * cos(a), -0.2 - 3.4 * v];
          },
          48,
          12,
          true,
        ),
        5 * 49,
        [0, -1, 0],
      ),
      lathe(
        K,
        'amber',
        [
          [0, 0],
          [1.9, 0],
          [1.9, 0.05],
          [0, 0.05],
        ],
        48,
        K.at(0, Y, -3.6, q, 0, 0),
      ),
    ],
    at,
  );
  // The leaf: domed, with a little wheel, on a hinge at its left.
  const leaf = [],
    h = 2.3;
  b.turned(
    [
      [0, -0.1],
      [1.9, -0.1, 0.7],
      [2.05, 0, 1],
      [2.05, 0.2, 1],
      [1.85, 0.32, 1],
      [1.32, 0.42, 0.4],
      [1.3, 0.1],
    ],
    64,
    { at: K.at(h, 0, 0, q, 0, 0) },
  );
  leaf.push(b.take('violet'));
  b.turned(
    [
      [1.02, 0.3],
      [1.02, 0.5, 1],
      [1.34, 0.52, 1],
      [1.4, 0.38, 1],
    ],
    56,
    { at: K.at(h, 0, 0, q, 0, 0) },
  );
  b.turned(
    [
      [1.45, 0.38],
      [1.5, 0.5, 1],
      [1.7, 0.46, 1],
      [1.76, 0.3],
    ],
    64,
    { at: K.at(h, 0, 0, q, 0, 0) },
  );
  for (let i = 0; i < 3; i++)
    b.box(0, 0, 0.62, 2.1, 0.13, 0.12, { bevel: 0.03, at: K.at(h, 0, 0, 0, 0, (i * PI) / 3) });
  b.turned(
    [
      [0.44, 0.62, 1],
      [0.6, 0.62, 1],
      [0.6, 0.8, 1],
      [0.44, 0.8, 1],
      [0.44, 0.62, 1],
    ],
    40,
    { at: K.at(h, 0, 0, q, 0, 0) },
  );
  b.turned(
    [
      [0, 0.5],
      [0.2, 0.5],
      [0.2, 0.86, 1],
      [0, 0.9],
    ],
    20,
    { at: K.at(h, 0, 0, q, 0, 0) },
  );
  for (const y of [-0.8, 0.8]) b.box(0.3, y, 0.1, 1.1, 0.34, 0.24, { bevel: 0.06 });
  leaf.push(
    b.take('brass'),
    ...bolts(
      K,
      Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * 2 * PI;
        return K.at(h + 1.92 * sin(a), 1.92 * cos(a), 0.24, q, 0, 0);
      }),
      0.1,
    ),
  );
  const pane = ctx.moving(id, [
      lathe(
        K,
        'lamp',
        [
          [1.31, 0.3],
          [0, 0.3],
        ],
        40,
        K.at(h, 0, 0, q, 0, 0),
      ),
    ]),
    glow = (pane.children[0].material = pane.children[0].material.clone()),
    GREEN = new T.Color('#7fd400'),
    WARM = new T.Color('#ffc46a');
  pane.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  {
    const back = K.at(h, 0, -0.1, -q, 0, 0);
    b.turned(
      [
        [1.42, 0],
        [1.44, 0.1, 1],
        [1.66, 0.1, 1],
        [1.68, 0],
      ],
      48,
      { at: back },
    );
    b.turned(
      [
        [0, 0.14],
        [0.5, 0.13, 0.7],
        [0.56, 0.08, 1],
        [0.56, 0],
      ],
      36,
      { at: back },
    );
    leaf.push(b.take('brass'));
    for (let i = 0; i < 6; i++)
      b.box(0, 0.98, 0, 0.26, 0.9, 0.12, { bevel: 0.04, at: K.at(h, 0, -0.12, 0, 0, (i * PI) / 3) });
    leaf.push(b.take('violet'));
  }
  const hinge = new T.Group();
  hinge.applyMatrix4(at.clone().multiply(K.at(-h, Y, 0.45)));
  const g = ctx.moving(id, leaf);
  ctx.group(id).add(hinge);
  hinge.add(g, pane);
  const l = ctx.light(id, '#ffc15a', 0, [t.at.x + 3 * sin(t.yaw), t.at.y + 2.4, t.at.z + 3 * cos(t.yaw)], 18),
    lg = ctx.light(id, '#a4ff3a', 9, [t.at.x + 1.8 * sin(t.yaw), t.at.y + 1.6, t.at.z + 1.8 * cos(t.yaw)], 9);
  // Foam cubes shoot out when he has made it, and one slow, enormous bubble.
  // Whoever has spared Slinger sees him lob handfuls of them too.
  const N = 70,
    P = Array.from({ length: 30 }, (_, i) => ({
      k: i % 3,
      a: (rnd(i + 80) - 0.5) * 1.1,
      v: 1.6 + 2.6 * rnd(i + 110),
      u: 9 + 3 * rnd(i + 140),
      s: 0.12 + 0.12 * rnd(i + 170),
      r: 4 + 8 * rnd(i + 200),
    })),
    foam = many(
      ctx,
      id,
      [
        K.soft(
          'foam',
          'cube',
          (x, y, z) => K.brick(x, y, z, 0, 0, 0, 1, 1, 1, 0.24) + 0.06 * K.noise(x * 5, y * 5, z * 5),
          [
            [-0.6, -0.6, -0.6],
            [0.6, 0.6, 0.6],
          ],
          0.2,
        ),
      ],
      N + 30,
    ),
    F = Array.from({ length: N }, (_, i) => ({
      d: 0.15 + 2.6 * rnd(i),
      a: (rnd(i + 9) - 0.5) * 1.5,
      v: 5 + 8 * rnd(i + 21),
      u: 5 + 7 * rnd(i + 33),
      s: 0.18 + 0.26 * rnd(i + 45),
      r: 3 + 9 * rnd(i + 57),
    })),
    big = ctx.moving(id, [
      lathe(
        K,
        'clear',
        Array.from({ length: 21 }, (_, i) => {
          const a = -PI / 2 + (i / 20) * PI;
          return [max(0, cos(a)), sin(a)];
        }),
        40,
      ),
    ]);
  big.visible = false;
  let popped = false,
    plate = null;
  // The last gag, for whoever has beaten both bosses in hiding: something pressed as flat as a pancake flops onto the arch, drinks what is left, and grows.
  const hat = ctx.moving(id, [
    K.soft(
      'foam',
      'hat',
      (x, y, z) => {
        const c = 1.4,
          d = max(hypot(x, z) - c, abs(y - 0.6) - 0.6);
        return d * 0.8 + 0.09 * (K.noise(x * 2.4, y * 2.4, z * 2.4) - 0.5) + 0.02;
      },
      [
        [-1.7, -0.2, -1.7],
        [1.7, 1.4, 1.7],
      ],
      0.09,
    ),
  ]);
  hat.visible = false;
  let swelled = false;
  ctx.on('won', () => (popped = swelled = false));
  return {
    tick(dt, time) {
      const o = t.open,
        kn = t.knock,
        e =
          kn > 0
            ? 0.03 * sin(kn * 50) * kn
            : o < 0.35
              ? -0.06 * sin((o / 0.35) * PI)
              : 1.02 * smooth((o - 0.35) / 0.55) + 0.06 * sin(min(1, max(0, (o - 0.8) / 0.2)) * PI);
      hinge.rotation.y = atan2(sin(t.yaw), cos(t.yaw)) - e * 1.95;
      g.children.forEach(() => {});
      {
        const f = max(0.001, t.full);
        fill.visible = f > 0.01;
        fill.scale.set(1, gh * 0.9 * f + 0.02 * sin(time * 2), 1);
        const c = glow.color.copy(GREEN).lerp(WARM, 1 - f);
        c.multiplyScalar(0.75 + 0.2 * sin(time * 2.1));
        lg.on = f * (0.8 + 0.2 * sin(time * 2.1));
      }
      l.power = 70 * smooth(o) * (0.9 + 0.1 * sin(time * 7));
      const w = t.won;
      if (!w) {
        foam.show(0);
        big.visible = hat.visible = false;
        return;
      }
      {
        const k = t.topper;
        hat.visible = k > 0;
        if (k > 0) {
          const fall = min(1, k / 0.55),
            y = 5.75 + 5 * (1 - fall * fall),
            u = smooth((k - 1.5) / 1.1),
            wob =
              exp(-max(0, k - 0.55) * 3) * sin(k * 22) * 0.25 +
              (k > 1.5 ? 0.12 * exp(-(k - 1.5) * 1.6) * sin((k - 1.5) * 14) : 0),
            flat = 0.1 + 1.25 * u;
          hat.position.copy(W(0.3, y, -0.9));
          hat.rotation.set(0.08, t.yaw, 0.12 * (1 - u) + 0.05 * wob);
          hat.scale.set((1.25 + 0.45 * u) * (1 - wob * 0.3), flat * (1 + wob), (0.75 + 0.75 * u) * (1 - wob * 0.3));
          if (u > 0.9 && !swelled) {
            swelled = true;
            ctx.sound?.play?.('boing', t.at.x, t.at.y + 5, t.at.z, 1, 0.6);
            spray(ctx)(t.at.x, t.at.y + 6.5, t.at.z, 26, { vy: 6, spread: 6, size: 0.15, life: 1.2 });
          }
        }
      }
      let n = 0;
      for (const f of F) {
        const q = w - f.d;
        if (q < 0) continue;
        const s = sin(t.yaw + f.a),
          c = cos(t.yaw + f.a),
          far = f.v * (1 - exp(-q * 1.1)) * 1.1;
        let y = Y - 0.4 + f.u * q - 9 * q * q,
          roll = f.r * q;
        if (y < f.s * 0.4) {
          const deck = L.s.hero.floor?.partId === 'slide' ? L.s.hero.floor : plate;
          plate = deck;
          const x = t.at.x + s * far,
            z = t.at.z + c * far;
          if (!deck || deck.probe(x, z) < 0) {
            y = f.s * 0.45;
            roll = f.r * 1.4;
          } else {
            y = max(y, -9);
            if (y < -8) continue;
          }
        }
        foam.set(n++, t.at.x + s * far, t.at.y + y, t.at.z + c * far, f.s, f.s, f.s, roll, roll * 0.6);
      }
      const mate = t.guest;
      if (mate?.here)
        for (const f of P) {
          const q = (w + 2.2 - f.k * 1.4) % 4.2;
          if (w < 1 + f.k * 1.4 || w > 26 || q < 0) continue;
          const y = 2.6 + f.u * q - 7 * q * q;
          if (y < 0.05) continue;
          foam.set(
            n++,
            mate.x + sin(t.yaw + 0.5 + f.a) * f.v * q,
            t.at.y + y,
            mate.z + cos(t.yaw + 0.5 + f.a) * f.v * q,
            f.s,
            f.s,
            f.s,
            f.r * q,
            f.r * q * 0.6,
          );
        }
      foam.show(n);
      foam.done();
      const v = w - 1.4;
      big.visible = v > 0 && v < 5.5;
      if (big.visible) {
        const s = 0.15 + 0.75 * smooth(v / 1.6),
          j = 0.09 * sin(v * 7) * exp(-v * 0.5);
        big.position.set(
          t.at.x + sin(t.yaw) * (0.4 + 0.6 * v) - 1.6,
          t.at.y + Y + 0.3 * v * v * 0.6,
          t.at.z + cos(t.yaw) * (0.4 + 0.6 * v) + 0.4 * sin(v),
        );
        big.scale.set(s * (1 + j), s * (1 - j), s * (1 + j));
      } else if (v > 5.5 && !popped) {
        popped = true;
        spray(ctx)(big.position.x, big.position.y, big.position.z, 40, { vy: 1, spread: 5, size: 0.16, life: 1 });
      }
    },
  };
};
