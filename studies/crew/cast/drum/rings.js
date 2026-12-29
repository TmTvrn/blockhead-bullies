// The rings that run out over the floor: low waves of dust, torn open where they are dry.
import { RINGS, RSEG } from './model.js';
import { TAU } from './numbers.js';
const { cos, max, min, sin } = Math;
// What does not change from picture to picture: sine and cosine round the ring, and per ring where it is torn.
const SIN = [],
  COS = [],
  WAVY = [],
  TORN = [];
for (let j = 0; j <= RSEG; j++) {
  const a = (j / RSEG) * TAU;
  SIN.push(sin(a));
  COS.push(cos(a));
}
for (let r = 0; r < RINGS; r++)
  for (let j = 0; j <= RSEG; j++) {
    const a = (j / RSEG) * TAU;
    WAVY.push(1.25 + 0.8 * sin(a * 3 + r * 2.1) * sin(a * 7 + r));
    TORN.push(0.6 + 0.5 * sin(a * 5 + r * 1.7));
  }

export function drawRings({ me, P }) {
  const seen = P.rings.filter(([u]) => u > 0 && u < 1).slice(-RINGS),
    { position } = me.rings.geometry.attributes;
  me.rings.visible = seen.length > 0;
  if (!seen.length) return;
  for (let r = 0, n = 0; r < RINGS; r++) {
    const [u, k] = seen[r] ?? [1, 0],
      R = 2.35 + (3.4 + 1.4 * min(1.3, k)) * (1 - (1 - u) ** 1.7),
      wide = 0.36 * k * (1 - u) ** 0.8 * min(1, u * 9);
    for (let j = 0; j <= RSEG; j++, n++) {
      const b = wide * max(0, min(1, WAVY[n] - 1.1 * u * TORN[n])),
        i = n * 3,
        c = COS[j],
        s = SIN[j];
      position.setXYZ(i, P.x + s * (R - b), 0.02, P.z + c * (R - b));
      position.setXYZ(i + 1, P.x + s * (R - b * 0.3), 0.02 + b * 0.35, P.z + c * (R - b * 0.3));
      position.setXYZ(i + 2, P.x + s * (R + b * 0.5), 0.02, P.z + c * (R + b * 0.5));
    }
  }
  position.needsUpdate = true;
}
