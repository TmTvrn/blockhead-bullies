// Helpers: armour plates with a chamfer per edge, webbed fins, springs, a two-bone reach, lights in the seams.
import * as T from 'three';
import { Board } from '../../../bullies-v2/kit/solid.js';
const { sin, cos, abs, max, min, sqrt, PI } = Math;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, RAD = PI / 180;
// One plate, four corners on the outside (counterclockwise from out there); after bomb/model.js. Edge i runs from corner i to i + 1.
export function plate(b, q, thick, edges) {
  const P = q.map((p) => (p.isVector3 ? p : V(...p))), n = P[2].clone().sub(P[0]).cross(P[3].clone().sub(P[1])).normalize(), E = P.map((p, i) => P[(i + 1) % 4].clone().sub(p).normalize()), M = E.map((e) => n.clone().cross(e));
  const inset = (g, deep) => P.map((p, i) => { const h = (i + 3) % 4, c = M[h].dot(M[i]), k = 1 - c * c; return p.clone().addScaledVector(M[h], (g[h] - g[i] * c) / k).addScaledVector(M[i], (g[i] - g[h] * c) / k).addScaledVector(n, -deep(h, i)); });
  const low = edges.map((e) => e.gap + (e.w * (1 - cos(e.turn))) / 2), down = edges.map((e) => max(0.35 * e.w, (e.w * sin(e.turn)) / 2)), none = () => 0;
  const top = inset(edges.map((e, i) => low[i] + e.w), none), band = inset(edges.map((e, i) => low[i] + e.w + 0.07), none), rim = inset(low, (h, i) => (down[h] + down[i]) / 2), foot = inset(edges.map((e, i) => low[i] + thick * Math.tan(e.turn / 2)), () => thick);
  const quad = (l, N, k) => { const v = l.map((p, i) => b.put(p, N, {}, k[i])); b.tri(v[0], v[1], v[2]); b.tri(v[0], v[2], v[3]); }, side = (l) => l[1].clone().sub(l[0]).cross(l[3].clone().sub(l[0])).normalize();
  quad(band, n, [0, 0, 0, 0]); quad([foot[3], foot[2], foot[1], foot[0]], n.clone().negate(), [0, 0, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, w = edges[i].worn, f = [rim[i], rim[j], top[j], top[i]], g = [foot[i], foot[j], rim[j], rim[i]];
    quad([top[i], top[j], band[j], band[i]], n, [w, w, 0, 0]); quad(f, side(f), [w, w, w, w]); quad(g, side(g), [0, 0, w * 0.6, w * 0.6]);
  }
}
export const FREE = { w: 0.055, turn: 0.9, gap: 0, worn: 1 }, SEAM = { w: 0.03, turn: 0.35, gap: 0.008, worn: 0.5 }, fold = (turn) => ({ w: 0.05, turn, gap: 0.007, worn: 0.75 });
// A barrel lying along x: stations [[x, r], ...]; a = angle from +z up over the top.
export const spot = (x, r, a) => V(x, sin(a * RAD) * r, cos(a * RAD) * r);
export function barrel(b, S, A, i, thick, { left = SEAM, right = SEAM, from = FREE, to = FREE } = {}) {
  const [[x0, r0], [x1, r1]] = [S[i], S[i + 1]]; for (let k = 0; k + 1 < A.length; k++) { const f = fold((A[k + 1] - A[k]) * RAD); plate(b, [spot(x0, r0, A[k]), spot(x1, r1, A[k]), spot(x1, r1, A[k + 1]), spot(x0, r0, A[k + 1])], thick, [k ? f : from, right, k + 2 < A.length ? f : to, left]); }
}
// The inside of such a barrel, seen from its axis (or its outside with out = 1), as a plain geometry.
export function lining(S, A, out = -1) {
  const P = [], I = []; for (let i = 0; i + 1 < S.length; i++) for (let k = 0; k + 1 < A.length; k++) { const n = P.length / 3; for (const [s, a] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]]) P.push(...spot(...S[s], A[a]).toArray()); if (out > 0) I.push(n, n + 1, n + 2, n, n + 2, n + 3); else I.push(n, n + 2, n + 1, n, n + 3, n + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export const onBoard = (b, g, m) => { const p = g.attributes.position, n = g.attributes.normal, o = { at: m }, k = []; for (let i = 0; i < p.count; i++) k.push(b.put(V().fromBufferAttribute(p, i), V().fromBufferAttribute(n, i), o, 0)); for (let i = 0; i < g.index.count; i += 3) b.tri(k[g.index.getX(i)], k[g.index.getX(i + 1)], k[g.index.getX(i + 2)]); };
// A light that shows in the seams: unlit, black until its color is turned up.
export const light = (g, more) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0, ...more })); m.castShadow = m.receiveShadow = false; m.frustumCulled = false; return m; };
// A webbed fin: hub in the origin, ribs [[angle from straight down towards +z, length], ...], flat in y/z. Blue web, brass ribs with ball ends.
const FLAT = new T.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0));
export function fin(parts, node, ribs, { hub = 0.3, thick = 0.1, rib = 0.13, dip = 0.8, m = new T.Matrix4(), balls = 1, pleat = 1 } = {}) {
  const b = new Board(), at = m.clone().multiply(FLAT), p = (a, r) => [sin(a * RAD) * r, -cos(a * RAD) * r], line = [];
  ribs.forEach(([a, l], i) => { line.push(p(a, l * 0.96)); const n = ribs[i + 1]; if (n) { const q = (a + n[0]) / 2, d = min(l, n[1]) * dip; line.push(p(mix(a, n[0], 0.28), d * 1.04), p(q, d), p(mix(a, n[0], 0.72), d * 1.04)); } });
  line.push(p(ribs.at(-1)[0], hub * 0.8), p(ribs[0][0], hub * 0.8)); b.plate(line, -thick / 2, thick / 2, { at, bevel: 0.025, band: 0.05, wear: 0.45 });
  if (pleat) ribs.slice(1).forEach(([n], i) => { const a = (ribs[i][0] + n) / 2, l = min(ribs[i][1], ribs[i + 1][1]) * dip; for (const s of [-1, 1]) { const f = V(...p(a, hub * 1.25), s * thick * 0.4), e = V(...p(a, l * 0.93), s * thick * 0.4), w = V(cos(a * RAD), sin(a * RAD), 0); b.block([f.clone().addScaledVector(w, 0.02), f.clone().addScaledVector(w, -0.02), e.clone().addScaledVector(w, 0.09), e.clone().addScaledVector(w, -0.09), f.clone().setZ(s * thick * 1.0), e.clone().setZ(s * thick * 1.15)], { at, bevel: 0.012, band: 0.03, wear: 0.5 }); } });
  parts.push(b.take(node, 'blue', 'web'));
  for (const [a, l] of ribs) {
    const w = V(cos(a * RAD), sin(a * RAD), 0), pts = [];
    for (const [r, k] of [[hub * 0.5, 1], [l - rib * 0.4, 0.72]]) { const c = V(...p(a, r)); for (const s of [-1, 1]) for (const z of [-1, 1]) pts.push(c.clone().addScaledVector(w, (s * rib * k) / 2).setZ(z * (thick / 2 + 0.045) * (k * 0.5 + 0.5))); }
    b.block(pts, { at, bevel: 0.022, band: 0.03 });
    if (balls) { const c = V(...p(a, l - rib * 0.55)).applyMatrix4(at), r = rib * 0.74; b.turned([[0, -r], [r * 0.7, -r * 0.71], [r, 0, 0.6], [r * 0.7, r * 0.71], [0, r]], 9, { at: new T.Matrix4().setPosition(c) }); }
  }
  parts.push(b.take(node, 'brass', 'ribs'));
}
// One loose thing: how far it is behind where the pose wants it. `lag` = how much of a sudden move it misses.
export const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
export function run(s, dt, want, push = 0) {
  if (s.was !== null) s.x -= (want - s.was) * s.lag; s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) { const h = min(left, 1 / 240); s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h; s.x += s.v * h; }
  if (!Number.isFinite(s.x + s.v)) { s.x = s.v = 0; s.was = null; } if (abs(s.x) > s.limit) { s.x = max(-s.limit, min(s.limit, s.x)); s.v *= 0.4; }
}
// Elbow between S and Q for bones a and h, bending towards `pole`. Too far: Q is pulled along (and changed).
const d = V(), u = V();
export function reach(S, Q, a, h, pole, E) {
  d.subVectors(Q, S); let l = d.length(); const far = (a + h) * 0.995, near = abs(a - h) * 1.02 + 0.02; if (l > far || l < near) { const k = l > far ? far : near; d.multiplyScalar(k / max(l, 1e-6)); Q.copy(S).add(d); l = k; }
  d.divideScalar(l); const x = (a * a - h * h + l * l) / (2 * l), y = sqrt(max(0, a * a - x * x)); u.copy(pole).addScaledVector(d, -d.dot(pole)); if (u.lengthSq() < 1e-8) u.set(d.y, -d.x, 0); u.normalize();
  return E.copy(S).addScaledVector(d, x).addScaledVector(u, y);
}
const X = V(), Y = V(), Z = V(), B = new T.Matrix4();
// Turns a joint so that its y points along `up` and its z as near to `fwd` as it can.
export function stand(joint, up, fwd) { Y.copy(up).normalize(); Z.copy(fwd).addScaledVector(Y, -Y.dot(fwd)); if (Z.lengthSq() < 1e-8) Z.set(Y.y, Y.z, Y.x); Z.normalize(); X.crossVectors(Y, Z); joint.quaternion.setFromRotationMatrix(B.makeBasis(X, Y, Z)); }
// A thrown thing: height after `t` seconds from y0 with speed v under gravity g, bouncing on `floor`. Gives [height, 0..1 how much it still slides].
export function flight(y0, v, t, floor = 0, g = 26, give = 0.34) {
  let y = y0; for (let i = 0; i < 4; i++) { const w = y - floor, land = (v + sqrt(max(0, v * v + 2 * g * w))) / g; if (t < land) return [y + v * t - (g * t * t) / 2, 1 - i * 0.3]; t -= land; v = give * (g * land - v); y = floor; if (v < 0.6) break; } return [floor, 0];
}
// Way covered sideways by such a throw at speed 1: full in the air, less after each bounce, then it lies.
export function slide(y0, v, t, floor = 0, g = 26, give = 0.34) {
  let y = y0, s = 0, k = 1; for (let i = 0; i < 4; i++) { const land = (v + sqrt(max(0, v * v + 2 * g * (y - floor)))) / g; if (t < land) return s + t * k; t -= land; s += land * k; k *= 0.5; v = give * (g * land - v); y = floor; if (v < 0.6) break; } return s;
}
// Matrices in the space of `all`, whatever a joint hangs on.
const chain = new T.Matrix4(), inv = new T.Matrix4();
export function inAll(j, all, m = new T.Matrix4()) { j.updateMatrix(); m.copy(j.matrix); for (let p = j.parent; p && p !== all; p = p.parent) { p.updateMatrix(); m.premultiply(p.matrix); } return m; }
export function putInAll(j, all, m) { if (j.parent !== all) { inAll(j.parent, all, inv); chain.copy(inv).invert().multiply(m); } else chain.copy(m); chain.decompose(j.position, j.quaternion, j.scale); }
// He goes to pieces: every joint of `list` becomes a thing of its own that flies, bounces and comes to rest ON the floor, however it lies.
// list: [joint, its middle, radius while it flies, speed, [axis * angle]]. Call fly(seconds) after the joints have their pose.
// Only the outermost points along many directions matter for what touches the floor.
const WAYS = Array.from({ length: 90 }, (_, i) => { const y = 1 - (2 * i + 1) / 90, r = sqrt(1 - y * y), a = i * 2.39996; return V(cos(a) * r, y, sin(a) * r); });
const hullOf = (l) => [...new Set(WAYS.map((w) => { let best = null, m = -1e9; for (const p of l) { const q = p.dot(w); if (q > m) { m = q; best = p; } } return best; }))];
export function pieces(J, all, list) {
  const names = new Set(list.map((l) => l[0])), hold = list.map(() => new T.Matrix4()), cm = V(), axis = V(), turn = new T.Quaternion(), A = new T.Matrix4(), M = new T.Matrix4(), v = V();
  const pts = list.map(([n]) => { const out = [], top = J[n]; const walk = (o, m) => { if (o !== top && !o.isMesh && names.has(o.name)) return; if (o.isMesh && !o.isInstancedMesh && !['cable', 'gush'].includes(o.name)) { const P = o.geometry.attributes.position, s = 1; for (let i = 0; i < P.count; i += s) out.push(V().fromBufferAttribute(P, i).applyMatrix4(m)); } for (const c of o.children) { c.updateMatrix(); walk(c, m.clone().multiply(c.matrix)); } }; walk(top, new T.Matrix4()); return hullOf(out); });
  return (s) => {
    list.forEach(([n], i) => inAll(J[n], all, hold[i]));
    list.forEach(([n, c, r, sp, ro], i) => {
      cm.set(...c).applyMatrix4(hold[i]); const y = flight(cm.y, sp[1], s, r)[0], k = slide(cm.y, sp[1], s, r), far = slide(cm.y, sp[1], 9, r); axis.set(...ro); const ang = axis.length() * min(1, k / far); turn.setFromAxisAngle(axis.normalize(), ang);
      M.makeTranslation(cm.x + sp[0] * k * 0.75, y, cm.z + sp[2] * k * 0.75).multiply(A.makeRotationFromQuaternion(turn)).multiply(A.makeTranslation(-cm.x, -cm.y, -cm.z)).multiply(hold[i]);
      let lo = 9; for (const p of pts[i]) lo = min(lo, v.copy(p).applyMatrix4(M).y); const settled = min(1, max(0, (k / far - 0.6) / 0.4)); M.elements[13] += lo < 0 ? -lo : -lo * settled; putInAll(J[n], all, M);
    });
  };
}
