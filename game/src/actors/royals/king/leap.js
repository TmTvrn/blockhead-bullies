// The hop and the slam. One hammer made of two fists.
import { ease, clamp01, mix } from '../../../core/math.js';
import { PI, sin, max, beat } from '../../kit/curves.js';

// Knuckles on the floor. Wind-up and landing share it, so the hop leaves from
// and returns to the same silhouette.
export function crouch(rig, t, p, c) {
  const { chest, head, limbs, act, settle, send, stand } = rig;
  const a = ease(p / 0.5),
    shiver = c.reduce ? 0 : 0.02 * ease((p - 0.55) / 0.2) * sin(t * 56);
  chest.position.y -= 0.62 * a;
  chest.rotation.x += 0.16 * a;
  chest.scale.y *= 1 - 0.17 * a;
  chest.scale.x *= 1 + 0.07 * a;
  chest.scale.z *= 1 + 0.07 * a;
  head.rotation.x -= 0.1 * a;
  settle();
  stand(a, 0.86, -0.1, 0.6);
  for (const limb of limbs) send(limb, limb.d * 1.36 + shiver, 0.56, 0.62, 0, 0.12, 0, a);
  act(p > 0.55 ? 'grit' : 'smug');
}

export function hop(rig, t, p) {
  const { chest, head, limbs, act, settle, send, plant } = rig;
  const up = ease(p / 0.2),
    swing = clamp01((p - 0.72) / 0.26) ** 2;
  const air = up * (1 - swing),
    tuck = beat(p, 0.12, 0.42, 0.62, 0.96);
  chest.position.y -= 0.62 * (1 - up) + 0.34 * swing;
  chest.rotation.x += 0.16 * (1 - up) - 0.34 * air + 0.34 * swing;
  chest.scale.y *= 1 - 0.17 * (1 - up) + 0.13 * air - 0.06 * swing;
  head.rotation.x += -0.1 + 0.2 * air + 0.12 * swing;
  head.position.y += 0.1 * air;
  settle();
  for (const limb of limbs) {
    const { d } = limb;
    plant(limb, d * mix(0.86, 0.62, air), 0.62 * tuck, mix(-0.1, -0.34, air), 0.6 - 0.2 * tuck, 0.9 * tuck, 1);
    limb.fist.scale.multiplyScalar(1 + 0.22 * air + 0.22 * swing);
    // One hammer made of two fists, all the way up and all the way through.
    const over = sin(PI * swing);
    send(
      limb,
      d * (mix(mix(1.36, 0.64, up), 0.8, swing) + 0.55 * (sin(PI * up) + sin(PI * swing))),
      mix(mix(0.56, 4.05, up), 0.68, swing),
      mix(mix(0.62, -0.1, up), 1.05, swing) + 0.9 * over,
      0,
      mix(mix(0.12, -1.5, up), 0.25, swing),
      0,
      1,
    );
  }
  act(swing > 0.05 ? 'bellow' : p < 0.2 ? 'grit' : 'smug');
}

export function slam(rig, t, p, c) {
  const { chest, head, limbs, act, settle, send, stand } = rig;
  const hit = beat(p, 0, 0.045, 0.12, 0.34),
    down = 1 - ease((p - 0.58) / 0.2);
  // The fists are stuck. Two honest heaves, then they come out all at once.
  const heave = beat(p, 0.3, 0.38, 0.4, 0.46) + beat(p, 0.45, 0.53, 0.55, 0.6);
  const pop = beat(p, 0.57, 0.68, 0.72, 1);
  chest.position.y -= 0.34 * down + 0.62 * hit - 0.26 * heave - 0.2 * pop;
  chest.rotation.x += 0.34 * down + 0.1 * hit - 0.42 * heave - 0.24 * pop;
  const wide = 0.24 * hit;
  chest.scale.x *= 1 + wide;
  chest.scale.z *= 1 + wide;
  chest.scale.y *= 1 - 0.06 * down - 0.3 * hit + 0.12 * heave + 0.08 * pop;
  head.rotation.x += 0.02 * down + 0.24 * hit + 0.2 * heave - 0.2 * pop;
  head.position.y -= 0.12 * hit - 0.08 * heave;
  head.scale.x *= 1 + 0.14 * hit;
  head.scale.y *= 1 - 0.2 * hit;
  settle();
  const buzz = c.reduce ? 0 : 0.03 * heave * sin(t * 60);
  for (const limb of limbs) {
    const { d, fist } = limb;
    stand(max(down, hit), 0.86, -0.1, 0.6);
    fist.scale.multiplyScalar(1 + 0.22 * down);
    fist.scale.y *= 1 - 0.24 * hit;
    send(limb, d * (0.8 + 0.12 * hit + 0.72 * pop) + buzz, mix(0.68, 3, pop), 1.05 - 0.7 * pop, 0, mix(0.25, -0.7, pop), 0, max(down, pop));
  }
  act(p < 0.24 ? 'bellow' : p < 0.57 ? 'grit' : pop > 0.3 ? 'shock' : 'smug');
}
