// Everything a part is made with. `make(kit)` gets all of this; a part needs no imports.
//
// HARD SHAPES. Draw on a Board, then lift the drawing off as one part.
//   const b = new Board();
//   b.box(x, y, z, w, h, d, { bevel: .03 })              middle and size, every edge beveled
//   b.block([[x, y, z], ...], { bevel: .03 })            convex solid by its corners
//   b.plate(outline, z0, z1, { bevel: .02 }, [hole])     flat outline [[x, y], ...] (counterclockwise) from z0 to z1, with holes
//   b.turned([[r, y, edge], ...], 32, {})                lathe part round the y axis, listed from bottom to top; edge 1 = worn rim
//   b.hose([[x, y, z], ...], r, 12, {})                  bent rod
//   parts.push(b.take('violet', 'collar'))               kind of material, name
//   Any of them takes { at: at(x, y, z, rx, ry, rz) } to move and turn it.
//   circle(r, n, cx, cy) and cog(...) give outlines.
//   screw(parts, x, y, z, r, rx, ry, rz)                 a finished cross screw, looking up (+y) before turning
//
// SOFT SHAPES. For slime, foam and melted plastic.
//   parts.push(soft('slime', 'drip', (x, y, z) => distance, [[x0, y0, z0], [x1, y1, z1]], cell))
//       distance: below 0 inside, above 0 outside. `cell` = size of one step (.04 fine, .1 coarse). Smooth normals come by themselves.
//       ball(x, y, z, cx, cy, cz, r)   rod(x, y, z, [ax, ay, az], [bx, by, bz], ra, rb)   brick(x, y, z, cx, cy, cz, w, h, d, round)
//       melt(d1, d2, k) flows two shapes together over a width of k.   noise(x, y, z) is smooth, 0..1.
//   parts.push(skin('clear', 'tube', (u, v) => [x, y, z], nu, nv, closedU))     a surface over u, v in 0..1
//   parts.push(own('slime', 'name', bufferGeometry))     your own geometry with position, normal and index
import * as T from 'three';
import { Board as Drawing, at, circle, cog } from '../../bullies-v2/kit/solid.js';
export { T, at, circle, cog };
export class Board extends Drawing {
  take(kind, name = kind) { const { geometry } = super.take('part', kind, name); return { kind, name, geometry }; }
}
export const own = (kind, name, geometry) => ({ kind, name, geometry });
export function screw(parts, x, y, z, r = 0.06, rx = 0, ry = 0, rz = 0) {
  const b = new Board(), m = at(x, y, z, rx, ry, rz), h = r * 0.42;
  b.turned([[0, 0], [r, 0], [r, h * 0.4, 1], [r * 0.8, h * 0.85, 0.5], [r * 0.45, h], [0, h]], 32, { at: m }); parts.push(b.take('steel', 'screw'));
  for (const a of [0, Math.PI / 2]) b.box(0, h + 0.0015, 0, r * 0.84, 0.003, r * 0.2, { bevel: 0.0008, at: m.clone().multiply(new T.Matrix4().makeRotationY(a)) }); parts.push(b.take('dark', 'slot'));
}
const { hypot, min, max, floor, abs } = Math;
export const ball = (x, y, z, cx, cy, cz, r) => hypot(x - cx, y - cy, z - cz) - r;
export function rod(x, y, z, a, b, ra, rb = ra) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1)));
  return hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - ra - (rb - ra) * t;
}
export function brick(x, y, z, cx, cy, cz, w, h, d, round = 0.1) {
  const a = abs(x - cx) - w / 2 + round, b = abs(y - cy) - h / 2 + round, c = abs(z - cz) - d / 2 + round;
  return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - round;
}
export function melt(a, b, k = 0.2) { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }
const hash = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - floor(v); }, S = (t) => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * t;
export function noise(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z), u = S(x - i), v = S(y - j), w = S(z - k), h = (a, b, c) => hash(i + a, j + b, k + c);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
export function skin(kind, name, f, nu = 32, nv = 16, closed = false) {
  const P = [], N = [], I = [], a = new T.Vector3(), b = new T.Vector3(), e = 1e-3, wrap = (u) => (closed ? ((u % 1) + 1) % 1 : max(0, min(1, u))), g = (u, v) => f(wrap(u), max(0, min(1, v)));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = f(closed && i === nu ? 0 : u, v), u0 = g(u - e, v), u1 = g(u + e, v), v0 = g(u, v - e), v1 = g(u, v + e);
    a.set(u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]); b.set(v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]); a.cross(b).normalize(); if (!(a.lengthSq() > 0.5)) a.set(0, 1, 0); P.push(...p); N.push(a.x, a.y, a.z);
    if (i < nu && j < nv) { const q = j * (nu + 1) + i, r = q + nu + 1; I.push(q, q + 1, r + 1, q, r + 1, r); }
  }
  return { kind, name, geometry: buffer(P, N, I) };
}
const buffer = (P, N, I) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
// Surface nets: one point per cell the surface runs through, joined to its neighbours.
export function soft(kind, name, f, [lo, hi], cell = 0.06) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 3), o = lo.map((v) => v - cell), at3 = (i, j, k) => i + n[0] * (j + n[1] * k), D = new Float32Array(n[0] * n[1] * n[2]);
  if (D.length > 4e6) throw new Error(`${name}: ${D.length} cells are too many, use a larger cell or split the shape`);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) D[at3(i, j, k)] = f(o[0] + i * cell, o[1] + j * cell, o[2] + k * cell);
  const id = new Int32Array(D.length).fill(-1), P = [], N = [], I = [], C = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]), E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const d = C.map(([a, b, c]) => D[at3(i + a, j + b, k + c)]); let inside = 0; for (const v of d) if (v < 0) inside++; if (!inside || inside === 8) continue;
    let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) if (d[a] < 0 !== d[b] < 0) { const t = d[a] / (d[a] - d[b]); x += L(C[a][0], C[b][0], t); y += L(C[a][1], C[b][1], t); z += L(C[a][2], C[b][2], t); m++; }
    x = o[0] + (i + x / m) * cell; y = o[1] + (j + y / m) * cell; z = o[2] + (k + z / m) * cell; const e = cell * 0.35, g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = hypot(...g) || 1;
    id[at3(i, j, k)] = P.length / 3; P.push(x, y, z); if (hypot(...g) < 1e-9) g[1] = 1; N.push(g[0] / l, g[1] / l, g[2] / l);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const d = D[at3(i, j, k)] < 0;
    if (d !== D[at3(i + 1, j, k)] < 0) quad(id[at3(i, j - 1, k - 1)], id[at3(i, j, k - 1)], id[at3(i, j, k)], id[at3(i, j - 1, k)], !d);
    if (d !== D[at3(i, j + 1, k)] < 0) quad(id[at3(i - 1, j, k - 1)], id[at3(i - 1, j, k)], id[at3(i, j, k)], id[at3(i, j, k - 1)], !d);
    if (d !== D[at3(i, j, k + 1)] < 0) quad(id[at3(i - 1, j - 1, k)], id[at3(i, j - 1, k)], id[at3(i, j, k)], id[at3(i - 1, j, k)], !d);
  }
  return { kind, name, geometry: buffer(P, N, I) };
}
export const kit = { T, Board, at, circle, cog, own, screw, soft, skin, ball, rod, brick, melt, noise };
