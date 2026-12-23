// King Vertex: a pyramid with a cube on top and far too much fist.
import { blue, gold, red } from '../../../core/palette.js';
import { ink, joint } from '../../kit/builder.js';
import { half, max, sides } from '../../kit/curves.js';
import { drawnFace, pair } from '../../kit/limbs.js';
import { makeActing } from './acting.js';
import { crownShape } from './crown.js';
import { fistShape, grabShape } from './hands.js';
import { springGeometry } from './spring.js';

// What only his wife and his bedtime can do to him.
const royal = {
  love: [
    ...pair([23, 3, 43, 24, 38, 36, 30, 37, 23, 29, 16, 37, 8, 36, 3, 24]),
    ...pair([23, 10, 36, 24, 33, 30, 29, 30, 23, 23, 17, 30, 13, 30, 10, 24], red, 0.004),
    [ink, [-30, -12, -18, -10, -6, -17, 6, -17, 18, -10, 30, -12, 17, -29, -15, -29]],
  ],
  bawl: [
    ...pair([4, 10, 20, 31, 42, 20, 40, 10, 22, 20, 8, 3]),
    [ink, [-34, -4, 34, -4, 42, -46, -42, -46]],
    ...pair([24, -4, 13, -4, 18, -15], gold, 0.004),
    [red, [-26, -43, 26, -43, 12, -28, -10, -27], 0.004],
  ],
  meek: [...pair([8, 6, 8, 27, 31, 27, 31, 6]), [ink, [-15, -22, 15, -22, 15, -28, -15, -28]]],
};

export function buildKing(part, body, face) {
  // Four triangular flaps meet at one point. Open the same hinges into a sliding net.
  const chest = part(body, ({ box }) => {
    for (const d of sides) {
      box(red, 0, 0, 0.779 * d, 1.864, 0.175, 0.31);
      box(red, d * 0.779, 0, 0, 0.31, 0.175, 1.256);
    }
    box(0xa21831, 0, -0.07, 0, 1.26, 0.042, 1.26);
  });
  const head = part(chest, ({ box }) => box(gold, 0, 0, 0, 0.775, 0.775, 0.775), 0, 0.349, 0);
  const plain = face(head, 0.775),
    bare = head.children.at(-1);
  const mug = drawnFace(head, 0.775, 0.395, 'king', royal);
  const act = (mood) => {
    const own = mood in royal;
    bare.visible = !own;
    mug.mesh.visible = own;
    if (own) mug.wear(mood);
    else plain(mood);
  };
  head.rotation.order = 'YXZ';
  const wings = [];
  for (let i = 0; i < 4; i++) {
    const corner = joint(chest);
    corner.rotation.y = i * half;
    wings.push(
      part(
        corner,
        ({ poly }) => {
          poly(red, [-0.929, 0, 0.929, 0, 0, -2.052], -0.049, 0.098);
        },
        0,
        -0.049,
        0.914,
      ),
    );
  }
  // Ermine is hard to come by on a building site. Hazard tape is not.
  part(chest, ({ box }) => {
    for (const d of sides) {
      box(gold, 0, 0.03, 0.8 * d, 2.06, 0.2, 0.42);
      box(gold, 0.82 * d, 0.03, 0, 0.42, 0.2, 1.3);
      for (let i = -2; i < 3; i++) {
        box(ink, i * 0.42, 0.04, 0.8 * d, 0.13, 0.21, 0.44);
        if (max(i, -i) < 2) box(ink, 0.82 * d, 0.04, i * 0.42, 0.44, 0.21, 0.13);
      }
    }
  });
  // The cape is his own triangle again, so he keeps his outline from behind,
  // with a crown on it for anyone who has not noticed the one on his head.
  const cape = part(
    chest,
    ({ poly }) => {
      poly(gold, [-1.04, 0.05, 1.04, 0.05, 0.34, -1.86, -0.34, -1.86], -0.04, 0.08);
      poly(blue, [-0.88, -0.02, 0.88, -0.02, 0.26, -1.7, -0.26, -1.7], -0.055, 0.11);
      poly(ink, [-0.5, -0.86, -0.56, -0.2, -0.25, -0.42, 0, -0.12, 0.25, -0.42, 0.56, -0.2, 0.5, -0.86], -0.07, 0.02);
      poly(gold, [-0.41, -0.78, -0.45, -0.36, -0.22, -0.54, 0, -0.28, 0.22, -0.54, 0.45, -0.36, 0.41, -0.78], -0.085, 0.02);
    },
    0,
    0.02,
    -1,
  );
  const crown = part(head, () => {}, 0, 0.38);
  crown.geometry = crownShape();
  crown.name = 'crown';
  const limbs = sides.map((d) => {
    const shoulder = joint(chest, d * 0.759, -0.281, 0);
    // One unit long, the animator sets the length. The arm ends at the wrist
    // joint and the hand turns around it, so it can look at you or down the arm.
    const stem = part(shoulder, ({ drum }) => {
      drum(red, d * 0.5, 0, 0, 0.3, 0.25, 1, 6, 0, 0, -d * half);
    });
    const fist = part(shoulder, () => {});
    fist.name = d < 0 ? 'jabGlove' : 'hookGlove';
    // Swap the baked shape, so the glove still takes one draw.
    const shut = (fist.geometry = fistShape(d)),
      open = grabShape(d);
    const foot = part(
      chest,
      ({ drum }) => {
        drum(red, 0, -0.06, 0, 0.18, 0.23, 0.27, 5);
        drum(ink, 0, -0.21, 0, 0.2, 0.2, 0.06, 5);
        drum(gold, 0, -0.545, 0, 0, 0.2, 0.64, 4);
      },
      0.341 * d,
      -1.349,
      0,
    );
    const spring = part(body, () => {});
    spring.geometry = springGeometry();
    spring.name = d < 0 ? 'jabSpring' : 'hookSpring';
    return { d, shoulder, stem, fist, foot, shut, open, spring };
  });
  return makeActing({ body, chest, head, crown, cape, wings, limbs, act });
}
