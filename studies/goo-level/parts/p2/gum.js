// A glass full of beads on a stand: hit it.
import * as T from 'three';
import { brass } from '../../view/shapes/lacquer.js';

const { cos, sin } = Math;
const BEADS = 40; // eight for every blow that is left

const standParts = (K) => {
  const violetBoard = new K.Board();
  const clearBoard = new K.Board();
  violetBoard.turned(
    [
      [0.5, 0],
      [0.55, 0.05, 1],
      [0.5, 0.2],
      [0.3, 0.4],
      [0.3, 0.55],
      [0.52, 0.72, 1],
      [0.52, 0.8, 1],
      [0, 0.8],
    ],
    28,
    {},
  );
  violetBoard.turned(
    [
      [0.5, 0.66],
      [0.58, 0.68, 1],
      [0.58, 0.78, 1],
      [0.5, 0.8],
    ],
    28,
    {},
  );
  clearBoard.turned(
    [
      [0.4, 0.8],
      [0.62, 1.05],
      [0.66, 1.3],
      [0.55, 1.58],
      [0.34, 1.7],
    ],
    36,
    {},
  );
  violetBoard.turned(
    [
      [0.36, 1.66],
      [0.4, 1.68, 1],
      [0.38, 1.78],
      [0.16, 1.88, 1],
      [0.12, 1.96],
      [0, 2],
    ],
    28,
    {},
  );
  violetBoard.box(0, 0.5, 0.36, 0.24, 0.16, 0.14, { bevel: 0.03 });
  return [violetBoard.take('violet'), clearBoard.take('clear')];
};

// Blue beads in four layers, strewn like the seeds of a sunflower.
const makeBeads = () => {
  const beads = new T.InstancedMesh(
    new T.SphereGeometry(0.115, 14, 10),
    new T.MeshPhysicalMaterial({
      color: '#8fe7ff',
      roughness: 0.12,
      clearcoat: 1,
      emissive: '#1b6f8c',
      emissiveIntensity: 0.5,
    }),
    BEADS,
  );
  const matrix = new T.Matrix4();
  for (let i = 0; i < BEADS; i++) {
    const a = i * 2.4;
    const r = 0.46 * Math.sqrt(((i * 7) % 13) / 13);
    const y = 0.94 + Math.floor(i / 10) * 0.16;
    beads.setMatrixAt(i, matrix.makeTranslation(r * sin(a), y, r * cos(a)));
  }
  return beads;
};

// thing.left: blows that still give a bead, shake: 1 after a blow and down to 0.
export const gum = (ctx, t) => {
  brass(ctx);
  const glass = ctx.moving(t.partId, standParts(ctx.shape));
  glass.position.set(t.at.x, t.at.y, t.at.z);
  const beads = makeBeads();
  glass.add(beads);
  return {
    tick(_, time) {
      beads.count = 8 * t.left;
      glass.rotation.z = 0.16 * t.shake * sin(time * 40);
      glass.rotation.x = 0.1 * t.shake * cos(time * 33);
    },
  };
};
