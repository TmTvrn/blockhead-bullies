// Bolt. All thread, no grip.
import { blue, gold, red } from '../../core/palette.js';
import { registerMask } from '../faces.js';
import { ink, joint } from '../kit/builder.js';
import { PI, sin, sides } from '../kit/curves.js';
import { bar, limb, mitt } from '../kit/limbs.js';

registerMask('bolt', {
  // Wide awake, wobbly mouth
  eyes: ['high', 'split'],
  tense: ['pinch', 'pinch'],
  side: -1,
  gasp: 3,
  teeth: [-35, -16, -24, -24, -13, -15, -2, -24, 9, -15, 20, -24, 33, -15, 33, -25, 21, -34, 10, -25, -1, -34, -13, -25, -24, -34, -35, -26],
});
export function buildBolt(part, body, face) {
  const rig = joint(body);
  const legs = sides.map((d) =>
    limb(part, rig, [d * 0.15, 1.22, 0], 0.6, 0.62, {
      upper: bar(blue, 0.13),
      lower: ({ box }, l) => {
        box(blue, 0, -l / 2, 0, 0.13, l, 0.13);
        box(ink, 0, 0, 0, 0.2, 0.2, 0.2);
      },
      hand: ({ box }) => {
        box(ink, 0, 0.04, 0.1, 0.27, 0.08, 0.56);
        box(red, 0, 0.13, 0.06, 0.24, 0.13, 0.44);
      },
    }),
  );
  const trunk = joint(rig, 0, 1.22, 0);
  part(trunk, ({ drum }) => {
    // The thread. Coarse, so it still counts at a distance.
    drum(red, 0, 0.55, 0, 0.21, 0.21, 1.1, 8);
    for (let i = 0; i < 5; i++) {
      drum(red, 0, 0.1 + i * 0.22, 0, 0.21, 0.34, 0.08, 8, 0, 0, 0.12);
      drum(ink, 0, 0.165 + i * 0.22, 0, 0.34, 0.21, 0.05, 8, 0, 0, 0.12);
    }
  });
  const neck = joint(trunk, 0, 1.16, 0);
  const head = part(neck, ({ box, drum }) => {
    box(gold, 0, 0.38, 0, 0.74, 0.8, 0.66);
    // His hat is his head. Six sides, a slot, and a brim of washer.
    drum(ink, 0, 0.79, 0, 0.56, 0.56, 0.06, 6, 0, PI / 6);
    drum(red, 0, 0.97, 0, 0.52, 0.52, 0.3, 6, 0, PI / 6);
    drum(red, 0, 1.15, 0, 0.52, 0.4, 0.07, 6, 0, PI / 6);
    box(ink, 0, 1.19, 0, 0.66, 0.02, 0.1);
  });
  const act = face(head, 0.8, 0.337, 'bolt');
  head.getObjectByName('face').position.y = 0.38;
  head.getObjectByName('face').scale.x = 0.74;
  const arms = sides.map((d) =>
    limb(part, trunk, [d * 0.26, 0.92, 0], 0.55, 0.55, { upper: bar(blue, 0.12), lower: bar(blue, 0.12), hand: mitt(red, d, 0.8) }),
  );
  part(arms[1].hand, ({ box, poly }) => {
    box(gold, 0, 0.1, 0.12, 0.17, 1.15, 0.1);
    box(ink, 0, -0.38, 0.12, 0.2, 0.12, 0.12);
    poly(gold, [-0.14, 0.62, -0.34, 0.8, -0.34, 1.12, -0.16, 1.2, -0.14, 0.92, 0.14, 0.92, 0.16, 1.2, 0.34, 1.12, 0.34, 0.8, 0.14, 0.62], 0.05, 0.14);
  });
  return (t, k, p) => {
    trunk.position.set(0, 1.22, 0);
    trunk.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0);
    const plant = (x = 0.2, z = 0, y = 0) => legs.forEach((l, i) => l.send(sides[i] * x, y + 0.02, z, -sides[i] * 0.9, 0, 1, 0, sides[i] * 0.3, 0));
    if (k === 'panic') {
      trunk.rotation.x = -0.15;
      plant(0.34);
      arms.forEach((a, i) => a.send(sides[i] * 0.5, 1.75, 0.15, sides[i], 0, 0, 0, 0, sides[i] * -0.2));
      act('shock');
    } else if (k === 'laugh') {
      const b = Math.abs(sin(p * PI * 4));
      trunk.rotation.x = 0.3 + 0.1 * b;
      neck.rotation.x = -0.1;
      plant(0.2, 0.05);
      arms[0].send(-0.18, 1.24, 0.42, -1, -0.4, 0, 0.5, 0, -0.5);
      arms[1].send(0.75, 0.35, 0.2, 1, 0, -0.4, 0, 0, -0.5);
      act('chuckle');
    } else if (k === 'bicker') {
      // Six words for every one of Nut's.
      const jab = sin(p * PI * 18);
      trunk.rotation.y = -0.55;
      trunk.rotation.x = 0.16;
      neck.rotation.x = 0.08 * jab;
      plant(0.24);
      arms[0].send(-0.55, 1.1 + 0.14 * jab, 0.55, -1, -0.3, 0, -0.4, 0, 0.4);
      arms[1].send(0.62, 1.1 - 0.14 * jab, 0.5, 1, -0.2, -0.3, -0.3, 0, -0.4);
      act('angry');
    } else if (k === 'bonk') {
      trunk.rotation.z = 0.2 * sin(t * 11) * (1 - p);
      neck.rotation.z = -0.3 * sin(t * 8) * (1 - p);
      plant(0.3);
      arms.forEach((a, i) => a.send(sides[i] * 0.42, 1.72, 0.1, sides[i], 0, -0.3, 0, 0, sides[i] * -0.4));
      act('dazed');
    } else {
      // Shoulders up, knees in, spanner held like a teddy bear.
      trunk.rotation.z = -0.06;
      neck.rotation.z = 0.16 + 0.03 * sin(t * 9);
      plant(0.27);
      arms[0].send(-0.4, 0.12, 0.3, -1, -0.3, -0.3, PI, 0, 0.2);
      arms[1].send(0.46, 0.62, 0.42, 1, -0.2, -0.3, -0.05, 0, -0.22);
      act('idle');
    }
  };
}
