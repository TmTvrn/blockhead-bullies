// A round shield on a post, that a fist turns: a stout amber rim with steel spokes, and between them frosted glass.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, lathe } from '../../view/shapes/rooms.js';

const { PI, sin } = Math;

// A foot with eight amber marks round it.
function foot(ctx, t) {
  const id = t.partId;
  const K = ctx.shape;
  const o = t.shield;
  ctx.still(
    id,
    [
      lathe(
        K,
        'violet',
        [
          [0.62, 0],
          [0.62, 0.1, 1],
          [0.5, 0.2, 0.8],
          [0.24, 0.26, 0.5],
          [0.2, 0.42],
          [0, 0.42],
        ],
        32,
      ),
      lathe(
        K,
        'black',
        [
          [0.8, 0],
          [0.78, 0.03, 1],
          [0.6, 0.035],
        ],
        40,
      ),
    ],
    K.at(o.x, o.y, o.z),
  );
  const tick8 = new K.Board();
  for (let i = 0; i < 8; i++)
    tick8.box(0, 0.045, 0.71, 0.05, 0.02, 0.12, { bevel: 0.005, at: K.at(o.x, o.y, o.z, 0, (i * PI) / 4, 0) });
  ctx.still(id, [tick8.take('amber')]);
}

export const shield = (ctx, t) => {
  const K = ctx.shape;
  const o = t.shield;
  const id = t.partId;
  const b = new K.Board();
  foot(ctx, t);
  // a round shield: a stout amber rim with steel spokes, and between them frosted glass, so that nobody is ever lost behind it. In a violet fork. Its edge points at a notch in the foot.
  const parts = [];
  const glass = [
    lathe(
      K,
      'clear',
      [
        [0, 0.03],
        [0.8, 0.03],
        [0.8, -0.03],
        [0, -0.03],
      ].reverse(),
      48,
      K.at(0, 1.25, 0, PI / 2, 0, 0),
    ),
  ];
  for (const s of [-1, 1]) {
    b.hose(
      [
        [0, 0.36, 0],
        [s * 0.5, 0.42, 0],
        [s * 1.02, 0.7, 0],
        [s * 1.06, 1.25, 0],
      ],
      0.075,
      12,
      {},
    );
    b.box(s * 1.05, 1.25, 0, 0.16, 0.3, 0.3, { bevel: 0.05 });
  }
  parts.push(b.take('violet'));
  b.box(0, 1.25, 0.1, 0.34, 0.34, 0.06, { bevel: 0.03 });
  b.box(0, 1.25, -0.1, 0.34, 0.34, 0.06, { bevel: 0.03 });
  for (const s of [-1, 1])
    parts.push(
      lathe(
        K,
        'steel',
        [
          [0, 0.1],
          [0.2, 0.09, 0.4],
          [0.36, 0.04, 1],
          [0.36, 0],
        ].reverse(),
        32,
        K.at(0, 1.25, 0, (s * PI) / 2, 0, 0),
      ),
    );
  const hub = b.take('amber');
  const rim = lathe(
    K,
    'amber',
    [
      [0.78, -0.09],
      [0.93, -0.1, 0.8],
      [0.99, -0.05, 1],
      [0.99, 0.05, 1],
      [0.93, 0.1, 0.8],
      [0.78, 0.09],
      [0.76, 0, 0.6],
      [0.78, -0.09],
    ],
    48,
    K.at(0, 1.25, 0, PI / 2, 0, 0),
  );
  parts.push({
    kind: 'amber',
    geometry: mergeGeometries(
      [hub, rim].map((p) => {
        const q = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone();
        for (const a of Object.keys(q.attributes))
          if (!['position', 'normal', 'edge'].includes(a)) q.deleteAttribute(a);
        if (!q.attributes.edge)
          q.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(q.attributes.position.count), 1));
        return q;
      }),
    ),
  });
  for (let i = 0; i < 6; i++)
    b.box(0, 0.48, 0, 0.09, 0.66, 0.1, { bevel: 0.03, at: K.at(0, 1.25, 0, 0, 0, (i / 6) * TAU) });
  parts.push(b.take('steel'), ...glass);
  const g = ctx.moving(id, parts);
  g.position.set(o.x, o.y, o.z);
  return {
    tick(_, time) {
      g.rotation.y = o.turn;
      g.rotation.z = o.wob * 0.1 * sin(time * 38);
    },
  };
};
