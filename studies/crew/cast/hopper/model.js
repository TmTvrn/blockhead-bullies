// The hopper: a cast helmet of a body, hung on one axle between two enormous piston legs. The body can turn all the way round on that axle.
// All joints hang straight on `all` (acting.js carries every part itself, so any part can come off). Soles on y = 0, facing +z, his left is +x.
//   body   origin on the axle, belly to lid       plate  yellow face on its mount       pad   the rubber he lands on
//   thighL/R  origin on the axle, +y runs up to the knee; ends in a wide red knuckle    shinL/R  cylinder, origin on the knee pin, -y runs down
//   rodL/R    origin on the ankle, +y runs up into the cylinder                          pinL/R   the brass knee pin: the mount that holds his weapon
//   footL/R   boot, origin on the sole            halo   empty, over his head, for the stars     pip, post, lamp, spark: the props of Helps
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, seat } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { rubber } from '../../kit/stuff.js';
import { marks } from './marks.js';
const { PI, sin, cos } = Math;
export const HIGH = 2.5, HIP = 1.63, OUT = 0.71, THIGH = 2.6, SHIN = [3.2, 4.1, 5.6], ANKLE = 0.8, FOOT = 2.2; // SHIN: shortest, at rest, longest (the rod slides)
export const SOLE = [0.74, -0.88, 0.8, 1.5]; // of a boot: half width, heel, where the nose begins, tip
export const POST = [-3.7, 9.65, -1.5], LAMP = [-1.35, 9.05, 0.15];
const EMPTY = 2, side = at(0, 0, 0, 0, -PI / 2, 0); // a plate drawn in (z, y), thick along -x
const oct = (r, y, n = 8, o = PI / 8) => circle(r, n, 0, 0, o).map(([x, z]) => [x, y, z]);

export function makeModel() {
  const nodes = [{ name: 'all', at: [0, 0, 0] }], parts = [], b = new Board();
  const node = (name, p) => nodes.push({ name, parent: 'all', at: p }), add = (n, kind, name, o) => parts.push(b.take(n, kind, name, o)), own = (n, mesh, name) => { mesh.name = name; parts.push({ node: n, mesh, name }); return mesh; };
  for (let i = 0; i < EMPTY; i++) node('spare' + i, [0, 0, 0]);
  node('body', [0, HIGH, 0]); node('plate', [0, HIGH, 1.22]); node('pad', [0, HIGH + 1.44, 0]); node('halo', [0, HIGH + 2.2, 0]);
  const X = [1, 0, 0], O = [0, 0, 0], round = (n) => ({ axis: [O, n] });

  // ---- body: lid and tub, dark seam between them
  const wide = 1.35, sq = (w, y, f, k) => [[w, y, f], [-w, y, f], [w, y, k], [-w, y, k]];
  b.block([...sq(wide, -0.2, 1.22, -1.22), ...sq(wide, 0.72, 1.22, -1.22), ...sq(1.02, 1.44, 0.72, -0.72)], { bevel: 0.055, band: 0.08 }); add('body', 'red', 'lid');
  b.block([...sq(wide, -0.29, 1.22, -1.22), ...sq(wide, -0.76, 1.22, -1.22), ...sq(1.02, -1.36, 0.74, -0.74)], { bevel: 0.055, band: 0.08 }); add('body', 'red', 'tub');
  b.box(0, -0.245, 0, 2.6, 0.3, 2.34, { bevel: 0.01 }); b.box(0, -1.37, 0, 1.5, 0.1, 1.06, { bevel: 0.025 }); add('body', 'black', 'seam');
  // The axle: a black bearing plate on each flank, a steel shaft, a brass collar.
  for (const s of [-1, 1]) {
    const M = seat([s * 1.35, 0, 0], [s, 0, 0], PI / 8); b.block([...oct(0.86, -0.05), ...oct(0.86, 0.03)], { at: M, bevel: 0.02 }); add('body', 'black', 'bearing');
    b.turned([[0.5, 0.02], [0.5, 0.05, 1], [0.46, 0.066, 1], [0.3, 0.066], [0.3, 0.4]], 18, { at: M }); add('body', 'steel', 'shaft', round(X));
    for (let i = 0; i < 4; i++) { const q = PI / 4 + (i * PI) / 2; parts.push(...rivet('body', { at: [s * 1.38, sin(q) * 0.67, cos(q) * 0.67], out: [s, 0, 0], r: 0.075, n: 8, gap: false })); }
  }
  // Behind: one bolted hatch. On top: the ring that holds the crash pad.
  b.plate(circle(0.62, 8, 0, 0.24, PI / 8), 1.2, 1.33, { at: at(0, 0, 0, 0, PI, 0), bevel: 0.045, band: 0.07 }); add('body', 'red', 'hatch'); b.plate(circle(0.7, 8, 0, 0.24, PI / 8), 1.16, 1.25, { at: at(0, 0, 0, 0, PI, 0), bevel: 0.02 }); b.plate(circle(0.3, 8, 0, 0.24, PI / 8), 1.3, 1.36, { at: at(0, 0, 0, 0, PI, 0), bevel: 0.02 }); add('body', 'black', 'hatch seat');
  for (let i = 0; i < 4; i++) { const q = PI / 4 + (i * PI) / 2; parts.push(...rivet('body', { at: [sin(q) * 0.45, 0.24 + cos(q) * 0.45, -1.33], out: [0, 0, -1], r: 0.075, n: 8, gap: false })); }
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) parts.push(...rivet('body', { at: [x * 0.86, 1.44, z * 0.55], out: [0, 1, 0], r: 0.075, n: 8, gap: false }));
  b.block([...oct(0.74, 1.4), ...oct(0.74, 1.5)], { bevel: 0.02 }); add('body', 'brass', 'pad ring');
  { const l = [[0.0, 0.02], [0.6, 0.02]]; for (const y of [0.05, 0.21]) l.push([0.66, y], [0.71, y + 0.04, 1], [0.71, y + 0.1, 1], [0.63, y + 0.15]); l.push([0.5, 0.42, 1], [0, 0.42]); b.turned(l, 8, { at: at(0, 0, 0, 0, PI / 8, 0) }); const g = b.take('pad', 'blue').geometry.toNonIndexed(); g.computeVertexNormals(); own('pad', rubber(g), 'pad'); }

  // ---- the face on its mount
  const f = 1.08, c = 0.25, Z = 0.27; b.box(0, 0, 0.04, 1.98, 1.98, 0.2, { bevel: 0.03 }); add('plate', 'black', 'mount');
  b.plate([[-f + c, -f], [f - c, -f], [f, -f + c], [f, f - c], [f - c, f], [-f + c, f], [-f, f - c], [-f, -f + c]], 0.09, Z, { bevel: 0.055, band: 0.08 }); add('plate', 'yellow', 'face plate');
  [[-0.85, 0.85], [0.85, 0.85], [-0.85, -0.85], [0.85, -0.85]].forEach(([x, y], i) => parts.push(...screw('plate', { at: [x, y, Z], r: 0.1, spin: 0.4 + i * 1.3, n: 14 })));
  const face = makeFace('saw', { node: 'plate', size: 2.02, x: 0, y: 0.02, z: Z }); parts.push(...face.parts);

  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    const [t, k, r, p, F] = ['thigh', 'shin', 'rod', 'pin', 'foot'].map((x) => x + n);
    node(t, [s * HIP, HIGH, 0]); node(k, [s * (HIP + OUT), HIGH + 2, -1.6]); node(r, [s * FOOT, ANKLE, 0]); node(p, [s * (HIP + OUT), HIGH + 2, -1.6]); node(F, [s * FOOT, 0, 0]);
    // Thigh: a flat cast lever, wide at the axle, with a raised rib; its end is a red knuckle as broad as a fist.
    const lever = (g) => [[-0.34 + g, -0.52 + g * 0.6], [0.34 - g, -0.52 + g * 0.6], [0.56 - g, -0.22 + g * 0.4], [0.56 - g, 0.3], [0.38 - g, 2.15 - g], [-0.38 + g, 2.15 - g], [-0.56 + g, 0.3], [-0.56 + g, -0.22 + g * 0.4]];
    b.plate(lever(0), -0.18, 0.18, { at: side, bevel: 0.045, band: 0.07 }); b.plate([[-0.2, 0.74], [0.2, 0.74], [0.17, 1.95], [-0.17, 1.95]], -0.235, 0.235, { at: side, bevel: 0.035 }); add(t, 'blue', 'thigh');
    // From inside to outside: the knuckle reaches over the body, which turns below it.
    b.block([[-0.56, 0.42], [0.235, 0.52]].flatMap(([x, q]) => [[-q * 0.55, -q * 1.12], [q * 0.55, -q * 1.12], [q, -q * 0.6], [q, q * 0.6], [q * 0.55, q * 1.05], [-q * 0.55, q * 1.05], [-q, q * 0.6], [-q, -q * 0.6]].map(([z, y]) => [s * x, THIGH + y, z])), { bevel: 0.055, band: 0.08 }); add(t, 'red', 'knuckle');
    b.turned([[0.4, 0.17], [0.4, 0.25, 1], [0.34, 0.3, 1], [0.24, 0.31], [0.22, 0.36, 1], [0, 0.37]], 14, { at: seat(O, [s, 0, 0]) }); add(t, 'brass', 'hub', round(X));
    { const M = seat([s * 0.2, THIGH, 0], [s, 0, 0]); b.turned([[0.36, 0], [0.36, 0.09, 1], [0.32, 0.1, 1], [0.2, 0.1], [0.2, 0.05], [0, 0.05]], 14, { at: M }); add(t, 'steel', 'race', round(X)); }

    // Shin: eye and cylinder in one casting, two hoops, a brass gland where the rod comes out.
    b.block([...circle(0.5, 8, 0, 0, PI / 8).flatMap(([z, y]) => [[-0.36, y, z], [0.36, y, z]])], { bevel: 0.055, band: 0.08 });
    b.block([...oct(0.36, -0.36), ...oct(0.5, -0.72), ...oct(0.5, -2.2), ...oct(0.44, -2.32)], { bevel: 0.045, band: 0.07 }); add(k, 'blue', 'cylinder');
    for (const y of [-0.86, -2.04]) b.block([...oct(0.545, y - 0.085), ...oct(0.545, y + 0.085)], { bevel: 0.025 }); add(k, 'red', 'hoops');
    b.turned([[0.21, -2.72], [0.3, -2.72, 1], [0.34, -2.68, 1], [0.34, -2.54, 1], [0.42, -2.5, 1], [0.42, -2.34, 1], [0.38, -2.3]], 16); add(k, 'brass', 'gland', round([0, 1, 0]));
    { const M = seat([s * 0.36, 0, 0], [s, 0, 0]); b.turned([[0.4, -0.02], [0.4, 0.03, 1], [0.36, 0.05, 1], [0.2, 0.05]], 16, { at: M }); add(k, 'steel', 'pin seat', round(X)); }
    // The knee pin: big brass head with a slot and a T-grip you can knock out.
    { const M = seat([s * 0.4, 0, 0], [s, 0, 0], PI / 8); b.block([...oct(0.33, 0), ...oct(0.33, 0.13), ...oct(0.24, 0.2)], { at: M, bevel: 0.03 }); b.box(0, 0.27, 0, 0.5, 0.2, 0.17, { at: seat([s * 0.4, 0, 0], [s, 0, 0], 0.5), bevel: 0.035 }); b.turned([[0, -1.0], [0.15, -1.0, 1], [0.17, -0.96, 1], [0.17, 0]], 12, { at: M }); add(p, 'brass', 'knee pin', round(X)); }

    // Rod: steel, with its fork and ball at the ankle.
    b.turned([[0.19, 0.1], [0.19, 3.28, 1], [0.15, 3.32, 1], [0, 3.32]], 14); b.turned([[0.2, 0.2], [0.33, 0.24, 1], [0.33, 0.36, 1], [0.27, 0.4, 1], [0.18, 0.41]], 14); b.turned([[0, -0.3], [0.17, -0.26], [0.28, -0.14], [0.31, 0], [0.27, 0.14], [0.17, 0.25]], 14); add(r, 'steel', 'rod', round([0, 1, 0]));

    // Boot: broad and heavy, a square block on a low one; the steel nose is what he lands with.
    const [w, back, mid, tip] = SOLE, foot = (g, y, nose = 0.8, h = 0, m = 0) => [[-w + g, y, back + g + h], [w - g, y, back + g + h], [w - g, y, mid - g - m], [(w - g) * nose, y, tip - g - m], [-(w - g) * nose, y, tip - g - m], [-w + g, y, mid - g - m]];
    b.plate(foot(0, 0).map(([x, , z]) => [x, -z]), 0.03, 0.13, { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.02 }); for (let i = 0; i < 4; i++) b.box(0, 0.025, -0.6 + i * 0.52, 1.14, 0.05, 0.3, { bevel: 0.012 }); add(F, 'black', 'sole');
    b.block([...foot(0.02, 0.12), ...foot(0.03, 0.46), ...foot(0.17, 0.78, 0.86, 0, 0.42)], { bevel: 0.055, band: 0.08 }); b.block([[0.47, 0.74], [0.54, 1.04]].flatMap(([q, y]) => [[-q, y, -q - 0.08], [q, y, -q - 0.08], [q, y, q + 0.02], [-q, y, q + 0.02]]), { bevel: 0.05, band: 0.07 }); add(F, 'blue', 'boot');
    b.block([[0.1, 0.115, 0.5, 1.13], [0.1, 0.115, -0.03, 1.545], [0.49, 0.47, 0.5, 1.13], [0.49, 0.47, 0, 1.53]].flatMap(([, y, e, z], i) => { const h = z > 1.2 ? w * 0.8 + 0.02 : w * 0.9 + 0.05; void e; void i; return [[-h, y, z], [h, y, z]]; }), { bevel: 0.035 }); add(F, 'steel', 'toe cap');
    b.block([...oct(0.42, 1.0), ...oct(0.42, 1.09)], { bevel: 0.02 }); add(F, 'black', 'cuff');
    for (const d of [-1, 1]) parts.push(...screw(F, { at: [d * 0.515, 0.9, -0.05], out: [d, -0.2, 0], r: 0.09, spin: d + s, n: 12, gap: false }));
  }

  // ---- Helps: a tall lamp, and the little one who has to light it
  node('post', [POST[0], 0, POST[2]]); node('pip', [0, HIGH + 1.9, 0]); node('lamp', LAMP); node('spark', LAMP);
  b.block([...oct(0.62, 0), ...oct(0.62, 0.16), ...oct(0.36, 0.5)], { bevel: 0.04 }); b.block([...oct(0.19, 0.4), ...oct(0.14, POST[1])], { bevel: 0.03 }); { const d = [LAMP[0] - POST[0], 0, LAMP[2] - POST[2]], q = Math.atan2(d[0], d[2]), l = Math.hypot(d[0], d[2]); b.box(0, 0, l / 2, 0.22, 0.26, l + 0.3, { at: at(0, POST[1], 0, 0, q, 0), bevel: 0.04 }); b.box(0, 0, 0, 0.2, 0.24, 1.5, { at: at(0, POST[1] - 0.55, 0, 0, q, 0).multiply(at(0, 0, 0.45, -0.85, 0, 0)), bevel: 0.04 }); } add('post', 'blue', 'post');
  b.block([...oct(0.3, 0.46), ...oct(0.44, 0.14), ...oct(0.44, 0.06)], { bevel: 0.03 }); b.turned([[0.05, 0.4], [0.05, 0.62]], 8); b.block([...oct(0.3, -0.52), ...oct(0.3, -0.44)], { bevel: 0.02 }); for (let i = 0; i < 4; i++) { const q = PI / 4 + (i * PI) / 2; b.box(sin(q) * 0.31, -0.2, cos(q) * 0.31, 0.06, 0.56, 0.06, { bevel: 0.01 }); } add('lamp', 'brass', 'lamp');
  // Pip: a blue cube with boots, a steel cap and a stick with a wick on it.
  b.box(0, 0.42, 0, 0.56, 0.5, 0.5, { bevel: 0.045 }); for (const s of [-1, 1]) b.box(s * 0.16, 0.08, 0.06, 0.22, 0.16, 0.36, { bevel: 0.03 }); add('pip', 'red', 'pip');
  for (const s of [-1, 1]) b.box(s * 0.12, 0.47, 0.252, 0.075, 0.13, 0.01, { bevel: 0.002 }); add('pip', 'ink', 'pip eyes');
  b.box(-0.36, 0.62, 0.05, 0.13, 0.34, 0.15, { at: at(0, 0, 0, 0, 0, 0.12), bevel: 0.03 }); b.box(-0.42, 0.98, 0.05, 0.07, 0.95, 0.07, { bevel: 0.015 }); add('pip', 'blue', 'pip stick');

  // ---- light of his own: the seam when the pressure is up, the lamp, the wick, and the shadow that comes before him
  const glow = (g, more) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0, ...more })); m.castShadow = m.receiveShadow = false; return m; }, lights = {};
  { const P = [], R = [[1.352, 1.224], [1.352, -1.224], [-1.352, -1.224], [-1.352, 1.224]]; for (let i = 0; i < 4; i++) { const [a, c] = [R[i], R[(i + 1) % 4]]; const v = [[a[0] * 0.985, -0.275, a[1] * 0.985], [c[0] * 0.985, -0.275, c[1] * 0.985], [c[0] * 0.985, -0.215, c[1] * 0.985], [a[0] * 0.985, -0.215, a[1] * 0.985]]; for (const j of [0, 1, 2, 0, 2, 3]) P.push(...v[j]); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); lights.seam = own('body', glow(g, { side: T.DoubleSide }), 'seam light'); }
  lights.lamp = own('lamp', glow(new T.OctahedronGeometry(0.26, 1).scale(0.9, 0.95, 0.9).translate(0, -0.18, 0)), 'lamp light');
  lights.wick = own('pip', glow(new T.OctahedronGeometry(0.11, 0).translate(-0.42, 1.5, 0.05)), 'wick');
  const soft = (rgb) => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float k;varying vec2 u;void main(){float r=length(u);float a=smoothstep(1.,.62,r)*(.8+.2*smoothstep(.5,.75,r));gl_FragColor=vec4(${rgb},a*k);}` });
  node('spot', [0, 0.02, 0]); lights.spot = own('spot', new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), soft('.02,.02,.03')), 'coming shadow'); lights.spot.renderOrder = 2;
  return { nodes, parts, face, lights, marks: marks(nodes, parts), core: { node: 'plate', at: [0, 0, Z], r: 1.05 }, mounts: [{ node: 'shinL', at: [0.6, 0, 0], r: 0.6 }, { node: 'shinR', at: [-0.6, 0, 0], r: 0.6 }], sockets: [
    { fx: 'stars', node: 'halo', live: 'dizzy', o: { at: O, r: 1.35, size: 0.34 } },
    { fx: 'steam', node: 'shinL', live: 'jetL', o: { at: [0, -2.62, -0.3], dir: [0.4, 0.1, -1], r: 0.16 } }, { fx: 'steam', node: 'shinR', live: 'jetR', o: { at: [0, -2.62, -0.3], dir: [-0.4, 0.1, -1], r: 0.16 } },
  ] };
}
