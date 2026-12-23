// What he does when nobody is hitting him: he calls Pip over, he looks at her,
// and he is told.
import { mix } from '../../../core/math.js';
import { PI, sin, cos, max, beat } from '../../kit/curves.js';

export function taunt(rig, t, p, c) {
  const { chest, head, limbs, act, settle, send, stand } = rig;
  const u = (t % 2.7) / 2.7,
    still = c.reduce ? 0.35 : 1;
  // Knock knock, then: you. Yes, you. Come here.
  const guard = beat(u, 0.02, 0.12, 0.36, 0.46),
    knock = beat(u, 0.12, 0.17, 0.175, 0.25) + beat(u, 0.25, 0.3, 0.305, 0.39);
  const call = beat(u, 0.42, 0.52, 0.9, 0.99),
    flick = call * still * max(0, sin((u - 0.5) * 5 * PI));
  chest.position.y += 0.09 * knock - 0.06 * call + 0.07 * flick;
  chest.rotation.x += 0.06 * guard - 0.1 * call;
  chest.rotation.y += -0.3 * call;
  chest.rotation.z += 0.07 * call;
  settle();
  head.rotation.y += 0.3 * call;
  head.rotation.x += -0.12 * knock - 0.14 * flick;
  head.rotation.z += -0.22 * call + 0.05 * knock;
  stand(max(guard, call), 0.76);
  for (const limb of limbs) {
    const { d } = limb;
    limb.fist.scale.multiplyScalar(1 + 0.07 * knock);
    send(limb, d * mix(1.18, 0.62, knock), 1.72 + 0.08 * knock, 1.16, -d * 0.95, -0.1, 0, guard);
    if (d > 0) {
      if (call > 0.12) limb.shape = limb.open;
      send(limb, 1.3, 1.62 + 0.16 * flick, 1.18, -0.25, -0.12 - 0.95 * flick, PI, call);
    } else send(limb, -1.34, 1.18, 0.15, 1.25, 0.35, 0, call);
  }
  act(knock > 0.3 ? 'chuckle' : call > 0.6 ? (flick > 0.45 ? 'wink' : 'smug') : 'idle');
}

// She is up there. Fists under the chin, no idea what he is standing on.
export function adore(rig, t, p, c) {
  const { chest, head, limbs, act, settle, send } = rig;
  const aside = c.extra.look || 0,
    sway = 0.09 * sin(t * 2.1);
  chest.position.y += 0.05 * sin(t * 4.2);
  chest.rotation.y += aside * 0.35;
  chest.rotation.z += sway;
  settle();
  head.rotation.y += aside * 0.6;
  head.rotation.x -= 0.12;
  head.rotation.z += 0.2 + sway;
  for (const limb of limbs) {
    const x = limb.d * 0.52,
      a = aside * 0.7;
    send(limb, x * cos(a) + 1.35 * sin(a), 1.72 + 0.05 * sin(t * 4.2), 1.35 * cos(a) - x * sin(a), a - limb.d * 0.7, -0.9, 0, 1);
  }
  act('love');
}

// One word from her and he fits into half of himself.
export function meek(rig, t, p, c) {
  const { chest, head, crown, limbs, act, settle, send, stand } = rig;
  const a = beat(p, 0, 0.12, 0.72, 0.95),
    aside = c.extra.look || 0,
    still = c.reduce ? 0 : 1;
  chest.position.y -= 0.5 * a;
  chest.scale.y *= 1 - 0.12 * a;
  chest.position.x += 0.02 * a * still * sin(t * 47);
  settle();
  head.position.y -= 0.2 * a;
  head.rotation.y += aside * 0.75 * a;
  head.rotation.x -= 0.16 * a;
  stand(a, 0.5);
  for (const limb of limbs) send(limb, limb.d * 0.5, 0.95, 1.3, 0, 0.5, 0, a);
  crown.position.y += 0.12 * beat(p, 0.04, 0.1, 0.12, 0.24);
  act(a > 0.2 ? 'meek' : 'angry');
}
