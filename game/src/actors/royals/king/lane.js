// The spring glove: the wind-up, the shot down the lane and the way home.
import { ease, clamp01, mix } from '../../../core/math.js';
import { beat, sin } from '../../kit/curves.js';
import { LANE } from './rig.js';

// The glove rests cocked here, wide of the hips where a high camera sees it.
const COCKED = [1.62, 1.02, -0.72];

export function lane(rig, t, p, c, k) {
  const { chest, head, limbs, act, settle, send, stand } = rig;
  const x = c.extra,
    s = x.side < 0 ? -1 : 1,
    r = rig.metres(x.reach),
    still = c.reduce ? 0 : 1;
  const wind = k === 'wind',
    back = k === 'recover';
  const enter = wind ? ease(p / 0.24) : 1;
  const raise = wind ? beat(p, 0, 0.27, 0.4, 0.62) : 0,
    set = wind ? ease((p - 0.4) / 0.24) : 1;
  const brace = wind ? ease((p - 0.6) / 0.12) : 1;
  const go = ease(r / 1.4),
    far = clamp01(r / 5);
  // Home again. The glove knocks him back, then he has to get his breath.
  const thump = back ? beat(p, 0, 0.1, 0.13, 0.36) : 0;
  const puff = back ? beat(p, 0.2, 0.36, 0.72, 1) : 0;
  const keep = back ? 1 - ease((p - 0.14) / 0.24) : 1;
  const shake = wind ? still * brace * sin(t * 58) * 0.028 : 0;
  const twist = s * (0.62 * set * (1 - go) - 0.5 * go) * keep;
  const cock = set * (1 - go) * keep;
  chest.position.y += 0.16 * raise - 0.3 * set * keep + 0.1 * go * keep - 0.26 * puff + 0.05 * puff * sin(t * 9);
  chest.position.z += (0.42 * go - 0.24 * cock) * keep - 0.3 * thump;
  chest.rotation.x += (-0.2 * raise - 0.06 * cock + 0.3 * go) * keep - 0.42 * thump + 0.17 * puff;
  chest.rotation.y = chest.rotation.y * (1 - enter * keep) + twist;
  chest.rotation.z += s * (0.15 * raise - 0.2 * cock + 0.1 * go) * keep;
  chest.scale.y *= 1 - 0.1 * cock + 0.07 * go * keep - 0.12 * thump;
  settle();
  head.rotation.y = head.rotation.y * (1 - enter * keep) - twist * 0.94;
  head.rotation.x += 0.1 * raise + 0.16 * cock - 0.24 * go * keep - 0.5 * thump + 0.14 * puff + 0.07 * puff * sin(t * 9);
  head.rotation.z += s * (0.2 * cock - 0.1 * raise) * keep;
  head.position.y += 0.05 * raise - 0.09 * cock + 0.12 * go * keep;
  head.position.z += 0.12 * go * keep;
  head.scale.multiplyScalar(1 + 0.05 * cock + 0.12 * go * keep);
  stand(wind ? enter : back ? 1 - ease((p - 0.82) / 0.18) : 1, 0.82);
  for (const limb of limbs) {
    const { d, fist } = limb;
    if (d === s) {
      // Lift it where everybody can see it, drag it down to the hip and
      // wind the spring. The size does the shouting.
      fist.scale.multiplyScalar(1 + 0.38 * enter * keep * (1 + 0.12 * raise) + 0.03 * brace * still * sin(t * 31) * cock);
      limb.coil = back ? 1 - ease((p - 0.3) / 0.2) : enter;
      const y = mix(2.95, COCKED[1], set),
        z = mix(0.1, COCKED[2], set);
      send(
        limb,
        d * mix(COCKED[0], LANE.x, go) + shake,
        mix(y, LANE.y, go) + shake,
        mix(z, r, go) - 0.1 * brace * (1 - go),
        0,
        -0.85 * (1 - set) * (1 - go),
        0,
        back ? keep : enter,
      );
      limb.ripple = still * (0.17 * far + 0.16 * thump);
      limb.radius = 0.35 - 0.03 * far;
    } else {
      // The other hand guards, then swings away as a counterweight.
      send(limb, d * mix(1.02, 1.7, go), mix(1.85, 1.75, go), mix(0.95, -0.55, go), 0, -0.5 * (1 - go), 0, enter * keep * 0.95);
    }
    if (puff) send(limb, d * 1.38, 0.72 + 0.06 * sin(t * 9), 0.42, 0, 0.32, 0, puff);
  }
  act(
    wind
      ? brace > 0.4
        ? 'grit'
        : set > 0.3
          ? 'angry'
          : raise > 0.2
            ? 'smug'
            : 'idle'
      : back
        ? thump > 0.2
          ? 'shock'
          : puff > 0.25
            ? 'dazed'
            : 'idle'
        : go > 0.3
          ? 'bellow'
          : 'grit',
  );
}
