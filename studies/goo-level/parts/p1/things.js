// Pictures of what moves in part 1, by view name: (ctx, thing) => ({ tick?(dt, time) }).
import * as T from 'three';
import { share } from '../../view/shapes/instanced.js';
import { brass, pipe } from '../../view/shapes/lacquer.js';

export { dominoes } from './dominoes.js';

const { sin, min, abs, cos } = Math;

// A brass tube two metres long, hanging from y 0 by a cord.
const tubeParts = (K) => {
  const brassBoard = new K.Board();
  brassBoard.turned(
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
  brassBoard.turned(
    [
      [0.075, -2],
      [0.075, -1.6],
    ],
    16,
    {},
  );
  brassBoard.hose(
    [
      [0, -0.3, 0],
      [0, 0, 0],
    ],
    0.014,
    6,
    {},
  );
  brassBoard.turned(
    [
      [0.115, -0.5],
      [0.145, -0.48, 1],
      [0.145, -0.42, 1],
      [0.115, -0.4],
    ],
    18,
    {},
  );
  return [brassBoard.take('brass')];
};

// thing.long: its length, a and b: how far it swings to the side and forward.
export const chime = (ctx, t) => {
  brass(ctx);
  const pool = share(ctx, t.partId, 'chime', tubeParts, 8, { shadow: false });
  const mine = pool.take();
  const matrix = new T.Matrix4();
  const swing = new T.Euler();
  const size = new T.Vector3(1, t.long / 2, 1);
  return {
    tick() {
      pool.m.put(
        mine,
        matrix
          .makeRotationFromEuler(swing.set(t.b || 0, 0, -t.a))
          .scale(size)
          .setPosition(t.at.x, t.at.y, t.at.z),
      );
      pool.m.done();
    },
  };
};

// A ball drawn out into a tail below: it rises.
const dropShape = () => {
  const ball = new T.SphereGeometry(1, 18, 14);
  const spots = ball.attributes.position;
  for (let i = 0; i < spots.count; i++) {
    const y = spots.getY(i);
    if (y < 0) {
      const thin = 1 - 0.55 * y * y;
      spots.setXYZ(i, spots.getX(i) * thin, y * 1.7, spots.getZ(i) * thin);
    }
  }
  ball.computeVertexNormals();
  ball.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(spots.count), 1));
  return ball;
};

// Drops that fall the wrong way: from thing.at up into a funnel at thing.to, whose pipe goes on to the roof.
export const updrip = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape;
  const DROPS = 5;
  const matrix = new T.Matrix4();
  const height = t.to - t.at.y;
  const drops = new T.InstancedMesh(dropShape(), ctx.mats.slime, DROPS);
  drops.frustumCulled = false;
  drops.castShadow = true;
  ctx.group(t.partId).add(drops);
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  violetBoard.turned(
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
  brassBoard.turned(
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
    violetBoard.take('violet'),
    brassBoard.take('brass'),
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
      for (let i = 0; i < DROPS; i++) {
        const way = (((time / 2.4 + i / DROPS) % 1) + 1) % 1;
        const grow = min(1, way * 5);
        const y = t.at.y + 0.25 + height * way * way;
        const size = 0.15 * grow * (0.85 + 0.3 * abs(sin(i * 2.3)));
        const stretch = 1 + way * 0.7;
        matrix
          .makeScale(size / Math.sqrt(stretch), size * stretch, size / Math.sqrt(stretch))
          .setPosition(t.at.x + 0.05 * sin(time * 2 + i * 2), y, t.at.z + 0.05 * cos(time * 1.7 + i));
        drops.setMatrixAt(i, matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    },
  };
};
