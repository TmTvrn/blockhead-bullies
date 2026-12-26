// Set dressing of part 2, the canal of the stepping sponges: rails, lanterns, buoys, pipes along the banks, the sponge hut in the grotto, the telescope on the round island, the wall behind the scale. Shapes: p12-kit.js.
import * as T from 'three';
import { brass, column, dressed, lantern, merge, pipe, rail, ring, tube } from '../../view/shapes/lacquer.js';
import { spout } from '../p1/decor.js';
const { sin, cos, PI, hypot, max, min } = Math,
  ID = 'p2',
  Y = 33.6;
export default function (ctx) {
  brass(ctx);
  const K = ctx.shape,
    S = ctx.slime,
    P = ctx.props ?? {},
    at = K.at,
    still = (parts, m) => ctx.still(ID, parts, m),
    lamp = (x, y, z, yaw, h = 2.6, k = 15) => {
      still(lantern(K, h), at(x, y, z, 0, yaw, 0));
      ctx.light(ID, '#ffb158', k, [x + 0.55 * cos(yaw), y + h - 0.7, z - 0.55 * sin(yaw)], 9);
    };
  dressed(ctx, ID);
  lamp(-15.9, 35, -36.3, 0);
  lamp(-14.7, 35, -47, 0.4);
  lamp(-37.9, 35.4, -65.4, 0.7);
  lamp(22.5, 35.4, -66.6, 3.6);
  lamp(-5.8, 35, -68.7, 0, 2.8);
  lamp(5.8, 35, -76.8, 2.6, 2.8);
  // ---- buoys that rock on the slime and show where the canal runs
  {
    const v = new K.Board(),
      g = new K.Board(),
      c = new K.Board(),
      l = new K.Board();
    c.turned(
      [
        [0, -0.4],
        [0.45, -0.36],
        [0.62, -0.1],
        [0.62, 0.1],
        [0.4, 0.34, 1],
        [0, 0.36],
      ],
      28,
      {},
    );
    g.turned(
      [
        [0.61, -0.1],
        [0.67, -0.07, 1],
        [0.67, 0.07, 1],
        [0.61, 0.1],
      ],
      28,
      {},
    );
    g.hose(
      [
        [0, 0.3, 0],
        [0, 1.05, 0],
      ],
      0.045,
      8,
      {},
    );
    for (let i = 0; i < 3; i++) {
      const a = (i * PI * 2) / 3;
      g.hose(
        [
          [0.32 * sin(a), 0.34, 0.32 * cos(a)],
          [0.08 * sin(a), 1.02, 0.08 * cos(a)],
        ],
        0.022,
        6,
        {},
      );
    }
    g.turned(
      [
        [0.2, 1.02],
        [0.22, 1.05, 1],
        [0.12, 1.1],
        [0.12, 1.12],
      ],
      16,
      {},
    );
    void v;
    l.turned(
      [
        [0.12, 1.1],
        [0.19, 1.2],
        [0.17, 1.36],
        [0, 1.44],
      ],
      16,
      {},
    );
    g.turned(
      [
        [0.19, 1.24],
        [0.215, 1.25, 1],
        [0.215, 1.29, 1],
        [0.19, 1.3],
      ],
      16,
      {},
    );
    const list = [
        [-6.6, -32],
        [7.4, -38.5],
        [-21.8, -44.6],
        [-6.4, -49.6],
        [9.4, -50.2],
        [18.6, -56.8],
        [-10.6, -69.4],
        [-26.4, -34],
        [-31.4, -49.6],
        [-22.6, -68.6],
        [22, -40.5],
        [10.4, -65.2],
      ],
      ms = merge([g.take('brass'), c.take('cream'), l.take('amber')]).map((p) => {
        const m = new T.InstancedMesh(p.geometry, ctx.mats[p.kind], list.length);
        m.castShadow = false;
        m.receiveShadow = true;
        m.frustumCulled = false;
        ctx.group(ID).add(m);
        return m;
      }),
      M = new T.Matrix4(),
      Q = new T.Quaternion(),
      U = new T.Euler(),
      V = new T.Vector3(),
      one = new T.Vector3(1, 1, 1),
      pool = ctx.L.pools.find((p) => p.partId === ID);
    ctx.light(ID, '#ffb158', 8, [7.4, 34.9, -38.5], 7);
    ctx.light(ID, '#ffb158', 8, [-6.4, 34.9, -49.6], 7);
    var bob = (t) => {
      const k = ctx.calm ? 0.3 : 1;
      list.forEach(([x, z], i) => {
        U.set(0.09 * k * sin(t * 1.1 + i * 2), i, 0.11 * k * sin(t * 0.9 + i));
        M.compose(V.set(x, pool.y + 0.06 + 0.07 * k * sin(t * 1.3 + i * 1.7), z), Q.setFromEuler(U), one);
        for (const m of ms) m.setMatrixAt(i, M);
      });
      for (const m of ms) m.instanceMatrix.needsUpdate = true;
    };
  }
  // ---- pipes along the banks: glass on the right with slime on its way to the scale, none on the left: there is the stage of the first fight
  still(
    pipe(
      K,
      [
        [25.6, 31, -30],
        [25.6, 36, -30],
        [25.6, 36, -55],
        [25.6, 31, -55.5],
      ],
      0.8,
      { glass: true, every: 5.5, corner: 2 },
    ),
  );
  for (const z of [-36, -43, -50]) still(column(K, 25.6, z, 0.4, 31, 35.1));
  // ---- drips under the rims
  if (S) {
    S.edge(ID, [-16.1, 34.7, -35.42], [-8.9, 34.7, -35.42], { every: 0.8, long: 0.5 });
    S.edge(ID, [-5.8, 34.7, -67.92], [5.8, 34.7, -67.92], { every: 0.8, long: 0.5 });
    S.edge(ID, [17.2, 35.1, -65.82], [22.8, 35.1, -65.82], { every: 0.9, long: 0.6 });
  }
  // ---- behind the scale, under the deck of part 3: a wall of machinery between two spillways
  {
    const v = new K.Board(),
      g = new K.Board();
    for (const x of [-6.7, -1.1, 1.1, 6.7]) {
      v.box(x, 38.9, -78.3, 0.7, 8, 0.5, { bevel: 0.09 });
      for (const y of [36, 41.6]) g.box(x, y, -78.2, 0.8, 0.12, 0.6, { bevel: 0.035 });
    }
    v.box(0, 35.35, -78.2, 14.2, 0.7, 0.7, { bevel: 0.1 });
    v.box(0, 42.4, -78.35, 14.2, 0.4, 0.5, { bevel: 0.1 });
    still([v.take('violet'), g.take('brass')]);
    ctx.set(ID, 'pipe-run', { at: [4, 36.4, -78.4], size: 0.92 });
    ctx.set(ID, 'lever-hatch', { at: [-3.9, 38.4, -78.35], size: 1.7 });
    ctx.set(ID, 'gauge', { at: [0, 37.6, -78.3], size: 1.5 });
  }
  spout(ctx, ID, [-11.4, 37.4, -77.6], 1.3, Y, 1.6);
  still(column(K, -11.4, -79.4, 1.1, 30, 40));
  ctx.set(ID, 'slime-barrel', { at: [5.5, 35, -68.9], yaw: 0.3, size: 0.7, stage: 0 });
  P.cans?.(ID, { at: [-5.9, 35, -76.5], yaw: 0.4, size: 0.9 });
  P.bucket?.(ID, { at: [-9.2, 35, -36.6], yaw: 0.4, size: 0.8 });
  P.stool?.(ID, { at: [21.9, 35.4, -68.4], yaw: 0.4 });
  for (const d of ctx.L.decor)
    if (d.partId === ID) {
      // The grotto: a hut of sponge, somebody is at home
      if (d.name === 'grotto') {
        const hut = K.soft(
            'foam',
            'hut',
            (x, y, z) => {
              const r = hypot(x / 1.0, (y + 0.15) / 1.06, z / 1.0),
                wob = 0.1 * (K.noise(x * 1.3 + 3, y * 1.3, z * 1.3) - 0.5);
              const n = K.noise(x * 1.9 + 9, y * 1.9 + 2, z * 1.9 + 4);
              let q = max(r - 1.95 + wob + 0.42 * max(0, n - 0.6), -y);
              q = max(
                q,
                -max(Math.abs(x) - 0.52, z < 0 ? 9 : hypot(max(0, Math.abs(x) - 0.0), max(0, y - 0.95)) - 0.55),
              );
              return K.melt(q, K.brick(x, y, z, -0.95, 2.2, -0.3, 0.46, 1.1, 0.46, 0.14), 0.25);
            },
            [
              [-2.1, -0.05, -2.1],
              [2.1, 2.9, 2.1],
            ],
            0.1,
          ),
          v = new K.Board(),
          g = new K.Board(),
          l = new K.Board();
        v.turned(
          [
            [0.4, 0],
            [0.5, 0.03, 1],
            [0.5, 0.12, 1],
            [0.4, 0.14],
          ],
          24,
          { at: at(1.12, 1.1, 0.98, 0, 0.85, 0).multiply(at(0, 0, 0, PI / 2 - 0.3, 0, 0)) },
        );
        l.turned(
          [
            [0, 0],
            [0.42, 0],
            [0.42, 0.04],
            [0, 0.05],
          ],
          24,
          { at: at(1.13, 1.1, 0.99, 0, 0.85, 0).multiply(at(0, 0, 0, PI / 2 - 0.3, 0, 0)) },
        );
        v.box(-0.95, 2.86, -0.3, 0.6, 0.12, 0.6, { bevel: 0.04 });
        l.box(0, 0.75, -0.2, 1, 1.4, 0.05, { bevel: 0.01 });
        v.box(0, 0.75, 0.0, 0.9, 1.45, 0.1, { bevel: 0.04 });
        g.turned(
          [
            [0.06, 0],
            [0.09, 0.05, 1],
            [0, 0.1],
          ],
          12,
          { at: at(0.3, 0.75, 0.05, PI / 2, 0, 0) },
        );
        still([hut, v.take('violet'), g.take('brass'), l.take('amber')], at(d.x - 0.9, d.y, d.z - 1.5, 0, 0.75, 0));
        ctx.light(ID, '#ffb158', 16, [d.x + 0.4, d.y + 1.4, d.z + 0.2], 8);
        ctx.set(ID, 'slime-barrel', { at: [d.x + 1.9, d.y, d.z - 2.2], size: 0.5, stage: 1 });
        lamp(d.x + 2.9, d.y, d.z + 1.2, 2.4, 2.4);
      }
      // The round island: a brass telescope that looks at the great tank
      if (d.name === 'pod') {
        const g = new K.Board(),
          v = new K.Board(),
          c = new K.Board(),
          m = at(1.7, 1.25, -1.5, -1.25, 0, 0);
        g.turned(
          [
            [0.12, -0.75],
            [0.16, -0.72, 1],
            [0.16, -0.6, 1],
            [0.13, -0.58],
            [0.13, 0.05],
            [0.17, 0.08, 1],
            [0.17, 0.62],
            [0.21, 0.66, 1],
            [0.21, 1.15],
            [0.26, 1.18, 1],
            [0.26, 1.3, 1],
            [0.2, 1.3],
          ],
          28,
          { at: m },
        );
        c.turned(
          [
            [0.21, 1.26],
            [0.1, 1.3],
            [0, 1.31],
          ],
          24,
          { at: m },
        );
        for (let i = 0; i < 3; i++) {
          const a = (i * PI * 2) / 3 + 0.4;
          v.hose(
            [
              [1.7, 1.15, -1.5],
              [1.7 + 0.62 * sin(a), 0.02, -1.5 + 0.62 * cos(a)],
            ],
            0.05,
            8,
            {},
          );
        }
        v.turned(
          [
            [0.12, 1.02],
            [0.16, 1.06, 1],
            [0.12, 1.24, 1],
            [0, 1.26],
          ],
          18,
          { at: at(1.7, 0, -1.5) },
        );
        still([g.take('brass'), v.take('violet'), c.take('clear')], at(d.x, d.y, d.z));
        lamp(d.x + 2.5, d.y, d.z + 1.4, 2.4, 2.3);
      }
    }
  // Smoke from the chimney of the hut while he is near enough to see it
  // A warm light goes with the bully of the island, before his face, on the side of whoever looks at him.
  const foe = ctx.L.foes.find((f) => f.id === 'saw2'),
    face = ctx.light(ID, '#ffc27a', 30, [foe.x, foe.y + 2, foe.z], 8);
  let next = 0;
  const c = Math.cos(0.75),
    q = Math.sin(0.75),
    sx = -35 - 0.9 - 0.95 * c - 0.3 * q,
    sz = -39.4 - 1.5 + 0.95 * q - 0.3 * c;
  return {
    tick(_, t) {
      bob(t);
      const h = ctx.L.me;
      {
        const e = ctx.camera.position,
          dx = e.x - foe.x,
          dz = e.z - foe.z,
          l = hypot(dx, dz) || 1;
        face.at.set(
          foe.x + 1.7 * sin(foe.yaw) + (1.1 * dx) / l,
          foe.y + 2.1,
          foe.z + 1.7 * cos(foe.yaw) + (1.1 * dz) / l,
        );
        face.on = foe.over ? 0.3 : 1;
      }
      if (t < next - 5) next = 0;
      if (t > next && hypot(h.x + 35, h.z + 39) < 26) {
        next = t + 1.6;
        ctx.fx?.emit?.('puff', { x: sx, y: 38.3, z: sz, kind: 'steam', n: 2 });
      }
    },
  };
}
