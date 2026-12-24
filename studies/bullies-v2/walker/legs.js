// Puts four legs between the hips and four boots. Everything turns about its own pin; no bone ever changes its length. A boot that stands
// stays where it stands: if a leg cannot reach, the hips give way.
import * as T from 'three';
import { ANKLE, FAR, HIP, LEGS, NEAR, REACH, bend } from './frame.js';
const { hypot, atan2, max, min, abs } = Math;
const SOLE = [[0.62, 1.30], [0.98, 0.84], [0.98, -0.78], [0.72, -1.08]].flatMap(([x, z]) => [new T.Vector3(x, -ANKLE, z), new T.Vector3(-x, -ANKLE, z)]);
const A = LEGS.map(() => new T.Vector3()), v = new T.Vector3(), q = new T.Quaternion(), inv = new T.Quaternion(), e = new T.Euler(), X = new T.Quaternion(), E2 = new T.Euler();
// `boots`: [{ position: where the middle of the sole is, quaternion }], `hips` { position, quaternion }. `loose`: boots give way instead of the hips.
export function solve(joints, hips, boots, loose = false) {
  boots.forEach((b, i) => {
    // The lowest corner of the sole never goes under the floor.
    let low = 0; for (const c of SOLE) low = min(low, v.copy(c).applyQuaternion(b.quaternion).y + ANKLE + max(b.position.y, 0));
    A[i].copy(b.position).setY(max(b.position.y, 0) + ANKLE - low); b.down = b.position.y < 0.03;
  });
  const local = (i) => { const { d, f } = LEGS[i]; v.copy(A[i]).sub(hips.position).applyQuaternion(inv.copy(hips.quaternion).invert()); v.x -= d * HIP[0]; v.z -= f * HIP[1]; return hypot(hypot(v.x, v.z) - REACH, v.y); };
  const from = hips.position.y;
  for (let n = 0; n < 6; n++) {
    let up = 0, down = 0;
    for (const { i } of LEGS) if (boots[i].down) { const l = local(i), k = l / max(abs(v.y), 1); if (l > FAR) down = max(down, (l - FAR) * k); else if (l < NEAR && !loose) up = max(up, (NEAR - l) * k); }
    if (!up && !down) break;
    hips.position.y = max(from - 1.6, min(from + 1.2, hips.position.y + (down ? -down - 1e-4 : up + 1e-4)));
  }
  // Asked for more than any stance can give: then the boot follows over the floor.
  for (const { i } of LEGS) for (let n = 0; n < 4; n++) {
    const l = local(i); if ((!boots[i].down && l > NEAR) || (l <= FAR + 1e-3 && (l >= NEAR - 1e-3 || loose))) break;
    const r = hypot(v.x, v.z) || 1, want = Math.sqrt(max(0, (l > FAR ? FAR - 0.01 : NEAR + 0.01) ** 2 - v.y ** 2)) + REACH, k = (want - r) / r; v.set(v.x * k, 0, v.z * k).applyQuaternion(hips.quaternion); A[i].x += v.x; A[i].z += v.z;
  }
  joints.hips.position.copy(hips.position); joints.hips.quaternion.copy(hips.quaternion);
  let off = 0;
  for (const { i } of LEGS) {
    const l = local(i), yaw = atan2(v.x, v.z), r = hypot(v.x, v.z) - REACH, b = bend(r, v.y);
    if (boots[i].down && !loose) off = max(off, abs(b.long - l));
    joints['yaw' + i].rotation.set(0, yaw, 0); joints['thigh' + i].rotation.set(b.thigh, 0, 0); joints['shin' + i].rotation.set(b.shin, 0, 0);
    q.copy(hips.quaternion).multiply(X.setFromEuler(E2.set(b.thigh + b.shin, yaw, 0, 'YXZ'))).invert().multiply(boots[i].quaternion);
    e.setFromQuaternion(q, 'XZY'); joints['ankle' + i].rotation.set(e.x, 0, 0); joints['foot' + i].rotation.set(0, e.y, e.z, 'XZY');
  }
  return off;
}
