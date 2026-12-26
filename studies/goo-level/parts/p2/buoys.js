// Buoys that rock on the slime and show where the canal runs.
import * as T from 'three';
import { merge } from '../../view/shapes/lacquer.js';

const { sin, cos, PI } = Math;
const PLACES = [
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
];

// A cream float with a brass band and a mast on three legs, an amber lamp on top.
const buoyParts = (K) => {
  const brassBoard = new K.Board();
  const creamBoard = new K.Board();
  const amberBoard = new K.Board();
  creamBoard.turned(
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
  brassBoard.turned(
    [
      [0.61, -0.1],
      [0.67, -0.07, 1],
      [0.67, 0.07, 1],
      [0.61, 0.1],
    ],
    28,
    {},
  );
  brassBoard.hose(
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
    brassBoard.hose(
      [
        [0.32 * sin(a), 0.34, 0.32 * cos(a)],
        [0.08 * sin(a), 1.02, 0.08 * cos(a)],
      ],
      0.022,
      6,
      {},
    );
  }
  brassBoard.turned(
    [
      [0.2, 1.02],
      [0.22, 1.05, 1],
      [0.12, 1.1],
      [0.12, 1.12],
    ],
    16,
    {},
  );
  amberBoard.turned(
    [
      [0.12, 1.1],
      [0.19, 1.2],
      [0.17, 1.36],
      [0, 1.44],
    ],
    16,
    {},
  );
  brassBoard.turned(
    [
      [0.19, 1.24],
      [0.215, 1.25, 1],
      [0.215, 1.29, 1],
      [0.19, 1.3],
    ],
    16,
    {},
  );
  return merge([brassBoard.take('brass'), creamBoard.take('cream'), amberBoard.take('amber')]);
};

// Gives back rock(time).
export function buoys(ctx, id) {
  const meshes = buoyParts(ctx.shape).map((part) => {
    const mesh = new T.InstancedMesh(part.geometry, ctx.mats[part.kind], PLACES.length);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    ctx.group(id).add(mesh);
    return mesh;
  });
  const matrix = new T.Matrix4();
  const turn = new T.Quaternion();
  const angles = new T.Euler();
  const place = new T.Vector3();
  const one = new T.Vector3(1, 1, 1);
  const pool = ctx.L.pools.find((p) => p.partId === id);
  // Two of them are bright enough to shine on what is round them.
  ctx.light(id, '#ffb158', 8, [7.4, 34.9, -38.5], 7);
  ctx.light(id, '#ffb158', 8, [-6.4, 34.9, -49.6], 7);
  return (time) => {
    const wild = ctx.calm ? 0.3 : 1;
    PLACES.forEach(([x, z], i) => {
      angles.set(0.09 * wild * sin(time * 1.1 + i * 2), i, 0.11 * wild * sin(time * 0.9 + i));
      place.set(x, pool.y + 0.06 + 0.07 * wild * sin(time * 1.3 + i * 1.7), z);
      matrix.compose(place, turn.setFromEuler(angles), one);
      for (const mesh of meshes) mesh.setMatrixAt(i, matrix);
    });
    for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
  };
}
