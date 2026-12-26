// The dredger: a red box with a face, high up on three thin legs, and on its lid a crane that works. The turntable slews, a ram lifts the
// lattice jib, a rope runs from the drum over the pulley at its tip to the hook, and on the hook hangs a pail of slime.
// Mount: the eye where the pail hangs on the hook. It passes at the height of a fist every time he scoops.
// Joints: body > slew > jib > pulley, drum, ram, rod; body > thigh0..2 > shin > foot (0 right front, 1 left front, 2 back); all: hook, pail > tub, blob, splat.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin, key, many } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { goo, liquid, rope, Tube } from '../../kit/stuff.js';
import { Winch } from '../slinger/limbs.js';
import { splash, run, join, block } from '../slinger/slime.js';
import { marks } from './marks.js';
const { PI, cos, sin, hypot } = Math, both = [-1, 1];
export const MID = 5.95, HALF = [1.3, 1.02, 1.08], HIPS = [[-0.78, -1.06, 0.5], [0.78, -1.06, 0.5], [0, -1.06, -0.72]], THIGH = 2.5, SHIN = 2.5, ANKLE = 0.55, FEET = [[-1.8, 1.35], [1.8, 1.35], [0, -2.3]];
export const SLEW = 1.06, PIVOT = [0, 0.52, 0.34], JIB = 3.3, WHEEL = 0.3, DRUM = [0, 0.52, -0.52], LUFF = 0.38, RAM = [0, 0.1, 0.84], LUG = [0, -0.2, 1.22]; // in the turntable; LUG on the jib
export const EYE = 1.32, DEEP = 0.95, TUB = 0.98; // from the eye of the pail down to its hinge, from there to its bottom; its radius
const X = at(0, 0, 0, 0, PI / 2, 0), side = (b, l, x0, x1, o = {}, holes = []) => b.plate(l.map(([z, y]) => [-z, y]), x0, x1, { bevel: 0.035, ...o, at: X }, holes.map((h) => h.map(([z, y]) => [-z, y])));
const across = (b, l, y, z, n = 20, x = 0) => b.turned(l, n, { at: at(x, y, z, 0, 0, -PI / 2) });
const arc = (z, y, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [z + r * cos(a), y + r * sin(a)]; });
const cutBox = (w, h, d, c) => both.flatMap((i) => both.flatMap((j) => both.flatMap((k) => [[w - c, h, d - c], [w, h - c, d - c], [w - c, h - c, d]].map(([x, y, z]) => [i * x, j * y, k * z]))));
// The inside of the tub, a little smaller than its iron, for the slime.
const bowl = (r, h, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 + (i / n) * (PI / 2) * 0.86; return [r * cos(a) / cos(-PI / 2 + (PI / 2) * 0.86), h * (sin(a) + 1) / (1 + sin(-PI / 2 + (PI / 2) * 0.86)) - h]; });

export function makeModel() {
  const b = new Board(), parts = [], nodes = [], take = (...a) => parts.push(b.take(...a)), node = (name, parent, p, shade = name, turn) => nodes.push({ name, parent, at: p, shade, ...(turn ? { turn } : {}) });
  node('all', undefined, [0, 0, 0]); node('body', undefined, [0, MID, 0]);
  // ---- the box
  b.block(cutBox(...HALF, 0.24), { bevel: 0.05 }); take('body', 'red', 'box', { covered: (x, y, z) => z > 1.07 && Math.abs(x) < 0.94 && Math.abs(y) < 0.72 });
  b.turned([[0.86, SLEW - 0.06], [0.86, SLEW - 0.02, 1], [0.8, SLEW, 1], [0, SLEW]], 26); for (const [x, y, z] of HIPS) b.turned([[0.22, y - 0.06], [0.36, y + 0.02, 1], [0.36, y + 0.16]], 16, { at: at(x, 0, z) }); take('body', 'black', 'ring and hip cups');
  b.plate([[-1.0, -0.72], [-0.88, -0.84], [0.88, -0.84], [1.0, -0.72], [1.0, 0.72], [0.88, 0.84], [-0.88, 0.84], [-1.0, 0.72]], 1.04, 1.24, { bevel: 0.045 }); take('body', 'yellow', 'face plate');
  parts.push(...many([[-0.82, -0.68], [0.82, -0.68], [-0.82, 0.68], [0.82, 0.68]], (p, i) => screw('body', { at: [...p, 1.24], r: 0.078, spin: 0.7 + i * 1.3, n: 14 })));
  for (const s of both) for (const [y, z] of [[0.62, 0.7], [-0.62, 0.7], [0.62, -0.7], [-0.62, -0.7]]) parts.push(...rivet('body', { at: [s * HALF[0], y, z], out: [s, 0, 0], r: 0.085, kind: 'brass', n: 8, gap: false }));
  const face = makeFace('walker', { node: 'body', size: 1.82, z: 1.24, y: 0 }); parts.push(...face.parts);
  const k = key('walker', { parent: 'body', at: [0, 0.05, -HALF[2]], out: [0, 0, -1], size: 1.7 }); nodes.push(k.node); parts.push(...k.parts);
  // ---- turntable: two cheeks carry jib and drum
  node('slew', 'body', [0, SLEW, 0]);
  b.turned([[0.78, 0.0], [0.78, 0.12, 1], [0.72, 0.17, 1], [0, 0.17]], 26); take('slew', 'steel', 'turntable', { axis: [[0, 0, 0], [0, 1, 0]] });
  for (const s of both) side(b, [[-0.8, 0.12], [0.72, 0.12], [0.62, 0.42], ...arc(PIVOT[2], PIVOT[1] + 0.02, 0.26, 0.2, PI - 0.5, 6), ...arc(DRUM[2], DRUM[1], 0.24, 1.2, PI, 5), [-0.86, 0.3]], s > 0 ? 0.52 : -0.7, s > 0 ? 0.7 : -0.52, { bevel: 0.035 }); b.box(0, 0.2, RAM[2] - 0.08, 0.34, 0.2, 0.34, { bevel: 0.03 }); take('slew', 'red', 'cheeks');
  parts.push(...pin('slew', { from: [-0.7, PIVOT[1], PIVOT[2]], to: [0.7, PIVOT[1], PIVOT[2]], r: 0.1, caps: 0.19, kind: 'brass', n: 14 }), ...pin('slew', { from: [-0.7, DRUM[1], DRUM[2]], to: [0.7, DRUM[1], DRUM[2]], r: 0.07, caps: 0.13, n: 10 }));
  node('drum', 'slew', DRUM, 'slew'); across(b, [[0.08, -0.48], [0.4, -0.48, 1], [0.4, -0.41, 1], [0.24, -0.39], [0.24, 0.39], [0.4, 0.41, 1], [0.4, 0.48, 1], [0.08, 0.48]], 0, 0, 20); for (let i = 0; i < 6; i++) for (const s of both) b.turned([[0.045, 0], [0.045, 0.03, 1], [0, 0.035]], 6, { at: at(s * 0.48, 0.3 * sin(i * 1.047), 0.3 * cos(i * 1.047), 0, 0, -s * PI / 2) }); take('drum', 'brass', 'drum', { axis: [[0, 0, 0], [1, 0, 0]] });
  // ---- the jib: a square lattice, long and light
  node('jib', 'slew', PIVOT, 'jib', [-LUFF, 0, 0]);
  across(b, [[0.1, -0.4], [0.24, -0.4, 1], [0.24, 0.4, 1], [0.1, 0.4]], 0, 0, 16); b.block([[0.36, 0.2, 0.0], [0.36, -0.2, 0.0], [0.24, 0.21, 0.66], [0.24, -0.21, 0.66]].flatMap(([x, y, z]) => [[x, y, z], [-x, y, z]]), { bevel: 0.035 }); take('jib', 'red', 'jib foot');
  { const a = 0.6, c = JIB - 0.18, w = (z) => 0.23 - (z - a) * 0.035, N = 5, d = (c - a) / N, stick = (p, q, r) => { const P = new T.Vector3(...p), Q = new T.Vector3(...q), m = P.clone().add(Q).multiplyScalar(0.5), o = new T.Matrix4().compose(m, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), Q.clone().sub(P).normalize()), new T.Vector3(1, 1, 1)); b.box(0, 0, 0, r, r, P.distanceTo(Q), { at: o, bevel: 0.016 }); };
    for (const x of both) for (const y of both) stick([x * w(a), y * w(a), a], [x * w(c), y * w(c), c + 0.05], 0.088);
    for (let i = 0; i < N; i++) { const z0 = a + i * d, z1 = z0 + d, s = i % 2 ? 1 : -1; for (const e of both) { stick([e * w(z0), s * w(z0), z0], [e * w(z1), -s * w(z1), z1], 0.06); if (i % 2 || e > 0) stick([s * w(z0), e * w(z0), z0], [-s * w(z1), e * w(z1), z1], 0.05); } } } take('jib', 'yellow', 'lattice');
  for (const s of both) side(b, [[JIB - 0.34, 0.16], ...arc(JIB, 0, 0.19, 1.2, -1.2, 6), [JIB - 0.34, -0.16]], s > 0 ? 0.13 : -0.21, s > 0 ? 0.21 : -0.13, { bevel: 0.025 }); side(b, [[1.0, -0.14], [1.44, -0.14], ...arc(LUG[2], LUG[1] - 0.02, 0.11, 0, -PI, 5)], -0.09, 0.09, { bevel: 0.02 }); take('jib', 'red', 'jib head');
  parts.push(...pin('jib', { from: [-0.21, 0, JIB], to: [0.21, 0, JIB], r: 0.06, caps: 0.12, kind: 'brass', n: 12 }));
  node('pulley', 'jib', [0, 0, JIB]); across(b, [[0.05, -0.1], [WHEEL + 0.08, -0.1, 1], [WHEEL + 0.08, -0.07, 1], [WHEEL - 0.01, -0.03], [WHEEL - 0.01, 0.03], [WHEEL + 0.08, 0.07, 1], [WHEEL + 0.08, 0.1, 1], [0.05, 0.1]], 0, 0, 20); for (let i = 0; i < 4; i++) for (const s of both) b.turned([[0.04, 0], [0, 0.02]], 6, { at: at(s * 0.1, 0.2 * sin(i * 1.57), 0.2 * cos(i * 1.57), 0, 0, -s * PI / 2) }); take('pulley', 'brass', 'pulley', { axis: [[0, 0, 0], [1, 0, 0]] });
  // The ram under it: a cylinder on the turntable, a rod on the jib. Both lie along their own z.
  node('ram', 'slew', RAM); b.turned([[0.0001, -0.06], [0.1, -0.04], [0.13, 0.05, 1], [0.13, 0.5, 1], [0.1, 0.53, 1], [0.075, 0.53]], 14, { at: at(0, 0, 0, PI / 2, 0, 0) }); take('ram', 'black', 'cylinder');
  node('rod', 'jib', LUG); b.turned([[0.07, 0], [0.07, 0.62], [0, 0.62]], 10, { at: at(0, 0, 0, PI / 2, 0, 0) }); across(b, [[0.1, -0.12, 1], [0.1, 0.12, 1], [0, 0.12]], 0, 0, 10); take('rod', 'chrome', 'rod');
  // ---- three legs
  HIPS.forEach((h, i) => {
    const [H, S, A] = ['thigh', 'shin', 'foot'].map((x) => x + i); node(H, 'body', h); node(S, H, [0, -THIGH, 0]); node(A, S, [0, -SHIN, 0]);
    b.turned([[0.17, -THIGH + 0.3], [0.17, -0.62], [0.2, -0.58, 1], [0.2, -0.44, 1], [0.15, -0.38]], 14); take(H, 'blue', 'thigh'); b.turned([[0.0001, -0.33], [0.16, -0.28], [0.25, -0.17], [0.28, 0], [0.25, 0.14], [0.12, 0.26], [0.0001, 0.28]], 14); take(H, 'steel', 'hip ball', { axis: [[0, 0, 0], [0, 1, 0]] });
    // The knee: a brass clamp on the thigh with two ears, a brass barrel on the shin between them.
    b.turned([[0.17, -THIGH + 0.62], [0.27, -THIGH + 0.6, 1], [0.27, -THIGH + 0.36, 1], [0.17, -THIGH + 0.33]].reverse(), 14); for (const e of both) side(b, [[0.2, -THIGH + 0.5], ...arc(0, -THIGH, 0.27, 0, -PI, 8), [-0.2, -THIGH + 0.5]], e > 0 ? 0.17 : -0.3, e > 0 ? 0.3 : -0.17, { bevel: 0.03 }); for (const e of both) b.turned([[0.15, 0], [0.15, 0.05, 1], [0.08, 0.08], [0, 0.085]], 12, { at: at(e * 0.3, -THIGH, 0, 0, 0, -e * PI / 2) }); take(H, 'brass', 'knee clamp', { axis: [[0, -THIGH, 0], [0, 1, 0]] });
    across(b, [[0.08, -0.155], [0.25, -0.155, 1], [0.25, 0.155, 1], [0.08, 0.155]], 0, 0, 16); b.turned([[0.13, -0.6], [0.24, -0.58, 1], [0.24, -0.34, 1], [0.13, -0.18]], 14); take(S, 'brass', 'knee', { axis: [[0, 0, 0], [1, 0, 0]] });
    b.turned([[0.15, -SHIN + 0.3], [0.19, -SHIN + 0.34, 1], [0.19, -SHIN + 0.46, 1], [0.155, -SHIN + 0.5], [0.155, -0.56]], 14); take(S, 'blue', 'shin'); b.turned([[0.0001, -0.2], [0.14, -0.15], [0.2, 0], [0.16, 0.13], [0.12, 0.2], [0.12, 0.34]], 14, { at: at(0, -SHIN, 0) }); take(S, 'steel', 'ankle ball', { axis: [[0, -SHIN, 0], [0, 1, 0]] });
    // The foot: a blue bell on a brass ring, a sole of rubber under it.
    const Y = -ANKLE; b.turned([[0.62, Y + 0.16], [0.6, Y + 0.28, 0.6], [0.5, Y + 0.44], [0.34, Y + 0.55], [0.27, Y + 0.6, 1], [0.22, Y + 0.6, 1], [0.19, Y + 0.54]], 22); take(A, 'blue', 'foot'); b.turned([[0.6, Y + 0.05], [0.68, Y + 0.06, 1], [0.68, Y + 0.17, 1], [0.6, Y + 0.19]], 22); take(A, 'brass', 'foot ring', { axis: [[0, 0, 0], [0, 1, 0]] }); b.turned([[0, Y], [0.56, Y, 1], [0.6, Y + 0.05]], 18); take(A, 'black', 'sole');
  });
  // ---- the hook on the rope: a brass block with a swivel, a steel hook under it. Its origin is the end of the rope.
  node('hook', undefined, [0, 5, 3.4], 'hook'); b.turned([[0.0001, -0.42], [0.1, -0.4, 1], [0.2, -0.3, 1], [0.2, -0.1, 1], [0.1, 0.02, 1], [0.055, 0.06]], 14); take('hook', 'brass', 'hook block', { axis: [[0, 0, 0], [0, 1, 0]] });
  b.hose([[0, -0.38, 0], [0, -0.5, 0.02], [0, -0.6, 0.14], [0, -0.74, 0.14], [0, -0.82, 0], [0, -0.74, -0.14], [0, -0.62, -0.15]], 0.052, 8, { steps: 14 }); take('hook', 'steel', 'hook');
  // ---- the pail: two brass straps from one eye to the ends of its rim, the tub turns between them. Origin = the eye, where it hangs on the hook.
  node('pail', undefined, [0, 4.3, 3.4], 'pail'); b.plate(circle(0.2, 14), -0.055, 0.055, { bevel: 0.025 }, [circle(0.1, 10)]);
  for (const s of both) { b.block([[0.06, -0.1, 0.09], [0.2, -0.14, 0.09], [1.0, -EYE + 0.34, 0.09], [1.16, -EYE + 0.34, 0.09]].flatMap(([x, y, z]) => [[s * x, y, z], [s * x, y, -z]]), { bevel: 0.025 }); b.block([[1.0, -EYE + 0.4, 0.13], [1.16, -EYE + 0.4, 0.13], [1.0, -EYE - 0.16, 0.13], [1.16, -EYE - 0.16, 0.13]].flatMap(([x, y, z]) => [[s * x, y, z], [s * x, y, -z]]), { bevel: 0.03 }); b.turned([[0.13, 0], [0.13, 0.06, 1], [0.07, 0.1], [0, 0.1]], 12, { at: at(s * 1.16, -EYE, 0, 0, 0, -s * PI / 2) }); } take('pail', 'brass', 'straps');
  node('tub', 'pail', [0, -EYE, 0], 'pail');
  { const out = bowl(TUB, DEEP).map(([r, y]) => [Math.max(r, 0.0001), y + 0.12]), inn = bowl(TUB - 0.09, DEEP - 0.09).map(([r, y]) => [Math.max(r, 0.0001), y + 0.12]); b.turned([...out, [TUB + 0.03, 0.14, 1], [TUB + 0.03, 0.22, 1], [TUB - 0.02, 0.25, 1], [TUB - 0.09, 0.22, 1], ...inn.reverse()], 28); } take('tub', 'blue', 'tub');
  { const R = (y) => { const l = bowl(TUB, DEEP); let r = TUB; for (let i = 1; i < l.length; i++) if (y - 0.12 <= l[i][1] && y - 0.12 >= l[i - 1][1]) r = l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * (y - 0.12 - l[i - 1][1])) / (l[i][1] - l[i - 1][1]); return r; }; b.turned([[R(-0.42) - 0.02, -0.42], [R(-0.42) + 0.035, -0.42, 1], [R(-0.24) + 0.035, -0.24, 1], [R(-0.24) - 0.02, -0.24]], 28); for (const s of both) b.turned([[0.16, 0], [0.16, 0.1, 1], [0.08, 0.1]], 12, { at: at(s * (TUB - 0.03), 0, 0, 0, 0, -s * PI / 2) }); take('tub', 'brass', 'band', { axis: [[0, 0, 0], [0, 1, 0]] });
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * 0.785, r = R(-0.33) + 0.03; parts.push(...rivet('tub', { at: [sin(a) * r, -0.33, cos(a) * r], out: [sin(a), -0.35, cos(a)], r: 0.05, n: 6, gap: false })); } }
  // ---- slime: what is in the tub, what ran over its rim, one flying blob, the splash, the ribbon behind the swing
  const cast = (m) => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }, own = (nd, mesh, name) => { mesh.name = name; parts.push({ node: nd, mesh, name }); return mesh; }, slime = goo({});
  const juice = own('tub', liquid(new T.LatheGeometry(bowl(TUB - 0.1, DEEP - 0.1).map(([r, y]) => new T.Vector2(Math.max(r, 0.0001), y + 0.125)).concat([new T.Vector2(TUB - 0.1, 0.2)]), 28), {}), 'juice');
  const runs = own('tub', cast(new T.Mesh(join([...[0.3, 0.75, 1.9, 2.5, 3.5, 4.4, 5.5].map((a, i) => run(sin(a) * (TUB + 0.035), 0.24, cos(a) * (TUB + 0.035), [0.5, 0.8, 0.35, 0.95, 0.6, 0.42, 0.75][i], [0.075, 0.1, 0.06, 0.1, 0.08, 0.065, 0.09][i])), ...[[0.1, 0.05, 0.36, 0.1], [-0.32, 0.2, 0.26, 0.08], [0.36, -0.12, 0.2, 0.07]].map(([x, z, l, r]) => run(x, -DEEP + 0.2, z, l + 0.16, r)), new T.SphereGeometry(0.42, 12, 5, 0, 2 * PI, PI / 2, PI / 2).scale(1, 0.32, 1).translate(0, -DEEP + 0.17, 0)]), slime)), 'runs');
  node('blob', undefined, [0, 0, 0]); own('blob', cast(new T.Mesh(new T.SphereGeometry(0.42, 14, 10), slime)), 'blob'); node('splat', undefined, [0, 0, 0]); own('splat', cast(new T.Mesh(splash(8, 5), slime)), 'splat');
  const ribbon = new Tube(24, 0.27, slime, 7); own('all', ribbon.mesh, 'stream');
  // ---- ropes: one from the drum to the tip, one over the pulley down to the hook
  const hemp = rope({ color: '#c99e58' }), winch = new Winch({ c: DRUM, r: 0.24, wire: 0.042, long: 9, x: -0.1, n: 56, sides: 6, material: hemp }); own('slew', winch.mesh, 'rope to the tip'); const line = new Tube(56, 0.042, hemp, 6); own('all', line.mesh, 'rope to the hook');
  // ---- what he lifts once he is a friend
  const parcel = (w, h, d) => { const paint = (g, c) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }; return [paint(block(w, h, d, 0.2, 2), [0.78, 0.62, 0.40]), paint(new T.BoxGeometry(0.14, h + 0.04, d + 0.04), [0.5, 0.02, 0.02]), paint(new T.BoxGeometry(w + 0.04, h + 0.04, 0.14), [0.5, 0.02, 0.02])]; };
  const gifts = own('tub', cast(new T.Mesh(mergeGeometries([[0.78, 0.7, 0.7, -0.32, 0.1, 0.1, 0.3], [0.64, 0.6, 0.6, 0.38, 0.05, 0.16, -0.4], [0.56, 0.5, 0.52, 0.12, 0.16, -0.46, 0.9]].flatMap(([w, h, d, x, y, z, r]) => parcel(w, h, d).map((g) => g.applyMatrix4(at(x, y, z, 0.08, r, 0.06))))), new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.8, sheen: 0.4 }))), 'parcels'); gifts.visible = false;
  const scars = marks(nodes, parts), WEAR = { red: 0.92, blue: 0.86, yellow: 0.88 }; for (const p of parts) if (WEAR[p.kind]) { const e = p.geometry.attributes.edge; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * WEAR[p.kind]); }
  return { nodes, parts, face, winch, line, juice, runs, ribbon, gifts, marks: scars, mounts: [{ node: 'pail', at: [0, 0, 0], r: 0.5 }, { node: 'hook', at: [0, -0.2, 0], r: 0.4 }], core: { node: 'body', at: [0, 0, 1.24], r: 1 },
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 1.25, 0.2], r: 1.7, size: 0.4 } }] };
}
void hypot;
