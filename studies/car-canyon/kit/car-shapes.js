// Makers for the vehicles of the car canyon: pressed sheet, padded boxes, bolts, headlights, tail lights, grilles. Metres.
// Each one pushes finished pieces { kind, name, geometry } onto `parts`. `m` is a Matrix4 (kit.at(x, y, z, rx, ry, rz)).
//   pressed(parts, kind, name, outline, z0, z1, { r, n, holes, at, warp, edge })   flat outline [[x, y], ...] with thickness and truly round edges of radius r
//   pillow(parts, kind, name, [w, h, d], r, { n, at, warp, edge })                 box whose edges and corners are round
//   soften([[x, y, radius], ...], n)     an outline with rounded corners        band(outer, inner)   ring outline out of two open lines
//   screw / bolt / headlight / tailLight look along +y of `m` (a screw) or +z of `m` (lights)
//   grille(parts, { frame, open, z, bars, ... })   frame, bars, dark box behind
import * as T from 'three';
import { Board, at } from '../../goo-room/kit/shapes.js';
const { PI, sin, cos, tan, abs, hypot, min, max, sign } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const turnY = (m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => (m ?? new T.Matrix4()).clone().multiply(at(x, y, z, rx, ry, rz));
// Points, normals, edge and triangles become one piece, after bending (`warp`: point => point) and placing.
export function piece(parts, kind, name, P, N, E, I, { at: m, warp } = {}) {
  const p = V(), n = V(), a = V(), b = V(), c = V(), h = 1e-4, out = new Float32Array(P.length), nor = new Float32Array(P.length), bend = (v) => { const q = warp([v.x, v.y, v.z]); return V(q[0], q[1], q[2]); };
  for (let i = 0; i < P.length; i += 3) {
    p.set(P[i], P[i + 1], P[i + 2]); n.set(N[i], N[i + 1], N[i + 2]).normalize();
    if (warp) { a.set(abs(n.x) < 0.7 ? 1 : 0, abs(n.x) < 0.7 ? 0 : 1, 0).cross(n).normalize(); b.crossVectors(n, a); const q = bend(p), u = bend(c.copy(p).addScaledVector(a, h)).sub(q), v = bend(c.copy(p).addScaledVector(b, h)).sub(q); n.crossVectors(u, v).normalize(); p.copy(q); }
    if (m) { p.applyMatrix4(m); n.transformDirection(m); } p.toArray(out, i); n.toArray(nor, i);
  }
  if (m && m.determinant() < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(out, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(E, 1)); g.setIndex(I); parts.push({ kind, name, geometry: g });
}
export function soften(list, n = 5) {
  const out = [], L = list.length;
  list.forEach(([x, y, r = 0], i) => {
    const p = list[(i + L - 1) % L], q = list[(i + 1) % L], a = new T.Vector2(p[0] - x, p[1] - y), b = new T.Vector2(q[0] - x, q[1] - y), la = a.length(), lb = b.length(); a.divideScalar(la); b.divideScalar(lb);
    const ang = Math.acos(max(-1, min(1, a.dot(b)))); if (!r || ang > PI - 0.02) return out.push([x, y]);
    const d = min(r / tan(ang / 2), la * 0.49, lb * 0.49), R = d * tan(ang / 2), mid = a.clone().add(b).normalize().multiplyScalar(R / sin(ang / 2)), cx = x + mid.x, cy = y + mid.y; let s = Math.atan2(y + a.y * d - cy, x + a.x * d - cx), e = Math.atan2(y + b.y * d - cy, x + b.x * d - cx) - s; e -= Math.round(e / (2 * PI)) * 2 * PI;
    for (let k = 0; k <= n; k++) out.push([cx + R * cos(s + (e * k) / n), cy + R * sin(s + (e * k) / n)]);
  });
  return out;
}
export const arc = (cx, cy, r, a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + r * cos(t), cy + r * sin(t)]; });
export const band = (a, b) => [...a, ...[...b].reverse()];
export function pressed(parts, kind, name, outline, z0, z1, { r = 0.006, n = 3, holes = [], edge = r <= 0.02 ? 1 : 0, ...o } = {}) {
  const P = [], N = [], E = [], I = [], put = (x, y, z, nx, ny, nz, e) => (P.push(x, y, z), N.push(nx, ny, nz), E.push(e), P.length / 3 - 1), b = min(r, (z1 - z0) * 0.499);
  const loops = [outline, ...holes].map((l, h) => {
    const L = l.filter((p, i) => { const q = l[(i + 1) % l.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; }).map((p) => new T.Vector2(p[0], p[1])); if (T.ShapeUtils.isClockWise(L) !== h > 0) L.reverse();
    const k = L.length, side = L.map((p, i) => { const q = L[(i + 1) % k], d = hypot(q.x - p.x, q.y - p.y); return { x: (q.y - p.y) / d, y: (p.x - q.x) / d, d }; });
    return L.map((p, i) => { // `m`: how a corner moves when the outline shrinks; `n`: the way it faces. A long straight side stays flat.
      const s = side[(i + k - 1) % k], t = side[i], w = 1 / max(0.4, 1 + s.x * t.x + s.y * t.y), mx = (s.x + t.x) * w, my = (s.y + t.y) * w, l = hypot(mx, my) || 1, v = s.d > 3 * t.d ? s : t.d > 3 * s.d ? t : { x: mx / l, y: my / l };
      return { p, mx, my, n: v };
    });
  });
  const rows = []; for (let i = 0; i <= n; i++) { const a = (i / n) * PI / 2; rows.push([b * (1 - sin(a)), z1 - b * (1 - cos(a)), cos(a), sin(a), edge * sin(2 * a)]); } for (let i = n; i >= 0; i--) { const a = (i / n) * PI / 2; rows.push([b * (1 - sin(a)), z0 + b * (1 - cos(a)), -cos(a), sin(a), edge * sin(2 * a)]); }
  const caps = [[], []];
  for (const L of loops) {
    const k = L.length, R = rows.map(([w, z, nz, q, e]) => L.map((c) => put(c.p.x - c.mx * w, c.p.y - c.my * w, z, c.n.x * q, c.n.y * q, nz, e)));
    for (let j = 1; j < R.length; j++) for (let i = 0; i < k; i++) { const h = (i + 1) % k; I.push(R[j - 1][i], R[j][i], R[j][h], R[j - 1][i], R[j][h], R[j - 1][h]); }
    caps[0].push(...R[0]); caps[1].push(...R.at(-1));
  }
  const flat = loops.map((L) => L.map((c) => new T.Vector2(c.p.x - c.mx * b, c.p.y - c.my * b)));
  for (const [i, j, k] of T.ShapeUtils.triangulateShape(flat[0], flat.slice(1))) { I.push(caps[0][i], caps[0][j], caps[0][k]); I.push(caps[1][i], caps[1][k], caps[1][j]); }
  piece(parts, kind, name, P, N, E, I, o);
}
export function pillow(parts, kind, name, [w, h, d], r, { n = 3, edge = r <= 0.02 ? 1 : 0, mid = 1, ...o } = {}) {
  const H = [w / 2, h / 2, d / 2], q = H.map((v) => v - min(r, v)), M = Array.isArray(mid) ? mid : [mid, mid, mid], P = [], N = [], E = [], I = [];
  const line = (a) => { const l = []; for (let i = n; i >= 0; i--) l.push(-q[a] - r * tan((i / n) * PI / 4)); for (let i = 1; i < M[a]; i++) l.push(q[a] * (2 * i / M[a] - 1)); for (let i = 0; i <= n; i++) l.push(q[a] + r * tan((i / n) * PI / 4)); return l; };
  for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
    const u = (a + 1) % 3, v = (a + 2) % 3, A = line(u), B = line(v), base = P.length / 3;
    for (const y of B) for (const x of A) { const p = []; p[a] = s * (q[a] + r); p[u] = x; p[v] = y; const c = p.map((k, i) => max(-q[i], min(q[i], k))), e = p.map((k, i) => k - c[i]), l = hypot(...e); P.push(...c.map((k, i) => k + (e[i] / l) * r)); N.push(...e.map((k) => k / l)); E.push(edge * min(1, 2.4 * (1 - max(...e.map(abs)) / l) / 0.42)); }
    for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < A.length - 1; i++) { const k = base + j * A.length + i, m = k + A.length; s > 0 ? I.push(k, k + 1, m + 1, k, m + 1, m) : I.push(k, m + 1, k + 1, k, m, m + 1); }
  }
  piece(parts, kind, name, P, N, E, I, o);
}
// The small, cheap box: 44 triangles, one bevel of width b that is shaded round.
export function brick(parts, kind, name, [w, h, d], b, o = {}) {
  const H = [w / 2, h / 2, d / 2], P = [], N = [], I = [], id = (a, s, u, v) => (a * 2 + (s > 0)) * 4 + (v > 0) * 2 + (u > 0); b = min(b, ...H.map((k) => k * 0.9));
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const v of [-1, 1]) for (const u of [-1, 1]) { const p = [], n = [0, 0, 0]; p[a] = s * H[a]; p[(a + 1) % 3] = u * (H[(a + 1) % 3] - b); p[(a + 2) % 3] = v * (H[(a + 2) % 3] - b); n[a] = s; P.push(...p); N.push(...n); }
  const tri = (i, j, k) => { const v = (q) => V(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]), a = v(i), n = v(j).sub(a).cross(v(k).sub(a)); let t = 0; for (const q of [i, j, k]) t += n.x * N[q * 3] + n.y * N[q * 3 + 1] + n.z * N[q * 3 + 2]; t > 0 ? I.push(i, j, k) : I.push(i, k, j); };
  for (let a = 0; a < 3; a++) { const c = (a + 1) % 3; for (const s of [-1, 1]) { tri(id(a, s, -1, -1), id(a, s, 1, -1), id(a, s, 1, 1)); tri(id(a, s, -1, -1), id(a, s, 1, 1), id(a, s, -1, 1)); for (const t of [-1, 1]) { const A = [id(a, s, t, -1), id(a, s, t, 1)], B = [id(c, t, -1, s), id(c, t, 1, s)]; tri(A[0], A[1], B[1]); tri(A[0], B[1], B[0]); for (const q of [-1, 1]) if (a === 0) tri(id(0, s, t, q), id(1, t, q, s), id(2, q, s, t)); } } }
  piece(parts, kind, name, P, N, new Array(P.length / 3).fill(0), I, o);
}
export function turned(parts, kind, name, line, n, m) { const b = new Board(); b.turned(line, n, { at: m ?? new T.Matrix4() }); parts.push(b.take(kind, name)); }
export function hose(parts, kind, name, points, r, { n = 10, steps = 24, m, ends = true } = {}) {
  const b = new Board(), o = { at: m ?? new T.Matrix4(), steps }; b.hose(points, r, n, o); b.kind = b.kind.map(() => 0);
  if (ends) for (const [p, q] of [[points[0], points[1]], [points.at(-1), points.at(-2)]]) { const d = V(p[0] - q[0], p[1] - q[1], p[2] - q[2]).normalize(); b.turned([[r, 0], [r * 0.8, r * 0.32, 0.4], [0, r * 0.45]], n, { at: o.at.clone().multiply(new T.Matrix4().compose(V(...p), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d), V(1, 1, 1))) }); }
  parts.push(b.take(kind, name));
}
// A domed screw with a cross, on its washer. Looks along +y of `m`.
export function screw(parts, m, r = 0.012, { n = 14, turn = 0.4, washer = true, kind = 'steel' } = {}) {
  if (washer) turned(parts, 'worn', 'washer', [[r * 1.3, -r * 0.2], [r * 1.28, r * 0.15, 1], [r * 0.95, r * 0.2]], n, m);
  turned(parts, kind, 'screw', [[r, r * 0.1], [r * 0.98, r * 0.34, 0.8], [r * 0.62, r * 0.64], [0, r * 0.74]], n, m);
  const P = [], N = [], E = [], I = [], w = r * 0.11, l = r * 0.5, h = r * 0.74; // the cross lies a hair proud
  for (const a of [turn, turn + PI / 2]) { const b = P.length / 3; for (const x of [-l, l]) for (const y of [-w, w]) { P.push(x * cos(a) - y * sin(a), h + r * 0.03, x * sin(a) + y * cos(a)); N.push(0, 1, 0); E.push(0); } I.push(b, b + 1, b + 3, b, b + 3, b + 2); }
  piece(parts, 'dark', 'cross', P, N, E, I, { at: m });
}
// A hexagon bolt on a washer. Looks along +y of `m`.
export function bolt(parts, m, r = 0.014, { kind = 'iron', washer = true, turn = 0.3 } = {}) {
  if (washer) turned(parts, 'steel', 'washer', [[r * 1.35, -r * 0.2], [r * 1.33, r * 0.16, 1], [r * 0.8, r * 0.2]], 16, m);
  const b = new Board(); b.plate(Array.from({ length: 6 }, (_, i) => [r * cos(turn + i * PI / 3), r * sin(turn + i * PI / 3)]), 0, r * 0.75, { bevel: r * 0.13, bareSides: true, at: turnY(m, 0, r * 0.15, 0, -PI / 2) }); parts.push(b.take(kind, 'bolt'));
}
// Looks along +z of `m`; the origin lies on the sheet it is set into. r = outer radius of the rim.
export function headlight(parts, m, r = 0.1, { rim = 'chrome', shell = null, deep = 0.04, n = 32 } = {}) {
  const f = turnY(m, 0, 0, 0, PI / 2), k = r / 0.1, L = (l) => l.map(([a, b, e]) => [a * k, b, e]);
  if (shell) turned(parts, shell, 'lamp pod', L([[0.122, 0.0], [0.1125, 0.0025], [0.1075, 0.01], [0.1065, deep - 0.006], [0.1045, deep, 0.7], [0.1, deep + 0.002, 0.5], [0.09, deep]]), n, f); // rises out of the fender with a fillet
  const t = turnY(f, 0, shell ? deep : 0, 0);
  turned(parts, 'black', 'gasket', L([[0.1, 0], [0.099, 0.0055], [0.092, 0.0055]]), n, t);
  turned(parts, rim, 'lamp rim', L([[0.0955, 0.002], [0.0965, 0.011, 0.4], [0.094, 0.0185, 1], [0.0885, 0.0215, 0.4], [0.082, 0.019], [0.0775, 0.013, 0.6], [0.0765, 0.006]]), n, t);
  turned(parts, 'chrome', 'reflector', L([[0.079, 0.008], [0.055, -0.012], [0.03, -0.026], [0, -0.03]]), n, t);
  turned(parts, 'glass', 'lens', L([[0.0775, 0.009], [0.074, 0.0135], [0.062, 0.0175], [0.0605, 0.0162], [0.043, 0.0205], [0.0415, 0.0192], [0.022, 0.022], [0, 0.0232]]), n, t);
  for (const a of [0.5, 0.5 + PI / 1.5, 0.5 + PI / 0.75]) screw(parts, turnY(t, sin(a) * 0.0885 * k, 0.0205, cos(a) * 0.0885 * k), 0.0052 * k, { n: 10, washer: false, turn: a });
}
export function tailLight(parts, m, r = 0.04, lens = 'red') {
  const f = turnY(m, 0, 0, 0, PI / 2), k = r / 0.04, L = (l) => l.map(([a, b, e]) => [a * k, b * k, e]);
  turned(parts, 'chrome', 'tail light rim', L([[0.04, 0], [0.04, 0.02, 0.6], [0.037, 0.026, 1], [0.033, 0.026, 0.5], [0.0315, 0.018]]), 28, f);
  turned(parts, lens, 'tail light', L([[0.032, 0.018], [0.03, 0.026], [0.0215, 0.032], [0.0205, 0.0305], [0.011, 0.0355], [0, 0.0365]]), 28, f);
}
// Upright frame around `open` with lying bars. frame, open: outlines in x, y. bars: [[y, half width], ...]. `bow`: how far the middle comes forward.
export function grille(parts, { frame, open, z = 0, thick = 0.035, r = 0.01, bars, bar = [0.022, 0.03], tilt = 0.3, bow = 0, kind = 'worn', back = 0.05, ribs = 0, m } = {}) {
  const warp = bow ? (p) => [p[0], p[1], p[2] - bow * (p[0] / 0.2) ** 2] : undefined, xs = open.map((p) => p[0]), ys = open.map((p) => p[1]), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys);
  pressed(parts, kind, 'grille frame', frame, z, z + thick, { r, n: 3, holes: [open], at: m, warp });
  pressed(parts, 'dark', 'grille box', soften([[x0 - 0.008, y0 - 0.008, 0.01], [x1 + 0.008, y0 - 0.008, 0.01], [x1 + 0.008, y1 + 0.008, 0.01], [x0 - 0.008, y1 + 0.008, 0.01]]), z - back, z - back + 0.01, { r: 0.002, at: m, warp });
  for (const [y, half] of bars) pillow(parts, kind, 'grille bar', [half * 2, bar[0], bar[1]], min(...bar) * 0.42, { n: 1, mid: [bow ? 8 : 1, 1, 1], warp, at: turnY(m, 0, y, z + thick * 0.35, tilt) });
  for (let i = 0; i < ribs; i++) pillow(parts, 'iron', 'grille rib', [0.006, y1 - y0 + 0.02, 0.012], 0.002, { n: 1, at: turnY(m, x0 + ((x1 - x0) * (i + 0.5)) / ribs, (y0 + y1) / 2, z - back * 0.55) });
}
