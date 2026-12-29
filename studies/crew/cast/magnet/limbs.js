// The parts of a pose on the joints: hub, yoke and block, the two bones of an arm, the shoes, and how low each of them is.
import * as T from 'three';
import { Farthest, lowPoint } from '../../kit/hull.js';
import { ANKLE, BALL, BLOCK, HUB, SHOE, SHOULDER } from './model.js';
import { A1, A2, E, FAR, KNEE, L1, L2, M4, NAMES, Q, V, WRIST, sides } from './numbers.js';
const { PI, acos, atan2, cos, hypot, max, min, sin } = Math;
// Only for the length of one call.
const e = E(),
  v = V(),
  w = V(),
  one = V(1, 1, 1),
  q = Q(),
  q2 = Q(),
  back = Q(),
  A = M4(),
  B = M4(),
  C = M4(),
  X = V(1, 0, 0),
  Y = V(0, 1, 0);

// How low a joint is: by the box round everything that hangs on it. Lying on a corner of the block (P.tip) he rests on what is really there, not on the corner of a box that his clipped edges do not fill.
export function boxLow({ J, boxes }, n) {
  const j = J[n];
  return lowPoint(boxes[n], j.quaternion, 9) + j.position.y;
}
export function blockLow(him) {
  const { corners, J, P } = him;
  if (!P.tip || !corners.length) return boxLow(him, 'block');
  return lowPoint(corners, J.block.quaternion, 9) + J.block.position.y;
}
export function set({ J }, name, m) {
  const j = J[name];
  m.decompose(j.position, j.quaternion, j.scale);
  j.scale.set(1, 1, 1);
}
export const show = ({ J }, name, on) => (J[name].visible = !!on);
const UNDER = [-1, 1].flatMap((x) =>
  [-1, 1].flatMap((z) => [0, 0.55].map((y) => V(x * SHOE[0] * (y ? 0.95 : 1), y, z * SHOE[1] * (y ? 0.95 : 1)))),
);
export const lowest = (turn) => lowPoint(UNDER, turn, 9);
// Ankle in the plane of the arm: a = turn on the drum, then shoulder and elbow bend in it like a crab's leg.
export function reach({ toHub }, i, ankle) {
  const s = sides[i];
  v.copy(ankle).applyMatrix4(toHub);
  const x = s * v.x - SHOULDER,
    rho = hypot(v.y, v.z),
    a = atan2(-v.z, -v.y),
    d = max(1.25, min(FAR, hypot(x, rho))),
    f = atan2(-rho, x),
    k = f + acos(max(-1, min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))),
    l = atan2(d * sin(f) - L1 * sin(k), d * cos(f) - L1 * cos(k));
  let c = l - A2;
  if (c < -PI) c += 2 * PI;
  if (c > PI) c -= 2 * PI;
  return { a, b: k - A1, c };
}
export function arm(him, i, { a, b, c }) {
  const s = sides[i],
    n = NAMES[i];
  A.copy(him.fromHub)
    .multiply(B.makeTranslation(s * SHOULDER, 0, 0))
    .multiply(B.makeRotationX(a));
  set(him, 'collar' + n, A);
  C.copy(A).multiply(B.makeRotationZ(s * b));
  set(him, 'upper' + n, C);
  v.set(s * KNEE.x * cos(b) - s * KNEE.y * sin(b), KNEE.x * sin(b) + KNEE.y * cos(b), 0);
  A.multiply(B.makeTranslation(v.x, v.y, 0)).multiply(B.makeRotationZ(s * c));
  set(him, 'lower' + n, A);
}
const wristOf = ({ J }, i) =>
  v
    .set(sides[i] * WRIST.x, WRIST.y, 0)
    .applyMatrix4(B.compose(J['lower' + NAMES[i]].position, J['lower' + NAMES[i]].quaternion, one));
export function shoe(him, i, qq) {
  const f = him.J['foot' + NAMES[i]];
  wristOf(him, i);
  f.quaternion.copy(qq);
  f.position.copy(v).sub(w.set(0, ANKLE, 0).applyQuaternion(qq));
}
export function setHub({ fromHub, hub, hubQ, toHub }) {
  fromHub.compose(hub, hubQ, one);
  toHub.copy(fromHub).invert();
}
// The yoke hangs from its ball: straight down in the world, or fast in the hub when he lies on his back.
export function hang({ fromHub, G, hubQ, J, P, loose: k }) {
  v.set(0, BALL, 0).applyMatrix4(fromHub);
  q.setFromEuler(e.set(P.sx + k * G.sx.x, P.ry + P.sy, P.sz + k * G.sz.x));
  q2.copy(hubQ).multiply(back.setFromAxisAngle(Y, -P.ry).multiply(q));
  q.slerp(q2, 1 - P.hang);
  J.yoke.position.copy(v);
  J.yoke.quaternion.copy(q);
  J.block.position.copy(v).add(w.set(0, BLOCK - HUB - BALL, 0).applyQuaternion(q));
  J.block.quaternion.copy(q).multiply(q2.setFromAxisAngle(X, P.bp + k * G.bp.x));
}
export function shoeLow(him, i, qq) {
  wristOf(him, i);
  w.set(0, ANKLE, 0).applyQuaternion(qq);
  return v.y - w.y + lowest(qq);
}

// The corners of the box round everything that hangs on each joint: nothing may sink below the floor.
export function boxesOf(J) {
  const boxes = {};
  for (const n in J) {
    if (n === 'all') continue;
    const b = new T.Box3(),
      add = (o, m) => {
        for (const c of o.children) {
          if (c.isMesh && !c.isInstancedMesh) {
            c.geometry.computeBoundingBox();
            b.union(c.geometry.boundingBox.clone().applyMatrix4(m));
          } else if (c.name in J) {
            c.updateMatrix();
            add(c, m.clone().multiply(c.matrix));
          }
        }
      };
    add(J[n], M4());
    boxes[n] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
      V(i & 1 ? b.min.x : b.max.x, i & 2 ? b.min.y : b.max.y, i & 4 ? b.min.z : b.max.z),
    );
  }
  return boxes;
}
// The outermost corners of the block.
export function cornersOf(block) {
  const ways = [];
  for (let a = 0; a < 24; a++) for (const z of [-0.5, 0, 0.5]) ways.push(V(cos((a * PI) / 12), sin((a * PI) / 12), z));
  const far = new Farthest(ways);
  for (const c of block.children)
    if (c.isMesh && !c.isInstancedMesh) {
      c.updateMatrix();
      far.addMesh(c, c.matrix);
    }
  return far.corners();
}
