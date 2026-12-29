// What shines on him: the rings of his pull, and the light out of his seams.
import * as T from 'three';
import { clamp01 } from '../../../../game/src/core/math.js';
import { M4, NAMES, V } from './numbers.js';
const { PI, sin } = Math;
// Only for the length of one call.
const v = V(),
  w = V(),
  one = V(1, 1, 1),
  B = M4(),
  ringM = M4(),
  dark = new T.Color();

// Six rings, three to a pole, running up into the sole.
export function rings({ me, J, P }, t) {
  const h = me.hum,
    on = P.hum > 0.02;
  h.visible = on;
  if (!on) return;
  for (let i = 0; i < 2; i++)
    for (let k = 0; k < 3; k++) {
      const u = (((t * 1.5 + k / 3) % 1) + 1) % 1,
        f = J['foot' + NAMES[i]];
      const dir = P.lever > 0 ? 1 - u : u,
        d = 0.06 + dir * 0.85,
        r = 0.72 + 0.55 * dir;
      w.set(0, -1, 0).applyQuaternion(f.quaternion);
      const down = f.position.y + w.y * d;
      v.set(0, down < 0.03 ? 0.05 + 0.9 * (1 - dir) : -d, 0); // on the floor they climb round the shoe instead
      ringM
        .compose(f.position, f.quaternion, one)
        .multiply(B.makeTranslation(v.x, v.y, 0))
        .multiply(B.makeRotationX(PI / 2))
        .multiply(B.makeScale(down < 0.03 ? 1.05 + 0.5 * dir : r, down < 0.03 ? 1.05 + 0.5 * dir : r, 1));
      if ((i && P.free) || (P.only ?? i) !== i) ringM.makeScale(0, 0, 0);
      h.setMatrixAt(i * 3 + k, ringM);
      h.setColorAt(i * 3 + k, dark.setScalar(P.hum * sin(PI * u) * 0.75));
    }
  h.instanceMatrix.needsUpdate = true;
  h.instanceColor.needsUpdate = true;
}

// Light breaks out of one seam after the other.
const ORDER = [0, 0, 1, 1, 2, 2, 2, 3];
export function light({ me, J, P }, t) {
  const h = me.cracks;
  h.visible = P.cracks > 0.05;
  if (!h.visible) return;
  h.userData.seams.forEach(([n, m], i) => {
    const j = J[n],
      on = clamp01(P.cracks - ORDER[i]);
    h.setMatrixAt(i, ringM.compose(j.position, j.quaternion, one).multiply(m));
    h.setColorAt(i, dark.setScalar(on * (0.8 + 0.2 * sin(t * 70 + i))));
  });
  h.instanceMatrix.needsUpdate = true;
  h.instanceColor.needsUpdate = true;
}
