// The Queen is two trapezoids and a temper: a dress, the same shape upside down
// for hair, and a fan that does the smiling when she does not feel like it.
import { blue, gold, red } from '../../../core/palette.js';
import { ink, joint } from '../../kit/builder.js';
import { PI, sin, cos, half, sides } from '../../kit/curves.js';
import { drawnFace, limb } from '../../kit/limbs.js';
import { makeActing } from './acting.js';
import { moods } from './face.js';

const glove = {
  upper: ({ box }, l) => {
    box(blue, 0, -l / 2, 0, 0.2, l, 0.2);
  },
  lower: ({ box, drum }, l) => {
    drum(red, 0, -l * 0.36, 0, 0.12, 0.21, l * 0.72, 4, 0, PI / 4);
    box(ink, 0, -l * 0.76, 0, 0.21, 0.06, 0.21);
    box(red, 0, -l * 0.9, 0, 0.16, l * 0.22, 0.16);
  },
};
// Backhand to the cheek: three flat fingers together, the little one well out of it.
const lady =
  (s) =>
  ({ box }) => {
    box(red, 0, 0.1, 0, 0.27, 0.22, 0.14);
    box(red, -s * 0.075, 0.36, -0.01, 0.1, 0.36, 0.11, 0, 0, s * 0.06);
    box(red, s * 0.035, 0.38, -0.01, 0.1, 0.4, 0.11, 0, 0, -s * 0.03);
    box(red, s * 0.17, 0.31, -0.04, 0.08, 0.3, 0.1, 0, 0, -s * 0.5);
    box(red, -s * 0.18, 0.13, 0.05, 0.1, 0.2, 0.1, 0, 0, s * 0.7);
  };
const grip =
  () =>
  ({ box }) => {
    box(red, 0, 0.02, 0, 0.28, 0.26, 0.28);
  };
const BLADES = 9;
export function buildQueen(part, body) {
  const rig = joint(body);
  const shoes = sides.map((d) =>
    part(
      body,
      ({ box }) => {
        box(red, 0, 0.09, 0.05, 0.2, 0.16, 0.44);
        box(ink, 0, 0.02, 0.05, 0.22, 0.05, 0.46);
      },
      d * 0.28,
      0,
      0.72,
    ),
  );
  const shins = sides.map((d) =>
    part(rig, ({ box }) => {
      for (let i = 0; i < 6; i++) box(i % 2 ? ink : gold, d * 0.28, 0.1 + i * 0.16, 0.5, 0.13, 0.16, 0.13);
    }),
  );
  const skirt = part(rig, ({ shell, poly }) => {
    // A plain trapezoid. Ink hem, gold stripe, and a red front cut to the same shape.
    shell([
      [0.06, 1.1, 0.98, ink],
      [0.24, 1.045, 0.93, ink],
      [0.36, 1.0, 0.89, gold],
      [1.86, 0.27, 0.25, blue],
    ]);
    const lean = -Math.atan2(0.64, 1.5);
    poly(red, [-0.56, 0, 0.56, 0, 0.17, 1.62, -0.17, 1.62], 0.9, 0, 0, 0.37, lean);
    poly(gold, [-0.62, 0, -0.54, 0, -0.15, 1.62, -0.2, 1.62], 0.905, 0, 0, 0.37, lean);
    poly(gold, [0.54, 0, 0.62, 0, 0.2, 1.62, 0.15, 1.62], 0.905, 0, 0, 0.37, lean);
  });
  const waist = joint(rig, 0, 1.84, 0);
  part(waist, ({ box, shell }) => {
    box(ink, 0, 0.03, 0, 0.62, 0.13, 0.58);
    shell([
      [0.08, 0.26, 0.24, blue],
      [0.52, 0.42, 0.32, blue],
    ]);
    // One flat square plate of a collar. The head sits on it like a cake.
    box(ink, 0, 0.57, 0, 1.22, 0.09, 1.0);
    box(gold, 0, 0.645, 0, 1.02, 0.07, 0.8);
  });
  const puffs = sides.map((d) =>
    part(
      waist,
      ({ drum }) => {
        drum(red, 0, -0.02, 0, 0.22, 0.37, 0.24, 4, 0, PI / 4);
        drum(red, 0, 0.19, 0, 0.37, 0.2, 0.18, 4, 0, PI / 4);
      },
      d * 0.52,
      0.34,
      0,
    ),
  );
  // She leads with the cheek on her left, our right.
  const arms = [
    limb(part, waist, [-0.56, 0.34, 0], 0.52, 0.56, { ...glove, hand: grip() }),
    limb(part, waist, [0.56, 0.34, 0], 0.52, 0.56, { ...glove, hand: lady(1) }),
  ];
  const neck = joint(waist, 0, 0.68, -0.12);
  const skull = joint(neck, 0, 0, 0);
  skull.scale.setScalar(1.12);
  const head = part(
    skull,
    ({ box, poly }) => {
      box(gold, 0, 0, 0, 0.92, 0.92, 0.88);
      poly(red, [-0.47, 0.47, 0.47, 0.47, 0.47, 0.27, 0.3, 0.4, 0, 0.17, -0.3, 0.4, -0.47, 0.27], 0.441, 0.03);
      for (const d of sides) poly(red, [0.45, 0.47, -0.45, 0.47, -0.45, 0.24, -0.1, 0.1, 0.45, -0.4], 0, 0.03, d * 0.46 - 0.015, 0, 0, half);
      box(red, 0, 0.02, -0.45, 0.94, 0.9, 0.05);
    },
    0,
    0.46,
    0.1,
  );
  const act = drawnFace(head, 0.92, 0.446, 'queen', moods).wear;
  const rings = sides.map((d) =>
    part(
      head,
      ({ drum, box }) => {
        box(ink, 0, -0.06, 0, 0.05, 0.12, 0.05);
        drum(red, 0, -0.2, 0, 0.0, 0.12, 0.16, 4);
        drum(red, 0, -0.36, 0, 0.12, 0, 0.16, 4, PI);
      },
      d * 0.51,
      -0.2,
      0.1,
    ),
  );
  // Three storeys, each wider than the last. The dress upside down.
  const sizes = [
    [0.46, 0.57, 0.4],
    [0.55, 0.68, 0.44],
    [0.66, 0.82, 0.48],
  ];
  const tiers = [],
    boxes = [];
  let parent = head,
    y = 0.46;
  sizes.forEach(([a, b, h], i) => {
    const j = joint(parent, 0, y, i ? 0 : -0.02);
    boxes[i] = part(j, ({ shell, box }) => {
      box(ink, 0, 0.03, 0, a * 1.86, 0.06, a * 1.78);
      shell([
        [0.05, a, a * 0.95, red],
        [h, b, b * 0.95, red],
      ]);
      if (i === 1) box(gold, 0, h * 0.52, b * 0.9, 0.2, 0.2, 0.1, 0, 0, PI / 4);
    });
    tiers.push(j);
    parent = j;
    y = h;
  });
  const crown = part(
    tiers[2],
    ({ box, poly }) => {
      box(gold, 0, 0.09, 0, 0.66, 0.18, 0.6);
      for (const z of [-0.27, 0.21]) poly(gold, [-0.33, 0.17, -0.4, 0.52, -0.17, 0.3, 0, 0.6, 0.17, 0.3, 0.4, 0.52, 0.33, 0.17], z, 0.07);
      for (const d of sides)
        poly(gold, [-0.26, 0.17, -0.3, 0.48, -0.12, 0.3, 0.12, 0.3, 0.3, 0.48, 0.26, 0.17], 0, 0.07, d * 0.3 - 0.035, 0, 0, half);
      box(red, 0, 0.24, 0.3, 0.13, 0.13, 0.06, 0, 0, PI / 4);
    },
    0.16,
    0.48,
    0.08,
  );
  const fan = joint(arms[0].hand, 0, 0.1, 0);
  const blades = Array.from({ length: BLADES }, (_, i) =>
    part(fan, ({ poly, box }) => {
      poly(i % 2 ? 0xf2c800 : gold, [-0.035, 0.1, 0.035, 0.1, 0.175, 0.98, -0.175, 0.98], -0.012 + i * 0.004, 0.02);
      poly(red, [-0.175, 0.98, 0.175, 0.98, 0.2, 1.12, 0, 1.17, -0.2, 1.12], -0.012 + i * 0.004, 0.02);
      box(ink, 0, 0.18, i * 0.004, 0.05, 0.4, 0.05);
    }),
  );
  // The fan does the smiling for her.
  const grin = part(fan, ({ poly }) => {
    const smile = [-41, -2, -26, -12, -17, -23, -9, -14, 9, -14, 18, -23, 26, -12, 41, -2, 31, -31, 13, -45, 0, -40, -13, -45, -31, -31];
    poly(
      ink,
      smile.map((v, k) => (k % 2 ? v * 0.0125 + 0.97 : v * 0.0145)),
      0.05,
    );
  });

  // What she loses on the way: three boxes and one shoe.
  const [shoe, ...hair] = [shoes[1], ...boxes].map((o) => {
    const l = o.clone();
    l.visible = false;
    return l;
  });
  body.add(...hair, shoe);
  // Her wind, as wide as the mark on the floor.
  const gusts = [red, gold, ink].map((color, i) =>
    part(body, ({ box }) => {
      for (let j = 0; j < 7; j++) {
        const a = (j - 3) * 0.42;
        box(color, 1.55 * sin(a), 0.9 + 0.5 * cos(a) - 0.18 * i, 0.7 * cos(a), 0.66, 0.2, 0.2, 0, a, -a * 0.3);
      }
    }),
  );
  return makeActing({ rig, shoes, shins, skirt, waist, puffs, arms, neck, rings, tiers, boxes, crown, blades, grin, hair, shoe, gusts, act });
}
