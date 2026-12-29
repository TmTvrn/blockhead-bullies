// The raft of the canal, and the bars across its way in their coats of foam.
import * as T from 'three';
import { many } from '../../view/shapes/instanced.js';
import { bolt, box, brass, column, lantern, merge, pipe } from '../../view/shapes/lacquer.js';

const { PI, cos, sin, min, abs, max } = Math;
const TAU = PI * 2;

// A bar: a round pipe on two columns.
export const bar = (K, solid) => {
  const r = 0.35;
  const half = solid.d / 2;
  const run = [
    [0, -r, -half],
    [0, -r, half],
  ];
  const parts = pipe(K, run, r - 0.02, { every: 2.75, ends: true });
  for (const end of [-1, 1]) parts.push(...column(K, 0, end * (half - 0.35), 0.42, -4.6, -r * 2 + 0.05));
  return merge(parts);
};

// A violet frame with a brass line and six planks, on two rolls of foam; a lantern at one corner.
const raftParts = (K, solid) => {
  const violetBoard = new K.Board();
  const floorBoard = new K.Board();
  const brassBoard = new K.Board();
  const foamBoard = new K.Board();
  const flat = K.at(0, 0, 0, -PI / 2, 0, 0);
  const wide = solid.w;
  const deep = solid.d;
  violetBoard.plate(box(wide, deep, 0.7), -0.34, 0.01, { bevel: 0.07, band: 0.04, at: flat }, [
    box(wide - 0.6, deep - 0.6, 0.45),
  ]);
  brassBoard.plate(box(wide - 0.56, deep - 0.56, 0.45), -0.2, 0.004, { bevel: 0.015, at: flat }, [
    box(wide - 0.7, deep - 0.7, 0.4),
  ]);
  for (let i = 0; i < 6; i++) {
    const x = -(wide - 0.78) / 2 + ((i + 0.5) * (wide - 0.78)) / 6;
    floorBoard.box(x, -0.1, 0, (wide - 0.78) / 6 - 0.045, 0.19, deep - 0.8, { bevel: 0.025 });
  }
  for (const z of [-1.35, 1.35]) {
    const roll = K.at(0, -0.72, z, 0, 0, PI / 2);
    foamBoard.turned(
      [
        [0, -2.5],
        [0.38, -2.48, 1],
        [0.5, -2.3],
        [0.5, 2.3],
        [0.38, 2.48, 1],
        [0, 2.5],
      ],
      28,
      { at: roll },
    );
    for (const y of [-1.7, 0, 1.7])
      brassBoard.turned(
        [
          [0.5, y - 0.09],
          [0.545, y - 0.07, 1],
          [0.545, y + 0.07, 1],
          [0.5, y + 0.09],
        ],
        28,
        { at: roll },
      );
  }
  for (const x of [-1, 1])
    for (const z of [-1, 1]) bolt(K, brassBoard, x * (wide / 2 - 0.3), 0.01, z * (deep / 2 - 0.3), 0.11);
  const lamp = lantern(K, 2.1, 0.5).map((part) => {
    part.geometry.applyMatrix4(K.at(wide / 2 - 0.35, 0, -deep / 2 + 0.75, 0, 0.6, 0));
    return part;
  });
  return merge([
    violetBoard.take('violet'),
    floorBoard.take('floor'),
    brassBoard.take('brass'),
    foamBoard.take('foam'),
    ...lamp,
  ]);
};

// The coat of a bar gives when somebody hangs himself up on it.
const coatParts = (K) => [
  K.skin(
    'foam',
    'coat',
    (u, v) => {
      const a = u * TAU;
      const z = (v - 0.5) * 4.6;
      const e = min(1, (2.3 - abs(z)) / 0.18);
      const r = 0.4 * Math.sqrt(max(0, 1 - (1 - e) ** 2)) + 0.03 * (K.noise(cos(a) * 2 + 4, sin(a) * 2, z * 2) - 0.5);
      return [cos(a) * r, sin(a) * r, z];
    },
    22,
    26,
    true,
  ),
];

// thing.v: its speed, bars: the solids of the bars, bend: how far each gives.
export const raft = (ctx, t) => {
  brass(ctx);
  ctx.on('jet', (e) => {
    ctx.effects?.splash?.({ x: e.x - 1.2, y: e.y - 0.9, z: e.z }, 0.9);
  });
  const id = t.partId;
  const { solid } = t;
  const lamp = ctx.light(id, '#ffb35a', 12, [0, 0, 0], 9);
  const body = ctx.moving(id, raftParts(ctx.shape, solid));
  const coats = many(ctx, id, coatParts(ctx.shape), t.bars.length, { shadow: false });
  const matrix = new T.Matrix4();
  let nose = 0; // up when it speeds up
  let noseSpeed = 0;
  let speed = 0;
  return {
    tick(dt, time) {
      const push = (t.v - speed) / max(dt, 0.004);
      speed = t.v;
      if (dt) {
        noseSpeed += ((max(-1, min(1, push / 60)) * 0.13 - nose) * 90 - noseSpeed * 7) * dt;
        nose += noseSpeed * dt;
      }
      body.position.set(solid.x, solid.top, solid.z);
      body.rotation.set(0.018 * sin(time * 1.7), 0, nose + 0.012 * sin(time * 1.3));
      lamp.at.set(solid.x + 2, solid.top + 1.5, solid.z - 1.6);
      t.bars.forEach(({ x, z, bend }, i) => {
        matrix.makeScale(1 + abs(bend) * 0.5, 1 - abs(bend) * 0.4, 1).setPosition(x + bend, 35.49, z);
        coats.put(i, matrix);
      });
      coats.done();
    },
  };
};
