// Down on his tummy, fists and feet, and then a good cry.
import * as T from 'three';
import { ease, clamp01, mix } from '../../../core/math.js';
import { shape, sharedPaint } from '../../kit/builder.js';
import { sin, max, half, beat } from '../../kit/curves.js';
import { POUND } from '../../../game/beats.js';

const size = new T.Vector3();
// Square tears. They fly in arcs, one eye after the other.
export const makeTears = (body) =>
  Array.from({ length: 8 }, () => {
    const m = new T.Mesh(
      shape('king/tear', ({ box }) => box(0x3b68ff, 0, 0, 0, 0.17, 0.17, 0.17)),
      sharedPaint,
    );
    m.visible = false;
    body.add(m);
    return m;
  });
function weep({ tears }, t, x, y, z, k) {
  tears.forEach((m, i) => {
    const d = i % 2 ? 1 : -1,
      u = (t * 1.15 + i / 8) % 1;
    m.visible = k > 0.05;
    m.position.set(x + d * (0.34 + 1.6 * u), y + 2.3 * u - 3.7 * u * u, z + 0.8 * u);
    m.rotation.set(u * 5, 0, d * u * 6);
    m.scale.setScalar(k * (1.5 - 0.5 * u));
  });
}

// Down on his tummy. The tip of the pyramid points at the sky behind him and
// his feet kick on the end of it.
function floor({ chest, head, limbs, settle }, t, a, kick) {
  chest.position.set(0, mix(chest.position.y, 1, a), mix(chest.position.z, -0.55, a));
  chest.rotation.set(mix(chest.rotation.x, 1.28, a), mix(chest.rotation.y, 0, a), chest.rotation.z * (1 - a));
  chest.scale.lerp(size.set(1, 1, 1), a);
  head.position.y += 0.12 * a;
  head.rotation.set(mix(head.rotation.x, -1.56, a), mix(head.rotation.y, 0, a), head.rotation.z * (1 - a));
  head.scale.lerp(size.set(1.3, 1.3, 1.3), a);
  settle();
  limbs.forEach(({ d, foot }) => {
    foot.rotation.x += a * (0.5 + kick * 0.75 * sin(t * 17 + d * half));
    foot.rotation.z += a * d * 0.35;
  });
}

export function tantrum(rig, t, p, c) {
  const { chest, head, limbs, act, settle, send } = rig;
  const still = c.reduce ? 0.3 : 1,
    a = ease(p / 0.05),
    u = (p * POUND.count) % 1;
  const up = ease(u / 0.42) * (1 - clamp01((u - 0.6) / (POUND.at - 0.6)) ** 2),
    hit = beat(u, POUND.at - 0.03, POUND.at + 0.02, POUND.at + 0.06, 1);
  floor(rig, t, a, still);
  chest.position.y += 0.22 * hit - 0.1 * up;
  chest.rotation.x -= 0.24 * up;
  head.rotation.x += 0.1 * up - 0.2 * hit;
  head.rotation.z += 0.16 * still * sin(t * 13);
  head.scale.y *= 1 - 0.16 * hit;
  settle();
  for (const limb of limbs) {
    limb.fist.scale.multiplyScalar(1.2 + 0.12 * up);
    send(limb, limb.d * mix(1.5, 1.9, up), mix(0.62, 3.5, up), mix(1.65, 1.1, up), 0, mix(0.5, -0.9, up), 0, a);
  }
  weep(rig, t, 0, 2, 1, a);
  act('bawl');
}

// Cried out. One cheek on the floor, one fist giving up.
export function sob(rig, t, p, c) {
  const { chest, head, limbs, act, settle, send } = rig;
  const a = 1 - ease((p - 0.86) / 0.14),
    still = c.reduce ? 0.3 : 1,
    heave = still * max(0, sin(t * 7)) ** 3;
  floor(rig, t, a, 0.18);
  chest.position.y += 0.1 * heave * a;
  head.position.z += 0.03;
  head.rotation.z += 0.34 * a;
  head.rotation.x += 0.3 * a - 0.16 * heave * a;
  settle();
  for (const limb of limbs) send(limb, limb.d * 1.85, 0.62 + (limb.d > 0 ? 0.5 * max(0, sin(t * 3.4)) ** 8 : 0), 1.2, limb.d * 0.5, 0.4, 0, a);
  weep(rig, t, 0.1, 1.6, 1.1, 0.75 * a);
  act(p > 0.88 ? 'angry' : 'bawl');
}
