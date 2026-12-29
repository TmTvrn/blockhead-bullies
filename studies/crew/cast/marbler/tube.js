// The glass tube on its trunnion, its screw and its lid.
import * as T from 'three';
import { mix } from '../../../../game/src/core/math.js';
import { GEARS, LEAN, REST, TOP } from './model.js';
import { TAU } from './numbers.js';
const { PI, cos, max, min, sin, sqrt } = Math;
// Only for the length of one call.
const M = new T.Matrix4(),
  q = new T.Quaternion(),
  v = new T.Vector3(),
  UP = new T.Vector3(0, 1, 0);

function setTube(him, a) {
  const { P, G, J } = him,
    { tube, body } = J;
  tube.rotation.set(a, 0, -LEAN - P.tip - G.tip.x, 'ZXY');
  tube.quaternion.premultiply(q.setFromAxisAngle(UP, P.swing));
  tube.position.x = him.homes.tube.x + P.out;
  tube.updateMatrix();
  return him.tubeM.multiplyMatrices(body.matrix, tube.matrix).elements;
}
// With its mouth on the floor the angle is found from the floor.
function mouthDown(him) {
  let lo = 0.9,
    hi = 2.9;
  for (let n = 0; n < 12; n++) {
    const c = (lo + hi) / 2,
      E = setTube(him, c),
      y = E[13] + E[5] * TOP - 1.27 * sqrt(max(0, 1 - E[5] * E[5]));
    if (y > 0.1) lo = c;
    else hi = c;
  }
  return lo;
}
export function placeTube(him, wob) {
  const { P, G, J, me } = him,
    { t } = P,
    a = REST + P.aim + G.aim.x + 0.02 * wob * sin(t * 67);
  setTube(him, max(0.12, P.scoop > 0 ? mix(a, mouthDown(him), P.scoop) : a));
  J.screw.rotation.y = -P.turns * TAU;
  J.screw.position.y = -P.back + 0.02 * wob * sin(t * 90);
  J.pinion.rotation.y = P.turns * TAU * (GEARS[0] / GEARS[1]) + PI / 8;
  me.coil.stretch(0.32 + P.back - 0.02 * wob * sin(t * 90));
  me.coil.mesh.position.y = -1.92 + J.screw.position.y;
  placeLid(him);
}

// ---- the lid; an open one lies on the floor, not in it
const RIM = Array.from({ length: 8 }, (_, i) => {
  const b = ((i + 0.5) * PI) / 4;
  return [
    new T.Vector3(1.2 * sin(b), 0.02, 1.36 + 1.2 * cos(b)),
    new T.Vector3(0.6 * sin(b), 0.34, 1.36 + 0.6 * cos(b)),
  ];
}).flat();
function setLid(gate, g) {
  gate.rotation.set(g, -PI / 2, 0, 'YXZ');
  gate.updateMatrix();
}
function lowest(him, g) {
  const { gate } = him.J;
  setLid(gate, g);
  M.multiplyMatrices(him.tubeM, gate.matrix);
  let y = 9;
  for (const p of RIM) y = min(y, v.copy(p).applyMatrix4(M).y);
  return y;
}
function placeLid(him) {
  const { P, G, J } = him;
  let g = -2.1 * max(0, P.lid + G.lid.x);
  setLid(J.gate, g);
  if (!(P.scoop > 0)) return;
  let low = lowest(him, g) - 0.04;
  if (low >= 0) return;
  const s = lowest(him, g + 0.02) > lowest(him, g - 0.02) ? 0.05 : -0.05;
  for (let i = 0; i < 24 && low < 0; i++) {
    const was = low;
    g += s;
    low = lowest(him, g) - 0.04;
    if (low > 0) g -= (s * low) / (low - was);
  }
  setLid(J.gate, g);
}
