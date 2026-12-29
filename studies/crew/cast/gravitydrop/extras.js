// What is only there now and then: the nut that falls onto his tray (fidget).
import { ease, mix } from '../../../../game/src/core/math.js';
import { lowPoint } from '../../kit/hull.js';
import { V, thrown } from './tools.js';
const { PI } = Math;

const a = V(); // only for the length of one call

// It lands on the crystal's shoulder, rides down with it, slides off.
export function putNut({ P, J, corners }) {
  const { nut, gemR } = J,
    { on, ny, no } = P.S;
  nut.visible = P.S.nut;
  if (!nut.visible) return;
  a.set(-0.3, 0.98, 0.16).applyQuaternion(gemR.quaternion).add(gemR.position);
  if (on === 0) {
    nut.position.set(a.x, a.y + 0.3 + ny, a.z);
    nut.rotation.set(ny * 0.7, 0, ny * 0.4);
  } else if (on === 1) {
    nut.position.set(a.x, a.y + ny, a.z);
    nut.rotation.set(1.2 + ny * 5, 0.3, 0.7 - ny * 3);
  } else {
    const [h, k] = thrown(no, 1.1, 7);
    nut.rotation.set(1.2 + (PI / 2 - 1.2) * k + (1 - k) * no * 14, 0.3, 0.7 * (1 - k));
    nut.position.set(mix(-4.3, -5.5, k), h - lowPoint(corners.nut, nut.quaternion), mix(2.2, 3.3, k));
    if (no < 0.2) nut.position.lerp(a, 1 - ease(no / 0.2));
  }
}
