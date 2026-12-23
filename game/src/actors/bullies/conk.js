import * as T from 'three';
import { blue, gold, red } from '../../core/palette.js';
import { registerMask } from '../faces.js';
import { ink, joint } from '../kit/builder.js';
import { abs, cos, half, max, min, sides, sin } from '../kit/curves.js';
import { stand, tumble, wear } from '../kit/body.js';
import { feel } from '../kit/feel.js';
import { bar, limb, mitt, navy, shoe } from '../kit/limbs.js';

registerMask('conk', {
  // A brow like a kerb
  eyes: ['low', 'low'],
  tense: ['dart', 'low'],
  side: 1,
  gasp: 2,
  teeth: [-33, -29, -25, -14, -17, -24, 17, -24, 25, -14, 33, -29, 22, -36, -22, -36],
});

const LINKS = 9;

export function buildConk(part, body, face) {
  const rig = joint(body);
  const feet = sides.map((d) => part(rig, shoe(red, 1.15), d * 0.36, 0, 0.02));
  const trunk = part(
    rig,
    ({ shell, box }) => {
      // Wide at the bottom, all belt.
      shell([
        [0, 0.66, 0.5, navy],
        [0.14, 0.7, 0.54, blue],
        [0.78, 0.5, 0.4, blue],
      ]);
      box(gold, 0, 0.26, 0, 1.36, 0.17, 1.06);
      box(ink, 0, 0.26, 0.53, 0.36, 0.26, 0.06);
    },
    0,
    0.3,
    0,
  );
  const head = part(
    trunk,
    ({ box, drum }) => {
      box(gold, 0, 0.3, 0, 0.88, 0.62, 0.76);
      // The hook his own ball used to hang from.
      drum(red, 0, 0.68, 0, 0.5, 0.34, 0.18, 8);
      box(ink, 0, 0.86, 0, 0.12, 0.24, 0.12);
      box(ink, 0.09, 1.0, 0, 0.26, 0.1, 0.12);
    },
    0,
    0.72,
    0.02,
  );
  const act = face(head, 0.86, 0.387);
  head.getObjectByName('face').position.y = 0.3;
  const arms = sides.map((d) =>
    limb(part, rig, [d * 0.56, 0.95, 0.02], 0.42, 0.44, { upper: bar(blue, 0.2), lower: bar(blue, 0.2), hand: mitt(red, d, 0.95) }),
  );
  const ball = part(body, ({ drum, box }) => {
    // Eight-sided, three rings high, so it stays a ball at any size.
    drum(ink, 0, -0.5, 0, 0.34, 0.62, 0.3, 8);
    drum(red, 0, 0, 0, 0.7, 0.7, 0.72, 8);
    drum(ink, 0, 0.5, 0, 0.62, 0.34, 0.3, 8);
    drum(gold, 0, 0, 0, 0.725, 0.725, 0.16, 8);
    box(gold, 0, 0.72, 0, 0.26, 0.2, 0.26);
  });
  const links = Array.from({ length: LINKS }, (_, i) =>
    part(body, ({ box }) => {
      const c = i % 2 ? gold : ink;
      for (const s of sides) {
        box(c, s * 0.1, 0, 0, 0.06, 0.08, 0.3);
        box(c, 0, 0, s * 0.14, 0.26, 0.08, 0.06);
      }
    }),
  );
  const a = new T.Vector3(),
    b = new T.Vector3(),
    way = new T.Vector3(),
    fwd = new T.Vector3(0, 0, 1);
  return (t, k, p, m, w, c) => {
    const f = feel(t, k, p, c, 9),
      still = c.reduce ? 0.3 : 1;
    const { f: bf = 0.9, s: bs = 0.9, y: by = 0.7 } = c.extra;
    stand(body);
    trunk.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    rig.position.set(0, 0, 0);
    const to = Math.atan2(bs, bf);
    let mood = m ? 'grit' : 'idle',
      taut = 0.35;
    // Both fists on the chain, and where.
    let pull = false,
      out = 0,
      up = 0,
      far = 0;
    if (k === 'wind') {
      trunk.rotation.x = -0.2 * cos(to);
      trunk.rotation.z = 0.2 * sin(to);
      head.rotation.y = 0.4 * sin(to) * still;
      taut = 0.95;
      pull = true;
      out = 0.12;
      up = 1.75;
      far = 0.05;
      mood = p < 0.3 ? 'smug' : p < 0.7 ? 'grit' : 'angry';
    } else if (k === 'strike') {
      trunk.rotation.x = 0.35;
      taut = 0.8;
      pull = true;
      out = 0.1;
      up = 1;
      far = 0.85;
      mood = 'bellow';
    } else if (k === 'returned') {
      trunk.rotation.x = -0.3 * p;
      taut = 0.1;
      pull = true;
      out = 0.2;
      up = 1.3;
      far = 0.3;
      mood = 'shock';
    } else if (k === 'recover') {
      // The chain comes home. The ball would rather not.
      const heave = p > 0.4 ? abs(sin(t * 7)) : 0;
      trunk.rotation.x = 0.3 - 0.55 * heave;
      taut = 0.55 + 0.4 * heave;
      pull = true;
      out = 0.1;
      up = 0.85;
      far = 0.75 - 0.4 * heave;
      mood = p < 0.4 ? 'chuckle' : p < 0.75 ? 'grit' : 'dazed';
    } else if (k === 'stun') {
      trunk.rotation.z = 0.16 * sin(t * 6);
      head.rotation.z = 0.2 * sin(t * 6 + 1);
      mood = 'dazed';
    }
    const step = m * sin(t * 8);
    for (let i = 0; i < 2; i++) {
      const lead = step * sides[i];
      feet[i].position.y = 0.16 * max(0, lead);
      feet[i].position.z = 0.02 + 0.2 * lead * 0.8;
    }
    trunk.rotation.z += 0.09 * step;
    if (k === 'die') tumble(body, p, c, 1.9, 1);
    else if (f.mood) wear(body, f, 0.3);
    for (let i = 0; i < 2; i++) {
      const d = sides[i];
      if (pull) arms[i].send(d * 0.12 + out * d, up, far + i * 0.12, d, -0.4, -0.3, 0.4, 0, 0);
      else arms[i].send(d * 0.8, 0.5 + 0.05 * step * d, 0.24, d, 0.1, -0.4, 0.2, 0, d * -0.15);
    }
    // He holds the chain, the sim holds the ball.
    ball.position.set(bs, by, bf);
    ball.rotation.set(k === 'strike' || k === 'returned' ? p * 7 : 0, to, 0);
    if (k === 'die') ball.position.set(0.9, 0.7, 0.9);
    a.copy(arms[1].hand.position);
    b.copy(ball.position);
    b.y += 0.7;
    const sag = (1 - taut) * min(1.1, a.distanceTo(b) * 0.45);
    const long = way.subVectors(b, a).length() || 0.001;
    way.divideScalar(long);
    for (let i = 0; i < LINKS; i++) {
      const l = links[i],
        u = (i + 0.5) / LINKS;
      l.position.lerpVectors(a, b, u);
      l.position.y = max(0.06, l.position.y - 4 * sag * u * (1 - u));
      l.quaternion.setFromUnitVectors(fwd, way);
      if (i % 2) l.rotateZ(half);
      l.scale.z = max(0.8, long / LINKS / 0.3);
    }
    act(f.mood || mood);
  };
}
