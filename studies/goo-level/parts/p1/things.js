// Pictures of what moves in parts 1 and 2. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }); beats the gray one of the same name.
// dominoes, chime, updrip (part 1) · sluice, raft, gum, scale (part 2). Skins: toy (deck), sluice, shutter, raft, bar, dish. Shapes come from view/decor/p12-kit.js.

import { box, brass, column, pipe, smooth } from '../../view/shapes/lacquer.js';
import * as T from 'three';
import { many, share } from '../../view/shapes/instanced.js';

const { PI, exp, sin, min, abs, cos } = Math;

export const put = (g, x, y, z) => (g.position.set(x, y, z), g);

// ---- part 1
// Dominoes on a keel: cream with a violet frame and 1 to 6 pips. thing.tiles [{ z, a }]: a = how far one has gone over. A brass bell at the far end answers the last one.
export const dominoes = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape,
    id = t.partId,
    { y } = t.at,
    W = t.wide,
    H = t.tall,
    D = t.thick,
    g = new K.Board(),
    v = new K.Board(),
    far = t.tiles.at(-1).z,
    near = t.tiles[0].z,
    Z = (far + near) / 2 - 0.9,
    l = near - far + 1.9;
  const PIPS = [
      [[0, 0]],
      [
        [-1, 1],
        [1, -1],
      ],
      [
        [-1, 1],
        [0, 0],
        [1, -1],
      ],
      [
        [-1, 1],
        [1, 1],
        [-1, -1],
        [1, -1],
      ],
      [
        [-1, 1],
        [1, 1],
        [0, 0],
        [-1, -1],
        [1, -1],
      ],
      [
        [-1, 1],
        [1, 1],
        [-1, 0],
        [1, 0],
        [-1, -1],
        [1, -1],
      ],
    ],
    F = K.at(0, H / 2, -D);
  const c = new K.Board(),
    f = new K.Board(),
    p = new K.Board(),
    N = new T.Matrix4(),
    ball = [0, y + 1, (near + far) / 2, l];
  c.plate(box(W - 0.1, H - 0.1, 0.26), 0, D - 0.015, { bevel: 0.06, at: F });
  f.plate(box(W, H, 0.3), 0.07, D - 0.09, { bevel: 0.05, at: F }, [box(W - 0.24, H - 0.24, 0.2)]);
  f.box(0, -0.1, -D / 2, W * 0.7, 0.3, D * 0.8, { bevel: 0.05 });
  p.turned(
    [
      [0, 0.07],
      [0.13, 0.055],
      [0.2, 0],
      [0, -0.02],
    ].reverse(),
    18,
    {},
  );
  const dots = t.tiles.flatMap((_, i) =>
      [0, 1].flatMap((e) =>
        PIPS[i].map(([u, w]) => [
          i,
          K.at(u * 0.56, H / 2 + w * 0.56, e ? -D + 0.004 : -0.012, e ? -PI / 2 : PI / 2, 0, 0),
        ]),
      ),
    ),
    tiles = many(ctx, id, [c.take('cream'), f.take('violet')], t.tiles.length, { ball }),
    pips = many(ctx, id, [p.take('black')], dots.length, { ball, shadow: false }),
    at = t.tiles.map(() => new T.Matrix4());
  v.box(0, y - 0.72, Z, 0.7, 0.36, l, { bevel: 0.07 });
  for (const o of t.tiles)
    for (const e of [-0.8, 0.8]) {
      v.box(e, y - 0.6, o.z - 0.1, 0.3, 0.5, 0.5, { bevel: 0.05 });
    }
  for (const o of t.tiles) v.box(0, y - 0.72, o.z - 0.1, 2, 0.24, 0.34, { bevel: 0.05 });
  ctx.still(id, [v.take('violet'), ...[near - 2.6, far + 0.6].flatMap((z) => column(K, 0, z, 0.36, 24.5, y - 0.8))]);
  // the bell
  const bx = 3.1,
    bz = far - 2.6,
    post = smooth(
      [
        [bx + 0.35, y, bz],
        [bx + 0.35, y + 2.2, bz],
        [bx + 0.1, y + 2.75, bz],
        [bx - 0.5, y + 2.7, bz],
      ],
      0.25,
    );
  v.turned(
    [
      [0.34, 0],
      [0.34, 0.12, 1],
      [0.12, 0.3],
    ],
    20,
    { at: K.at(bx + 0.35, y, bz) },
  );
  v.hose(post, 0.09, 12, {});
  ctx.still(id, [v.take('violet')]);
  g.turned(
    [
      [0, 0],
      [0.12, 0],
      [0.2, -0.1],
      [0.27, -0.42],
      [0.42, -0.66],
      [0.47, -0.74, 1],
      [0.43, -0.76, 1],
      [0.24, -0.44],
      [0, -0.2],
    ],
    32,
    {},
  );
  g.turned(
    [
      [0, -0.85],
      [0.09, -0.78],
      [0.05, -0.66],
      [0.02, -0.2],
    ],
    12,
    {},
  );
  const bell = ctx.moving(id, [g.take('brass')]);
  put(bell, bx - 0.42, y + 2.66, bz);
  let rung = 9;
  ctx.on('gong', () => (rung = 0));
  ctx.light(id, '#ffb35a', 12, [bx - 0.6, y + 2, bz + 1], 8);
  return {
    tick(dt) {
      t.tiles.forEach((o, i) => tiles.put(i, at[i].makeRotationX(-o.a).setPosition(0, y + o.dip, o.z)));
      dots.forEach(([i, m], q) => pips.put(q, N.multiplyMatrices(at[i], m)));
      tiles.done();
      pips.done();
      rung += dt;
      bell.rotation.x = rung < 6 ? 0.7 * exp(-rung * 0.7) * sin(rung * 7) : 0;
    },
  };
};

const tubes = (K) => {
  const b = new K.Board();
  b.turned(
    [
      [0.075, -2],
      [0.115, -2, 1],
      [0.115, -0.32, 1],
      [0.06, -0.27],
      [0, -0.26],
    ],
    18,
    {},
  );
  b.turned(
    [
      [0.075, -2],
      [0.075, -1.6],
    ],
    16,
    {},
  );
  b.hose(
    [
      [0, -0.3, 0],
      [0, 0, 0],
    ],
    0.014,
    6,
    {},
  );
  b.turned(
    [
      [0.115, -0.5],
      [0.145, -0.48, 1],
      [0.145, -0.42, 1],
      [0.115, -0.4],
    ],
    18,
    {},
  );
  return [b.take('brass')];
};

export const chime = (ctx, t) => {
  brass(ctx);
  const p = share(ctx, t.partId, 'chime', tubes, 8, { shadow: false }),
    i = p.take(),
    M = new T.Matrix4(),
    E = new T.Euler(),
    S = new T.Vector3(1, t.long / 2, 1);
  return {
    tick() {
      p.m.put(
        i,
        M.makeRotationFromEuler(E.set(t.b || 0, 0, -t.a))
          .scale(S)
          .setPosition(t.at.x, t.at.y, t.at.z),
      );
      p.m.done();
    },
  };
};

// Drops that fall the wrong way: out of a dish, up, into a funnel.
export const updrip = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape,
    N = 5,
    g = new T.SphereGeometry(1, 18, 14),
    P = g.attributes.position,
    M = new T.Matrix4(),
    h = t.to - t.at.y,
    m = new T.InstancedMesh(g, ctx.mats.slime, N);
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i);
    if (y < 0) {
      const k = 1 - 0.55 * y * y;
      P.setXYZ(i, P.getX(i) * k, y * 1.7, P.getZ(i) * k);
    }
  }
  g.computeVertexNormals();
  g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(P.count), 1));
  m.frustumCulled = false;
  m.castShadow = true;
  ctx.group(t.partId).add(m);
  const b = new K.Board(),
    c = new K.Board();
  b.turned(
    [
      [0.62, 0],
      [0.7, 0.02, 1],
      [0.7, 0.14, 1],
      [0.24, 0.62],
      [0.24, 1.3],
    ],
    28,
    { at: K.at(t.at.x, t.to, t.at.z) },
  );
  c.turned(
    [
      [0.66, -0.03],
      [0.76, 0, 1],
      [0.76, 0.12, 1],
      [0.66, 0.15],
    ],
    28,
    { at: K.at(t.at.x, t.to, t.at.z) },
  );
  ctx.still(t.partId, [
    b.take('violet'),
    c.take('brass'),
    ...pipe(
      K,
      [
        [t.at.x, t.to + 1.2, t.at.z],
        [t.at.x, t.to + 2.2, t.at.z],
        [t.at.x - 5, t.to + 2.2, t.at.z - 3],
        [t.at.x - 5, t.to + 12, t.at.z - 3],
      ],
      0.24,
      { every: 3 },
    ),
  ]);
  return {
    tick(_, time) {
      for (let i = 0; i < N; i++) {
        const u = (((time / 2.4 + i / N) % 1) + 1) % 1,
          grow = min(1, u * 5),
          y = t.at.y + 0.25 + h * u * u,
          s = 0.15 * grow * (0.85 + 0.3 * abs(sin(i * 2.3))),
          k = 1 + u * 0.7;
        M.makeScale(s / Math.sqrt(k), s * k, s / Math.sqrt(k)).setPosition(
          t.at.x + 0.05 * sin(time * 2 + i * 2),
          y,
          t.at.z + 0.05 * cos(time * 1.7 + i),
        );
        m.setMatrixAt(i, M);
      }
      m.instanceMatrix.needsUpdate = true;
    },
  };
};
