// Pictures of the things of parts 5, 6 and the way home. Owner: helper 4. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
// skins: { <skin>: (shape, solid, ctx) => parts around the solid's middle, y 0 = its top }. Tools: p56-kit.js.

import { lathe, many, tube } from '../../view/shapes/melted.js';
import { V } from '../p5/lungs.js';

const { atan2, PI, hypot, cos, sin, max, abs } = Math;

export const hook = (ctx, t) => {
  const { shape: K } = ctx;
  const id = t.partId;
  const board = new K.Board();
  const { x, y, z } = t.at;
  const tank = id === 'p6';
  const a = tank ? atan2(x, z + 130) : (t.yaw ?? 0);
  const h = tank ? 2.5 : 4;
  const out = [];
  const links = [];
  for (let i = 0; i < Math.round(h / 0.27); i++) links.push(i);
  board.turned(
    [
      [0, 0.42],
      [0.14, 0.42],
      [0.2, 0.55, 1],
      [0.14, 0.72],
      [0, 0.74],
    ],
    18,
    {},
  );
  board.hose(
    [
      [0, 0.5, 0],
      [0, 0.22, 0],
      [0.26, 0.02, 0],
      [0.2, -0.3, 0],
      [-0.1, -0.36, 0],
      [-0.26, -0.14, 0],
    ],
    0.085,
    14,
    { steps: 22 },
  );
  const steel = board.take('steel');
  for (const i of links)
    board.hose(
      [
        [0, 0.78 + i * 0.27, -0.06],
        [0.0, 0.94 + i * 0.27, -0.06],
        [0, 1.02 + i * 0.27, 0],
        [0, 0.94 + i * 0.27, 0.06],
        [0, 0.78 + i * 0.27, 0.06],
        [0, 0.7 + i * 0.27, 0],
        [0, 0.78 + i * 0.27, -0.06],
      ],
      0.035,
      7,
      { steps: 14, at: K.at(0, 0, 0, 0, i % 2 ? PI / 2 : 0, 0) },
    );
  out.push(
    steel,
    board.take('black'),
    lathe(
      K,
      'amber',
      [
        [0, -0.12],
        [0.1, -0.1],
        [0.14, 0],
        [0.1, 0.1],
        [0, 0.12],
      ],
      16,
      K.at(-0.02, -0.02, 0),
    ),
  );
  const g = ctx.moving(id, out);
  g.position.set(x, y, z);
  if (tank) {
    board.box(0, h + 0.9, -2, 0.5, 0.5, 5.2, { bevel: 0.1 });
    board.turned(
      [
        [0, 0],
        [0.42, 0, 1],
        [0.42, 0.5, 1],
        [0, 0.5],
      ],
      24,
      { at: K.at(0, h + 0.4, 0) },
    );
    board.hose(
      [
        [0, h + 0.8, 0.2],
        [0, h - 0.2, -2],
        [0, h - 1.4, -3.7],
      ],
      0.14,
      12,
      {},
    );
    ctx.still(id, [board.take('violet')], K.at(x, y, z, 0, a, 0));
  }
  const top = V(0, h + 0.7, 0);
  const v = V(0, 0, 0);
  return {
    tick() {
      g.rotation.set(t.lean.z * 0.6, 0, -t.lean.x * 0.6);
      v.copy(top).applyEuler(g.rotation);
      g.position.set(x - v.x, y + top.y - v.y, z - v.z);
    },
  };
};

// A running cable: rope, small clamps that show which way it runs, posts with wheels.
export const cable = (ctx, t) => {
  const { shape: K, L } = ctx;
  const id = t.partId;
  const c = t.cable;
  const P = c.points;
  const violetBoard = new K.Board();
  const rope = ctx.moving(id, [
    tube(
      K,
      'steel',
      P.filter((_, i) => i % 2 === 0 || i === P.length - 1).map((p) => [p.x, p.y, p.z]),
      id === 'p6' ? 0.07 : 0.05,
      8,
    ),
    ...(id === 'p6'
      ? [
          tube(
            K,
            'amber',
            Array.from({ length: 9 }, (_, i) => {
              const p = c.at(0.1 + i * 0.75, {});
              return [p.x, p.y, p.z];
            }),
            0.105,
            10,
          ),
        ]
      : []),
  ]);
  const n = Math.round(c.length / 1.6);
  const clamps = many(
    ctx,
    id,
    [
      lathe(
        K,
        'amber',
        [
          [0, -0.16],
          [0.1, -0.14, 1],
          [0.1, 0.14, 1],
          [0, 0.16],
        ],
        10,
        K.at(0, 0, 0, PI / 2, 0, 0),
      ),
    ],
    n,
  );
  const o = {};
  const post = (s, down) => {
    c.at(s, o);
    const a = atan2(o.dx, o.dz);
    const side = !down
      ? 0
      : id === 'p6'
        ? (hypot(o.x + cos(a), o.z - sin(a) + 130) > hypot(o.x, o.z + 130) ? 1 : -1) *
          max(1.4, 25 - hypot(o.x, o.z + 130))
        : 1.4;
    const x = o.x + cos(a) * side;
    const z = o.z - sin(a) * side;
    if (down) {
      violetBoard.turned(
        [
          [0, -46],
          [0.36, -46],
          [0.3, 0.5, 0.7],
          [0.42, 0.6, 1],
          [0.42, 1, 1],
          [0.2, 1.1],
          [0, 1.1],
        ],
        20,
        { at: K.at(x, o.y, z) },
      );
      violetBoard.box(-side / 2, 0.8, 0, abs(side) + 0.4, 0.26, 0.3, { bevel: 0.06, at: K.at(x, o.y, z, 0, a, 0) });
    }
    violetBoard.box(0, 0.45, 0, 0.16, 0.8, 0.5, {
      bevel: 0.05,
      at: K.at(o.x + cos(a) * 0.22, o.y, o.z - sin(a) * 0.22, 0, a, 0),
    });
    ctx.still(id, [
      violetBoard.take('violet'),
      lathe(
        K,
        'steel',
        [
          [0, -0.09],
          [0.34, -0.09, 1],
          [0.26, 0, 0.4],
          [0.34, 0.09, 1],
          [0, 0.09],
        ],
        28,
        K.at(o.x, o.y + 0.3, o.z, 0, a, PI / 2),
      ),
    ]);
  };
  // Its first metres glow yellow under a lamp: here one takes hold.
  if (id === 'p6') {
    c.at(0.6, o);
    const { x, y, z } = o;
    ctx.still(id, [
      lathe(
        K,
        'violet',
        [
          [0, 0.62],
          [0.42, 0.62, 1],
          [0.36, 0.8, 0.8],
          [0.1, 1.05],
          [0.06, 1.2],
          [0, 1.2],
        ],
        24,
        K.at(x, y, z),
      ),
      lathe(
        K,
        'amber',
        [
          [0, 0.36],
          [0.2, 0.4],
          [0.27, 0.62],
          [0, 0.62],
        ],
        18,
        K.at(x, y, z),
      ),
    ]);
    ctx.light(id, '#ffb648', 22, [x, y + 0.2, z], 9);
  }
  if (id === 'p6') {
    post(0.6, false);
    for (const u of [0.3, 0.58]) post(c.length * u, true);
    post(c.length - 0.6, true);
  } else {
    post(0.6, true);
    post(c.length - 0.6, true);
  }
  return {
    tick(dt, time) {
      const run = !L.flags.chute;
      rope.visible = run;
      if (!run) return clamps.show(0);
      for (let i = 0; i < n; i++) {
        const s = (i * 1.6 + time * 7) % c.length;
        c.at(s, o);
        clamps.set(i, o.x, o.y, o.z, 1, 1, 1, atan2(o.dx, o.dz));
      }
      clamps.show(n);
      clamps.done();
    },
  };
};
