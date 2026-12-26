// The thunder loop: a cast ring on blue rubber that rolls round a face which stays upright. Four brass pinions on the face block really
// mesh with the teeth inside the ring (40 : 8, so they turn five times as fast). Two boots hang from the block: his parking stand.
// Ring stands in x/y (he rolls sideways), soles and tread on y = 0, facing +z, his left is +x.
// All joints hang straight on `all`; acting.js carries every part itself, so any part can come off:
//   hub (block, four forks, face)   pin0..3 (pinions, at 45 + 90 i degrees)   ring0..3 (quarters, all drawn round the ring's middle)
//   thigh, shin, foot L/R           star (empty: where dizzy stars go)        stand, rollL, rollR (props of "Helps")
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board, at, circle, cog } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, seat } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { rubber } from '../../kit/stuff.js';
import { marks } from './marks.js';
const { PI, sin, cos, hypot, max } = Math, V = (x, y, z) => new T.Vector3(x, y, z), RAD = PI / 180;
export const R = 3.5, MID = 3.5, WIDE = 0.52, BACK = 0.74, NR = 40, NP = 8, PIN = 1.88, BEADS = 8, BEAD = 2.86; // tread radius, height of the middle, half width of the tread, how far his back reaches, teeth of ring and pinion, place of the pinions, lamps and their place
export const HIP = [0.72, -1.42, 0.42], ANKLE = 0.6, THIGH = 0.98, SHIN = 0.96, SOLE = [0.58, -0.5, 0.86, 1.16];
export const LIFT = 0.62, ROLLER = 0.36, ROLL = 0.38; // the stand: how high it holds the ring, its rollers and their angle from the bottom
const oct = (w, c, z) => [[w - c, w], [w, w - c], [w, c - w], [w - c, -w], [c - w, -w], [-w, c - w], [-w, w - c], [c - w, w]].map(([x, y]) => [x, y, z]);

// A quad wound the way its normals look.
function quad(b, P, N, e, o = {}) { const n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])), v = P.map((p, i) => b.put(p, N[i], o, e[i])); if (n.dot(N[0]) >= 0) { b.tri(v[0], v[1], v[2]); b.tri(v[0], v[2], v[3]); } else { b.tri(v[0], v[2], v[1]); b.tri(v[0], v[3], v[2]); } }
// A cast block bent round the axle: outline in [r, z], counterclockwise with r to the right and z up, from angle a0 to a1. Wide faces get a clean middle; both ends are beveled.
// skip = numbers of outline edges nobody sees.
function bend(b, line, a0, a1, n, { cut = 0.045, band = 0.07, skip = [], worn = 1, ends = true } = {}) {
  const m = line.length, c = line.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m], [0, 0]), da = cut / c[0], db = band / c[0], P = (r, z, a) => V(cos(a) * r, sin(a) * r, z), small = line.map(([r, z]) => { const l = hypot(r - c[0], z - c[1]); return [r - ((r - c[0]) / l) * cut, z - ((z - c[1]) / l) * cut]; });
  const A = ends ? [[a0 + da, worn], [a0 + da + db, 0], ...Array.from({ length: n - 1 }, (_, i) => [a0 + ((a1 - a0) * (i + 1)) / n, 0]), [a1 - da - db, 0], [a1 - da, worn]] : Array.from({ length: n + 1 }, (_, i) => [a0 + ((a1 - a0) * i) / n, 0]);
  for (let i = 0; i < m; i++) {
    if (skip.includes(i)) continue; const [r0, z0] = line[i], [r1, z1] = line[(i + 1) % m], l = hypot(r1 - r0, z1 - z0), nr = (z1 - z0) / l, nz = (r0 - r1) / l, N = (a) => V(cos(a) * nr, sin(a) * nr, nz), S = l > band * 3 ? [[0, worn], [band / l, 0], [1 - band / l, 0], [1, worn]] : [[0, worn], [1, worn]];
    for (let s = 1; s < S.length; s++) for (let k = 1; k < A.length; k++) { const g = [[S[s - 1], A[k - 1]], [S[s], A[k - 1]], [S[s], A[k]], [S[s - 1], A[k]]]; quad(b, g.map(([[u], [a]]) => P(r0 + (r1 - r0) * u, z0 + (z1 - z0) * u, a)), g.map(([, [a]]) => N(a)), g.map(([[, e], [, f]]) => max(e, f))); }
    if (ends) { const j = (i + 1) % m; for (const [a, d, s] of [[a0, da, -1], [a1, -da, 1]]) { const g = V(-sin(a) * s, cos(a) * s, 0), q = N(a + d).add(g).normalize(); quad(b, [P(r0, z0, a + d), P(r1, z1, a + d), P(...small[j], a), P(...small[i], a)], [q, q, q, q], [worn, worn, worn, worn]); } }
  }
  if (ends) for (const [a, s] of [[a0, -1], [a1, 1]]) { const g = V(-sin(a) * s, cos(a) * s, 0); for (let i = 1; i < m - 1; i++) { const p = [small[0], small[i], small[i + 1]].map((q) => P(...q, a)); quad(b, [p[0], p[1], p[2], p[2]], [g, g, g, g], [0, 0, 0, 0]); } }
}
// Lamps: a dull pearl that glows from inside in the color of its instance.
function lampSkin() {
  const m = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `vec3 lit=vColor.rgb;diffuseColor.rgb=vec3(.60,.43,.20);`).replace('#include <emissivemap_fragment>', `float f=abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=lit*(.55+.9*f*f)+vec3(.10,.055,.01)*f;`); };
  m.customProgramCacheKey = () => 'thunder lamp'; return m;
}
// Small props in one mesh: [geometry, color] pairs.
function painted(list) { const g = mergeGeometries(list.map(([p, c]) => { let q = p.index ? p.toNonIndexed() : p; for (const k of Object.keys(q.attributes)) if (!['position', 'normal'].includes(k)) q.deleteAttribute(k); const k = new T.Color(c), n = q.attributes.position.count; q.setAttribute('color', new T.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [k.r, k.g, k.b][i % 3]), 3)); return q; })); return [g, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.15 })]; }

export function makeModel() {
  const nodes = [{ name: 'all', at: [0, 0, 0] }], parts = [], b = new Board(), node = (name, p, shade) => nodes.push({ name, parent: 'all', at: p, ...(shade ? { shade } : {}) }), add = (n, kind, name, o) => { const p = b.take(n, kind, name, o); parts.push(p); return p; }, own = (n, mesh, name) => { mesh.name = name; parts.push({ node: n, mesh, name }); return mesh; };
  const C = [0, MID, 0]; node('hub', C); for (let i = 0; i < 4; i++) { const q = (45 + 90 * i) * RAD; node('pin' + i, [cos(q) * PIN, MID + sin(q) * PIN, 0], 'pins'); } for (let i = 0; i < 4; i++) node('ring' + i, C, 'ring');

  // ---- the ring, in quarters of two cast blocks each. Red channel, black core in the seams, steel teeth, brass lamp sockets, blue rubber.
  const D = 0.6, line = [[2.52, -0.5], [2.6, -D], [3.1, -D], [3.2, -0.5], [3.2, 0.5], [3.1, D], [2.6, D], [2.52, 0.5]];
  for (let i = 0; i < 4; i++) {
    const n = 'ring' + i, q0 = (-22.5 + 90 * i) * RAD, half = 45 * RAD;
    for (const k of [0, 1]) bend(b, line, q0 + k * half + 0.008, q0 + (k + 1) * half - 0.008, 5, { skip: [3, 7] }); add(n, 'red', 'ring');
    bend(b, [[2.5, -0.53], [3.19, -0.53], [3.19, 0.53], [2.5, 0.53]], q0, q0 + 2 * half, 8, { ends: false, worn: 0, skip: [1] }); add(n, 'black', 'core');
    // Ten teeth. Their gaps lie on every ninth degree, so a tooth of each pinion always finds one.
    const t0 = (-18 + 90 * i) * RAD, tooth = 9 * RAD, polar = (r, a) => [cos(a) * r, sin(a) * r], out = Array.from({ length: 9 }, (_, k) => polar(2.56, t0 + (k / 8) * 90 * RAD)), teeth = [];
    for (let k = 9; k >= 0; k--) { const a = t0 + (k + 0.5) * tooth; for (const [d, r] of [[0.37, 2.48], [0.17, 2.235], [-0.17, 2.235], [-0.37, 2.48]]) teeth.push(polar(r, a + d * tooth)); }
    b.plate([...out, polar(2.48, t0 + 90 * RAD), ...teeth, polar(2.48, t0)], -0.27, 0.27, { bevel: 0.018, band: 0.02 }); add(n, 'steel', 'teeth');
    for (const k of [0, 1]) { const a = q0 + (k + 0.5) * half, [x, y] = polar(BEAD, a); for (const s of [1, -1]) b.turned([[0.37, 0], [0.37, 0.07, 1], [0.33, 0.14, 1], [0.28, 0.14, 1], [0.25, 0.09], [0.25, -0.02]], 14, { at: seat([x, y, s * D], [0, 0, s]) }); } add(n, 'brass', 'socket', { axis: [[0, 0, 0], [0, 0, 1]] });
    // Four bolts hold the blocks to the core, two at each seam.
    for (const k of [0, 1]) for (const d of [-1, 1]) { const a = q0 + (k + 0.5) * half + d * 0.29, [x, y] = polar(BEAD, a); parts.push(...rivet(n, { at: [x, y, D], out: [0, 0, 1], r: 0.085, n: 8, gap: false })); }
    bend(b, [[3.14, -WIDE], [3.3, -WIDE], [3.36, -0.44], [3.36, 0.44], [3.3, WIDE], [3.14, WIDE]], q0, q0 + 2 * half, 18, { ends: false, skip: [5] });
    for (let k = 0; k < 6; k++) { const a = q0 + (k + 0.5) * 15 * RAD, w = 5 * RAD, z = WIDE + 0.04; bend(b, [[3.3, -z], [R - 0.08, -z], [R, 0.1 - z], [R, z - 0.1], [R - 0.08, z], [3.3, z]], a - w, a + w, 1, { cut: 0.04, band: 0.03, skip: [5] }); }
    const g = b.take(n, 'blue').geometry; g.deleteAttribute('edge'); own(n, rubber(g), 'tread');
  }

  // ---- the hub: an eight-sided block, forks at its slanted corners, the face from edge to edge
  b.block([...oct(1.24, 0.74, -0.56), ...oct(1.38, 0.82, -0.42), ...oct(1.38, 0.82, 0.5), ...oct(1.24, 0.74, 0.64)], { bevel: 0.05, band: 0.08 }); add('hub', 'red', 'hub');
  for (let i = 0; i < 4; i++) {
    const q = (45 + 90 * i) * RAD, M = at(0, 0, 0, 0, 0, q), hw = 0.47;
    b.block([[1.3, hw, 0.46], [1.3, hw, -0.46], [1.3, -hw, 0.46], [1.3, -hw, -0.46], [1.45, hw - 0.05, 0.41], [1.45, hw - 0.05, -0.41], [1.45, 0.05 - hw, 0.41], [1.45, 0.05 - hw, -0.41]], { at: M, bevel: 0.03 }); add('hub', 'black', 'fork foot');
    for (const s of [1, -1]) b.plate([[1.32, -0.37], [1.7, -0.33], [2.0, -0.25], [2.14, -0.11], [2.14, 0.11], [2.0, 0.25], [1.7, 0.33], [1.32, 0.37]], s > 0 ? 0.29 : -0.47, s > 0 ? 0.47 : -0.29, { at: M, bevel: 0.045, band: 0.05 }); add('hub', 'blue', 'fork');
    const p = [cos(q) * PIN, sin(q) * PIN];
    b.turned([[0.23, 0], [0.23, 0.07, 1], [0.2, 0.1, 1], [0.12, 0.11], [0.12, 0.17, 1], [0.08, 0.2, 1], [0, 0.2]], 8, { at: seat([...p, 0.47], [0, 0, 1], 0.4) }); b.turned([[0.2, 0], [0.2, 0.06, 1], [0.16, 0.1, 1], [0, 0.1]], 8, { at: seat([...p, -0.47], [0, 0, -1]) }); add('hub', 'brass', 'axle nut');
    b.plate(cog(NP, 0.345, 0.585, 0.78, 0.34), -0.24, 0.24, { bevel: 0.022, band: 0.02 }); b.turned([[0.24, -0.28], [0.24, 0.28]], 12, { at: at(0, 0, 0, PI / 2, 0, 0) }); add('pin' + i, 'brass', 'pinion', { axis: [[0, 0, 0], [0, 0, 1]] });
  }
  const FX = 1.27, FY = 1.22, fc = 0.25, Z = 1.05; b.box(0, 0, 0.72, 2.2, 2.12, 0.36, { bevel: 0.03 }); add('hub', 'black', 'face mount');
  b.plate([[-FX + fc, -FY], [FX - fc, -FY], [FX, -FY + fc], [FX, FY - fc], [FX - fc, FY], [-FX + fc, FY], [-FX, FY - fc], [-FX, -FY + fc]], 0.85, Z, { bevel: 0.055, band: 0.08 }); add('hub', 'yellow', 'face plate');
  [[-1.03, 0.98], [1.03, 0.98], [-1.03, -0.98], [1.03, -0.98]].forEach(([x, y], i) => parts.push(...screw('hub', { at: [x, y, Z], r: 0.1, spin: 0.4 + i * 1.3, n: 14 })));
  const face = makeFace('saw', { node: 'hub', size: 2.42, x: 0, y: 0.02, z: Z }); parts.push(...face.parts);
  // Behind: the gear cover, eight-sided like him, with one big brass nut where all four shafts meet.
  b.plate(circle(0.98, 8, 0, 0, PI / 8), -0.66, -0.5, { bevel: 0.045, band: 0.07 }); add('hub', 'red', 'cover'); b.turned([[0.4, 0], [0.4, 0.03, 1], [0.35, 0.06, 1], [0, 0.06]], 8, { at: seat([0, 0, -0.66], [0, 0, -1]) }); add('hub', 'brass', 'cover nut');
  for (let i = 0; i < 4; i++) { const q = (i * PI) / 2; parts.push(...rivet('hub', { at: [cos(q) * 0.72, sin(q) * 0.72, -0.655], out: [0, 0, -1], r: 0.09, h: 0.4, n: 8, gap: false })); }
  for (const s of [-1, 1]) { b.box(s * HIP[0], -1.4, HIP[2] - 0.06, 0.66, 0.2, 0.74, { bevel: 0.04 }); add('hub', 'black', 'hip block'); b.turned([[0, -0.3], [0.14, -0.27], [0.25, -0.16], [0.29, 0], [0.25, 0.14]], 10, { at: at(s * HIP[0], HIP[1] - 0.1, HIP[2]) }); add('hub', 'steel', 'hip ball', { axis: [[s * HIP[0], 0, 0], [0, 1, 0]] }); }

  // ---- legs. Every bone hangs down (-y) from its joint; the hinge at its lower end runs along x.
  const hinge = (y, w, r) => b.turned([[r * 0.5, -w], [r, -w, 1], [r + 0.02, -w + 0.03, 1], [r + 0.02, w - 0.03, 1], [r, w, 1], [r * 0.5, w]], 10, { at: at(0, y, 0, 0, 0, -PI / 2) });
  const slab = (y0, w0, d0, y1, w1, d1, x = 0) => b.block([[y0, w0, d0], [y1, w1, d1]].flatMap(([y, w, d]) => [-1, 1].flatMap((i) => [-1, 1].map((k) => [x + i * w, y, k * d]))), { bevel: 0.045, band: 0.07 });
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    const hx = s * HIP[0], hy = MID + HIP[1]; node('thigh' + n, [hx, hy, HIP[2]]); node('shin' + n, [hx, hy - THIGH, HIP[2]]); node('foot' + n, [s * 1.02, 0, 1.25]);
    b.turned([[0.2, -0.4], [0.33, -0.33, 1], [0.36, -0.17, 1], [0.32, -0.05, 1], [0.28, -0.05]], 12); add('thigh' + n, 'black', 'hip cup'); slab(-0.74, 0.3, 0.27, -0.25, 0.27, 0.26); for (const d of [-1, 1]) slab(-THIGH - 0.18, 0.075, 0.19, -0.66, 0.075, 0.26, d * 0.225); add('thigh' + n, 'blue', 'thigh');
    hinge(-THIGH, 0.35, 0.13); add('thigh' + n, 'brass', 'knee pin', { axis: [[0, -THIGH, 0], [1, 0, 0]] });
    hinge(0, 0.13, 0.2); slab(-0.84, 0.29, 0.27, -0.17, 0.135, 0.23); add('shin' + n, 'blue', 'shin'); b.turned([[0.12, -SHIN - 0.12], [0.18, -SHIN - 0.02], [0.2, -0.78]], 12); add('shin' + n, 'black', 'ankle');
    const foot = (w, back, mid, tip, y, nose = 0.8) => [[-w, y, back], [w, y, back], [w, y, mid], [w * nose, y, tip], [-w * nose, y, tip], [-w, y, mid]], F = 'foot' + n;
    b.plate(foot(...SOLE, 0).map(([X, , z]) => [X, -z]), 0.03, 0.17, { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.025 }); for (let i = 0; i < 4; i++) b.box(0, 0.022, -0.26 + i * 0.36, 0.9, 0.044, 0.18, { bevel: 0.012 }); add(F, 'black', 'sole');
    b.block([...foot(0.55, -0.47, 0.84, 1.12, 0.15), ...foot(0.565, -0.48, 0.82, 1.08, 0.42), ...foot(0.45, -0.42, 0.34, 0.5, 0.7, 0.86)], { bevel: 0.05, band: 0.08 }); b.block([[1, 0.68], [0, 0.93]].flatMap(([u, y]) => [-1, 1].flatMap((d) => [[d * (0.38 + 0.04 * u), y, -0.38 - 0.04 * u], [d * (0.38 + 0.04 * u), y, 0.33 + 0.05 * u]])), { bevel: 0.05, band: 0.07 }); add(F, 'blue', 'boot');
    // Steel toe: he stops himself with it.
    b.block([...foot(0.585, 0.7, 0.86, 1.155, 0.17), ...foot(0.595, 0.66, 0.84, 1.12, 0.43), ...foot(0.52, 0.52, 0.6, 0.78, 0.6, 0.84)], { bevel: 0.035, band: 0.05 }); add(F, 'steel', 'toe');
    b.turned([[0.29, 0.9], [0.3, 0.95, 1], [0.26, 0.99, 1], [0.2, 0.98]], 12); add(F, 'black', 'cuff');
  }
  node('star', [0, 7, 0]);

  // ---- props for "Helps": a cradle with two rollers, four little cars, four little ones
  node('stand', [0, 0, 0]); const rx = sin(ROLL) * (R + ROLLER), ry = MID + LIFT - cos(ROLL) * (R + ROLLER);
  for (const z of [-0.86, 0.86]) { b.box(0, 0.17, z, 4.5, 0.34, 0.42, { bevel: 0.06 }); for (const s of [-1, 1]) b.plate([[-0.42, 0.3], [0.42, 0.3], [0.24, ry - 0.02], [0.12, ry + 0.2], [-0.12, ry + 0.2], [-0.24, ry - 0.02]].map(([x, y]) => [x + s * rx, y]), z - 0.13, z + 0.13, { bevel: 0.04 }); } for (const s of [-1, 1]) b.box(s * 1.98, 0.17, 0, 0.42, 0.28, 1.5, { bevel: 0.05 }); add('stand', 'blue', 'cradle');
  for (const s of [-1, 1]) for (const z of [1, -1]) b.turned([[0.17, 0], [0.17, 0.05, 1], [0.13, 0.09, 1], [0, 0.09]], 8, { at: seat([s * rx, ry, z * 0.99], [0, 0, z]) }); add('stand', 'brass', 'roller nut');
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) { node('roll' + n, [s * rx, ry, 0]); b.turned([[0.1, -0.7], [0.3, -0.62, 1], [ROLLER, -0.56, 1], [ROLLER, 0.56, 1], [0.3, 0.62, 1], [0.1, 0.7]], 10, { at: at(0, 0, 0, PI / 2, 0, 0) }); for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI; b.box(cos(a) * 0.2, sin(a) * 0.2, 0.62, 0.1, 0.1, 0.06, { bevel: 0.015 }); } add('roll' + n, 'steel', 'roller', { axis: [[0, 0, 0], [0, 0, 1]] }); }
  const geo = () => b.take('all', 'blue').geometry, many = (g, m, n, name) => { const x = new T.InstancedMesh(g, m, n); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; own('all', x, name); return x; };
  const car = (() => { const w = 0.46, d = 0.36, T0 = -1.12, T1 = -0.66; b.block([[-w + 0.09, T0, -d + 0.07], [w - 0.09, T0, -d + 0.07], [-w + 0.09, T0, d - 0.07], [w - 0.09, T0, d - 0.07], [-w, T1, -d], [w, T1, -d], [-w, T1, d], [w, T1, d]], { bevel: 0.05 }); const tub = geo(); for (const s of [-1, 1]) { b.box(0, T1, s * d, 2 * w + 0.12, 0.13, 0.11, { bevel: 0.03 }); b.box(s * w, T1, 0, 0.11, 0.13, 2 * d, { bevel: 0.03 }); b.box(s * 0.44, -0.36, -0.2, 0.09, 0.64, 0.12, { bevel: 0.02 }); } b.box(0, -0.03, -0.2, 0.97, 0.12, 0.14, { bevel: 0.03 }); b.turned([[0.12, -0.55], [0.12, 0], [0.1, 0.04], [0, 0.04]], 8, { at: at(0, -0.02, 0, PI / 2, 0, 0) }); return many(...painted([[tub, '#1b3f9e'], [geo(), '#b98a35']]), 4, 'cars'); })();
  const kid = (() => { const e = (x, y, z, r, sx = 1, sy = 1, sz = 1, d = 1) => new T.IcosahedronGeometry(r, d).scale(sx, sy, sz).translate(x, y, z); const list = [[e(0, 0.3, 0, 0.3, 0.95, 1.1, 0.88, 2), '#efe3c4'], [e(0, 0.7, 0, 0.06, 1, 2, 1), '#58a82a']]; for (const s of [-1, 1]) list.push([e(s * 0.115, 0.38, 0.235, 0.055, 1, 1.35, 0.6), '#141014'], [e(s * 0.3, 0.22, 0.09, 0.09, 1, 1, 1), '#efe3c4'], [e(s * 0.1, 0.8, 0, 0.13, 1, 0.45, 0.6).rotateZ(0), '#58a82a']); return many(...painted(list), 5, 'little ones'); })();
  // ---- lamps in front, flat ones behind, and the sparks that jump from one to the next
  const beads = many(new T.SphereGeometry(0.265, 14, 7, 0, 2 * PI, 0, PI / 2).rotateX(PI / 2), lampSkin(), BEADS * 2, 'lamps'); beads.castShadow = false; beads.setColorAt(0, new T.Color(0, 0, 0)); beads.instanceColor.array.fill(0);
  const jumps = new T.BufferGeometry(), J = 7; jumps.setAttribute('position', new T.BufferAttribute(new Float32Array(BEADS * J * 2 * 3), 3)); { const I = []; for (let i = 0; i < BEADS; i++) for (let k = 0; k < J - 1; k++) { const o = (i * J + k) * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } jumps.setIndex(I); }
  const arcs = own('all', new T.Mesh(jumps, new T.MeshBasicMaterial({ color: '#ffe9a0', side: T.DoubleSide })), 'jumps'); arcs.frustumCulled = false; arcs.visible = false;

  const scars = marks(nodes, parts), keep = { red: 0.6, blue: 0.55, yellow: 0.7 }; for (const p of parts) if (keep[p.kind]) { const E = p.geometry.attributes.edge.array; for (let i = 0; i < E.length; i++) E[i] *= keep[p.kind]; }
  return { nodes, parts, face, beads, arcs, car, kid, marks: scars, mounts: [0, 1].map((i) => ({ node: 'hub', at: [cos((45 + 90 * i) * RAD) * PIN, sin((45 + 90 * i) * RAD) * PIN, 0.5], r: 0.65 })), core: { node: 'hub', at: [0, 0, Z], r: 1.25 }, sockets: [{ fx: 'stars', node: 'star', live: 'dizzy', o: { at: [0, 0, 0], r: 1.35, size: 0.32 } }] };
}
