// On top of the stance he already has: seeing stars, landing on his own fist,
// coming apart.
import { ease } from '../../../core/math.js';
import { sin, cos, max } from '../../kit/curves.js';

// Everything that can hang, hangs.
export function reel(rig, t, p, c) {
  const { chest, head, limbs, settle, send, stand } = rig;
  const a = ease(p / 0.12) * (1 - ease((p - 0.84) / 0.16)),
    still = c.reduce ? 0.25 : 1;
  const u = t * 5.4;
  chest.position.y -= 0.24 * a;
  chest.rotation.x += a * (0.12 + 0.1 * still * sin(u));
  chest.rotation.z += a * 0.15 * still * cos(u);
  settle();
  head.rotation.x += a * (0.24 + 0.22 * still * sin(u - 0.7));
  head.rotation.z += a * 0.34 * still * cos(u - 0.7);
  stand(a, 0.84, 0, 0.6);
  for (const limb of limbs) {
    const { d } = limb;
    limb.coil = ease(a / 0.3);
    limb.ripple = 0.05 * a * still;
    send(limb, d * 1.42 + 0.14 * a * still * cos(u - 1.3), 0.62 + 0.05 * still * sin(u * 2), 0.35 + 0.16 * still * sin(u - 1.3), d * 0.2, 0.5, 0, a);
  }
}

// Dizzy, he lands on his own fist. Let it carry him instead of the floor
// swallowing it.
export function prop({ chest, limbs, settle, middle }) {
  settle();
  let sink = 0;
  for (const limb of limbs) {
    sink = max(sink, 0.68 * limb.fist.scale.x - middle(limb).y);
  }
  chest.position.y += sink;
}

export function burst(rig, t, p, c) {
  const { chest, head, limbs, settle, send } = rig;
  const a = ease(p / 0.08),
    shiver = c.reduce ? 0 : 0.05 * sin(t * 50);
  chest.position.y += 0.25 * a;
  chest.rotation.x -= 0.24 * a;
  settle();
  head.position.y += 0.18 * a;
  head.rotation.x -= 0.1 * a;
  for (const limb of limbs) {
    const { d } = limb;
    limb.coil = 1;
    limb.ripple = 0.12;
    if (c.extra.fists?.[d < 0 ? 0 : 1] === false) {
      limb.off = true;
      limb.fist.visible = false;
      limb.whip = 1;
      limb.shoulder.rotation.set(0, 0, d * 0.9);
      continue;
    }
    limb.shape = limb.open;
    send(limb, d * 2.15, 3.1 + shiver, 0.45, d * 0.5, -1.1, 0, a);
  }
}
