// Pulls an outline along a way: rails, loop, clips. Owner: the director.
import * as T from 'three';
const { abs, hypot, max, min, sin, cos, tan, atan2, sign } = Math;
// [x, y, radius, steps, edge] corners -> points with normals to the left of the way. A rounded corner ends where its flats begin.
export function outline(corners, open = false) {
  const out = [], n = corners.length;
  corners.forEach(([x, y, r = 0, seg = 3, edge = 0], i) => {
    const p = corners[(i + n - 1) % n], q = corners[(i + 1) % n], a = hypot(x - p[0], y - p[1]) || 1, b = hypot(q[0] - x, q[1] - y) || 1, u = [(x - p[0]) / a, (y - p[1]) / a], v = [(q[0] - x) / b, (q[1] - y) / b], n1 = [-u[1], u[0]], n2 = [-v[1], v[0]];
    if (open && i === 0) return out.push({ x, y, nx: n2[0], ny: n2[1], e: 0 }); if (open && i === n - 1) return out.push({ x, y, nx: n1[0], ny: n1[1], e: 0 });
    const turn = atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]); if (!r) { out.push({ x, y, nx: n1[0], ny: n1[1], e: edge }, { x, y, nx: n2[0], ny: n2[1], e: edge }); return; }
    const cut = min(r * abs(tan(turn / 2)), a * 0.49, b * 0.49), R = cut / max(1e-6, abs(tan(turn / 2))), s = sign(turn), cx = x - u[0] * cut + n1[0] * R * s, cy = y - u[1] * cut + n1[1] * R * s;
    for (let k = 0; k <= seg; k++) { const t = turn * (k / seg), nx = n1[0] * cos(t) - n1[1] * sin(t), ny = n1[0] * sin(t) + n1[1] * cos(t); out.push({ x: cx - nx * R * s, y: cy - ny * R * s, nx, ny, e: k === 0 || k === seg ? 0 : edge }); }
  });
  if (!open) out.push({ ...out[0] }); return out;
}
// frames: { at, side, up (Vector3), run }. The outline's x goes along `side`, y along `up`. `way` lets the grain follow the bend.
export function sweep(kind, name, shape, frames, { caps = false, way = true, across = 0 } = {}) {
  const P = [], N = [], E = [], W = [], I = [], C = shape.length, v = new T.Vector3(), n = new T.Vector3(); let girth = [0]; for (let k = 1; k < C; k++) girth.push(girth[k - 1] + hypot(shape[k].x - shape[k - 1].x, shape[k].y - shape[k - 1].y));
  const put = (f, s, nn, e, w) => { v.copy(f.at).addScaledVector(f.side, s.x).addScaledVector(f.up, s.y); P.push(v.x, v.y, v.z); N.push(nn.x, nn.y, nn.z); E.push(e); W.push(...w); return P.length / 3 - 1; };
  frames.forEach((f, i) => { shape.forEach((s, k) => { n.copy(f.side).multiplyScalar(s.nx).addScaledVector(f.up, s.ny / (f.up.lengthSq() || 1)).normalize(); put(f, s, n, s.e, [f.run, across + girth[k], way ? 1 : 0]); }); if (i) for (let k = 1; k < C; k++) { const a = (i - 1) * C + k - 1, b = a + 1, c = a + C, d = c + 1; I.push(a, b, d, a, d, c); } });
  if (caps) for (const [f, s] of [[frames[0], -1], [frames.at(-1), 1]]) {
    const g = new T.Vector3().crossVectors(f.up, f.side).normalize().multiplyScalar(-1), dir = frames.at(-1) === f ? f.at.clone().sub(frames.at(-2).at) : frames[1].at.clone().sub(f.at); if (g.dot(dir) * s < 0) g.negate();
    const c = shape.slice(0, -1).filter((q, k, l) => !k || hypot(q.x - l[k - 1].x, q.y - l[k - 1].y) > 1e-5), ids = c.map((q) => put(f, q, g, 0, [f.run, 0, 0]));
    for (const t of T.ShapeUtils.triangulateShape(c.map((q) => new T.Vector2(q.x, q.y)), [])) I.push(ids[t[0]], ids[t[1]], ids[t[2]]);
  }
  const g = new T.BufferGeometry(); for (const [k, a, q] of [['position', P, 3], ['normal', N, 3], ['edge', E, 1], ['way', W, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, q));
  // Every triangle looks where its normals look.
  const A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3(); for (let i = 0; i < I.length; i += 3) { A.fromArray(P, 3 * I[i]); B.fromArray(P, 3 * I[i + 1]).sub(A); D.fromArray(P, 3 * I[i + 2]).sub(A); B.cross(D); if (B.x * N[3 * I[i]] + B.y * N[3 * I[i] + 1] + B.z * N[3 * I[i] + 2] < 0) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; }
  g.setIndex(I); return { kind, name, geometry: g };
}
// Frames along a line of points, `up` by the way travelled (0..1).
export function along(points, steps, up = () => new T.Vector3(0, 1, 0)) {
  const c = new T.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new T.Vector3(...p)))), long = c.getLength();
  return Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps, d = c.getTangentAt(t), side = new T.Vector3().crossVectors(d, up(t)).normalize(); return { at: c.getPointAt(t), side, up: new T.Vector3().crossVectors(side, d).normalize(), run: t * long }; });
}
