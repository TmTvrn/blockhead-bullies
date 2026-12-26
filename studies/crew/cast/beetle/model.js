// The beetle bully: a sumo wrestler built like an armoured machine. A low, wide red dome on four blue legs; the face on a block that slides
// in and out of the front; a hood on the same axle; and round that axle a yoke with two huge horns on brass hinges, one steel piston each.
// Everything is drawn standing at rest in his own space (soles on y = 0, facing +z, left = +x) and moved into the space of its joint by `add`.
//
// Joints: all > body > head (slides back in), hood (axle), yoke (axle) > hornL/R (hinge pins, axis z), cylL/R, rodL/R (the pistons);
//   body > caseL/R (wing cases, hinge CASE.axis), fanL/R. all > thighFL.., shinFL.., footFL.. (F/B = front/back, solved by acting.js).
//   Props for Helps, hidden otherwise: beam, pal. `arc` is the lightning, a mesh that acting.js redraws.
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { marks } from './marks.js';
const { sin, cos, PI, hypot, max, min, sign, abs } = Math, V = (x, y, z) => new T.Vector3(x, y, z);
export const SIDE = [['L', 1], ['R', -1]], LEGS = [['FL', 1, 1], ['FR', -1, 1], ['BL', 1, -1], ['BR', -1, -1]];
export const BODY = [0, 2.7, -0.6], AXLE = [0, 3.1, 2.2], PIN = [2.72, 4.12, 2.2], FOOT = [3.45, 3.0], LUG = [4.0, 5.08, 2.2], CYL = [3.42, 3.12, 2.2], HEAD = [0, 2.92, 1.7], FAN = [1.27, 3.5, -1.3];
export const HIP = [2.42, 1.62, [0.85, -2.0]], L1 = 1.4, L2 = 1.5, ANKLE = 0.62, STANCE = [3.72, [1.35, -2.35]];
export const CASE = { at: [1.35, 4.6, 0.52], axis: (s) => V(1, -0.55 * s, 0).normalize() }; // + angle opens
const y0 = 2.15, N = 2 / 2.6;
// The dome, as arches across him: z, half width, height of the crown.
const BACK = [[0.5, 3.03, 4.72], [-0.5, 3.14, 4.76], [-1.5, 3.06, 4.6], [-2.4, 2.68, 4.18], [-3.1, 1.95, 3.45], [-3.48, 1.1, 2.72]], FRONT = [[0.58, 3.02, 4.71], [1.1, 2.93, 4.62], [1.62, 2.74, 4.42]];
const arch = ([z, w, top], v) => V(w * sin((v * PI) / 2) ** N, y0 + (top - y0) * max(0, cos((v * PI) / 2)) ** N, z), CUT = [0, 0.2, 0.4, 0.58, 0.78, 1];

// A polygon looking along n: turned the right way round by itself.
function face(b, pts, n, edges, o = {}) {
  const v = pts.map((p, i) => b.put(p, Array.isArray(n) ? n[i] : n, o, edges[i])), m = Array.isArray(n) ? n.reduce((s, x) => s.add(x), V(0, 0, 0)) : n;
  for (let i = 2; i < v.length; i++) { const c = pts[i - 1].clone().sub(pts[0]).cross(pts[i].clone().sub(pts[0])); if (c.lengthSq() < 1e-12) continue; c.dot(m) > 0 ? b.tri(v[0], v[i - 1], v[i]) : b.tri(v[0], v[i], v[i - 1]); }
}
// Curved armour from a grid of points: flat facets with a crisp bevel on every fold, a rim all round, and a real inside. `out(p)` tells which way is outside.
function shell(b, G, thick, out, { bevel = 0.035, band = 0.07, o = {} } = {}) {
  // Folds are shallow and keep their paint; the rim loses it.
  const A = G.length - 1, B = G[0].length - 1, cells = [], W0 = (i, j) => (i === 0 || j === 0 || i === G.length - 1 || j === G[0].length - 1 ? 0.9 : 0.22 + 0.3 * ((i * 7 + j * 3) % 3 === 0)), N0 = G.map((r) => r.map(() => V(0, 0, 0)));
  for (let i = 0; i < A; i++) { cells.push([]); for (let j = 0; j < B; j++) {
    const Q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], P = Q.map(([a, c]) => G[a][c]), n = P[2].clone().sub(P[0]).cross(P[3].clone().sub(P[1])).normalize(), mid = P.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(0.25);
    if (n.dot(out(mid)) < 0) n.negate(); Q.forEach(([a, c]) => N0[a][c].add(n));
    const inset = (w) => P.map((p, k) => { const e = P[(k + 1) % 4].clone().sub(p), f = P[(k + 3) % 4].clone().sub(p); return p.clone().addScaledVector(e, min(0.4, w / max(e.length(), 1e-3))).addScaledVector(f, min(0.4, w / max(f.length(), 1e-3))); });
    const r1 = inset(bevel), r2 = inset(bevel + band); cells[i].push({ n, r1 }); face(b, r2, n, [0, 0, 0, 0], o); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; face(b, [r1[k], r1[m], r2[m], r2[k]], n, [W0(...Q[k]), W0(...Q[m]), 0, 0], o); }
  } }
  N0.forEach((r) => r.forEach((n) => n.normalize()));
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const c = cells[i][j];
    if (i + 1 < A) { const d = cells[i + 1][j]; face(b, [c.r1[1], c.r1[2], d.r1[3], d.r1[0]], [c.n, c.n, d.n, d.n], [W0(i + 1, j), W0(i + 1, j + 1), W0(i + 1, j + 1), W0(i + 1, j)], o); }
    if (j + 1 < B) { const d = cells[i][j + 1]; face(b, [c.r1[3], c.r1[2], d.r1[1], d.r1[0]], [c.n, c.n, d.n, d.n], [W0(i, j + 1), W0(i + 1, j + 1), W0(i + 1, j + 1), W0(i, j + 1)], o); }
    if (i + 1 < A && j + 1 < B) { const l = [c, cells[i + 1][j], cells[i + 1][j + 1], cells[i][j + 1]]; face(b, [l[0].r1[2], l[1].r1[3], l[2].r1[0], l[3].r1[1]], l.map((x) => x.n), [0, 0, 0, 0].map(() => W0(i + 1, j + 1)), o); }
    const back = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, d]) => G[a][d].clone().addScaledVector(N0[a][d], -thick)); face(b, back, c.n.clone().negate(), [0, 0, 0, 0], o);
  }
  // The rim.
  const rim = (a, c, cell, ka, kc) => { const P = [G[a[0]][a[1]], G[c[0]][c[1]]], n = [N0[a[0]][a[1]], N0[c[0]][c[1]]], away = P[0].clone().add(P[1]).multiplyScalar(0.5).sub(cell.r1.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(0.25)); away.addScaledVector(cell.n, -away.dot(cell.n)).normalize();
    const lip = P.map((p, k) => p.clone().addScaledVector(n[k], -bevel)), low = P.map((p, k) => p.clone().addScaledVector(n[k], -thick)); face(b, [cell.r1[ka], cell.r1[kc], lip[1], lip[0]], [cell.n, cell.n, away, away], [1, 1, 1, 1], o); face(b, [lip[0], lip[1], low[1], low[0]], away, [1, 1, 0, 0], o); };
  for (let j = 0; j < B; j++) { rim([0, j], [0, j + 1], cells[0][j], 0, 3); rim([A, j], [A, j + 1], cells[A - 1][j], 1, 2); }
  for (let i = 0; i < A; i++) { rim([i, 0], [i + 1, 0], cells[i][0], 0, 1); rim([i, B], [i + 1, B], cells[i][B - 1], 3, 2); }
}
// A cast horn along a line in x/y. `size(t)` = [half width, half thickness]; six faces with cut edges, a ridge along both sides.
function sweep(b, line, t0, t1, n, size, z, s, { cap = true, ch = 0.045 } = {}) {
  const S = Array.from({ length: n + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / n, p = line.getPoint(t), d = line.getTangent(t), u = V(d.y * s, -d.x * s, 0), [a, c] = size(t); return { p, u, d, q: [[a, 0.6 * c], [0.05 * a, c], [-a, 0.42 * c], [-a, -0.42 * c], [0.05 * a, -c], [a, -0.6 * c]] }; });
  const spot = ({ p, u }, [x, w]) => p.clone().addScaledVector(u, x).setZ(z + w), E = [1, 0, 0, 1], strip = (st, k) => { const A = st.q[k], B = st.q[(k + 1) % 6], l = hypot(B[0] - A[0], B[1] - A[1]), e = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], f = min(ch, l * 0.25), g = min(ch * 2.6, l * 0.42), nn = st.u.clone().multiplyScalar(e[1]).setZ(-e[0]); if (nn.dot(V(st.u.x * (A[0] + B[0]), st.u.y * (A[0] + B[0]), A[1] + B[1])) < 0) nn.negate(); return { n: nn, p: [f, g, l - g, l - f].map((w) => spot(st, [A[0] + e[0] * w, A[1] + e[1] * w])) }; };
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const a = strip(S[i], k), c = strip(S[i + 1], k), a2 = strip(S[i], (k + 1) % 6), c2 = strip(S[i + 1], (k + 1) % 6);
    for (let m = 0; m < 3; m++) face(b, [a.p[m], a.p[m + 1], c.p[m + 1], c.p[m]], [a.n, a.n, c.n, c.n], [E[m], E[m + 1], E[m + 1], E[m]].map((x, j) => x * (((m === 0 && (j === 0 || j === 3) ? k : k + 1) % 6) % 3 === 1 ? 0.4 : 0.85)));
    face(b, [a.p[3], a2.p[0], c2.p[0], c.p[3]], [a.n, a2.n, c2.n, c.n], [1, 1, 1, 1].map((x) => x * ((k + 1) % 3 === 1 ? 0.4 : 0.85))); }
  if (cap) for (const [st, w] of [[S[0], -1], [S[n], 1]]) face(b, st.q.map((q) => spot(st, q)), st.d.clone().multiplyScalar(w), [1, 1, 1, 1, 1, 1]);
}
export const HORN = (s) => new T.CatmullRomCurve3([[2.72, 4.0], [3.0, 4.72], [3.42, 5.6], [3.5, 6.5], [3.05, 7.4], [2.25, 8.05], [1.42, 8.38], [0.78, 8.4]].map(([x, y]) => V(x * s, y, 2.2)));
const girth = (t) => { const k = T.MathUtils.lerp, f = [[0, 0.42, 0.4], [0.18, 0.56, 0.46], [0.42, 0.66, 0.48], [0.62, 0.55, 0.43], [0.8, 0.4, 0.34], [0.93, 0.2, 0.2], [1, 0.035, 0.035]]; let i = 0; while (i < f.length - 2 && t > f[i + 1][0]) i++; const u = (t - f[i][0]) / (f[i + 1][0] - f[i][0]); return [k(f[i][1], f[i + 1][1], u), k(f[i][2], f[i + 1][2], u)]; };
const TEETH = [[0.33, 0.95, 0.25], [0.53, 1.12, 0.05], [0.72, 0.8, -0.1]]; // where along the horn, how long, how much it leans towards the tip

export function makeModel() {
  const W = { all: [0, 0, 0], body: BODY, head: HEAD, hood: AXLE, yoke: AXLE, beam: [0, 0, 0], pal: [0, 0, 0] }, nodes = [], parts = [], b = new Board();
  const node = (name, parent, shade = name) => { const w = W[name], p = W[parent] ?? [0, 0, 0]; nodes.push({ name, parent, at: w.map((v, i) => v - p[i]), shade }); };
  const shift = (name, g) => g.translate(...W[name].map((v) => -v)), local = (name, p) => p.map((v, i) => v - W[name][i]);
  const add = (name, kind, label, o = {}) => { const p = b.take(name, kind, label, o); shift(name, p.geometry); parts.push(p); return p; };
  const own = (name, mesh, label) => { shift(name, mesh.geometry); mesh.name = label; parts.push({ node: name, mesh, name: label }); return mesh; };
  const put = (make, name, o) => parts.push(...make(name, { ...o, ...(o.at ? { at: local(name, o.at) } : { from: local(name, o.from), to: local(name, o.to) }) }));
  const flat = at(0, 0, 0, -PI / 2, 0, 0), side = (x) => at(x, 0, 0, 0, PI / 2, 0), hubAt = (x, y, z, s) => at(x, y, z, 0, 0, -s * PI / 2); // side(x): drawing y stays up, drawing x runs to -z
  node('all', undefined); node('body', 'all'); node('head', 'body'); node('hood', 'body'); node('yoke', 'body');
  for (const [n, s] of SIDE) { W['horn' + n] = [PIN[0] * s, PIN[1], PIN[2]]; W['cyl' + n] = [CYL[0] * s, CYL[1], CYL[2]]; W['rod' + n] = [LUG[0] * s, LUG[1], LUG[2]]; W['case' + n] = [CASE.at[0] * s, CASE.at[1], CASE.at[2]]; W['fan' + n] = [FAN[0] * s, FAN[1], FAN[2]]; for (const [k, p] of [['horn', 'yoke'], ['cyl', 'yoke'], ['rod', 'yoke'], ['case', 'body'], ['fan', 'body']]) node(k + n, p, k === 'fan' ? 'body' : undefined); }
  for (const [n, s, f] of LEGS) { const z = HIP[2][f > 0 ? 0 : 1]; W['thigh' + n] = [HIP[0] * s, HIP[1], z]; W['shin' + n] = [HIP[0] * s, HIP[1] + L1, z]; W['foot' + n] = [STANCE[0] * s, 0, STANCE[1][f > 0 ? 0 : 1]]; for (const k of ['thigh', 'shin', 'foot']) node(k + n, 'all'); }
  node('beam', 'all'); node('pal', 'all');

  // ---- the body: a red belly, the wrestler's belt round it, the front arch, a bulkhead with a gate for the head
  const plan = (rows, g) => [...rows.map(([z, w]) => [w + g, z]), ...[...rows].reverse().map(([z, w]) => [-w - g, z])], ring = (y, rows, g) => plan(rows, g).map(([x, z]) => [x, y, z]);
  const low = [[0.55, 2.55], [-0.6, 2.72], [-2.2, 2.35], [-3.1, 1.5]], keel = [[0.4, 1.75], [-0.6, 1.95], [-1.9, 1.7], [-2.6, 0.95]];
  b.block([...ring(1.9, low, 0), ...ring(1.0, keel, 0)], { bevel: 0.05, band: 0.09 });
  for (const s of [1, -1]) b.block([[1.5, 1.05, 0.35], [2.0, 1.05, 0.35], [2.62, 1.9, 0.35], [1.5, 1.9, 0.35], [1.5, 1.2, 1.5], [1.9, 1.2, 1.5], [2.45, 1.9, 1.5], [1.5, 1.9, 1.5]].map(([x, y, z]) => [x * s, y, z]), { bevel: 0.05, band: 0.09 });
  add('body', 'red', 'belly');
  const waist = [...FRONT].reverse().concat(BACK.slice(1)).map(([z, w]) => [z, w]), line = (g) => plan(waist, g).map(([x, z]) => [x, -z]);
  // The belt is open in front, where the head goes in and out.
  for (const s of [1, -1]) { const o = waist.map(([z, w]) => [s * (w + 0.09), -z]), i = [...waist].reverse().map(([z, w]) => [s * max(0.02, w - 0.55), -z]); b.plate([[s * 1.52, -1.62], ...o.map(([x, z], k) => (k ? [x, z] : [x, z])), [s * 0.0, 3.58], [s * 0.0, 3.0], ...i.slice(1), ], 1.78, 2.13, { at: flat, bevel: 0.05, band: 0.08 }); }
  add('body', 'blue', 'belt');
  const across = [...CUT.slice(1).reverse().map((v) => [-1, v]), ...CUT.map((v) => [1, v])], up = (p) => V(p.x, p.y - 1.6, 0);
  shell(b, FRONT.map((r) => across.map(([s, v]) => { const p = arch(r, v); return p.setX(p.x * s); })), 0.22, up); add('body', 'red', 'front arch');
  { const A = FRONT[2], g = (v) => arch([A[0], A[1] - 0.2, A[2] - 0.2], v), o = [...CUT.slice(1).reverse().map((v) => [-g(v).x, g(v).y]), ...CUT.map((v) => [g(v).x, g(v).y])]; b.plate([[-2.3, 1.55], ...o, [2.3, 1.55], [1.47, 1.55], [1.47, 4.27], [-1.47, 4.27], [-1.47, 1.55]], 1.38, 1.58, { bevel: 0.03, band: 0.05 }); add('body', 'black', 'bulkhead'); }
  // Under the wing cases: a black deck, a spine, two brass fans in rings that could not lift a hat.
  const deck = [[0.45, 2.55], [-0.5, 2.62], [-1.5, 2.52], [-2.4, 2.1], [-3.0, 1.4]]; b.block([...ring(2.1, deck, 0.1), ...ring(3.0, deck, -0.15)], { bevel: 0.04 }); b.block([[-0.14, 3, 0.4], [0.14, 3, 0.4], [-0.14, 4.42, 0.4], [0.14, 4.42, 0.4], [-0.14, 3, -2.8], [0.14, 3, -2.8], [-0.14, 3.95, -2.2], [0.14, 3.95, -2.2], [-0.14, 4.35, -1.2], [0.14, 4.35, -1.2]], { bevel: 0.03 }); add('body', 'black', 'deck');
  for (const [n, s] of SIDE) {
    const F = 'fan' + n, x = FAN[0] * s, y = FAN[1], z = FAN[2], M = at(x, y, z), R = 1.0;
    b.turned([[R + 0.08, -0.5], [R + 0.08, 0.1, 1], [R + 0.03, 0.14, 1], [R - 0.01, 0.1, 1], [R - 0.01, -0.5]], 18, { at: M }); b.turned([[0.2, -0.5], [0.2, -0.16, 1], [0.12, -0.12, 1], [0, -0.12]], 14, { at: M }); add('body', 'brass', 'fan ring', { axis: [[x, y, z], [0, 1, 0]] });
    b.turned([[0.16, -0.1], [0.24, -0.06, 1], [0.24, 0.12, 1], [0.15, 0.22, 1], [0, 0.25]], 16, { at: M });
    for (let i = 0; i < 4; i++) b.block([[-0.1, 0.05], [0.1, -0.05], [-0.13, 0.1], [0.13, -0.1]].map(([u, w], k) => [u, 0, w, k]).flatMap(([u, , w, k]) => { const r = k < 2 ? 0.18 : R - 0.09, tw = k < 2 ? 0.75 : 1.9; return [[u * tw, w * 1.15 - 0.022, r], [u * tw, w * 1.15 + 0.022, r]]; }), { at: M.clone().multiply(at(0, 0.03, 0, 0, (i * 2 * PI) / 4, 0)), bevel: 0.012, band: 0.03 });
    add(F, 'brass', 'fan', { axis: [[x, y, z], [0, 1, 0]] });
    // ---- a wing case
    const C = 'case' + n; shell(b, BACK.map((r) => CUT.map((v) => { const p = arch(r, v); return p.setX(max(0.035, p.x) * s); })), 0.16, (p) => V(p.x, p.y - 1.8, p.z * 0.5 + 0.3), { bevel: 0.04, band: 0.08 }); add(C, 'red', 'wing case');
    // Its hinge: two brass knuckles on the arch, one long one on the case, along the front edge.
    const c = V(...W[C]), ax = CASE.axis(s), Q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), ax), tube = (d, w, r = 0.13) => { const m = new T.Matrix4().compose(c.clone().addScaledVector(ax, d), Q, V(1, 1, 1)); b.turned([[0.06, -w], [r - 0.02, -w, 1], [r, -w + 0.02, 1], [r, w - 0.02, 1], [r - 0.02, w, 1], [0.06, w]], 10, { at: m }); };
    tube(0, 0.24); b.block([[-0.2, -0.02], [0.2, -0.02], [-0.2, -0.32], [0.2, -0.32]].flatMap(([d, z]) => { const p = c.clone().addScaledVector(ax, d), u = V(-ax.y, ax.x, 0).multiplyScalar(sign(ax.x)); return [p.clone().addScaledVector(u, 0.05).setZ(c.z + z), p.clone().addScaledVector(u, -0.16).setZ(c.z + z)]; }), { bevel: 0.02 }); add(C, 'black', 'hinge leaf');
    for (const d of [-0.4, 0.4]) { tube(d, 0.14); b.block([[-0.12, 0.02], [0.12, 0.02], [-0.12, 0.34], [0.12, 0.34]].flatMap(([e, z]) => { const p = c.clone().addScaledVector(ax, d + e), u = V(-ax.y, ax.x, 0).multiplyScalar(sign(ax.x)); return [p.clone().addScaledVector(u, 0.05).setZ(c.z + z), p.clone().addScaledVector(u, -0.18).setZ(c.z + z)]; }), { bevel: 0.02 }); } add('body', 'brass', 'hinge');
    for (const [v, k] of [[0.68, 1.0], [0.68, 3.0]]) { const i = Math.floor(k), p = arch(BACK[i], v).lerp(arch(BACK[i + 1], v), 0.5), e = arch(BACK[i + 1], v).sub(arch(BACK[i], v)), g = arch(BACK[i], v + 0.05).sub(arch(BACK[i], v - 0.05)), o = e.cross(g).normalize(); if (o.x < 0) o.negate(); put(rivet, C, { at: [p.x * s, p.y, p.z], out: [o.x * s, o.y, o.z], r: 0.1, n: 9, gap: false }); }
    // ---- the trunnion that carries hood and yoke
    b.plate([[-1.4, 2.6], [-2.2, 2.6], ...Array.from({ length: 6 }, (_, i) => { const q = -PI / 2 - (i / 5) * PI; return [-2.2 + cos(q) * 0.5, 3.1 + sin(q) * 0.5]; }), [-1.4, 3.6]], -0.12, 0.12, { at: side(1.76 * s), bevel: 0.035 }); add('body', 'black', 'trunnion');
    // Hip: a black socket in the belly with a steel ball.
    for (const f of [0, 1]) { const z = HIP[2][f]; b.block([[2.0, 1.12], [2.35, 1.2], [2.6, 1.86], [1.9, 1.86]].flatMap(([X, Y]) => [[X * s, Y, z - 0.52], [X * s, Y, z + 0.52]]), { bevel: 0.05 }); }
    add('body', 'black', 'hip block');
  }
  b.block([[-0.95, 2.18], [0.95, 2.18], [-0.75, 2.72], [0.75, 2.72]].flatMap(([x, y]) => [[x, y, -2.9], [x * 0.9, y, -3.52]]), { bevel: 0.04 }); add('body', 'black', 'tail block');
  { const M = at(0, 2.45, -3.5, -PI / 2, 0, 0); b.turned([[0.36, -0.1], [0.36, 0.08, 1], [0.31, 0.13, 1], [0.22, 0.13, 1], [0.2, 0.02]], 20, { at: M }); add('body', 'brass', 'vent', { axis: [[0, 2.45, -3.5], [0, 0, 1]] }); b.turned([[0.21, 0.03], [0, 0.03]], 16, { at: M }); add('body', 'dark', 'vent hole'); }
  for (const s of [1, -1]) { for (const z of [-0.4, -2.55]) { const w = z > -1 ? 3.21 : 2.66, a = z > -1 ? 0 : 0.42; put(rivet, 'body', { at: [w * s, 1.955, z], out: [cos(a) * s, 0, -sin(a)], r: 0.12, n: 9, gap: false, kind: 'brass' }); } }
  // What glows inside when he comes apart.
  const glow = new T.Mesh(new T.CylinderGeometry(1.9, 2.1, 0.12, 24), new T.MeshBasicMaterial({ color: 0 })); glow.geometry.scale(1.05, 1, 1.0).translate(0, 3.02, -1.25); glow.castShadow = glow.receiveShadow = false; own('body', glow, 'glow');

  // ---- the head: a square block with the plate, sliding on a black neck
  const oct = (x, y, c, m = HEAD[1]) => [[-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c]].map(([a, d]) => [a, d + m]);
  b.plate(oct(1.33, 1.33, 0.34), 1.78, 3.26, { bevel: 0.06, band: 0.1 }); b.block([[-0.72, 1.29], [0.72, 1.29], [-0.95, 1.67], [0.95, 1.67]].flatMap(([x, y]) => [[x, y + 0.06, 2.05], [x, y, 3.1]]), { bevel: 0.045 }); add('head', 'red', 'head');
  b.plate(oct(1.16, 1.16, 0.3), 0.75, 1.82, { bevel: 0.03 }); for (const z of [1.4]) b.plate(oct(1.24, 1.24, 0.32), z - 0.07, z + 0.07, { bevel: 0.03 }); b.box(0, 1.46, 3.1, 1.0, 0.16, 0.1, { bevel: 0.03 }); add('head', 'black', 'neck');
  const Z = 3.46, f = 1.25; b.plate(oct(f, f, 0.32), 3.24, Z, { bevel: 0.065, band: 0.1 }); add('head', 'yellow', 'face plate');
  [[-0.97, 0.97], [0.97, 0.97], [-0.97, -0.92], [0.97, -0.92]].forEach(([x, y], i) => put(screw, 'head', { at: [x, y + HEAD[1], Z], r: 0.1, spin: 0.5 + i * 1.3 }));
  const f0 = local('head', [0, HEAD[1] + 0.04, Z]), look = makeFace('walker', { node: 'head', size: 2.38, x: f0[0], y: f0[1], z: f0[2] }); parts.push(...look.parts);
  for (const s of [1, -1]) for (const y of [2.27, 3.57]) put(rivet, 'head', { at: [1.33 * s, y, 3.02], out: [s, 0, 0], r: 0.07, n: 10, gap: false });

  // ---- the hood: a visor of flat plates round the axle, a steel lip, and the knot of hair every wrestler wears
  const HR = 1.93, round = (q, r, x) => V(x, AXLE[1] + cos(q) * r, AXLE[2] + sin(q) * r), Q0 = -0.42, Q1 = 0.72, qs = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => Q0 + (Q1 - Q0) * k);
  shell(b, qs.map((q) => [[-1.6, 0.2], [-1.12, 0], [1.12, 0], [1.6, 0.2]].map(([x, d]) => round(q, HR - d, x))), 0.15, (p) => V(p.x * 0.4, p.y - AXLE[1], p.z - AXLE[2]), { bevel: 0.04, band: 0.08 });
  for (const s of [1, -1]) { const p = (q, r) => [-(AXLE[2] + sin(q) * r), AXLE[1] + cos(q) * r]; b.plate([...[-0.36, -0.1, 0.15, 0.4, 0.66].map((q) => p(q, 1.62)), p(1.5, 0.42), p(2.3, 0.4), p(3.1, 0.4), p(3.9, 0.4), p(4.8, 0.42)], -0.07, 0.07, { at: side(1.505 * s), bevel: 0.03 }); }
  add('hood', 'red', 'hood');
  b.block([[-1.5, 1.84], [1.5, 1.84], [-1.5, 1.62], [1.5, 1.62]].flatMap(([x, r]) => [round(Q1 - 0.01, r - (r > 1.7 ? 0 : 0), x), round(Q1 + 0.055, r, x)]), { bevel: 0.025 }); add('hood', 'steel', 'lip');
  { const M = new T.Matrix4().makeTranslation(0, AXLE[1] + HR, AXLE[2] - 0.3).multiply(at(0, 0, 0, -0.1, 0, 0)); b.block([[-0.3, -0.05, -0.34], [0.3, -0.05, -0.34], [-0.3, -0.05, 0.3], [0.3, -0.05, 0.3], [-0.24, 0.1, -0.28], [0.24, 0.1, -0.28], [-0.24, 0.1, 0.24], [0.24, 0.1, 0.24]], { at: M, bevel: 0.03 }); b.block([[-0.13, 0.08, -0.3], [0.13, 0.08, -0.3], [-0.13, 0.2, -0.34], [0.13, 0.2, -0.34], [-0.13, 0.32, -0.1], [0.13, 0.32, -0.1], [-0.15, 0.08, 0.1], [0.15, 0.08, 0.1], [-0.2, 0.3, 0.42], [0.2, 0.3, 0.42], [-0.2, 0.16, 0.46], [0.2, 0.16, 0.46]], { at: M, bevel: 0.03 }); add('hood', 'black', 'topknot'); b.turned([[0.15, -0.07], [0.2, -0.06, 1], [0.2, 0.06, 1], [0.15, 0.07]], 14, { at: M.clone().multiply(at(0, 0.2, 0.08, PI / 2 - 0.1, 0, 0)) }); add('hood', 'brass', 'knot ring', { axis: [[0, AXLE[1] + HR + 0.2, AXLE[2] - 0.2], [0, 0, 1]] }); }

  // ---- the yoke: on each side a big hub on the axle, cheeks for the horn, an arm for the piston, an electrode
  const [ax, ay, az] = AXLE, stripT = []; void ax;
  for (const [n, s] of SIDE) {
    const O = hubAt(0, ay, az, s); b.turned([[0.3, 1.86], [0.62, 1.9, 1], [0.66, 1.94, 1], [0.66, 2.32, 1], [0.6, 2.38, 1], [0.42, 2.4], [0.4, 2.62, 1], [0.34, 2.68, 1], [0, 2.7]], 17, { at: O }); add('yoke', 'brass', 'hub', { axis: [[0, ay, az], [1, 0, 0]] });
    // Two cheeks stand on the hub, one before and one behind the root of the horn.
    for (const z of [az - 0.62, az + 0.62]) b.plate([[2.0, 3.35], [3.1, 3.35], [3.16, 4.1], ...Array.from({ length: 6 }, (_, i) => { const q = (i / 5) * PI; return [PIN[0] + cos(q) * 0.44, PIN[1] + sin(q) * 0.44]; }), [2.28, 4.0], [2.0, 3.75]].map(([x, y]) => [x * s, y]), z - 0.11, z + 0.11, { bevel: 0.035, band: 0.06 });
    b.block([[1.98, 2.62], [3.0, 2.62], [3.16, 3.42], [1.98, 3.42]].flatMap(([x, y]) => [[x * s, y, az - 0.5], [x * s, y, az + 0.5]]), { bevel: 0.05, band: 0.08 });
    for (const z of [-0.27, 0.27]) b.plate([[2.9, 2.75], [3.35, 2.8], ...Array.from({ length: 5 }, (_, i) => { const q = -PI / 2 + (i / 4) * PI; return [CYL[0] + cos(q) * 0.25, CYL[1] + sin(q) * 0.25]; }), [2.9, 3.4]].map(([x, y]) => [x * s, y]), az + z - 0.06, az + z + 0.06, { bevel: 0.02 });
    add('yoke', 'red', 'yoke');
    put(pin, 'yoke', { from: [PIN[0] * s, PIN[1], az - 0.73], to: [PIN[0] * s, PIN[1], az + 0.73], r: 0.17, caps: 0.27, kind: 'brass', n: 12 }); put(pin, 'yoke', { from: [CYL[0] * s, CYL[1], az - 0.33], to: [CYL[0] * s, CYL[1], az + 0.33], r: 0.08, caps: 0.13, n: 7 });
    { const x = 1.98 * s, z = az + 0.8, M = at(x, 3.8, z); b.box(2.05 * s, 3.62, az + 0.66, 0.5, 0.34, 0.5, { bevel: 0.035 }); b.turned([[0.2, -0.08], [0.2, 0.06, 1], [0.13, 0.12], [0.18, 0.18, 1], [0.18, 0.28, 1], [0.08, 0.38]], 10, { at: M }); add('yoke', 'black', 'insulator'); b.turned([[0.075, 0.3], [0.075, 0.62], ...Array.from({ length: 7 }, (_, i) => { const q = -1.25 + (i / 6) * (PI / 2 + 1.25); return [cos(q) * 0.25, 0.8 + sin(q) * 0.25]; })], 14, { at: M }); add('yoke', 'steel', 'electrode', { axis: [[x, 4.6, z], [0, 1, 0]] }); W['ball' + n] = [x, 4.62, z]; }

    // ---- a horn
    const H = 'horn' + n, L = HORN(s), z = PIN[2]; sweep(b, L, 0.05, 0.86, 11, girth, z, s); 
    b.plate(circle(0.4, 14, PIN[0] * s, PIN[1]), z - 0.46, z + 0.46, { bevel: 0.04 });
    // A lug outside for the piston.
    b.plate([[3.35, 4.78], [3.95, 4.88], ...Array.from({ length: 5 }, (_, i) => { const q = -PI / 2 + (i / 4) * PI; return [LUG[0] + cos(q) * 0.22, LUG[1] + sin(q) * 0.22]; }), [3.5, 5.5]].map(([x, y]) => [x * s, y]), z - 0.12, z + 0.12, { bevel: 0.03 });
    const touch = [];
    TEETH.forEach(([t, l, lean], i) => { const p = L.getPoint(t), d = L.getTangent(t), u = V(-d.y * s, d.x * s, 0), [a, c] = girth(t), r = 0.42 - i * 0.05, root = p.clone().addScaledVector(u, a * 0.6), tip = p.clone().addScaledVector(u, a + l).addScaledVector(d, lean), q = (k, e, w) => root.clone().addScaledVector(u, k).addScaledVector(d, e).setZ(z + w);
      b.block([q(0, -r, -c * 0.62), q(0, r, -c * 0.62), q(0, r, c * 0.62), q(0, -r, c * 0.62), q(a * 0.62, -r * 0.86, -c * 0.5), q(a * 0.62, r * 0.86, -c * 0.5), q(a * 0.62, r * 0.86, c * 0.5), q(a * 0.62, -r * 0.86, c * 0.5)], { bevel: 0.03 }); add(H, 'red', 'socket');
      b.block([q(a * 0.5, -r * 0.68, -c * 0.38), q(a * 0.5, r * 0.68, -c * 0.38), q(a * 0.5, r * 0.68, c * 0.38), q(a * 0.5, -r * 0.68, c * 0.38), q(l * 0.62, -r * 0.3 + lean * 0.6, 0.2 * c), q(l * 0.62, -r * 0.3 + lean * 0.6, -0.2 * c), q(l * 0.62, r * 0.36 + lean * 0.6, 0.2 * c), q(l * 0.62, r * 0.36 + lean * 0.6, -0.2 * c), ...[[-0.03, 0.03], [0.03, 0.03], [0.03, -0.03], [-0.03, -0.03]].map(([e, w]) => tip.clone().addScaledVector(d, e).setZ(z + w))], { bevel: 0.02 }); add(H, 'steel', 'tooth'); touch.push(local(H, tip.toArray())); });
    sweep(b, L, 0.845, 1, 6, (t) => girth(t).map((v) => v * 0.86), z, s, { ch: 0.025 }); add(H, 'steel', 'tip'); touch.push(local(H, L.getPoint(1).toArray()));
    { const p = L.getPoint(0.855), d = L.getTangent(0.855), [a, c] = girth(0.855); const u = V(d.y * s, -d.x * s, 0), q = (e, x, w) => p.clone().addScaledVector(d, e).addScaledVector(u, x).setZ(z + w); b.block([-0.07, 0.07].flatMap((e) => [[a, 0.6 * c], [0.05 * a, c], [-a, 0.42 * c], [-a, -0.42 * c], [0.05 * a, -c], [a, -0.6 * c]].map(([x, w]) => q(e, x * 1.16, w * 1.16))), { bevel: 0.025 }); add(H, 'brass', 'ferrule'); }
    put(pin, H, { from: [LUG[0] * s, LUG[1], z - 0.3], to: [LUG[0] * s, LUG[1], z + 0.3], r: 0.08, caps: 0.13, n: 7 });
    W['touch' + n] = touch;

    // ---- the piston: drawn upright over its foot, the rod upright under its eye
    const [cx, cy, cz] = W['cyl' + n], [lx, ly, lz] = W['rod' + n];
    b.turned([[0.12, 0.12], [0.2, 0.16, 1], [0.2, 0.96, 1], [0.24, 0.98, 1], [0.24, 1.08, 1], [0.2, 1.11, 1], [0.1, 1.11]], 13, { at: at(cx, cy, cz) }); b.turned([[0.1, -0.16], [0.17, -0.16, 1], [0.17, 0.16, 1], [0.1, 0.16]], 10, { at: at(cx, cy, cz, PI / 2, 0, 0) }); add('cyl' + n, 'brass', 'cylinder', { axis: [[cx, cy, cz], [0, 1, 0]] });
    b.turned([[0, -1.16], [0.095, -1.16, 1], [0.095, -0.1]], 10, { at: at(lx, ly, lz) }); for (const w of [-0.2, 0.2]) b.turned([[0.07, w - 0.05], [0.17, w - 0.05, 1], [0.17, w + 0.05, 1], [0.07, w + 0.05]], 9, { at: at(lx, ly, lz, PI / 2, 0, 0) }); b.box(lx, ly - 0.23, lz, 0.2, 0.14, 0.5, { bevel: 0.025 }); add('rod' + n, 'steel', 'rod', { axis: [[lx, ly, lz], [0, 1, 0]] });
  }

  // ---- legs. Bones stand along y, z is the way he looks, x is outside.
  for (const [n, s, front] of LEGS) {
    const th = 'thigh' + n, sh = 'shin' + n, fo = 'foot' + n, [hx, hy, hz] = W[th], [, ky] = W[sh], [fx, , fz] = W[fo];
    const slab = (x, z, y, w, d, w1, d1, y1, o) => b.block([[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([i, j]) => [[x + (i * w) / 2, y, z + (j * d) / 2], [x + (i * w1) / 2, y1, z + (j * d1) / 2]]), { bevel: 0.05, band: 0.08, ...o });
    slab(hx, hz, 0.22 + hy, 0.62, 0.78, 0.8, 0.94, 0.72 + hy); slab(hx, hz, 0.74 + hy, 0.88, 1.0, 0.76, 0.9, 1.16 + hy); add(th, 'blue', 'thigh');
    b.turned([[0, -0.36], [0.2, -0.3], [0.34, -0.12], [0.36, 0.05], [0.3, 0.22], [0.25, 0.3]], 10, { at: at(hx, hy, hz) }); b.box(hx, hy + 1.28, hz, 0.5, 0.5, 0.42, { bevel: 0.05 }); add(th, 'black', 'hip ball');
    // The knee: a round cap of blue iron over a brass pin.
    b.plate(circle(0.42, 8, hx, ky, PI / 8), hz + 0.22, hz + 0.47, { bevel: 0.05 }); b.plate(circle(0.42, 8, hx, ky, PI / 8), hz - 0.47, hz - 0.22, { bevel: 0.05 });
    slab(hx, hz, ky + 0.2, 0.74, 0.98, 0.86, 1.06, ky + 0.66); slab(hx, hz, ky + 0.68, 0.94, 1.12, 0.7, 0.84, ky + 1.16); add(sh, 'blue', 'shin');
    b.turned([[0.27, 1.12], [0.27, 1.28], [0.2, 1.32], [0.17, 1.4]], 9, { at: at(hx, ky, hz) }); add(sh, 'black', 'ankle boot');
    put(pin, sh, { from: [hx, ky, hz - 0.47], to: [hx, ky, hz + 0.47], r: 0.12, caps: 0.22, kind: 'brass', n: 8 });
    const pad = (r, y) => circle(r, 8, 0, 0, PI / 8).map(([x, z]) => [fx + x, y, fz + z * 1.06]);
    b.turned([[0, 0], [0.64, 0], [0.7, 0.04, 1], [0.7, 0.13, 1], [0.6, 0.17]], 8, { at: at(fx, 0, fz, 0, PI / 8, 0) }); b.block([...pad(0.6, 0.13), ...pad(0.4, 0.5)], { bevel: 0.04, band: 0.08 }); add(fo, 'brass', 'shoe', { axis: [[fx, 0, fz], [0, 1, 0]] });
    b.turned([[0.27, 0.46], [0.3, 0.5, 1], [0.3, 0.56, 1], [0.24, 0.6], [0.16, 0.72], [0, 0.76]], 11, { at: at(fx, 0, fz) }); add(fo, 'steel', 'ankle', { axis: [[fx, 0, fz], [0, 1, 0]] });
  }

  // ---- props of Helps: a beam and a small friend, and the lightning
  const wood = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.4 }), tint = (g, f) => { const P = g.attributes.position, c = new Float32Array(P.count * 3), k = new T.Color(); for (let i = 0; i < P.count; i++) { f(k, P.getX(i), P.getY(i), P.getZ(i), g.attributes.normal, i); k.toArray(c, i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); for (const a of ['edge', 'axisdir']) g.deleteAttribute(a); return g; };
  b.plate([[-0.42, -0.16], [0.42, -0.16], [0.42, 0.16], [-0.42, 0.16]].map(([x, y]) => [x, y]), -4.3, 4.3, { at: at(0, 0, 0, 0, PI / 2, 0), bevel: 0.05 }); for (const x of [-2.9, 2.9]) b.box(x, 0, 0, 0.36, 0.42, 0.94, { bevel: 0.04 });
  const beam = own('beam', new T.Mesh(tint(b.take('beam', 'red').geometry, (k, x, y, z, n, i) => (abs(abs(x) - 2.9) < 0.19 && (abs(y) > 0.17 || abs(z) > 0.43) ? k.set('#1a3a86') : k.set(abs(n.getX(i)) > 0.7 ? '#e0b06a' : '#b87333').multiplyScalar(0.92 + 0.16 * sin(z * 19 + sin(x * 1.3) * 2)))), wood), 'beam');
  b.box(0, 0.62, 0, 0.9, 0.86, 0.8, { bevel: 0.07 }); for (const s of [1, -1]) { b.box(0.24 * s, 0.11, 0.06, 0.32, 0.2, 0.46, { bevel: 0.04 }); } for (const [x, y, w, h] of [[0.2, 0.74, 0.065, 0.1], [-0.2, 0.74, 0.065, 0.1], [0, 0.47, 0.18, 0.04]]) face(b, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => V(x + i * w, y + j * h, 0.404)), V(0, 0, 1), [0, 0, 0, 0]); b.box(0, 1.12, 0, 0.3, 0.16, 0.3, { bevel: 0.03 });
  const pal = own('pal', new T.Mesh(tint(b.take('pal', 'red').geometry, (k, x, y, z) => k.set(y < 0.215 ? '#1a3a86' : y > 1.055 ? '#b3110f' : z > 0.402 ? '#0b0a0c' : '#f0b11a')), wood), 'pal');
  for (const m of [beam, pal]) m.castShadow = m.receiveShadow = true;
  const bolts = 2400, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(bolts * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(bolts * 4), 4)); g.setDrawRange(0, 0);
  const arc = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false })); arc.frustumCulled = false; arc.renderOrder = 8; arc.name = 'arc'; parts.push({ node: 'all', mesh: arc, name: 'arc' });
  return { nodes, parts, face: look, arc, glow, touch: { L: [local('yoke', W.ballL), ...W.touchL], R: [local('yoke', W.ballR), ...W.touchR] },
    mounts: SIDE.map(([, s]) => ({ node: 'yoke', at: local('yoke', [PIN[0] * s, PIN[1], PIN[2] + 0.6]), r: 0.6 })), core: { node: 'head', at: local('head', [0, HEAD[1], Z]), r: 1.25 },
    marks: marks(nodes, parts, { local, dome: (z, v, s) => { let i = 0; while (i < BACK.length - 2 && z < BACK[i + 1][0]) i++; const p = arch(BACK[i], v).lerp(arch(BACK[i + 1], v), (z - BACK[i][0]) / (BACK[i + 1][0] - BACK[i][0])); return [p.x * s, p.y, p.z]; }, horn: (t, u, s) => { const L = HORN(s), p = L.getPoint(t), d = L.getTangent(t), [a, c] = girth(t); return [p.x + d.y * s * a * u, p.y - d.x * s * a * u, PIN[2] + c * (abs(u) > 0.9 ? 0.2 : 0.95)]; } }), sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 3.1, 1.2], r: 1.9, size: 0.42, n: 5 } }] };
}
