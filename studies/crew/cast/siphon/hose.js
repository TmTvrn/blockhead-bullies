// The line of his glass S. It is a hose: always the same length, bent in the plane the hero sees, with two feet that may stand apart in depth.
// `ess()` finds the bends for a given foot and neck; `free()` lays the same hose along any points; both write M + 1 evenly spaced points.
import * as T from 'three';
import { Line } from '../../kit/curve.js';
const { PI, sin, cos, sqrt, min, max, abs } = Math;
export const M = 60,
  THICK = 0.5,
  TOP = 0.8,
  LONG = 8.44; // steps, radius, height of the brass foot, length
// The bends along the hose: up out of the foot, right, half round to the left, half round to the right, up into the neck.
const KNOTS = [
  [0, 0],
  [0.97, 1],
  [2.37, 1],
  [4.32, -1],
  [5.52, -1],
  [7.47, 1],
  [8.44, 0],
].map(([s, a]) => [s / LONG, a]);
const swing = Array.from({ length: M }, (_, i) => {
  const at = (u) => {
    u = max(0, min(1, u));
    let k = 0;
    while (k < KNOTS.length - 2 && KNOTS[k + 1][0] < u) k++;
    const [a, x] = KNOTS[k],
      [b, y] = KNOTS[k + 1];
    return x + ((y - x) * (u - a)) / (b - a);
  };
  let s = 0;
  for (let j = -3; j <= 3; j++) s += at((i + 0.5 + j * 0.8) / M);
  return s / 7;
});
const HALF = Float64Array.from({ length: M }, (_, i) => sin((PI * (i + 0.5)) / M)),
  FULL = Float64Array.from({ length: M }, (_, i) => sin((2 * PI * (i + 0.5)) / M)),
  dz = new Float64Array(M),
  k = new Float64Array(M),
  REACH = [0, 0],
  RA = [0, 0],
  RD = [0, 0];
const smooth = (x) => {
  x = max(0, min(1, x));
  return x * x * (3 - 2 * x);
};
export const HEEL = 0.275,
  WAIST = 0.65; // where the two collars sit, 0..1
// foot and neck: where the hose begins and ends. o: { heel: z of the boot, wag: a wave through the S, bow: how far the middle comes forward }
export function ess(foot, neck, o, C) {
  const ds = LONG / M,
    heel = o.heel ?? (foot.z + neck.z) / 2,
    wag = o.wag ?? 0,
    bow = o.bow ?? 0;
  const deep = (u) =>
    (u < HEEL
      ? foot.z + (heel - foot.z) * smooth(u / HEEL)
      : heel + (neck.z - heel) * smooth((u - HEEL) / (1 - HEEL))) +
    bow * sin(PI * max(0, (u - HEEL) / (1 - HEEL))) ** 2;
  for (let i = 0, was = deep(0); i < M; i++) {
    const now = deep((i + 1) / M);
    dz[i] = max(-0.88 * ds, min(0.88 * ds, now - was));
    was = now;
    k[i] = sqrt(ds * ds - dz[i] * dz[i]);
  }
  const X = neck.x - foot.x,
    Y = neck.y - foot.y,
    turn = (i, A, D) => (PI / 2) * A * swing[i] + D * HALF[i] + wag * FULL[i];
  const reach = (A, D, out) => {
    let x = 0,
      y = 0;
    for (let i = 0; i < M; i++) {
      const a = turn(i, A, D);
      x += sin(a) * k[i];
      y += cos(a) * k[i];
    }
    out[0] = x - X;
    out[1] = y - Y;
    return out;
  };
  let A = 1,
    D = 0;
  for (let n = 0; n < 14; n++) {
    const [x, y] = reach(A, D, REACH);
    if (abs(x) + abs(y) < 1e-5) break;
    const h = 1e-4,
      [xa, ya] = reach(A + h, D, RA),
      [xd, yd] = reach(A, D + h, RD),
      a = (xa - x) / h,
      b = (xd - x) / h,
      c = (ya - y) / h,
      d = (yd - y) / h,
      q = a * d - b * c || 1e-6;
    A = max(0.15, min(1.5, A + max(-0.25, min(0.25, (-x * d + y * b) / q))));
    D = max(-0.9, min(0.9, D + max(-0.25, min(0.25, (-y * a + x * c) / q))));
  }
  let x = foot.x,
    y = foot.y,
    z = foot.z;
  C[0].set(x, y, z);
  for (let i = 0; i < M; i++) {
    const a = turn(i, A, D);
    C[i + 1].set((x += sin(a) * k[i]), (y += cos(a) * k[i]), (z += dz[i]));
  }
  // What the bends could not reach is spread along the hose: it is rubber after all.
  const ex = neck.x - x,
    ey = neck.y - y,
    ez = neck.z - z;
  for (let i = 1; i <= M; i++) {
    const w = smooth(i / M);
    C[i].x += ex * w;
    C[i].y += ey * w;
    C[i].z += ez * w;
  }
  return A;
}
const curve = new Line(160),
  laid = [],
  own = [],
  mid = new T.Vector3(),
  p = new T.Vector3();
// Through `points`; those between the first two and the last two move away from their middle until the hose is as long as it is.
export function free(points, C) {
  const inner = points.slice(2, -2);
  mid.set(0, 0, 0);
  for (const q of inner) mid.addScaledVector(q, 1 / inner.length);
  let a = 0.4,
    b = 2.2;
  laid.length = points.length;
  const lay = (k) => {
    for (let i = 0; i < points.length; i++)
      laid[i] =
        i < 2 || i > points.length - 3
          ? points[i]
          : (own[i] ??= new T.Vector3())
              .copy(points[i])
              .sub(mid)
              .multiply(p.set(k, 1, k))
              .add(mid);
    return curve.lay(laid);
  };
  for (let i = 0; i < 12; i++) {
    const m = (a + b) / 2;
    if (lay(m) < LONG) a = m;
    else b = m;
  }
  lay((a + b) / 2);
  for (let i = 0; i <= M; i++) curve.getPointAt(i / M, C[i]);
}
