// Round three: he tears both fists off and then conducts them. A torn-off fist
// flies by itself, so all he has left is a bare spring.
import { ease } from '../../../core/math.js';
import { PI, sin, abs, max, half, beat } from '../../kit/curves.js';
import { track } from '../../kit/track.js';

// Marks: time, x, y, z, yaw, pitch, roll, weight. The left one is grabbed first.
const GRABBED = [
  [0, -1.5, 1.6, 0.6, 0, 0, 0, 0],
  [0.15, -1.5, 1.6, 0.6, 0, 0, 0, 0],
  [0.22, -1.3, 2.45, 0.95, 0.75, -0.95, 0, 1], // so what do I have here
  [0.31, -1.3, 2.45, 0.95, 0.75, -0.95, 0.5, 1],
  [0.39, -1.45, 1.5, 0.7, 0, 0, 0, 1],
  [0.5, -1.45, 1.5, 0.7, 0, 0, 0, 1],
  [0.565, -0.42, 1.5, 1.32, half, 0, 0, 1], // into the other hand
  [0.6, -0.5, 1.5, 1.32, half, 0, 0, 1],
  [0.69, 0.35, 1.62, 1.42, half, 0, 0.3, 1], // and haul
  [0.745, -1.3, 3.35, 0.9, -2.4, -0.6, -2.5, 1], // pop
  [0.81, -1.75, 2.45, 0.7, -0.2, 0, 0, 1],
  [0.94, -1.75, 2.2, 0.7, 0, 0, 0, 1],
  [1, -1.7, 2, 0.65, 0, 0, 0, 1],
];
const GRABBER = [
  [0, 1.5, 1.6, 0.6, 0, 0, 0, 0],
  [0.27, 1.5, 1.6, 0.6, 0, 0, 0, 0],
  [0.34, 1.3, 2.45, 0.95, -0.75, -0.95, 0, 1],
  [0.42, 1.3, 2.45, 0.95, -0.75, -0.95, -0.5, 1],
  [0.5, 1.45, 1.5, 0.7, 0, 0, 0, 1],
  [0.565, 0.52, 1.5, 1.32, -half, 0, 0, 1],
  [0.6, 0.44, 1.5, 1.32, -half, 0, 0, 1],
  [0.69, 1.3, 1.62, 1.42, -half, 0, 0, 1],
  [0.73, 2.3, 2.1, 0.5, -0.5, 0, 0, 1],
  [0.785, 1.3, 2.3, 1, -0.75, -0.95, 0, 1], // nobody left to pull this one
  [0.825, 0.86, 2.36, 1.02, half, 0, 0, 1], // teeth, then
  [0.885, 1.2, 2.4, 1.02, half, 0, 0.2, 1],
  [0.925, 1.6, 3.2, 0.9, 2.6, -0.6, 2.2, 1],
  [0.97, 1.75, 2.3, 0.7, 0.2, 0, 0, 1],
  [1, 1.7, 2, 0.65, 0, 0, 0, 1],
];
const SPLIT = [0.7, 0.89];
const mark = new Float64Array(7);

export function rip(rig, t, p, c) {
  const { chest, head, limbs, act, settle, send, stand } = rig;
  const still = c.reduce ? 0 : 1;
  const peer = beat(p, 0.01, 0.07, 0.12, 0.18),
    left = beat(p, 0.16, 0.22, 0.29, 0.34),
    right = beat(p, 0.28, 0.35, 0.4, 0.46);
  const plot = beat(p, 0.42, 0.47, 0.51, 0.56),
    haul = beat(p, 0.58, 0.66, 0.69, 0.715),
    free = beat(p, 0.7, 0.735, 0.75, 0.82);
  const alone = beat(p, 0.75, 0.79, 0.8, 0.83),
    bite = beat(p, 0.8, 0.83, 0.87, 0.895),
    glee = beat(p, 0.89, 0.93, 0.97, 1);
  const buzz = still * (haul + 0.7 * bite) * sin(t * 64);
  chest.rotation.x += 0.24 * peer + 0.1 * haul - 0.16 * free - 0.2 * glee;
  chest.rotation.y += 0.2 * (right - left) - 0.34 * haul - 0.3 * free;
  chest.rotation.z += 0.06 * (left - right) - 0.1 * haul + 0.2 * free + 0.05 * plot * sin(t * 26) * still;
  chest.position.y += -0.2 * haul + 0.2 * free + 0.24 * glee * (still ? abs(sin(t * 13)) : 0.5) - 0.12 * bite;
  chest.position.x += 0.03 * buzz;
  chest.scale.y *= 1 - 0.07 * haul + 0.06 * free;
  settle();
  head.position.z += 0.3 * peer;
  head.rotation.x += -0.16 * peer + 0.3 * (left + right + alone) - 0.3 * plot - 0.12 * glee + 0.12 * haul + 0.2 * bite;
  head.rotation.y += -0.82 * left + 0.82 * (right + alone) - chest.rotation.y * (haul + free) + (0.3 * bite + 0.22 * still * bite * sin(t * 34));
  head.rotation.z += 0.16 * left - 0.16 * right + 0.18 * peer + 0.06 * buzz + (-0.2 + 0.14 * still * sin(t * 34)) * bite;
  head.scale.multiplyScalar(1 + 0.08 * plot + 0.1 * (free + glee));
  stand(max(haul, bite) * 0.9, 0.86, 0.1, 0.55);
  limbs.forEach((limb, i) => {
    const split = SPLIT[i];
    track(i ? GRABBER : GRABBED, p, mark);
    limb.coil = ease((p - (i ? 0.8 : 0.52)) / 0.05);
    // Torn off, the fist flies by itself and the arm keeps the bare spring.
    const lift = 0.12 * (p > split ? 1 : 0) * sin(t * 6 + i * 2);
    limb.off = p > split;
    if (limb.off) {
      const flail = beat(p, split, split + 0.03, split + 0.05, split + 0.17) * still;
      limb.shoulder.rotation.set(0, -limb.d * 0.25, limb.d * (0.45 + 0.4 * glee + 0.5 * flail * sin(t * 30)));
      limb.whip = 0.35 + flail;
    }
    if (i && p > 0.5 && p < 0.74) limb.shape = limb.open;
    const [x, y, z, yaw, pitch, roll, weight] = mark;
    send(limb, x + (i ? 0.02 : -0.02) * buzz, y + lift + 0.02 * buzz, z, yaw, pitch, roll, weight);
    limb.ripple = 0.05 * abs(buzz);
  });
  act(
    free > 0.1
      ? 'shock'
      : haul > 0.12
        ? 'grit'
        : alone > 0.35
          ? 'dazed'
          : bite > 0.15
            ? 'grit'
            : glee > 0.1 || plot > 0.2
              ? 'chuckle'
              : peer > 0.25
                ? 'shock'
                : left + right > 0.3
                  ? 'smug'
                  : 'idle',
  );
}

export function loose(rig, t, p, c) {
  const { chest, head, limbs, act, settle } = rig;
  const have = c.extra.fists || [false, false],
    still = c.reduce ? 0.3 : 1;
  const gone = 2 - have.filter(Boolean).length;
  // With nothing on the ends he conducts them from where he stands.
  const bar = t * 5.2;
  chest.position.y += (0.05 + 0.03 * gone) * still * abs(sin(bar));
  chest.rotation.y += 0.13 * still * sin(bar * 0.5);
  chest.rotation.z += 0.05 * still * sin(bar);
  settle();
  head.rotation.z += 0.12 * still * sin(bar + 0.6);
  limbs.forEach((limb, i) => {
    const { d, shoulder } = limb;
    limb.coil = 1;
    if (have[i]) return;
    limb.off = true;
    limb.fist.visible = false;
    limb.whip = still;
    shoulder.rotation.set(0, -d * (0.5 + 0.3 * sin(bar * 0.5 + i)), d * (0.42 + 0.42 * still * sin(bar + i * PI)));
  });
  act(gone === 2 ? 'chuckle' : 'smug');
}
