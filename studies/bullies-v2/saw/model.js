// Saw, after assets/requests/bully-sheets/v1/bully-saw.png, at the height he has in the game: 6.5 units.
// Everything of his left side is drawn once, and mirrored for the right: both blades bite forward when he rolls.
//
// Joints (a node's origin is the middle of its joint):
//   body > hull > neck, key, and per side:
//     shoulder (ball in the chest) > rod (slides in the sleeve along x) > wrist (ball) > blade (turns on its axle, x)
//     thigh (ball in a well of the belly) > shin (slides over the thigh along y) > boot (ball in the boot)
import * as T from 'three';
import { Board, at, circle } from '../kit/solid.js';
import { screw, seat, key } from '../kit/hardware.js';
import { faceOf } from './face.js';
import { marks } from './marks.js';
const { PI, sin, cos, min, hypot } = Math, TAU = 2 * PI;
export const H = 6.5;
// Lengths the acting works with. ARM.out: from the wrist to the middle of the blade.
export const HULL = [0, 2.4, 0];
export const ARM = { from: [1.1, 0.48, 0], rest: 1.24, min: 1.07, max: 1.78, swing: 0.57, out: 0.62, mouth: 0.99, cup: 0.27 };
export const LEG = { from: [0.55, -0.85, 0], ankle: [0.86, 0.58, 0], min: 0.73, max: 1.12, swing: 0.6 };
export const NECK = [0, 1.1, 0.03];
export const BLADE = { r: 2.4, root: 1.8, teeth: 12, half: 0.16 };

// ---- one tooth, going the way he rolls: [angle, radius, width of the ground face on the stretch from here to the next point, 0 = cast]
const TOOTH = [[0.0, 1.85, 0], [0.045, 1.965, 0], [0.11, 2.08, 0], [0.18, 2.18, 0.085], [0.285, 2.29, 0.1], [0.402, 2.385, 0], [0.418, 2.4, 0.15], [0.398, 2.04, 0], [0.402, 1.93, 0], [0.425, 1.845, 0], [0.475, 1.8, 0]], TIP = 5;
export function bladeRim(paint, steel, { half = BLADE.half, cast = 0.03, crisp = 0.011, inner = 1.45 } = {}) {
  const P = [], K = TOOTH.length; // seen from +x, y to the right and z up, it runs against the clock
  for (let i = 0; i < BLADE.teeth; i++) TOOTH.forEach(([a, r, g], k) => { const t = a + (i / BLADE.teeth) * TAU; P.push({ y: cos(t) * r, z: sin(t) * r, g: g || (k === TIP ? 1 : 0), w: g || cast, k }); });
  const n = P.length;
  // Where the lines beside the two stretches at a point cross. The two points of the tip count as one.
  const inset = (more) => P.map((p, i) => {
    const t = p.k === TIP, u = p.k === TIP + 1, a = P[(i + n - (u ? 2 : 1)) % n], c = P[(i + (t ? 2 : 1)) % n], o = P[(i + 1) % n], q = t ? { y: (p.y + o.y) / 2, z: (p.z + o.z) / 2 } : u ? { y: (p.y + P[i - 1].y) / 2, z: (p.z + P[i - 1].z) / 2 } : p;
    const w0 = a.w + more, w1 = (t ? o.w : p.w) + more, l0 = hypot(q.y - a.y, q.z - a.z), l1 = hypot(c.y - q.y, c.z - q.z), A = [(q.z - a.z) / l0, -(q.y - a.y) / l0], B = [(c.z - q.z) / l1, -(c.y - q.y) / l1], d = A[0] * B[0] + A[1] * B[1];
    let e, f; if (d > 0.9 || d < -0.9) e = f = (w0 + w1) / 2 / (1 + d); else { e = (w0 - w1 * d) / (1 - d * d); f = (w1 - w0 * d) / (1 - d * d); }
    return { y: q.y - A[0] * e - B[0] * f, z: q.z - A[1] * e - B[1] * f };
  });
  const F = inset(0), G = inset(0.035), V = (x, p) => new T.Vector3(x, p.y, p.z), e = P.map((p, i) => (p.g && P[(i + n - 1) % n].g ? crisp : half - cast)), across = [];
  const quad = (b, q, edge, soft) => { const u = new T.Vector3().subVectors(q[1], q[0]), v = new T.Vector3().subVectors(q[2], q[0]), w = new T.Vector3().subVectors(q[3], q[0]), N = u.clone().cross(v); if (N.lengthSq() < 1e-10) N.copy(v).cross(w); if (N.lengthSq() < 1e-12) return; N.normalize(); const i = q.map((p, k) => b.put(p, soft?.[k] ?? N, {}, edge[k])); if (u.lengthSq() > 1e-9) b.tri(i[0], i[1], i[2]); if (w.distanceToSquared(v) > 1e-9) b.tri(i[0], i[2], i[3]); return i; };
  // The cast flank is one soft curve: at a point it looks between its two stretches, unless one of them is ground.
  const wall = (i) => { const p = P[(i + n) % n], c = P[(i + 1) % n], l = hypot(c.y - p.y, c.z - p.z); return new T.Vector3(0, (c.z - p.z) / l, -(c.y - p.y) / l); };
  const side = (i, of) => { const a = (i + n - 1) % n; return P[a].g || P[i].g ? wall(of) : wall(a).add(wall(i)).normalize(); };
  const line = (d, p, q) => across.push(d);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ground = P[i].g > 0, b = ground ? steel : paint, way = new T.Vector3(0, P[j].y - P[i].y, P[j].z - P[i].z).normalize();
    const mine = (q, ed, so) => { if (quad(b, q, ed, so) && ground) line(way); }, A = ground ? null : side(i, i), B = ground ? null : side(j, i), tilt = (v, x) => v && v.clone().add(new T.Vector3(x, 0, 0)).normalize();
    mine([V(half, F[i]), V(e[i], P[i]), V(e[j], P[j]), V(half, F[j])], ground ? [0.2, 1, 1, 0.2] : [1, 1, 1, 1], A && [tilt(A, 1), tilt(A, 1), tilt(B, 1), tilt(B, 1)]);
    mine([V(-e[i], P[i]), V(-half, F[i]), V(-half, F[j]), V(-e[j], P[j])], ground ? [1, 0.2, 0.2, 1] : [1, 1, 1, 1], A && [tilt(A, -1), tilt(A, -1), tilt(B, -1), tilt(B, -1)]);
    mine([V(e[i], P[i]), V(-e[i], P[i]), V(-e[j], P[j]), V(e[j], P[j])], ground ? [1, 1, 1, 1] : [0.45, 0.45, 0.45, 0.45], A && [A, A, B, B]);
  }
  const hole = circle(inner, 30).map(([y, z]) => ({ y, z })), v2 = (l) => l.map((p) => new T.Vector2(p.y, p.z)), tips = G.map((_, i) => i).filter((i) => P[i].k !== TIP + 1), out = tips.map((i) => G[i]), rim = tips.map((i) => F[i]), cut = T.ShapeUtils.triangulateShape(v2(out), [v2(hole).reverse()]), all = [...out, ...[...hole].reverse()];
  for (const s of [1, -1]) {
    const N = new T.Vector3(s, 0, 0), lay = (l, ed) => l.map((p) => paint.put(V(s * half, p), N, {}, ed)), a = lay(all, 0), r = lay(rim, 1), m = out.length;
    const tri = (i, j, k) => { const A = [i, j, k].map((q) => new T.Vector3(...paint.pos.slice(q * 3, q * 3 + 3))); if (A[1].sub(A[0]).cross(A[2].sub(A[0])).x * s > 0) paint.tri(i, j, k); else paint.tri(i, k, j); };
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; tri(r[i], r[j], a[j]); tri(r[i], a[j], a[i]); }
    for (const t of cut) tri(a[t[0]], a[t[1]], a[t[2]]);
  }
  return across;
}
// A small domed rivet of few triangles; there are ninety of them.
const lean = new Board();
function rivet(node, { at: p, out, r, n = 8 }) { const m = seat(p, out); lean.turned([[r, 0], [r * 0.92, r * 0.3, 1], [r * 0.55, r * 0.56], [0, r * 0.64]], n, { at: m }); return [lean.take(node, 'steel', 'rivet', { axis: [p, out] })]; }
// Left to right: x turns over, and so does the way round of every triangle.
const flip = (name) => name.replace(/L$/, 'R');
function mirror(p) {
  const g = p.geometry.clone(), i = g.index.array;
  for (const k of ['position', 'normal']) { const a = g.attributes[k]; for (let j = 0; j < a.count; j++) a.setX(j, -a.getX(j)); }
  if (g.attributes.axisdir) { const a = g.attributes.axisdir; for (let j = 0; j < a.count; j++) { a.setY(j, -a.getY(j)); a.setZ(j, -a.getZ(j)); } }
  for (let j = 0; j < i.length; j += 3) { const t = i[j]; i[j] = i[j + 1]; i[j + 1] = t; }
  return { ...p, node: flip(p.node), geometry: g };
}
export function makeModel() {
  const b = new Board(), body = [], left = [], X = { axis: [[0, 0, 0], [1, 0, 0]] }, Y = { axis: [[0, 0, 0], [0, 1, 0]] };
  const round = at(0, 0, 0, 0, 0, -PI / 2), inward = at(0, 0, 0, 0, 0, PI / 2); // lathe work along +x and along -x
  const hy = HULL[1], low = at(0, -hy, 0);

  // ---- the chest: two cast halves, bolted together over a dark core
  const L = [[3.46, 0.9, 0.88], [3.36, 1.13, 1.02], [2.42, 1.34, 1.2], [1.38, 0.95, 0.84]], prow = 0.25;
  const half = (g, d, x0) => L.flatMap(([y, x, z]) => [1, -1].flatMap((s) => [[d * x0, y, s * (z - prow * x0) * g], [d * x * g, y, s * (z - prow * x) * g]]));
  for (const d of [-1, 1]) b.block(half(1, d, 0.014), { at: low, bevel: 0.036, band: 0.07 });
  body.push(b.take('hull', 'red', 'chest'));
  b.block([...half(0.95, 1, 0), ...half(0.95, -1, 0)].map(([x, y, z]) => [x * 0.98, (y - 2.4) * 0.97, z]), { bevel: 0.02 }); body.push(b.take('hull', 'dark', 'core'));
  // A place on the front or the back of the chest, and the way out from there.
  const on = (x, y, s = 1) => { const i = y > L[1][0] ? 0 : y > L[2][0] ? 1 : 2, [y1, , z1] = L[i], [y0, , z0] = L[i + 1], k = (z1 - z0) / (y1 - y0), z = z0 + (y - y0) * k - prow * Math.abs(x); return { at: [x, y - hy, s * z], out: [Math.sign(x) * prow, -k, s] }; };
  for (const d of [-1, 1]) for (const s of [1, -1]) { body.push(...rivet('hull', { ...on(d * 1.12, 2.55, s), r: 0.055, n: 7, gap: false }), ...rivet('hull', { ...on(d * 0.74, 1.55, s), r: 0.055, n: 7, gap: false }), ...rivet('hull', { ...on(d * 0.13, 2.55, s), r: 0.045, n: 8, gap: false }), ...rivet('hull', { ...on(d * 0.13, 2.29, s), r: 0.045, n: 8, gap: false })); }
  for (const y of [3.13, 1.86]) { const p = on(0, y, -1); p.at[2] += 0.035; body.push(...screw('hull', { ...p, r: 0.135, washer: true, spin: y })); }
  const k = key('saw', { parent: 'hull', at: [0, 2.56 - hy, on(0, 2.56, -1).at[2] + 0.05], out: [0, 0, -1], size: 1.3, n: 16 }); body.push(...k.parts);
  // collar under the head
  b.turned([[0.68, 3.4], [0.68, 3.49, 1], [0.65, 3.52, 1], [0.5, 3.52, 1], [0.47, 3.49, 1], [0.47, 3.3]], 24, { at: low }); body.push(b.take('hull', 'black', 'collar'));

  // ---- the head
  const top = 2.07;
  b.box(0, top / 2 + 0.06, 0, 2.06, 1.95, 1.98, { bevel: 0.055, band: 0.09 }); body.push(b.take('neck', 'yellow', 'head'));
  b.turned([[0.43, -0.6], [0.43, 0.14]], 28); body.push(b.take('neck', 'steel', 'neck post', Y));
  b.turned([[0.4, 0.02], [0.56, 0.02, 1], [0.6, 0.06, 1], [0.6, 0.14]], 28); b.box(0, top + 0.1, 0, 1.68, 0.17, 1.62, { bevel: 0.035 }); b.box(0, top + 0.17, 0.04, 0.8, 0.09, 1.3, { bevel: 0.025 }); body.push(b.take('neck', 'black', 'lid'));
  b.plate([[0.62, 2.2], [0.54, 2.44], [0.38, 2.66], [0.12, 2.84], [-0.24, 2.96], [-0.86, 3.0], [-0.7, 2.78], [-0.58, 2.5], [-0.54, 2.2]], -0.32, 0.32, { at: at(0, 0, 0, 0, -PI / 2, 0), bevel: 0.05, band: 0.08 }); body.push(b.take('neck', 'red', 'fin'));
  let turn = 0; const S = (o) => body.push(...screw('neck', { spin: (turn += 1.13), n: 10, ...o }));
  for (const x of [-1, 1]) for (const y of [0.29, 1.89]) { S({ at: [x * 0.845, y, 0.99], r: 0.07 }); S({ at: [x * 0.86, y, -0.99], out: [0, 0, -1], r: 0.08 }); for (const z of [-0.82, 0.82]) body.push(...rivet('neck', { at: [x * 1.03, y, z], out: [x, 0, 0], r: 0.05, n: 7, gap: false })); }
  for (const x of [-0.7, 0.7]) for (const z of [-0.67, 0.67]) S({ at: [x, top + 0.185, z], out: [0, 1, 0], r: 0.062 });
  const face = faceOf('neck', [0, 1.09, 0.99], 2.04); body.push(...face.parts);

  // ---- arm: socket, ball, sleeve
  const [ax, ay] = ARM.from;
  b.turned([[0.505, -0.1], [0.505, 0.12, 1], [0.48, 0.15, 1], [0.435, 0.15, 1], [0.41, 0.11, 1], [0.41, -0.2]], 20, { at: at(ax, ay, 0).multiply(round) }); left.push(b.take('hull', 'black', 'socket'));
  b.turned([-0.5, -0.2, 0.1, 0.4, 0.6, 0.85].map((q) => [0.395 * cos(q * PI / 2), 0.395 * sin(q * PI / 2)]), 22, { at: round }); left.push(b.take('shoulderL', 'chrome', 'shoulder', X));
  const prism = (r, r0, x0, x1, cut = 0.1) => { const p = []; for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, c = cos(a), s = sin(a); p.push([x0, c * r0, s * r0], [x0 + cut, c * r, s * r], [x1, c * r, s * r]); } return p; };
  b.block(prism(0.505, 0.38, 0.41, 0.9, 0.1), { bevel: 0.032 }); left.push(b.take('shoulderL', 'blue', 'sleeve'));
  b.turned([[0.425, 0.88], [0.425, 0.96, 1], [0.395, 0.99, 1], [0.24, 0.99, 1], [0.215, 0.96, 1], [0.215, 0.66]], 18, { at: round }); left.push(b.take('shoulderL', 'black', 'stop'));
  b.turned([[0.215, 0.68], [0, 0.68]], 20, { at: round }); left.push(b.take('shoulderL', 'dark', 'mouth'));
  // rod with its ball
  b.turned([[0, -1.04], [0.17, -1.04], [0.17, -0.96], [0.14, -0.94], [0.14, -0.14]], 20, { at: round }); b.turned([-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((q) => [0.205 * cos(q * PI / 2), 0.205 * sin(q * PI / 2)]), 16, { at: round }); left.push(b.take('rodL', 'steel', 'rod', X));
  // the cup on that ball, and the axle through the blade
  const cx = ARM.out;
  b.turned([[0.215, 0], [ARM.cup, 0, 1], [ARM.cup, 0.12, 1], [0.225, 0.19, 1], [0.13, 0.2]], 18, { at: round }); left.push(b.take('wristL', 'brass', 'cup', X));
  b.turned([[0.115, 0.15], [0.115, cx + 0.5]], 16, { at: round }); b.turned([[0.115, cx + 0.44], [0.115, cx + 0.5, 1], [0.09, cx + 0.525, 1], [0, cx + 0.53]], 16, { at: round }); left.push(b.take('wristL', 'steel', 'axle', X));

  // ---- blade
  const steel = new Board(), ways = bladeRim(b, steel); left.push(b.take('bladeL', 'yellow', 'rim'));
  const edge = steel.take('bladeL', 'steel', 'edges', X), ad = edge.geometry.attributes.axisdir; // the grindstone ran across the edge
  for (let q = 0; q < ad.count; q++) ad.setXYZ(q, ways[q >> 2].x, ways[q >> 2].y, ways[q >> 2].z);
  left.push(edge);
  for (const s of [1, -1]) {
    const m = s > 0 ? round : inward, flat = at(0, 0, 0, 0, s * PI / 2, 0);
    b.turned([[1.6, 0.13], [1.6, 0.2, 1], [1.56, 0.24, 1], [1.12, 0.24, 1], [1.07, 0.2, 1], [1.07, 0.1]], 30, { at: m }); left.push(b.take('bladeL', 'black', 'ring'));
    b.turned([[1.09, 0.11], [0.2, 0.11]], 16, { at: m }); left.push(b.take('bladeL', 'dark', 'deep'));
    // One window in the plate: it tells the eye how fast he turns.
    const win = [], N = 4; for (let i = 0; i <= N; i++) { const a = -0.3 + (0.6 * i) / N; win.push([sin(a) * 0.85, cos(a) * 0.85]); } for (let i = N; i >= 0; i--) { const a = -0.36 + (0.72 * i) / N; win.push([sin(a) * 0.63, cos(a) * 0.63]); }
    b.plate(circle(1.02, 28), 0.1, 0.27, { at: flat, bevel: 0.03, band: 0.03 }, [win]); b.plate(circle(0.5, 8, 0, 0, PI / 8), 0.25, 0.325, { at: flat, bevel: 0.028 }); left.push(b.take('bladeL', 'red', 'plate'));
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; left.push(...rivet('bladeL', { at: [s * 0.24, cos(a) * 1.34, sin(a) * 1.34], out: [s, 0, 0], r: 0.055, n: 6, gap: false })); }
    for (let i = 1; i < 4; i++) { const a = (i / 4) * TAU; left.push(...screw('bladeL', { at: [s * 0.27, cos(a) * 0.77, sin(a) * 0.77], out: [s, 0, 0], r: 0.09, spin: i * 1.7 + s, n: 9, gap: false })); }
  }
  b.turned([[0.36, 0.32], [0.36, 0.365, 1], [0.34, 0.385, 1], [0.275, 0.39], [0.26, 0.4, 1], [0.26, 0.46, 1], [0.235, 0.485, 1], [0.125, 0.485, 1], [0.12, 0.42]], 18, { at: round });
  b.turned([[0.32, 0.32], [0.32, 0.36, 1], [0.3, 0.38, 1], [0.2, 0.385], [0.19, 0.4, 1], [0.12, 0.4]], 20, { at: inward }); left.push(b.take('bladeL', 'brass', 'hub', X));

  // ---- leg: a well in the belly, the thigh, and the shin that slides over it
  const [lx, ly] = LEG.from;
  b.turned([[0.4, 0.2], [0.4, 0.01, 1], [0.37, -0.02, 1], [0.355, -0.02, 1], [0.34, 0.01, 1], [0.34, 0.2]].reverse(), 18, { at: at(lx, 1.37 - hy, 0) });
  left.push(b.take('hull', 'black', 'well')); b.turned([[0, 0], [0.35, 0]].reverse(), 24, { at: at(lx, 1.373 - hy, 0, PI, 0, 0) }); left.push(b.take('hull', 'dark', 'well hole'));
  // Both taper towards their joints, so that they can swing in their wells.
  const post = (...rows) => rows.flatMap(([y, q, w]) => [[q, q - w], [q - w, q], [w - q, q], [-q, q - w], [-q, w - q], [w - q, -q], [q - w, -q], [q, w - q]].map(([x, z]) => [x * 1.17, y, z]));
  b.block(post([0.06, 0.13, 0.05], [-0.3, 0.22, 0.08], [-0.68, 0.22, 0.08]), { bevel: 0.025 }); left.push(b.take('thighL', 'red', 'thigh'));
  b.block(post([0.03, 0.17, 0.06], [0.27, 0.27, 0.09], [0.45, 0.27, 0.09]), { bevel: 0.03, band: 0.05 }); b.block(post([0.42, 0.292, 0.11], [0.5, 0.292, 0.11]), { bevel: 0.022 }); left.push(b.take('shinL', 'red', 'shin'));
  b.turned([-0.9, -0.6, -0.3, 0, 0.3, 0.6].map((q) => [0.21 * cos(q * PI / 2), 0.21 * sin(q * PI / 2)]), 16); left.push(b.take('shinL', 'steel', 'ankle', Y));
  // ---- boot. Sole at y = -.58
  const f = -LEG.ankle[1], c = 0.04, ring = (w, z0, z1, y, q) => [[w, z0 + q], [w - q, z0], [q - w, z0], [-w, z0 + q], [-w, z1 - q], [q - w, z1], [w - q, z1], [w, z1 - q]].map(([x, z]) => [x + c, y + f, z]);
  b.block([...ring(0.585, -0.66, 1.0, 0.1, 0.15), ...ring(0.6, -0.67, 1.02, 0.42, 0.16), ...ring(0.45, -0.5, 0.4, 0.8, 0.08)], { bevel: 0.042, band: 0.08 }); left.push(b.take('bootL', 'blue', 'boot'));
  b.block([...ring(0.565, -0.64, 0.98, 0.05, 0.15), ...ring(0.565, -0.64, 0.98, 0.14, 0.15)], { bevel: 0.015 });
  for (let i = 0; i < 4; i++) b.box(c, 0.035 + f, -0.44 + i * 0.41, 1.0, 0.07, 0.27, { bevel: 0.014 });
  left.push(b.take('bootL', 'black', 'sole'));
  b.turned([[0.425, 0.78 + f], [0.425, 0.83 + f, 1], [0.405, 0.85 + f, 1], [0.385, 0.85 + f, 1], [0.37, 0.83 + f, 1], [0.37, 0.7 + f]], 18); left.push(b.take('bootL', 'black', 'cuff')); b.turned([[0.38, 0.806 + f], [0, 0.806 + f]], 24); left.push(b.take('bootL', 'dark', 'boot hole'));
  for (const s of [-1, 1]) left.push(...rivet('bootL', { at: [c + s * 0.59, 0.26 + f, -0.2], out: [s, 0, 0], r: 0.05, n: 7, gap: false }));

  const parts = [...body, ...left.flatMap((p) => [p, mirror(p)])];
  // ---- joints, in the pose he stands in
  const nodes = [{ name: 'body', at: [0, 0, 0] }, { name: 'hull', parent: 'body', at: HULL }, { name: 'neck', parent: 'hull', at: NECK }, k.node];
  const [sx, sy] = LEG.ankle, dx = sx - lx, dy = hy + ly - sy, long = hypot(dx, dy), splay = Math.atan2(dx, dy);
  for (const [n, d] of [['R', -1], ['L', 1]])
    nodes.push({ name: 'shoulder' + n, parent: 'hull', at: [d * ax, ay, 0] }, { name: 'rod' + n, parent: 'shoulder' + n, at: [d * ARM.rest, 0, 0] }, { name: 'wrist' + n, parent: 'rod' + n, at: [0, 0, 0] }, { name: 'blade' + n, parent: 'wrist' + n, at: [d * ARM.out, 0, 0] },
      { name: 'thigh' + n, parent: 'hull', at: [d * lx, ly, 0], turn: [0, 0, d * splay] }, { name: 'shin' + n, parent: 'thigh' + n, at: [0, -long, 0] }, { name: 'boot' + n, parent: 'shin' + n, at: [0, 0, 0], turn: [0, 0, -d * splay] },
      { name: 'bite' + n, parent: 'body', at: [d * 2.96, 0, 0] });
  const each = (f) => [['R', 0], ['L', 1]].map(f), o = { r: BLADE.r, r0: BLADE.root, teeth: BLADE.teeth, hook: 0.6, thick: BLADE.half * 2, axis: [1, 0, 0] };
  const sockets = [...each(([n, i]) => ({ fx: 'swish', node: 'blade' + n, live: 'spin', i, o })), ...each(([n, i]) => ({ fx: 'grind', node: 'bite' + n, live: 'grind', i, o: { at: [0, 0, 0], dir: [0, 0.35, -1], speed: 7 } })), { fx: 'dash', node: 'hull', live: 'dash', o: { r: 1.4, h: 1.6 } }, { fx: 'stars', node: 'neck', live: 'dizzy', o: { at: [0, 3.1, 0], r: 1.3, size: 0.34 } }];
  return { nodes, parts, marks: marks(nodes, parts), face, sockets };
}
