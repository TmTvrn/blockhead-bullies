// Set dressing of p6: the balcony nobody looks for, two fat feed pipes into the tank, gauges, and what somebody forgot on the bridge.
import { melted, lathe, tube, bolts, box, brass } from '../../view/shapes/melted.js';
export default function (ctx) {
  const { L, shape: K } = ctx,
    { sin, cos, PI, min, max } = Math,
    id = 'p6',
    b = new K.Board(),
    X = 0,
    Z = -130,
    A = (d) => (d * PI) / 180,
    on = (deg, r, y) => K.at(X + r * sin(A(deg)), y, Z + r * cos(A(deg)), 0, A(deg), 0);
  brass(ctx);
  // Feed pipes: up the back of the tank and over its shoulder into it.
  for (const [deg, y] of [
    [196, 67.4],
    [222, 65],
  ]) {
    const m = on(deg, 0, 0);
    b.hose(
      [
        [0, 30, 16.4],
        [0, 50, 16.4],
        [0, y - 4, 16.4],
        [0, y - 0.6, 15.6],
        [0, y, 13.4],
        [0, y, 10],
      ],
      0.8,
      18,
      { steps: 44, at: m },
    );
    for (const q of [48, 56, 64])
      b.turned(
        [
          [0.78, -0.24],
          [1.04, -0.2, 1],
          [1.04, 0.2, 1],
          [0.78, 0.24],
        ],
        28,
        { at: m.clone().multiply(K.at(0, q, 16.4)) },
      );
    b.turned(
      [
        [0.78, 0],
        [1.5, 0, 0.8],
        [1.5, 0.3, 1],
        [1.1, 0.5, 0.7],
        [0.78, 0.52],
      ],
      32,
      { at: m.clone().multiply(K.at(0, y, 10, PI / 2, 0, 0)) },
    );
    ctx.still(id, [
      b.take('violet'),
      ...bolts(
        K,
        Array.from({ length: 8 }, (_, i) =>
          m.clone().multiply(K.at(1.3 * sin((i * PI) / 4), y + 1.3 * cos((i * PI) / 4), 10.3, PI / 2, 0, 0)),
        ),
        0.1,
      ),
    ]);
  }
  // Two round gauges whose hands follow the slime.
  const hands = [
    [82, 64.4],
    [-20, 77.6],
    [-268, 83.4],
  ].map(([deg, y]) => {
    const m = on(deg, 10.12, y);
    ctx.still(
      id,
      [
        lathe(
          K,
          'brass',
          [
            [0, 0],
            [1, 0],
            [1.02, 0.2, 1],
            [0.9, 0.34, 1],
            [0.8, 0.26, 0.8],
            [0.8, 0.12],
          ],
          40,
        ),
        lathe(
          K,
          'cream',
          [
            [0.82, 0.13],
            [0, 0.13],
          ],
          36,
        ),
        ...Array.from({ length: 9 }, (_, i) =>
          box(K, 'dark', 0, 0.137, -0.68, i % 4 ? 0.035 : 0.07, 0.01, i % 4 ? 0.1 : 0.18, {
            bevel: 0,
            at: K.at(0, 0, 0, 0, 2.1 - i * 0.525, 0),
          }),
        ),
      ],
      m.clone().multiply(K.at(0, 0, 0, PI / 2, 0, 0)),
    );
    const g = ctx.moving(id, [
      box(K, 'black', 0, 0.26, 0, 0.09, 0.6, 0.03, {}),
      lathe(
        K,
        'brass',
        [
          [0, 0],
          [0.12, 0],
          [0.12, 0.06, 1],
          [0, 0.08],
        ],
        16,
        K.at(0, 0, -0.01, PI / 2, 0, 0),
      ),
    ]);
    g.applyMatrix4(m.multiply(K.at(0, 0, 0.18)));
    const q = g.quaternion.clone(),
      z = new ctx.T.Vector3(0, 0, 1),
      r = new ctx.T.Quaternion();
    return (a) => g.quaternion.copy(q).multiply(r.setFromAxisAngle(z, a));
  });
  // The balcony: a small roof, a lamp, a chair with a view of nothing.
  for (const d of L.decor)
    if (d.partId === id && d.name === 'balcony') {
      const m = K.at(d.x, d.y, d.z, 0, d.yaw, 0);
      for (const x of [-1, 1])
        b.hose(
          [
            [x * 2.2, 3.4, -2],
            [x * 2.2, 3.6, 0],
            [x * 2.2, 3.1, 1.6],
          ],
          0.09,
          10,
          { steps: 14 },
        );
      b.box(0, 3.5, 0, 5, 0.16, 3.4, { bevel: 0.06, at: K.at(0, 0, 0, 0.12, 0, 0) });
      ctx.still(
        id,
        [
          b.take('violet'),
          melted(K, 'lilac', (u) => [(u - 0.5) * 5, 3.4, 1.7, 0, 1], 5, { seed: 3, sag: 0.7, size: 1.2 }),
          tube(
            K,
            'steel',
            [
              [0, 3.4, 0],
              [0, 2.9, 0],
            ],
            0.03,
          ),
          lathe(
            K,
            'amber',
            [
              [0, 2.4],
              [0.2, 2.46],
              [0.26, 2.7],
              [0.16, 2.9],
              [0, 2.92],
            ],
            18,
          ),
        ],
        m,
      );
      ctx.light(id, '#ffb256', 14, [d.x, d.y + 2.3, d.z], 9);
      const at = (x, z) => new ctx.T.Vector3(x, 0, z).applyMatrix4(m).toArray();
      ctx.props?.stool?.(id, { at: at(1.7, -1), yaw: 1 });
      ctx.props?.cans?.(id, { at: at(-1.6, -1.2), yaw: d.yaw });
    }
  // A straw for whoever was spared down in the drain: from the tank over the bridge to his mouth.
  for (const d of L.decor)
    if (d.partId === id && d.name === 'straw') {
      const p = [
        [8.4, 67.4, -135],
        [10.4, 67.6, -136.4],
        [12.6, 69.4, -138.6],
        [15.4, 70.2, -141.6],
        [17.8, 69.2, -143.6],
        [18.7, 66.6, -144.1],
        [18.75, 64.4, -144.5],
        [18.65, 63.3, -145.3],
      ];
      ctx.still(id, [tube(K, 'cream', p, 0.2, 14)]);
      for (let i = 1; i < 6; i++) {
        const [x, y, z] = p[i],
          q = p[i + 1],
          a = Math.atan2(q[0] - x, q[2] - z),
          e = Math.atan2(Math.hypot(q[0] - x, q[2] - z), q[1] - y);
        b.turned(
          [
            [0.2, -0.2],
            [0.26, -0.18, 1],
            [0.26, 0.18, 1],
            [0.2, 0.2],
          ],
          20,
          { at: K.at(x, y, z, 0, a, 0).multiply(K.at(0, 0, 0, e, 0, 0)) },
        );
      }
      ctx.still(id, [b.take('amber')]);
    }
  return {
    tick(dt, t) {
      const u = max(0, min(1, (L.tank.y - 46) / 40)),
        a = 2.1 - 4.2 * u + 0.05 * sin(t * 13) * (1 + 6 * L.tank.shock);
      for (const f of hands) f(a);
    },
  };
}
