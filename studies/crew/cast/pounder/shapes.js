// What the little arm goes round, not through: barrel with its key plate, head with its axles, the big sleeve. Each says how far a point of its own space is away, less than 0 = inside.
// The point is laid into `spot` first, and `gap` calls each of them by its own name: numbers handed over would be put on the heap dozens of times in a picture, and picking the function out of a list costs time.
import { HEAD, K } from './model.js';
import { Q, V } from './numbers.js';
const { abs, max, min, sqrt } = Math;
const TUB = [
    [-0.12, 0.95, 0.8, 0.34],
    [0.5, 1.6, 1.29, 0.5],
    [1.7, 1.74, 1.34, 0.58],
    [2.2, 1.62, 1.24, 0.56],
    [2.78, 1, 0.8, 0.36],
  ],
  hyp = (x, y) => sqrt(x * x + y * y),
  out2 = (x, y) => (x > 0 && y > 0 ? sqrt(x * x + y * y) : x > y ? x : y);
export const spot = new Float64Array(3);
function chestGap() {
  const X = spot[0],
    Y = spot[1],
    Z = spot[2];
  const x = abs(X),
    z = abs(Z),
    y = max(-0.12, min(2.78, Y));
  let i = 0;
  while (i < 3 && y > TUB[i + 1][0]) i++;
  const A = TUB[i],
    B = TUB[i + 1],
    u = (y - A[0]) / (B[0] - A[0]),
    wide = A[1] + (B[1] - A[1]) * u,
    deep = A[2] + (B[2] - A[2]) * u;
  return min(
    out2(
      max(out2(x - wide, z - deep), (x + z - wide - deep + A[3] + (B[3] - A[3]) * u) * 0.707),
      max(-0.12 - Y, Y - 2.78),
    ),
    max(hyp(X, Y - 1.5) - 0.97, Z, -1.5 - Z),
  );
}
function headGap() {
  const X = spot[0],
    Y = spot[1],
    Z = spot[2];
  const x = abs(X) / HEAD,
    y = Y / HEAD,
    z = Z / HEAD;
  return (
    HEAD *
    min(out2(out2(x - 1.06, abs(z - 0.31) - 0.67), abs(y - 0.29) - 1.3), out2(x - 1.23, hyp(y - 0.3, z - 0.12) - 0.34))
  );
}
function foreGap() {
  const X = spot[0],
    Y = spot[1],
    Z = spot[2];
  return K * out2(hyp(X, Z) / K - 1.08, abs(Y / K - 0.9) - 1.05);
}
// How far the point in `spot` is away from SOLID[n].
export const gap = (n) => (n === 0 ? chestGap() : n === 1 ? headGap() : foreGap());
export const SOLID = ['chest', 'head', 'fore'],
  turnBack = { chest: Q(), head: Q(), fore: Q() }; // from the world into each of them, set by littleArm() for every picture
// Only for the length of one call.
const pt = V(),
  spotted = V(),
  slope = V();
function near({ J }, n, p) {
  pt.copy(p).sub(J[SOLID[n]].position).applyQuaternion(turnBack[SOLID[n]]);
  spot[0] = pt.x;
  spot[1] = pt.y;
  spot[2] = pt.z;
  return gap(n);
}
// Pushes a round thing of radius r out of barrel and head.
export function clear(him, p, r) {
  for (let k = 0; k < 4; k++) {
    let any = false;
    for (let n = 0; n < 2; n++) {
      const d = near(him, n, p);
      if (d >= r - 0.005) continue;
      any = true;
      spotted.copy(p).x += 0.02;
      slope.x = near(him, n, spotted) - d;
      spotted.copy(p).y += 0.02;
      slope.y = near(him, n, spotted) - d;
      spotted.copy(p).z += 0.02;
      slope.z = near(him, n, spotted) - d;
      if (slope.lengthSq() < 1e-9) slope.set(0, 0, 1);
      slope.setLength(r - d);
      p.add(slope);
    }
    if (!any) break;
  }
}
