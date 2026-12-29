// The row of dominoes over the slime, and the bell at its far end that answers when the last one lies.
import * as T from 'three';
import { many } from '../../view/shapes/instanced.js';
import { box, brass, column, smooth } from '../../view/shapes/lacquer.js';

const { PI, exp, sin } = Math;

// Where the pips of a face sit: 1 to 6, in steps from its middle.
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
];

// Cream with a violet frame, standing on y 0; its back is one thickness behind.
const tileParts = (K, wide, tall, thick) => {
  const face = K.at(0, tall / 2, -thick);
  const creamBoard = new K.Board();
  const violetBoard = new K.Board();
  creamBoard.plate(box(wide - 0.1, tall - 0.1, 0.26), 0, thick - 0.015, { bevel: 0.06, at: face });
  violetBoard.plate(box(wide, tall, 0.3), 0.07, thick - 0.09, { bevel: 0.05, at: face }, [
    box(wide - 0.24, tall - 0.24, 0.2),
  ]);
  violetBoard.box(0, -0.1, -thick / 2, wide * 0.7, 0.3, thick * 0.8, { bevel: 0.05 });
  return [creamBoard.take('cream'), violetBoard.take('violet')];
};

const pipParts = (K) => {
  const blackBoard = new K.Board();
  blackBoard.turned(
    [
      [0, 0.07],
      [0.13, 0.055],
      [0.2, 0],
      [0, -0.02],
    ].reverse(),
    18,
    {},
  );
  return [blackBoard.take('black')];
};

// The beam they stand on, with two cheeks and a sleeper for each, on two columns.
const buildKeel = (ctx, t, near, far, long) => {
  const K = ctx.shape;
  const { y } = t.at;
  const violetBoard = new K.Board();
  violetBoard.box(0, y - 0.72, (far + near) / 2 - 0.9, 0.7, 0.36, long, { bevel: 0.07 });
  for (const tile of t.tiles)
    for (const side of [-0.8, 0.8]) {
      violetBoard.box(side, y - 0.6, tile.z - 0.1, 0.3, 0.5, 0.5, { bevel: 0.05 });
    }
  for (const tile of t.tiles) violetBoard.box(0, y - 0.72, tile.z - 0.1, 2, 0.24, 0.34, { bevel: 0.05 });
  ctx.still(t.partId, [
    violetBoard.take('violet'),
    ...[near - 2.6, far + 0.6].flatMap((z) => column(K, 0, z, 0.36, 24.5, y - 0.8)),
  ]);
};

// The post stands still; the bell comes back as a group, for it swings.
const buildBell = (ctx, id, y, far) => {
  const K = ctx.shape;
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  const x = 3.1;
  const z = far - 2.6;
  const post = smooth(
    [
      [x + 0.35, y, z],
      [x + 0.35, y + 2.2, z],
      [x + 0.1, y + 2.75, z],
      [x - 0.5, y + 2.7, z],
    ],
    0.25,
  );
  violetBoard.turned(
    [
      [0.34, 0],
      [0.34, 0.12, 1],
      [0.12, 0.3],
    ],
    20,
    { at: K.at(x + 0.35, y, z) },
  );
  violetBoard.hose(post, 0.09, 12, {});
  ctx.still(id, [violetBoard.take('violet')]);
  brassBoard.turned(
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
  brassBoard.turned(
    [
      [0, -0.85],
      [0.09, -0.78],
      [0.05, -0.66],
      [0.02, -0.2],
    ],
    12,
    {},
  );
  const bell = ctx.moving(id, [brassBoard.take('brass')]);
  bell.position.set(x - 0.42, y + 2.66, z);
  ctx.light(id, '#ffb35a', 12, [x - 0.6, y + 2, z + 1], 8);
  return bell;
};

// thing.tiles [{ z, a, dip }]: a = how far one has gone over, dip = how far it gives under his boots.
export const dominoes = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape;
  const id = t.partId;
  const { y } = t.at;
  const far = t.tiles.at(-1).z;
  const near = t.tiles[0].z;
  const long = near - far + 1.9;
  const ball = [0, y + 1, (near + far) / 2, long];
  // Every pip belongs to a tile and has its place on it, once in front and once behind.
  const pipPlaces = t.tiles.flatMap((_, n) =>
    [0, 1].flatMap((behind) =>
      PIPS[n].map(([across, up]) => [
        n,
        K.at(
          across * 0.56,
          t.tall / 2 + up * 0.56,
          behind ? -t.thick + 0.004 : -0.012,
          behind ? -PI / 2 : PI / 2,
          0,
          0,
        ),
      ]),
    ),
  );
  const tiles = many(ctx, id, tileParts(K, t.wide, t.tall, t.thick), t.tiles.length, { ball });
  const pips = many(ctx, id, pipParts(K), pipPlaces.length, { ball, shadow: false });
  const tileMatrices = t.tiles.map(() => new T.Matrix4());
  const pipMatrix = new T.Matrix4();
  buildKeel(ctx, t, near, far, long);
  const bell = buildBell(ctx, id, y, far);
  let sinceRung = 9;
  ctx.on('gong', () => (sinceRung = 0));
  return {
    tick(dt) {
      t.tiles.forEach((tile, i) =>
        tiles.put(i, tileMatrices[i].makeRotationX(-tile.a).setPosition(0, y + tile.dip, tile.z)),
      );
      pipPlaces.forEach(([n, place], i) => pips.put(i, pipMatrix.multiplyMatrices(tileMatrices[n], place)));
      tiles.done();
      pips.done();
      sinceRung += dt;
      bell.rotation.x = sinceRung < 6 ? 0.7 * exp(-sinceRung * 0.7) * sin(sinceRung * 7) : 0;
    },
  };
};
