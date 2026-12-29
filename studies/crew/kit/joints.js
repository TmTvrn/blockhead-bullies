// Where joints are, and two bones that reach.
import * as T from 'three';
const { max, min, sqrt } = Math;
// The matrix of a joint in the space of `top`, which it hangs under. Goes by position and turn, not by the matrices of the last picture.
export function matrixIn(top, joint, out) {
  joint.updateMatrix();
  out.copy(joint.matrix);
  for (let p = joint.parent; p && p !== top; p = p.parent) {
    p.updateMatrix();
    out.premultiply(p.matrix);
  }
  return out;
}
// Where a joint is in the space of `top` while nobody on the way is turned.
export function placeIn(top, joint) {
  const at = new T.Vector3();
  for (let j = joint; j && j !== top; j = j.parent) at.add(j.position);
  return at;
}
// Two bones, l1 from a and l2 to c: the joint between them, which goes towards `pole`, into `out`.
// `least` = as close as the ends may come.
const along = new T.Vector3(),
  side = new T.Vector3();
export function bend(out, a, c, l1, l2, pole, least = 0.05) {
  const d = max(least, min(l1 + l2 - 0.001, a.distanceTo(c)));
  along.subVectors(c, a).normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    h = sqrt(max(0, l1 * l1 - x * x));
  side.copy(pole).addScaledVector(along, -pole.dot(along));
  if (side.lengthSq() < 1e-6) side.set(0, 0, 1).addScaledVector(along, -along.z);
  side.normalize();
  return out.copy(a).addScaledVector(along, x).addScaledVector(side, h);
}
// Turns a bone so that its y points from its far end `b` back to its joint `a`, and x along the hinge.
const X = new T.Vector3(),
  Y = new T.Vector3(),
  Z = new T.Vector3();
export function bone(m, a, b, hinge) {
  Y.subVectors(a, b).normalize();
  X.copy(hinge).addScaledVector(Y, -hinge.dot(Y)).normalize();
  Z.crossVectors(X, Y);
  m.makeBasis(X, Y, Z).setPosition(a);
}
