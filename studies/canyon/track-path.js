// Where the circuit runs: a wide bend through the picture, past the camera, around behind it and
// up the right side again, driven towards us. `outer` and `inner` are the feet of the two rails.
import * as T from 'three';
import { FAR, LEFT, RIGHT, road } from './place.js';

const { hypot, max, min } = Math;
const smooth = (a, b, x) => ((x = min(1, max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const L = LEFT.map((p) => [p.x, p.z]),
  R = RIGHT.map((p) => [p.x, p.z]),
  F = FAR.map((p) => [p.x, p.z]);

// Pairs across the road, in driving direction: outer foot, inner foot.
const KNOTS = [
  [[34, 13], [22.5, 9]],
  [[35, 4], [23, 3]],
  [[33.5, -5], [22, -4]],
  [[28.5, -14.5], [18.8, -10]],
  [[22, -21.3], [14.6, -14.6]],
  [F[3], [11, -16.3]],
  [F[2], [9.4, -15.9]],
  [F[1], [8.4, -15.1]],
  [F[0], [7.9, -14.3]],
  [[-3.6, -24.6], [7.65, -13.7]],
  [[-11.8, -27.4], [R[2][0], R[2][1]]],
  [[-15.9, -26.1], [7.33, -12.4]],
  [[-16.5, -23.5], [7.26, -11.9]],
  [L[6], [7.2, -11.4]],
  [L[5], [7.12, -10.9]],
  [L[4], [R[1][0], R[1][1]]],
  [L[3], [6.95, -9.6]],
  [L[2], [6.87, -9.05]],
  [L[1], [R[0][0], R[0][1]]],
  [L[0], [6.75, -7.2]],
  [[-3.75, -4.1], [6.8, -4.4]],
  [[-5.4, -0.8], [7, -0.5]],
  [[-6.2, 5], [7.4, 4.5]],
  [[-4.2, 13], [8.9, 8.8]],
  [[3, 20.5], [12, 11.8]],
  [[13, 24.5], [16, 13]],
  [[26, 21.5], [20, 12]],
];

// What the road rises above road(): nothing within the picture, banks and a hill elsewhere.
export const rise = (x, z) => {
  const front = smooth(9, 25, z) * 1.5,
    right = smooth(17, 24, x);
  return front + right * (2.1 * Math.exp(-(((z + 3) / 5) ** 2)) + 0.07 * max(0, x - 24) * smooth(14, 8, z));
};
export const top = (x, z) => road(x, z) + rise(x, z);

function closed(points) {
  const n = points.length;
  let area = 0;
  points.forEach((p, i) => (area += p[0] * points[(i + 1) % n][1] - points[(i + 1) % n][0] * p[1]));
  const w = area > 0 ? 1 : -1,
    normal = points.map((_, i) => {
      const a = points[(i + n - 1) % n],
        b = points[(i + 1) % n],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w];
    }); // towards the middle of the loop
  const run = [0];
  for (let i = 0; i < n; i++) run.push(run[i] + hypot(points[(i + 1) % n][0] - points[i][0], points[(i + 1) % n][1] - points[i][1]));
  return { points, normal, run, long: run[n], n };
}
const spline = (k) => new T.CatmullRomCurve3(KNOTS.map((p) => new T.Vector3(p[k][0], 0, p[k][1])), true, 'centripetal');
const O = spline(0),
  I = spline(1);
// One list of steps for both sides, finer within the picture.
const ts = [];
{
  const n = KNOTS.length,
    a = new T.Vector3(),
    b = new T.Vector3();
  for (let i = 0; i < n; i++) {
    let lo = 0,
      li = 0;
    for (let k = 0; k < 10; k++) {
      lo += O.getPoint((i + k / 10) / n, a).distanceTo(O.getPoint((i + (k + 1) / 10) / n, b));
      li += I.getPoint((i + k / 10) / n, a).distanceTo(I.getPoint((i + (k + 1) / 10) / n, b));
    }
    const near = i >= 13 && i <= 20,
      m = Math.ceil(max(lo, li) / (near ? 0.42 : 1));
    for (let k = 0; k < m; k++) ts.push((i + k / m) / n);
  }
}
const line = (c) => ts.map((t) => ((t = c.getPoint(t)), [t.x, t.z]));
export const outer = closed(line(O)),
  inner = closed(line(I).filter((p, i, a) => i === 0 || hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0));
{
  // The inner line has many steps at its corner: thin them out for its rail.
  const keep = [];
  for (const p of inner.points) if (!keep.length || hypot(p[0] - keep.at(-1)[0], p[1] - keep.at(-1)[1]) > 0.3) keep.push(p);
  inner.rail = closed(keep);
  outer.rail = outer;
}
export const pairs = ts.map((_, i) => [outer.points[i], inner.points[i]]);

// Nearest place on one of the lines: how far onto the road we are (s), the way onto it (nx, nz), how far along (run).
export function nearest(c, side, x, z, out = {}) {
  let best = 1e9;
  for (let i = 0; i < c.n; i++) {
    const p = c.points[i],
      q = c.points[(i + 1) % c.n],
      ex = q[0] - p[0],
      ez = q[1] - p[1],
      k = min(1, max(0, ((x - p[0]) * ex + (z - p[1]) * ez) / (ex * ex + ez * ez || 1))),
      dx = x - p[0] - ex * k,
      dz = z - p[1] - ez * k,
      d = dx * dx + dz * dz;
    if (d < best) {
      best = d;
      const m = c.normal[i],
        o = c.normal[(i + 1) % c.n];
      let nx = (m[0] + (o[0] - m[0]) * k) * side,
        nz = (m[1] + (o[1] - m[1]) * k) * side;
      const l = hypot(nx, nz) || 1;
      Object.assign(out, { nx: nx / l, nz: nz / l, run: c.run[i] + (c.run[i + 1] - c.run[i]) * k, x: p[0] + ex * k, z: p[1] + ez * k });
      out.s = Math.sqrt(d) * (dx * nx + dz * nz < 0 ? -1 : 1);
      const e = hypot(ex, ez) || 1;
      out.tx = ex / e;
      out.tz = ez / e;
    }
  }
  return out;
}

// Grain of the road in the picture: it fans out from far on the left, where everybody comes from.
export const FAN = [-16, -30];
export const fanned = (x, z) => smooth(17, 13, x) * smooth(8, 3, z) * smooth(7, 13, hypot(x - FAN[0], z - FAN[1])) * smooth(-27, -21, z);
export { smooth };
