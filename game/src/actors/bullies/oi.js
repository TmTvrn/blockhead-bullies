import { blue, gold, red } from '../../core/palette.js';
import { SHOUT } from '../../game/foes/oi.js';
import { registerMask } from '../faces.js';
import { clamp01, ease, mix } from '../../core/math.js';
import { ink, joint } from '../kit/builder.js';
import { PI, sin, cos, max, min, abs, half, sides, beat } from '../kit/curves.js';
import { stand, tumble, wear } from '../kit/body.js';
import { feel } from '../kit/feel.js';
import { bar, limb, mitt, navy, wine } from '../kit/limbs.js';

registerMask('oi', {
  // All of the anger, a quarter of the room
  eyes: ['blade', 'blade'],
  tense: ['wedge', 'wedge'],
  side: 1,
  gasp: 1,
  teeth: [-24, -20, -12, -13, 0, -19, 12, -13, 24, -20, 17, -34, 0, -29, -17, -34],
});

export function buildOi(part, body, face) {
  const rig = joint(body, 0, 0, 0);
  // A stepladder: two A-frames that take turns.
  const frames = sides.map((d) =>
    part(
      rig,
      ({ box }) => {
        for (const s of sides) box(blue, s * 0.42, -0.86, 0, 0.13, 1.8, 0.13, 0, 0, s * 0.09);
        for (let i = 0; i < 4; i++) box(i % 2 ? gold : blue, 0, -0.34 - i * 0.38, 0, 0.8 + i * 0.07, 0.1, 0.16);
        for (const s of sides) box(ink, s * 0.5, -1.72, 0, 0.2, 0.12, 0.24);
      },
      0,
      1.74,
      d * 0.1,
    ),
  );
  const top = joint(rig, 0, 1.78, 0);
  const man = part(top, ({ box, shell }) => {
    box(ink, 0, -0.02, 0, 0.66, 0.1, 0.52);
    shell([
      [0.02, 0.24, 0.2, navy],
      [0.1, 0.27, 0.22, blue],
      [0.42, 0.3, 0.24, blue],
    ]);
    box(gold, 0, 0.27, 0.235, 0.5, 0.09, 0.02);
  });
  const head = part(
    man,
    ({ box, drum }) => {
      box(gold, 0, 0.24, 0, 0.56, 0.5, 0.5);
      // Hard hat. It is the only thing about him that is respected.
      drum(red, 0, 0.55, 0, 0.36, 0.24, 0.22, 8);
      box(red, 0, 0.46, 0.1, 0.72, 0.07, 0.86);
      box(wine, 0, 0.67, 0, 0.12, 0.1, 0.44);
    },
    0,
    0.44,
    0,
  );
  const act = face(head, 0.56, 0.257);
  head.getObjectByName('face').position.y = 0.23;
  // The horn. Bigger than he is, and he knows it.
  const horn = part(
    top,
    ({ drum, box }) => {
      drum(ink, 0, 0, 0.1, 0.13, 0.13, 0.3, 8, half);
      drum(red, 0, 0, 0.62, 0.17, 0.62, 0.86, 8, half);
      drum(gold, 0, 0, 1.1, 0.62, 0.72, 0.12, 8, half);
      drum(ink, 0, 0, 1.165, 0.6, 0.6, 0.02, 8, half);
      drum(gold, 0, 0, 1.18, 0.16, 0.05, 0.1, 8, half);
      box(ink, 0, -0.24, 0.3, 0.1, 0.3, 0.12);
    },
    0,
    0.5,
    0.32,
  );
  // The shout itself. The sim says how far it has come, and it is as wide as
  // the mark on the floor.
  const rings = [red, gold, ink].map((color, i) =>
    part(body, ({ box }) => {
      const n = 8,
        r = SHOUT.wide / 2 - 0.08 - i * 0.1;
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.5) * PI) / 4;
        box(color, r * sin(a), r * cos(a), 0, 2 * r * sin(PI / n) + 0.1, 0.2, 0.26, 0, 0, -a);
      }
    }),
  );
  const arm = limb(part, top, [0.3, 0.3, 0.05], 0.32, 0.34, { upper: bar(blue, 0.11), lower: bar(blue, 0.11), hand: mitt(red, 1, 0.55) });
  const fist = limb(part, top, [-0.3, 0.3, 0.05], 0.32, 0.34, { upper: bar(blue, 0.11), lower: bar(blue, 0.11), hand: mitt(red, -1, 0.55) });
  return (t, k, p, m, w, c) => {
    const f = feel(t, k, p, c, 11, 0.8),
      still = c.reduce ? 0.3 : 1;
    stand(body);
    rig.rotation.set(0, 0, 0);
    rig.position.set(0, 0, 0);
    top.position.set(0, 1.78, 0);
    top.rotation.set(0, 0, 0);
    horn.scale.setScalar(1);
    horn.rotation.set(0.12, 0, 0);
    horn.position.set(0, 0.5, 0.32);
    man.scale.set(1, 1, 1);
    head.rotation.set(0, 0, 0);
    let spread = 0.17,
      stride = 0,
      mood;
    const front = k === 'strike' ? c.extra.front || 0 : 0;
    for (let i = 0; i < 3; i++) {
      const g = rings[i],
        z = front - i * 0.8;
      g.visible = z > 1 && front < SHOUT.reach;
      g.position.set(0, 1.3, z);
      g.scale.setScalar(min(1, 0.35 + z * 0.22) * (1 - 0.08 * i));
    }
    if (k === 'wind') {
      // All the air there is goes into a man this size.
      const u = ease(p / 0.68),
        hold = clamp01((p - 0.7) / 0.3);
      man.scale.set(1 + 0.45 * u, 1 + 0.12 * u, 1 + 0.45 * u);
      top.rotation.x = -0.3 * u;
      horn.position.set(0, 0.5 + 0.12 * u, 0.32 - 0.1 * u);
      horn.scale.setScalar(1 - 0.12 * u + 0.03 * sin(t * 60) * hold * still);
      mood = p < 0.3 ? 'angry' : p < 0.72 ? 'grit' : 'stun';
    } else if (k === 'strike') {
      const u = beat(p, -0.05, 0.06, 0.5, 1);
      top.rotation.x = 0.3 * u;
      top.position.z = -0.12 * u;
      man.scale.set(1 - 0.12 * u, 1, 1 - 0.12 * u);
      horn.scale.set(1 + 0.42 * u + 0.06 * sin(t * 70) * u * still, 1 + 0.42 * u, 1 + 0.3 * u);
      horn.rotation.x = 0.02;
      mood = 'bellow';
    } else if (k === 'recover') {
      const pant = abs(sin(t * 8));
      man.scale.set(1 + 0.06 * pant, 1 - 0.05 * pant, 1 + 0.06 * pant);
      horn.rotation.x = 0.75;
      horn.position.y = 0.32;
      top.rotation.x = 0.12;
      mood = p < 0.7 ? 'dazed' : 'angry';
    } else if (k === 'stun') {
      horn.rotation.z = 0.2 * sin(t * 34) * (1 - p) * still;
      horn.rotation.x = 0.4;
      top.rotation.z = 0.16 * sin(t * 7);
      top.rotation.x = 0.08 * sin(t * 5);
      mood = 'dazed';
    } else if (k === 'down') {
      // The ladder does the splits. He keeps the horn.
      const u = ease(p / 0.13) * (1 - ease((p - 0.82) / 0.18));
      spread = mix(0.17, 1.36, u);
      top.position.y = mix(1.78, 0.34, u) + 0.08 * beat(p, 0.12, 0.17, 0.18, 0.3);
      horn.rotation.x = mix(0.12, 1.1, u);
      head.rotation.z = 0.2 * sin(t * 6) * u;
      mood = p < 0.3 ? 'shock' : p < 0.8 ? 'dazed' : 'angry';
    } else {
      stride = m * sin(t * 9);
      rig.rotation.z = 0.07 * stride;
      top.rotation.z = -0.05 * stride;
      horn.position.y = 0.5 + 0.02 * sin(t * 3);
      mood = m ? 'angry' : 'idle';
    }
    if (k === 'die') tumble(body, p, c, 2.9, 0.7, 0.3);
    else if (f.mood) {
      wear(body, f, 0.3);
      horn.rotation.x = 0.6;
    }
    for (let i = 0; i < 2; i++) {
      frames[i].position.y = max(0.12, 1.74 * cos(spread + 0.12 * abs(stride)));
      frames[i].rotation.x = sides[i] * -(spread + 0.16 * stride * sides[i]);
    }
    arm.send(0.2, horn.position.y - 0.2, 0.48, 1, -0.6, -0.2, -0.4, 0, 0);
    fist.send(k === 'wind' ? -0.42 : -0.5, k === 'strike' ? 0.75 : 0.2, k === 'strike' ? 0.35 : 0.2, -1, -0.2, -0.3, 0, 0, 0.3);
    act(f.mood || mood);
  };
}
