// Nut. Exactly what it says: a nut with a head in the hole.
import { blue, gold, red } from '../../core/palette.js';
import { registerMask } from '../faces.js';
import { clamp01 } from '../../core/math.js';
import { ink, joint } from '../kit/builder.js';
import { PI, sin, sides } from '../kit/curves.js';
import { bar, limb, navy, wine } from '../kit/limbs.js';

registerMask('nut', {
  // Two small eyes a long way apart from any idea, and an underbite
  eyes: ['low', 'drop'],
  tense: ['low', 'low'],
  side: 1,
  gasp: 1,
  teeth: [-40, -26, -30, -26, -27, -13, -19, -13, -17, -26, 16, -26, 18, -13, 26, -13, 29, -26, 40, -26, 31, -41, -31, -41],
});
const fist =
  (s) =>
  ({ box }) => {
    box(ink, 0, -0.03, 0, 0.42, 0.12, 0.42);
    box(red, 0, 0.27, 0, 0.62, 0.54, 0.56);
    for (const x of [-0.2, 0, 0.2]) box(red, x, 0.3, 0.29, 0.17, 0.46, 0.12);
    box(wine, -s * 0.34, 0.2, 0.12, 0.16, 0.3, 0.34);
  };
export function buildNut(part, body, face) {
  const rig = joint(body);
  for (const d of sides)
    part(
      body,
      ({ box }) => {
        box(ink, 0, 0.05, 0.06, 0.46, 0.1, 0.62);
        box(red, 0, 0.2, 0.04, 0.42, 0.22, 0.54);
      },
      d * 0.42,
      0,
      0.05,
    );
  // A hex nut lying flat. From the camera's side of things: a hexagon with a head in the hole.
  part(
    rig,
    ({ drum }) => {
      drum(navy, 0, -0.47, 0, 0.84, 1.04, 0.12, 6, 0, PI / 6);
      drum(blue, 0, 0, 0, 1.08, 1.08, 0.84, 6, 0, PI / 6);
      drum(blue, 0, 0.48, 0, 1.04, 0.8, 0.14, 6, 0, PI / 6);
      drum(ink, 0, 0.555, 0, 0.66, 0.66, 0.02, 12);
      drum(ink, 0, -0.02, 0, 1.1, 1.1, 0.09, 6, 0, PI / 6);
    },
    0,
    0.86,
    0,
  );
  const head = part(
    rig,
    ({ box }) => {
      box(gold, 0, 0, 0, 0.84, 0.74, 0.8);
      box(ink, -0.08, 0.45, 0, 0.1, 0.2, 0.1, 0, 0, 0.35);
      box(ink, 0.09, 0.43, 0, 0.1, 0.16, 0.1, 0, 0, -0.4);
    },
    0,
    1.7,
    0.04,
  );
  const act = face(head, 0.84, 0.407, 'nut');
  const arms = sides.map((d) => limb(part, rig, [d * 0.92, 1.02, 0.06], 0.5, 0.52, { upper: bar(blue, 0.3), lower: bar(blue, 0.3), hand: fist(d) }));
  return (t, k, p) => {
    rig.position.set(0, 0, 0);
    rig.rotation.set(0, 0, 0);
    head.position.set(0, 1.7, 0.04);
    head.rotation.set(0, 0, 0);
    if (k === 'heave') {
      // holds something heavy over his head and thinks nothing of it
      for (const a of arms) a.send(a.at.x * 1.05, 1.95, 0.1, a.at.x, 0, -0.6, 0, 0, 0);
      act('idle');
    } else if (k === 'laugh') {
      const b = Math.abs(sin(p * PI * 3));
      rig.position.y = 0.08 * b;
      head.position.y = 1.7 + 0.16 * b;
      head.rotation.x = -0.25;
      for (const a of arms) a.send(a.at.x * 0.55, 0.72, 1.05, a.at.x * 2, 0, -0.4, PI * 0.9, 0, 0);
      act('chuckle');
    } else if (k === 'panic') {
      for (const a of arms) a.send(a.at.x * 1.6, 1.85, 0.2, a.at.x, 0, -0.4, 0, 0, -a.at.x * 0.5);
      head.position.y = 1.86;
      act('shock');
    } else if (k === 'bicker') {
      // He makes his points slowly and all of them are the same point.
      const jab = Math.abs(sin(p * PI * 4));
      rig.rotation.y = 0.5;
      head.rotation.x = 0.1 - 0.2 * jab;
      head.position.y = 1.7 + 0.05 * jab;
      arms[0].send(-1.3, 0.5, 0.3, -1, 0.3, -0.4, PI, 0, -0.1);
      arms[1].send(0.75, 1.05, 0.85 + 0.4 * jab, 1, -0.2, -0.3, 1.5, 0, 0);
      act('angry');
    } else if (k === 'bonk') {
      head.position.y = 1.7 - 0.5 * (1 - clamp01(p * 3 - 1.6));
      head.rotation.z = 0.25 * sin(t * 9) * (1 - p);
      arms.forEach((a, i) => a.send(sides[i] * 1.42, 0.34, 0.24, sides[i], 0.3, -0.4, PI, 0, sides[i] * 0.1));
      act('dazed');
    } else {
      head.position.y = 1.7 - 0.03 * sin(t * 2);
      head.rotation.z = 0.09;
      arms.forEach((a, i) => a.send(sides[i] * 1.42, 0.34, 0.24, sides[i], 0.3, -0.4, PI, 0, sides[i] * 0.1));
      act('idle');
    }
  };
}
