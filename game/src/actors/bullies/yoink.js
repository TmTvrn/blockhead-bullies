import * as T from 'three';
import { blue, gold, red } from '../../core/palette.js';
import { NET } from '../../game/foes/yoink.js';
import { registerMask } from '../faces.js';
import { ease, clamp01, mix } from '../../core/math.js';
import { ink, joint } from '../kit/builder.js';
import { cos, max, PI, sides, sin } from '../kit/curves.js';
import { stand, tumble, wear } from '../kit/body.js';
import { feel } from '../kit/feel.js';
import { bar, limb, mitt, navy, shoe } from '../kit/limbs.js';

registerMask('yoink', {
  // He has already counted your marbles
  eyes: ['arch', 'peak'],
  tense: ['hook', 'peak'],
  side: -1,
  gasp: 0,
  teeth: [-41, -7, -28, -15, -14, -11, 2, -18, 18, -14, 32, -19, 42, -9, 27, -25, 8, -29, -12, -23, -29, -27],
});

export function buildYoink(part, body, face) {
  const rig = joint(body);
  const legs = sides.map((d) =>
    limb(part, rig, [d * 0.17, 0.92, 0], 0.45, 0.47, { upper: bar(navy, 0.15), lower: bar(blue, 0.15), hand: shoe(red) }),
  );
  const trunk = joint(rig, 0, 0.88, 0);
  part(trunk, ({ shell, box }) => {
    shell([
      [0, 0.27, 0.2, blue],
      [0.12, 0.3, 0.24, blue],
      [0.72, 0.44, 0.27, blue],
    ]);
    // Stripes. He is not even hiding it.
    for (const y of [0.2, 0.42, 0.62]) box(ink, 0, y, 0, 0.68 + y * 0.32, 0.09, 0.52 + y * 0.06);
  });
  const head = part(
    trunk,
    ({ box }) => {
      box(gold, 0, 0.36, 0, 0.8, 0.68, 0.7);
      box(red, 0, 0.71, 0, 0.86, 0.2, 0.76);
      box(red, 0, 0.86, -0.04, 0.62, 0.16, 0.56);
      box(ink, 0, 0.6, 0, 0.85, 0.06, 0.75);
    },
    0,
    0.78,
    0.02,
  );
  const act = face(head, 0.8, 0.357);
  head.getObjectByName('face').position.y = 0.34;
  // Pole and hoop. The origin is where he holds it, the net hangs off the end.
  const pole = part(rig, ({ box }) => {
    box(gold, 0, 0, 0.32, 0.12, 0.12, 1.66);
    box(ink, 0, 0, -0.5, 0.16, 0.16, 0.24);
    box(ink, 0, 0, 1.12, 0.2, 0.2, 0.18);
  });
  const hoop = joint(pole, 0, 0, 1.15);
  part(hoop, ({ box }) => {
    const n = 10,
      r = NET.r * 0.86;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) * 2 * PI) / n;
      box(red, r * sin(a), 0, r - r * cos(a), 2 * r * sin(PI / n) + 0.06, 0.14, 0.14, 0, -a, 0);
    }
  });
  const bag = part(hoop, ({ box }) => {
    const r = NET.r * 0.8,
      at = NET.r * 0.86;
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      box(ink, r * 0.72 * sin(a), -0.52, at - r * 0.72 * cos(a), 0.05, 1.12, 0.05, -0.42 * cos(a), 0, -0.42 * sin(a));
    }
    for (const [y, k] of [
      [-0.34, 0.8],
      [-0.72, 0.58],
      [-1.02, 0.42],
    ])
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) * PI) / 4;
        box(ink, r * k * sin(a), y, at - r * k * cos(a), 2 * r * k * sin(PI / 8), 0.05, 0.05, 0, -a, 0);
      }
  });
  const arms = sides.map((d) =>
    limb(part, rig, [d * 0.46, 1.5, 0], 0.5, 0.52, { upper: bar(blue, 0.15), lower: bar(blue, 0.15), hand: mitt(red, d, 0.75) }),
  );
  const grip = new T.Vector3();
  return (t, k, p, m, w, c) => {
    const f = feel(t, k, p, c),
      still = c.reduce ? 0.3 : 1,
      tug = c.extra.tug || 0;
    stand(body);
    trunk.rotation.set(0.1, 0, 0);
    head.rotation.set(0, 0, 0);
    head.position.y = 0.78;
    bag.scale.set(1, 1, 1);
    bag.visible = true;
    // Height and pitch of the pole, and how much the net hangs.
    let y = 1.3,
      z = 0.2,
      pitch = -2.05,
      roll = 0,
      puff = 1,
      run = m * sin(t * 13),
      mood = m ? 'smug' : 'idle',
      sink = 0;
    if (k === 'wind') {
      const u = ease(p / 0.6),
        q = clamp01((p - 0.66) / 0.34);
      y = mix(1.3, 2.05, u);
      z = mix(0.2, -0.05, u);
      pitch = mix(-2.05, -2.45, u) + 0.03 * sin(t * 50) * q * still;
      trunk.rotation.x = -0.2 * u;
      mood = p < 0.35 ? 'smug' : p < 0.7 ? 'chuckle' : 'angry';
    } else if (k === 'strike') {
      const u = p * p;
      y = mix(2.05, 0.42, u);
      z = mix(-0.05, 0.5, u);
      pitch = mix(-2.45, 0.1, u);
      trunk.rotation.x = mix(-0.2, 0.42, u);
      mood = 'bellow';
      puff = 1.3;
    } else if (k === 'recover') {
      // Tug of war with the floor, or with whoever has the other end.
      const pull = max(0, sin(t * 8)) * still * (1 - tug);
      y = 0.42;
      z = 0.5;
      pitch = 0.1 - 0.1 * pull;
      trunk.rotation.x = 0.42 - 0.25 * pull - 0.5 * tug;
      puff = 0.28;
      sink = 0.08;
      mood = tug > 0.1 ? 'shock' : p < 0.35 ? 'grit' : p < 0.7 ? 'angry' : 'dazed';
    } else if (k === 'hooded') {
      // It fits.
      const u = ease(p / 0.09);
      y = mix(0.42, 2.6, u) + 0.8 * sin(PI * u);
      z = mix(0.5, -2.2, u);
      pitch = 0.02;
      trunk.rotation.x = 0.14 * sin(t * 15) * still;
      head.rotation.y = 0.4 * sin(t * 11);
      run = sin(t * 22);
      mood = 'shock';
      puff = 1.02;
    } else if (k === 'stun') {
      y = 1;
      z = 0.4;
      pitch = -0.35;
      roll = 0.5;
      trunk.rotation.z = 0.15 * sin(t * 7);
      mood = 'dazed';
    } else trunk.rotation.z = 0;
    if (k !== 'stun') trunk.rotation.z = 0.05 * run;
    if (k === 'die') tumble(body, p, c, 2.3, 0.9, 0.2);
    else if (f.mood) wear(body, f, 0.2);
    const hood = k === 'hooded';
    pole.position.set(hood ? 0 : 0.28, y, z);
    pole.rotation.set(pitch, k === 'wind' || k === 'strike' || k === 'recover' || hood ? 0 : -0.35, roll);
    // The hoop swings level on its way down and hangs open the rest of the time.
    bag.scale.y = puff;
    hoop.rotation.x = hood ? 0 : k === 'recover' ? -0.1 : 0.12 * sin(t * 4);
    trunk.position.y = 0.88 - sink;
    for (let i = 0; i < 2; i++) {
      const d = sides[i],
        a = arms[i];
      legs[i].send(d * 0.24, 0.02 + 0.24 * max(0, run * d), -0.32 * run * d * (1 - 0.2 * i), 0, 0.2, 1);
      if (hood) {
        a.at.set(d * 0.46, 1.5, 0);
        a.send(d * 0.85, 1.7 + 0.2 * sin(t * 17 + i * 2), 0.4, d, -0.4, -0.2, 0, 0, d * -0.4);
        continue;
      }
      grip
        .set(0, 0, i ? -0.2 : 0.4)
        .applyEuler(pole.rotation)
        .add(pole.position);
      a.at.y = 0.88 + 0.62 * cos(trunk.rotation.x);
      a.at.z = 0.62 * sin(trunk.rotation.x);
      a.send(grip.x, grip.y - 0.08, grip.z, d, -0.6, -0.2, pitch + 0.4, 0, 0);
    }
    act(f.mood || mood);
  };
}
