// The outermost corners of each part, to know what touches the floor.
import { cos, sin } from '../../../../game/src/actors/kit/curves.js';
import { Farthest, spiral } from '../../kit/hull.js';
import { V } from './numbers.js';

// Corner points of a joint's own metal, to know what touches the floor.
const FLAT = Array.from({ length: 60 }, (_, i) => {
  const a = i * 2.39996,
    r = 0.2 * (i / 60) ** 1.5;
  return [V(cos(a) * r, -1, sin(a) * r), V(cos(a) * r, 1, sin(a) * r)];
}).flat();
const FEW = [...spiral(300), ...FLAT];
const MANY = [...spiral(1000), ...FLAT];
const BIG = /case|yoke|hood|body|head|horn/; // of these the floor sees more
// The outermost corners of each joint's own metal, taken once. Of corners closer than a hundredth only the first counts.
export function hullsOf(J) {
  const hull = {};
  for (const n in J) {
    const far = new Farthest(BIG.test(n) ? MANY : FEW);
    for (const m of J[n].children) if (m.isMesh && !m.material.transparent) far.addMesh(m);
    hull[n] = far.corners().filter((p, i, all) => all.findIndex((o) => o.distanceToSquared(p) < 1e-4) === i);
  }
  hull.capped = [...hull.hood, ...hull.knot.map((p) => p.clone().add(J.knot.position))]; // a hood that has come off lies on its cap as well
  return hull;
}
// How high the lowest corner of joint n is when the joint stands as matrix m says.
export function lowest({ hull }, n, { elements: E }) {
  const a = E[1],
    b = E[5],
    c = E[9];
  let y = 1e9;
  for (const p of hull[n]) {
    const h = a * p.x + b * p.y + c * p.z;
    if (h < y) y = h;
  }
  return y + E[13];
}
