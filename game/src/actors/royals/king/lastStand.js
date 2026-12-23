// Tug of war with his own springs, and what they do to him afterwards.
import { ease, clamp01, mix } from '../../../core/math.js';
import { PI, sin, cos, max } from '../../kit/curves.js';
import { LANE } from './rig.js';

export function tug(rig, t, p, c) {
  const { chest, head, limbs, act, settle, send, plant } = rig;
  const s = clamp01(c.extra.strain),
    r = max(0.9, rig.metres(c.extra.reach)),
    still = c.reduce ? 0 : 1;
  const panic = ease((s - 0.45) / 0.4),
    lead = 1 - ease(s / 0.5);
  const buzz = still * (0.012 + 0.045 * s * s) * sin(t * 62);
  chest.position.y -= 0.3 - 0.12 * panic;
  chest.position.z += mix(-0.42, 0.5, ease(s)) + buzz;
  chest.rotation.x += mix(-0.42, 0.4, ease(s));
  chest.rotation.y = 0.05 * still * sin(t * 3) * lead + buzz;
  chest.rotation.z += still * 0.07 * panic * sin(t * 17);
  chest.scale.y *= 1 + 0.1 * panic;
  settle();
  head.position.y += 0.1 * panic;
  head.rotation.x += mix(0.18, -0.42, ease(s));
  head.rotation.y = -chest.rotation.y + still * 0.3 * panic * sin(t * 23);
  head.rotation.z += 0.14 * lead * sin(t * 2.4);
  head.scale.multiplyScalar(1 + 0.12 * panic);
  limbs.forEach((limb, i) => {
    const { d } = limb,
      run = t * 19 + i * PI;
    // Heels dug in, then dragged, then running backwards for his life.
    const skid = 0.1 * still * sin(t * 7 + i * 2) * (1 - panic);
    plant(
      limb,
      d * (0.74 + 0.1 * s),
      still * panic * 0.34 * max(0, sin(run)),
      mix(0.62, 0.05, panic) + skid + still * panic * 0.42 * cos(run),
      0.5,
      mix(-0.5, 0.35, panic),
      1,
    );
    limb.shape = limb.open;
    limb.coil = 1;
    limb.radius = mix(0.34, 0.2, s);
    limb.ripple = still * 0.05 * (1 - s);
    limb.fist.scale.multiplyScalar(1.12);
    send(limb, d * 0.6 + buzz, LANE.y + buzz, r, -d * 0.12, 0.05, 0, 1);
  });
  act(s < 0.28 ? 'smug' : s < 0.62 ? 'grit' : 'shock');
}

// Backwards through the sky by his own springs.
export function blast(rig, t, p, c) {
  const { chest, head, limbs, act, settle, send } = rig;
  const flap = c.reduce ? 0 : sin(t * 31);
  chest.rotation.x = -0.5;
  chest.rotation.y = 0;
  settle();
  head.rotation.x += 0.3;
  head.rotation.y = 0;
  for (const limb of limbs) {
    limb.coil = 1;
    limb.ripple = 0.14;
    limb.shape = limb.open;
    send(limb, limb.d * 1.7, 2.6 + 0.25 * flap * limb.d, 2.3, limb.d * 0.4, -0.4, flap * 0.3, 1);
    limb.foot.rotation.x += 0.9 * sin(t * 23 + limb.d);
  }
  act('shock');
}
