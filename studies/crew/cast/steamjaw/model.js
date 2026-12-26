// Steamjaw: one huge hinged jaw on two bird legs, with a rubber bellows full of steam for a back.
// Drawn standing at rest in his own space (soles on y = 0, facing +z, mouth shut) and moved into the space of its joint by `add`.
//
// Joints: all > body (between the hips) > lower and upper (both on the ONE hinge line H), cap (end of the bellows, slides on two rods), pin (left half of the
//   hinge axle with its boss: the mount). lower > tongue, baby, dentlow (lower teeth on their rail). upper > denture (lip and teeth, comes off in one piece), lid, needle, cylL/cylR > rodL/rodR.
//   all > snack (the bent bolt he always chews), crumb, thighL.., shinL.., footL...
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, bolt } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { rubber } from '../../kit/stuff.js';
import { marks } from './marks.js';
const { sin, cos, PI, abs, sign, max, min, pow } = Math;
export const H = [0, 3.1, -0.3], BODY = [0, 2.0, -0.35], HIPX = 0.82, FOOTX = 0.92, ANKLE = 0.86, THIGH = 0.86, SHIN = 0.86;
export const PEG = [1.88, 4.4, 1.15], EYE = [1.88, 2.25, 1.25]; // steam cylinder: where it hangs on the upper jaw, where its rod holds the lower one
export const ROD = Math.hypot(PEG[1] - EYE[1], PEG[2] - EYE[2]);
export const SOLE = [0.52, -0.62, 0.72, 1.12]; // half width, heel, where the nose begins, tip (from the ankle)
export const SKIN = { z: -1.32, y: 3.12, long: 0.92, r: 1.0 }; // the bellows: front end, middle, length at rest
export const MOUTH = [0, 2.42, 1.75]; // where the bolt lies when he has it
const LOW = [[0.98, 1.24], [1.28, 1.58]]; // ears of the lower and of the upper jaw, from the middle outwards
const side = at(0, 0, 0, 0, -PI / 2, 0), flat = at(0, 0, 0, -PI / 2, 0, 0); // plates drawn in [z, y] with x = -depth; plates drawn in [x, -z] lying down
// Outline of both jaws from above: straight sides, cut corners, front. `d` = how far inside.
const jaw = (d, back = 0.3) => [[-1.6 + d, back], [1.6 - d, back], [1.6 - d, 2.78 - d * 0.4], [1.24 - d * 0.6, 3.16 - d], [-1.24 + d * 0.6, 3.16 - d], [-1.6 + d, 2.78 - d * 0.4]].map(([x, z]) => [x, -z]);

export function makeModel() {
  const W = { all: [0, 0, 0], body: BODY, lower: H, upper: H, denture: [0, 3.55, 2.4], dentlow: [0, 2.8, 2.4], cap: [0, SKIN.y, SKIN.z - SKIN.long], pin: [1.0, H[1], H[2]], tongue: [0, 2.2, 0.62], baby: [0, 2.96, 1.95], lid: [-0.62, 6.62, 1.25], needle: [0.62, 6.72, 1.9], snack: MOUTH, crumb: [1.5, 3.1, 2.0] };
  const nodes = [], parts = [], b = new Board();
  const node = (name, parent, shade = name) => { const w = W[name], p = W[parent] ?? [0, 0, 0]; nodes.push({ name, parent, at: w.map((v, i) => v - p[i]), shade }); };
  const local = (name, p) => p.map((v, i) => v - W[name][i]);
  const add = (name, kind, label = kind, o = {}) => { const p = b.take(name, kind, label, o.axis ? { ...o, axis: [local(name, o.axis[0]), o.axis[1]] } : o); p.geometry.translate(...W[name].map((v) => -v)); parts.push(p); return p; };
  const own = (name, mesh, label) => { mesh.name = label; parts.push({ node: name, mesh, name: label }); return mesh; };
  const fix = (make, name, p, o) => parts.push(...make(name, { at: local(name, p), ...o }));
  node('all'); node('body', 'all'); node('lower', 'body'); node('upper', 'body'); node('cap', 'body'); node('pin', 'body'); node('tongue', 'lower'); node('baby', 'lower'); node('denture', 'upper', 'upper'); node('dentlow', 'lower', 'lower'); node('lid', 'upper'); node('needle', 'upper'); node('snack', 'all'); node('crumb', 'all');

  // ---- chassis: a red hinge block, a black throat in front, a flange for the bellows behind, black hips below
  b.plate([[-0.02, 3.95], [-1.12, 3.95], [-1.12, 1.98], [-0.86, 1.78], [-0.2, 1.78], [-0.02, 2.0]].map(([z, y]) => [z, y]), -0.94, 0.94, { at: side, bevel: 0.05, band: 0.1 }); add('body', 'red', 'chassis');
  b.box(0, 3.98, -0.56, 1.5, 0.16, 0.8, { bevel: 0.035 }); b.box(0, 1.78, -0.42, 2.0, 0.24, 0.7, { bevel: 0.04 }); add('body', 'black', 'saddle');
  b.plate([[-0.86, 2.02], [0.86, 2.02], [0.86, 3.62], [0.62, 3.86], [-0.62, 3.86], [-0.86, 3.62]], -0.06, 0.07, { bevel: 0.035 }, [circle(0.6, 24, 0, 2.94)]); add('body', 'black', 'throat plate');
  b.turned([[0.62, 0.0], [0.7, 0.03, 1], [0.7, 0.1, 1], [0.64, 0.14, 1], [0.56, 0.14, 1], [0.54, 0.06]], 24, { at: at(0, 2.94, 0.05, PI / 2) }); add('body', 'brass', 'throat ring', { axis: [[0, 2.94, 0], [0, 0, 1]] });
  b.turned([[0.6, 0], [0, 0]], 24, { at: at(0, 2.94, -0.02, PI / 2) }); add('body', 'dark', 'throat');
  for (const q of [-0.32, 0, 0.32]) b.box(q, 2.94, 0.06, 0.09, 1.16 - abs(q) * 0.9, 0.08, { bevel: 0.015 }); add('body', 'steel', 'throat bars');
  const oct = (w, h, c, y = SKIN.y) => [[-w + c, y - h], [w - c, y - h], [w, y - h + c], [w, y + h - c], [w - c, y + h], [-w + c, y + h], [-w, y + h - c], [-w, y - h + c]];
  b.plate(oct(1.42, 1.06, 0.42), -1.36, -1.08, { bevel: 0.045, band: 0.09 }); add('body', 'red', 'flange');
  // Two rods carry the end of the bellows; the brass knobs say how far it may go.
  for (const s of [-1, 1]) {
    b.turned([[0.075, 0], [0.075, 2.3]], 12, { at: at(s * 1.2, SKIN.y, -1.3, -PI / 2) }); add('body', 'chrome', 'guide rod', { axis: [[s * 1.2, SKIN.y, 0], [0, 0, 1]] });
    b.turned([[0.13, 1.28], [0.16, 1.31, 1], [0.16, 1.42, 1], [0.12, 1.47, 1], [0.07, 1.47]], 14, { at: at(s * 1.2, SKIN.y, 0, -PI / 2) }); b.turned([[0.07, 2.26], [0.13, 2.27, 1], [0.15, 2.32, 1], [0.15, 2.42, 1], [0.1, 2.48, 1], [0, 2.49]].map(([r, y, e]) => [r, y + 1.24, e]), 14, { at: at(s * 1.2, SKIN.y, 0, -PI / 2) }); add('body', 'brass', 'rod knob', { axis: [[s * 1.2, SKIN.y, 0], [0, 0, 1]] });
    fix(rivet, 'body', [s * 0.98, SKIN.y + 0.78, -1.08], { out: [0, 0, 1], r: 0.09, gap: false, n: 7 });
    // Hip: a clevis under the chassis.
    for (const d of [-0.32, 0.32]) { b.block([[-1, 2.08], [1, 2.08], [-0.75, 1.76], [0.75, 1.76]].flatMap(([k, y]) => [-0.055, 0.055].map((o) => [s * HIPX + d + o, y, BODY[2] + k * 0.2])), { bevel: 0.02 }); }
    add('body', 'black', 'hip');
  }

  // His teeth are cared for: clean light steel, dark only where they grow out of the lip, honed edges and tips.
  const teeth = (name, y0, up, h, label) => { const p = b.take(name, 'steel', label), g = p.geometry, P = g.attributes.position, E = g.attributes.edge, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const u = max(0, min(1, ((P.getY(i) - y0) * up) / h)), k = 0.22 + 0.6 * min(1, u / 0.3) + 0.2 * u * u, e = E.getX(i) * min(1, 0.25 + u * 3); C[i * 3] = k + (1 - k) * e; C[i * 3 + 1] = k * 0.99 + (1 - k) * e; C[i * 3 + 2] = k * 0.985 + (1 - k) * e; } g.setAttribute('color', new T.BufferAttribute(C, 3)); g.translate(...W[name].map((v) => -v)); const m = new T.Mesh(g, toothSteel()); m.castShadow = m.receiveShadow = true; return own(name, m, label); };

  // ---- lower jaw: a heavy scoop
  const wall = (p, q, y0, y1, thick, lean) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), n = [-dz / l, dx / l], c = []; for (const [y, k] of [[y0, lean], [y1, 0]]) for (const [a, e] of [[p, 0], [q, 0], [q, 1], [p, 1]]) c.push([a[0] + n[0] * (k + e * thick), y, a[1] + n[1] * (k + e * thick)]); return c; };
  const O = [[-1.6, 0.36], [-1.6, 2.78], [-1.24, 3.16], [1.24, 3.16], [1.6, 2.78], [1.6, 0.36]].reverse(); // round the front, inside to the left of the way
  // The shell in five panels, each a wall that leans out; seams at the corners.
  const lean = 0.2, foot = O.map(([x, z]) => [sign(x) * (abs(x) - lean * (abs(x) > 1.3 ? 1 : 0.6)), z > 0.4 ? z - lean : z]);
  const inn = (t) => O.map(([x, z]) => [sign(x) * (abs(x) - (abs(x) > 1.3 ? t : t * 0.55)), z > 3 ? z - t : z > 2 ? z - t * 0.55 : z]);
  for (let i = 0; i < 5; i++) { const I = inn(0.3), J = foot.map(([x, z], k) => [x - (O[k][0] - I[k][0]), z - (O[k][1] - I[k][1])]); b.block([[O[i], 2.66], [O[i + 1], 2.66], [I[i], 2.66], [I[i + 1], 2.66], [foot[i], 1.72], [foot[i + 1], 1.72], [J[i], 1.72], [J[i + 1], 1.72]].map(([[x, z], y]) => [x, y, z]), { bevel: 0.045, band: 0.09 }); }
  b.box(0, 2.02, 0.52, 2.7, 0.62, 0.34, { bevel: 0.04 }); add('lower', 'blue', 'lower jaw');
  b.plate(jaw(0.42, 0.42), 1.74, 1.98, { at: flat, bevel: 0.03 }); for (const z of [0.95, 1.5, 2.05, 2.6]) b.box(0, 1.98, z, 1.9, 0.08, 0.16, { bevel: 0.02 }); add('lower', 'black', 'mouth floor');
  b.plate([[-0.9, -0.9], [0.9, -0.9], [0.72, -2.7], [-0.72, -2.7]], 1.66, 1.8, { at: flat, bevel: 0.035 }); add('lower', 'chrome', 'skid'); // his chin slides on this
  const rim = (y0, y1, out, hole, name) => { b.plate(jaw(-out, 0.34), y0, y1, { at: flat, bevel: 0.035, band: 0.06 }, [jaw(hole, 0.62)]); return name; };
  rim(2.62, 2.8, 0.05, 0.5); add('lower', 'brass', 'lower lip');
  for (const s of [-1, 1]) {
    const [x0, x1] = LOW[0], o = { at: side, bevel: 0.045, band: 0.08 };
    b.plate([[0.7, 1.86], [0.7, 2.62], [0.16, 3.36], ...circle(0.5, 14, H[2], H[1]).filter(([z, y]) => z < -0.02 && !(y < 2.9 && z > -0.3)), [-0.3, 2.6], [0.24, 1.94]], ...(s > 0 ? [-x1, -x0] : [x0, x1]), o); add('lower', 'blue', 'lower ear');
    fix(bolt, 'lower', [s * 1.52, 2.24, 2.3], { out: [s, -0.2, 0], r: 0.11, kind: 'steel', gap: false }); fix(bolt, 'lower', [s * 0.75, 2.24, 3.075], { out: [0, -0.2, 1], r: 0.11, kind: 'steel', gap: false });
    // The eye that the rod of the steam cylinder pulls at.
    b.box(s * 1.58, EYE[1], EYE[2], 0.2, 0.56, 0.6, { bevel: 0.04 }); add('lower', 'black', 'rod bracket');
    b.turned([[0.12, 0], [0.12, 0.46, 1], [0.2, 0.48, 1], [0.2, 0.56, 1], [0.14, 0.61, 1], [0, 0.62]], 16, { at: at(s * 1.62, EYE[1], EYE[2], 0, 0, -s * PI / 2) }); add('lower', 'brass', 'rod stud', { axis: [[0, EYE[1], EYE[2]], [1, 0, 0]] });
  }
  // Teeth: chunky steel pyramids on a square root. Upper and lower ones stand in each other's gaps.
  const tooth = (x, z, y, up, r = 0.27, turn = 0, h = 0.72) => { const p = []; for (const [k, u] of [[1.02, -0.04], [0.13, h]]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = i * r * k, c = j * r * k; p.push([x + a * cos(turn) + c * sin(turn), y + up * u, z - a * sin(turn) + c * cos(turn)]); } b.block(p, { bevel: 0.03, band: 0.05 }); };
  for (const x of [-0.62, 0, 0.62]) tooth(x, 2.86, 2.78, 1); for (const s of [-1, 1]) { tooth(s * 1.2, 2.72, 2.78, 1, 0.25, s * PI / 4); for (const z of [2.06, 1.44]) tooth(s * 1.33, z, 2.78, 1, 0.25); }
  { const o = jaw(0.06, 0.95), i = jaw(0.46, 0.95); b.plate([o[0], i[0], i[5], i[4], i[3], i[2], i[1], o[1], o[2], o[3], o[4], o[5]], 2.79, 2.86, { at: flat, bevel: 0.02 }); } teeth('dentlow', 2.82, 1, 0.68, 'lower teeth');

  // ---- tongue: a bent steel plate on a pin, a spoon for the bolt
  b.block([[-0.42, 2.17, 0.66], [0.42, 2.17, 0.66], [-0.55, 2.14, 1.6], [0.55, 2.14, 1.6], [-0.42, 2.29, 0.66], [0.42, 2.29, 0.66], [-0.55, 2.26, 1.6], [0.55, 2.26, 1.6]], { bevel: 0.03 });
  b.block([[-0.55, 2.14, 1.6], [0.55, 2.14, 1.6], [-0.4, 2.3, 2.4], [0.4, 2.3, 2.4], [-0.55, 2.26, 1.58], [0.55, 2.26, 1.58], [-0.4, 2.42, 2.36], [0.4, 2.42, 2.36]], { bevel: 0.03 }); b.turned([[0.1, -0.7], [0.1, 0.7]], 10, { at: at(0, 2.2, 0.66, 0, 0, PI / 2) }); add('tongue', 'steel', 'tongue');

  // ---- upper jaw: the head. All faces are true planes: front slope F, cut corners, sloped shoulders, roof falling to the back.
  const K = 0.25, f = (y) => 3.16 - (y - 3.55) * K, bot = 3.62, roof = (z) => 6.12 - (2.5 - z) * 0.28, sx = (y) => 1.6 - max(0, y - 4.9) * 0.42, back = 0.3, yb = roof(back);
  { const p = []; for (const s of [-1, 1]) { const yc = 4.9 + 0.36 / 0.42; p.push([s * 1.24, bot, f(bot)], [s * 1.6, bot, f(bot) - 0.38], [s * 1.6, 4.9, f(4.9) - 0.38], [s * 1.24, yc, f(yc)], [s * sx(6.12), 6.12, f(6.12)], [s * 1.6, bot, back], [s * 1.6, 4.9, back], [s * sx(yb), yb, back]); } b.block(p, { bevel: 0.055, band: 0.11 }); for (let i = 0; i < b.pos.length / 3; i++) if (abs(b.pos[i * 3 + 1] - 4.9) < 0.12 && abs(b.pos[i * 3]) > 1.5 && b.pos[i * 3 + 2] < f(4.9) - 0.5) b.kind[i * 4] *= 0.25; } // the soft fold of the shoulder keeps its paint
  for (const s of [-1, 1]) { const [x0, x1] = LOW[1]; b.plate([[0.42, 3.62], [0.42, 4.9], [0.12, 4.7], ...circle(0.6, 16, H[2], H[1], 0.0).filter(([z, y]) => (z < -0.3 || y < 3.0) && !(z > 0.15 && y > 3)).sort(([a, c], [d, e]) => Math.atan2(c - H[1], a - H[2] + 1e-6) - Math.atan2(e - H[1], d - H[2] + 1e-6)).reduce((l, q) => { const an = (Math.atan2(q[1] - H[1], q[0] - H[2]) + 2 * PI) % (2 * PI); l.push([an, q]); return l; }, []).sort((a, c) => a[0] - c[0]).map(([, q]) => q)], ...(s > 0 ? [-x1, -x0] : [x0, x1]), { at: side, bevel: 0.045, band: 0.08 }); } add('upper', 'red', 'head');
  b.plate(jaw(0.34, 0.5), 3.5, 3.7, { at: flat, bevel: 0.03 }); for (const z of [1.0, 1.55, 2.1]) b.box(0, 3.5, z, 1.7, 0.1, 0.16, { bevel: 0.025 }); add('upper', 'black', 'palate');
  // A brass brow band over the roof edge and a black back plate with the steam box under the valve.
  b.box(0, 5.2, 0.25, 1.7, 0.62, 0.14, { bevel: 0.035 }); add('upper', 'black', 'back plate'); for (const s of [-1, 1]) for (const y of [5.03, 5.37]) fix(rivet, 'upper', [s * 0.68, y, 0.18], { out: [0, 0, -1], r: 0.06, gap: false, n: 8 });
  // Lip and teeth in one casting: his denture.
  { const o = jaw(-0.07, 0.45), i = jaw(0.5, 0.45); b.plate([o[0], i[0], i[5], i[4], i[3], i[2], i[1], o[1], o[2], o[3], o[4], o[5]], 3.42, 3.64, { at: flat, bevel: 0.035, band: 0.06 }); } add('denture', 'brass', 'upper lip');
  for (const x of [-0.93, -0.31, 0.31, 0.93]) tooth(x, 2.86, 3.44, -1); for (const s of [-1, 1]) for (const z of [2.36, 1.75, 1.13]) tooth(s * 1.33, z, 3.44, -1, 0.25); teeth('denture', 3.42, -1, 0.7, 'upper teeth');
  for (const s of [-1, 1]) { for (const z of [2.2, 0.7]) fix(rivet, 'denture', [s * 1.67, 3.53, z], { out: [s, 0, 0], r: 0.07, gap: false, n: 7 }); }

  // ---- the face on the front slope
  const tilt = Math.atan(K), Fm = [0, 4.84, f(4.84)], F = at(...Fm, -tilt), S = 1.03, c = 0.24, plate = (s) => [[-s + c, -s], [s - c, -s], [s, -s + c], [s, s - c], [s - c, s], [-s + c, s], [-s, s - c], [-s, -s + c]];
  b.plate(plate(S * 1.05), -0.03, 0.09, { at: F, bevel: 0.03 }); add('upper', 'black', 'mount');
  b.plate(plate(S), 0.06, 0.24, { at: F, bevel: 0.06, band: 0.09 }); add('upper', 'yellow', 'face plate');
  const on = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(F).toArray(), out = [0, sin(tilt), cos(tilt)]; // of the plate
  [[-0.8, 0.8], [0.8, 0.8], [-0.8, -0.78], [0.8, -0.78]].forEach(([x, y], i) => fix(screw, 'upper', on(x, y, 0.24), { out, r: 0.085, spin: 0.4 + i * 1.3, n: 14 }));
  W.face = on(0, 0.03, 0); nodes.push({ name: 'face', parent: 'upper', at: W.face.map((v, i) => v - H[i]), turn: [-tilt, 0, 0], shade: 'upper' });
  const face = makeFace('walker', { node: 'face', size: 1.98, z: 0.24 }); parts.push(...face.parts);

  // ---- on the roof: safety valve with a lid that dances, gauge without numbers
  const [vx, , vz] = W.lid, vy = roof(vz), tip = at(vx, vy, vz, -Math.atan(0.28) * 0); // stands upright on a wedge foot
  b.block([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [[vx + i * 0.36, roof(vz + j * 0.36) - 0.06, vz + j * 0.36], [vx + i * 0.32, vy + 0.18, vz + j * 0.32]]), { bevel: 0.03 }); add('upper', 'black', 'valve foot');
  b.turned([[0.29, 0.16], [0.31, 0.19, 1], [0.31, 0.28, 1], [0.24, 0.33, 1], [0.19, 0.36], [0.19, 0.62, 0.6], [0.3, 0.7, 1], [0.32, 0.74, 1], [0.32, 0.82, 1], [0.27, 0.84, 1], [0.2, 0.84, 1], [0.18, 0.7]], 20, { at: tip }); add('upper', 'brass', 'valve', { axis: [[vx, vy, vz], [0, 1, 0]] });
  b.turned([[0.18, 0.7], [0, 0.7]], 16, { at: tip }); add('upper', 'dark', 'valve mouth');
  W.lidAt = vy + 0.84; const lift = W.lidAt - W.lid[1]; W.lid[1] += lift; nodes.find((n) => n.name === 'lid').at[1] += lift;
  b.turned([[0.06, -0.5], [0.06, 0], [0.2, 0.0], [0.34, 0.01, 1], [0.38, 0.05, 1], [0.38, 0.12, 1], [0.32, 0.17, 1], [0.24, 0.22, 0.5], [0.1, 0.26], [0.1, 0.32, 1], [0.13, 0.36, 1], [0.12, 0.43, 1], [0.06, 0.46], [0, 0.46]], 18, { at: at(vx, W.lidAt, vz) }); add('lid', 'red', 'valve lid');
  const [gx, gy, gz] = W.needle, G = at(gx, gy, gz - 0.2, PI / 2 - 0.12); b.block([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [[gx + i * 0.3, roof(gz - 0.24 + j * 0.3) - 0.06, gz - 0.24 + j * 0.3], [gx + i * 0.2, gy - 0.3, gz - 0.24 + j * 0.16]]), { bevel: 0.03 }); add('upper', 'black', 'gauge foot');
  b.turned([[0, -0.2], [0.36, -0.2, 1], [0.45, -0.12, 1], [0.45, 0.02], [0.49, 0.04, 1], [0.49, 0.15, 1], [0.45, 0.19, 1], [0.39, 0.19, 1], [0.375, 0.1]], 26, { at: G }); add('upper', 'brass', 'gauge', { axis: [[gx, gy, gz], [0, 0.12, 1]] });
  b.turned([[0.38, 0.1], [0, 0.1]], 26, { at: G }); add('upper', 'steel', 'dial', { axis: [[gx, gy, gz], [0, 0.12, 1]] });
  const onDial = (a, r) => at(gx, gy, gz - 0.2, -0.12).multiply(at(-sin(a) * r, cos(a) * r, 0.112, 0, 0, a)); // a = 0 up, positive to HIS right (left on the picture)
  for (let i = 0; i < 5; i++) b.box(0, 0, 0, 0.035, 0.09, 0.012, { at: onDial(1.9 - i * 0.62, 0.29), bevel: 0.004 }); add('upper', 'black', 'dial marks');
  for (let i = 0; i < 3; i++) b.box(0, 0, 0, 0.1, 0.1, 0.012, { at: onDial(-1.2 - i * 0.3, 0.29), bevel: 0.004 }); add('upper', 'red', 'dial red');
  b.block([[-0.045, -0.12, 0], [0.045, -0.12, 0], [0.02, 0.3, 0], [-0.02, 0.3, 0], [-0.045, -0.12, 0.03], [0.045, -0.12, 0.03], [0.02, 0.3, 0.03], [-0.02, 0.3, 0.03]], { at: at(gx, gy, gz - 0.02), bevel: 0.006 }); b.turned([[0.07, 0], [0.07, 0.06, 1], [0, 0.07]], 12, { at: at(gx, gy, gz - 0.02, PI / 2) }); add('needle', 'red', 'needle');

  // ---- the hinge: one axle, a stepped brass boss on either side; the left one with the axle can be knocked out
  const boss = [[0.42, 0], [0.46, 0.03, 1], [0.46, 0.14, 1], [0.41, 0.19, 1], [0.3, 0.2], [0.28, 0.24, 0.6], [0.28, 0.36, 1], [0.23, 0.42, 1], [0.12, 0.44], [0, 0.44]];
  b.turned([[0.18, -2.5], [0.2, -2.46, 1], [0.2, 0]], 18, { at: at(1.6, H[1], H[2], 0, 0, -PI / 2) }); add('pin', 'steel', 'axle', { axis: [H, [1, 0, 0]] });
  for (const s of [1, -1]) { b.turned(boss, 20, { at: at(s * 1.59, H[1], H[2], 0, 0, -s * PI / 2) }); add(s > 0 ? 'pin' : 'body', 'brass', 'boss', { axis: [H, [1, 0, 0]] }); }

  // Under the left boss, seen when the pin is gone: a steel race, a dark gap, and the brass sleeve that goes on carrying the head round an empty bore.
  { const o = { at: at(1.58, H[1], H[2], 0, 0, -PI / 2) }, ax = { axis: [H, [1, 0, 0]] }; b.turned([[0.4, 0], [0.4, 0.1, 1], [0.37, 0.13, 1], [0.32, 0.13, 1], [0.3, 0.1, 1], [0.3, 0.01]], 22, o); add('upper', 'steel', 'race', ax); b.turned([[0.25, 0], [0.25, 0.13, 1], [0.23, 0.155, 1], [0.19, 0.155, 1], [0.17, 0.13, 1], [0.17, 0.01]], 18, o); add('upper', 'brass', 'sleeve', ax); b.turned([[0.32, 0.012], [0, 0.012]], 18, o); add('upper', 'dark', 'bore');
    for (const s of [-1, 1]) b.turned([[0.21, 0], [0, 0]], 16, { at: at(s * 1.284, H[1], H[2], 0, 0, -s * PI / 2) }); add('lower', 'dark', 'ear bore'); }

  // ---- a steam cylinder on each cheek, drawn upright: it hangs from its peg, the rod slides out below
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    const C = 'cyl' + n, D = 'rod' + n, X = s * PEG[0]; W[C] = [X, PEG[1], PEG[2]]; W[D] = [X, PEG[1], PEG[2]]; node(C, 'upper'); node(D, C);
    b.box(s * 1.6, PEG[1], PEG[2], 0.16, 0.6, 0.6, { bevel: 0.04 }); add('upper', 'black', 'peg plate'); b.turned([[0.13, 0], [0.13, 0.5]], 12, { at: at(s * 1.55, PEG[1], PEG[2], 0, 0, -s * PI / 2) }); add('upper', 'steel', 'peg', { axis: [[0, PEG[1], PEG[2]], [1, 0, 0]] });
    const o = { at: at(X, PEG[1], PEG[2]) }; b.turned([[0, 0.34], [0.2, 0.34, 1], [0.25, 0.29, 1], [0.25, 0.22], [0.25, -1.1], [0.25, -1.36]].reverse(), 18, o); add(C, 'blue', 'cylinder');
    b.turned([[0.1, -1.5], [0.26, -1.5, 1], [0.3, -1.46, 1], [0.3, -1.3, 1], [0.26, -1.26, 1], [0.24, -1.26]], 16, o); b.turned([[0.25, 0.1], [0.29, 0.12, 1], [0.29, 0.28, 1], [0.25, 0.3]], 16, o); b.turned([[0.18, 0], [0.2, 0.03, 1], [0.2, 0.09, 1], [0.12, 0.13, 1], [0, 0.13]], 16, { at: at(X + s * 0.22, PEG[1], PEG[2], 0, 0, -s * PI / 2) }); add(C, 'brass', 'collars', { axis: [[X, PEG[1], PEG[2]], [0, 1, 0]] });
    // Drawn from the peg down; acting slides it.
    b.turned([[0.1, -1.92], [0.1, -0.06, 1], [0, -0.04]], 14, o); add(D, 'chrome', 'piston rod', { axis: [[X, PEG[1], PEG[2]], [0, 1, 0]] });
    b.turned([[0.12, -0.11], [0.2, -0.11, 1], [0.23, -0.08, 1], [0.23, 0.08, 1], [0.2, 0.11, 1], [0.12, 0.11]], 14, { at: at(X, PEG[1] - ROD, PEG[2], 0, 0, PI / 2) }); b.turned([[0.12, -ROD + 0.18], [0.15, -ROD + 0.22, 1], [0.15, -ROD + 0.32, 1], [0.1, -ROD + 0.35]], 12, o); add(D, 'steel', 'rod eye');
  }

  // ---- end of the bellows
  const cz = W.cap[2]; b.plate(oct(1.42, 1.06, 0.42), cz - 0.24, cz, { bevel: 0.045, band: 0.09 }); add('cap', 'red', 'bellows end'); b.plate(oct(0.98, 0.78, 0.3), cz - 0.34, cz - 0.18, { bevel: 0.035 }); add('cap', 'blue', 'back hatch');
  b.turned([[0.5, 0.3], [0.52, 0.36, 1], [0.5, 0.42, 1], [0.36, 0.42, 1], [0.32, 0.38], [0.2, 0.4], [0.2, 0.56, 1], [0.15, 0.62, 1], [0, 0.63]], 20, { at: at(0, SKIN.y, cz, -PI / 2) }); add('cap', 'brass', 'hatch boss', { axis: [[0, SKIN.y, cz], [0, 0, 1]] });
  for (const s of [-1, 1]) { b.turned([[0.09, -0.32], [0.17, -0.32, 1], [0.19, -0.28, 1], [0.19, -0.22], [0.19, -0.2]], 14, { at: at(s * 1.2, SKIN.y, cz, PI / 2) }); for (const y of [-0.55, 0.55]) fix(rivet, 'cap', [s * 0.72, SKIN.y + y, cz - 0.34], { out: [0, 0, -1], r: 0.1, gap: false, n: 9 }); } add('cap', 'brass', 'bushings', { axis: [[0, SKIN.y, cz], [0, 0, 1]] });
  const skin = bellows(); own('body', rubber(skin.geometry), 'bellows'); skin.geometry.translate(0, 0, 0); parts.at(-1).mesh.position.set(...local('body', [0, SKIN.y, SKIN.z]));

  // ---- legs: bird knees, blue blocks on real pins, boots with a steel toe
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    const A = 'thigh' + n, B = 'shin' + n, C = 'foot' + n, x = s * HIPX; W[A] = [x, 2.0, 0]; W[B] = [x, 2.0 - THIGH, 0]; W[C] = [s * FOOTX, 0, 0]; node(A, 'all'); node(B, 'all'); node(C, 'all');
    const o = (y) => ({ at: at(x, y, 0) });
    b.block([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [[i * 0.22, -0.02, j * 0.24], [i * 0.24, -0.42, j * 0.3], [i * 0.2, -0.7, j * 0.22]]).map(([X, y, z]) => [X, y + 0.02, z]), { ...o(2.0), bevel: 0.05, band: 0.08 }); b.turned([[0.2, -0.235], [0.24, -0.22, 1], [0.24, 0.22, 1], [0.2, 0.235]], 18, { at: at(x, 2.0, 0, 0, 0, PI / 2) }); add(A, 'blue', 'thigh');
    for (const d of [-1, 1]) b.plate([...circle(0.22, 12, 0, -THIGH).filter(([, y]) => y < -THIGH + 0.05), [0.2, -0.55], [-0.2, -0.55]], d * 0.2 - 0.055, d * 0.2 + 0.055, { at: at(x, 2.0, 0, 0, -PI / 2), bevel: 0.022 }); add(A, 'black', 'knee fork');
    b.turned([[0, -0.4], [0.09, -0.4, 1], [0.12, -0.37, 1], [0.12, -0.27, 1], [0.08, -0.26], [0.08, 0.26], [0.12, 0.27, 1], [0.12, 0.37, 1], [0.09, 0.4, 1], [0, 0.4]], 14, { at: at(x, 2.0, 0, 0, 0, PI / 2) }); b.turned([[0, -0.31], [0.1, -0.31, 1], [0.13, -0.28, 1], [0.13, 0.28, 1], [0.1, 0.31, 1], [0, 0.31]], 14, { at: at(x, 2.0 - THIGH, 0, 0, 0, PI / 2) }); add(A, 'steel', 'leg pins', { axis: [[x, 2.0, 0], [1, 0, 0]] });
    b.turned([[0.12, -0.14], [0.17, -0.13, 1], [0.17, 0.13, 1], [0.12, 0.14]], 14, { at: at(x, 2.0 - THIGH, 0, 0, 0, PI / 2) }); b.block([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [[i * 0.13, -0.04, j * 0.13], [i * 0.24, -0.24, j * 0.24], [i * 0.21, -0.62, j * 0.21]]), { ...o(2.0 - THIGH), bevel: 0.045, band: 0.07 }); add(B, 'blue', 'shin');
    b.turned([[0.13, -SHIN - 0.02], [0.13, -0.6]], 14, o(2.0 - THIGH)); b.turned([[0, -0.17], [0.1, -0.14], [0.17, 0], [0.13, 0.11]], 14, o(2.0 - THIGH - SHIN)); add(B, 'chrome', 'ankle rod', { axis: [[x, 0, 0], [0, 1, 0]] });
    const X = s * FOOTX, [w, heel, mid, toe] = SOLE, foot = (g, y, nose = 0.8, h = 0) => [[-w + g, y, heel + g], [w - g, y, heel + g], [w - g, y, mid], [(w - g) * nose, y, toe - g - h], [-(w - g) * nose, y, toe - g - h], [-w + g, y, mid]], O = { at: at(X, 0, 0) };
    b.plate(foot(0, 0).map(([a, , z]) => [a, -z]), 0.035, 0.12, { at: at(X, 0, 0, -PI / 2), bevel: 0.02 }); for (let i = 0; i < 3; i++) b.box(0, 0.025, -0.4 + i * 0.56, w * 1.55, 0.05, 0.3, { ...O, bevel: 0.012 }); add(C, 'black', 'sole');
    b.block([...foot(0.02, 0.11).slice(0, 2), ...foot(0.02, 0.11).slice(5), foot(0.02, 0.11)[2], ...[[-1, 0.5], [1, 0.5], [1, -0.55], [-1, -0.55]].map(([i, z]) => [i * (w - 0.09), 0.62, z])], { ...O, bevel: 0.05, band: 0.08 });
    b.block([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [[i * 0.36, 0.58, -0.03 + j * 0.42], [i * 0.4, 0.84, -0.03 + j * 0.45]]), { ...O, bevel: 0.045, band: 0.07 }); add(C, 'blue', 'boot');
    b.block([[-1, 0.62], [1, 0.62]].flatMap(([i, z]) => [[i * (w - 0.01), 0.11, z], [i * (w - 0.07), 0.46, z - 0.02], [i * (w - 0.01) * 0.8, 0.11, toe - 0.02], [i * (w - 0.07) * 0.8, 0.36, toe - 0.1]]), { ...O, bevel: 0.05 }); teeth(C, -0.1, 1, 2.2, 'toe cap');
    b.turned([[0.29, 0.83], [0.29, 0.865, 1], [0.25, 0.885, 1], [0.15, 0.88]], 18, O); add(C, 'black', 'cuff'); for (const d of [-1, 1]) fix(rivet, C, [X + d * 0.385, 0.71, 0.0], { out: [d, 0, 0], r: 0.08, gap: false, n: 7 });
  }

  // ---- what he has been chewing all the time: a bent bolt with its nut. And a crumb from between two teeth.
  const N = 1.3, Q = (p) => p.map(([x, y, z]) => [x * N + MOUTH[0], y * N + MOUTH[1], z * N + MOUTH[2]]), bend = Q([[-0.42, 0.03, 0], [-0.1, -0.02, 0.0], [0.2, 0.06, 0.05], [0.42, 0.24, 0.12], [0.55, 0.45, 0.16]]);
  b.hose(bend, 0.155, 12, { steps: 12 }); b.turned([[0.155, 0], [0.12, 0.04, 1], [0, 0.04]], 12, { at: at(...bend[4], 0.2, 0, -0.45) }); b.block([...circle(0.37, 6), ...circle(0.37, 6)].map(([y, z], i) => [MOUTH[0] - (i < 6 ? 0.54 : 0.84), MOUTH[1] + y + 0.04, MOUTH[2] + z]), { bevel: 0.03 }); add('snack', 'steel', 'bent bolt');
  b.plate(circle(0.32, 6), -0.11, 0.11, { at: at(...Q([[0.3, 0.14, 0.08]])[0], 0.1, PI / 2, 0.55), bevel: 0.025 }, [circle(0.16, 12)]); add('snack', 'brass', 'old nut');
  b.plate(circle(0.34, 6), -0.1, 0.1, { at: at(...W.crumb), bevel: 0.03 }, [circle(0.16, 10)]); add('crumb', 'brass', 'crumb');

  const kept = () => { for (let i = 0; i < b.kind.length; i += 4) b.kind[i] *= 0.2; }; // nobody ever hit the little one
  // ---- the little one who sleeps in his mouth later (hidden until then)
  { const [x, y, z] = W.baby, o = { at: at(x, y, z, 0, 0, 0, 1.25) }; b.block([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [[i * 0.36, 0.02, j * 0.32], [i * 0.45, 0.2, j * 0.4], [i * 0.42, 0.56, j * 0.37], [i * 0.27, 0.74, j * 0.24]]), { ...o, bevel: 0.05 }); kept(); add('baby', 'yellow', 'little one');
    for (const s of [-1, 1]) { b.box(s * 0.26, 0.0, 0.34, 0.24, 0.16, 0.26, { ...o, bevel: 0.04 }); b.block([[0, 0], [0.24, -0.05], [0.3, -0.36], [0.06, -0.34]].flatMap(([a, c]) => [-0.09, 0.07].map((d) => [s * (0.3 + a), 0.7 + c, d])), { ...o, bevel: 0.025 }); } kept(); add('baby', 'blue', 'little feet and ears');
    for (const s of [-1, 1]) { b.box(s * 0.18, 0.4, 0.378, 0.2, 0.055, 0.05, { ...o, bevel: 0.008 }); } b.box(0, 0.25, 0.39, 0.1, 0.045, 0.05, { ...o, bevel: 0.008 }); add('baby', 'black', 'closed eyes');
    b.box(0, -0.09, 0, 1.5, 0.18, 1.3, { ...o, bevel: 0.06 }); b.box(0, -0.5, 0, 0.9, 0.8, 0.8, { ...o, bevel: 0.06 }); add('baby', 'red', 'pillow'); }

  const throat = new T.Mesh(new T.CircleGeometry(0.56, 24), new T.MeshBasicMaterial({ color: 0 })); throat.position.set(...local('body', [0, 2.94, 0.0])); throat.castShadow = false; own('body', throat, 'throat light');
  const ring = steamRing(); own('all', ring.mesh, 'steam ring');
  const cracks = crackLight(f, local); own('upper', cracks, 'cracks');
  // Edge wear is halved round the face and on the head: a thin broken line, heavy only at two corners of the plate.
  const worn = marks(nodes, parts, { local, on, f }), rag = (x, y, z) => { const v = sin(x * 5.1 + z * 2.3) + sin(y * 6.3 + 1.7) + 0.6 * sin((x + y) * 11); return v > 0.5 ? 0.95 : v > -0.4 ? 0.5 : 0.2; };
  for (const p of parts) if (p.name === 'face plate' || p.name === 'head') { const P = p.geometry.attributes.position, E = p.geometry.attributes.edge; for (let i = 0; i < P.count; i++) E.setX(i, E.getX(i) * rag(P.getX(i), P.getY(i), P.getZ(i)) * (p.name === 'head' ? 1 : 0.8)); }
  return { nodes, parts, face, W, skin, ring, lights: { throat, cracks }, marks: worn,
    mounts: [{ node: 'pin', at: local('pin', [1.85, H[1], H[2]]), r: 0.5 }, { node: 'denture', at: [0, 0, 0.6], r: 0.6 }], core: { node: 'face', at: [0, 0, 0.24], r: 1.05 },
    sockets: [
      { fx: 'steam', node: 'upper', live: 'valve', o: { at: local('upper', [vx, W.lidAt + 0.1, vz]), dir: [-0.35, 1, 0], r: 0.24 } },
      ...[1, -1].map((s) => ({ fx: 'steam', node: 'upper', live: 'side', o: { at: local('upper', [s * 1.7, 3.35, 0.45]), dir: [s, 0.12, -0.15], r: 0.26 } })),
      { fx: 'stars', node: 'upper', live: 'dizzy', o: { at: local('upper', [0, 7.3, 1.5]), r: 1.5, size: 0.36 } },
    ] };
}

// Blue rubber bellows, a rounded square in five folds from z = 0 back to z = -long. `set(long, swell)`: longer and rounder under pressure.
function bellows() {
  const folds = 5, n = 28, rows = folds * 4 + 1, P = new Float32Array(rows * n * 3), I = [], g = new T.BufferGeometry(); for (let i = 0; i < rows - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, c = i * n + ((j + 1) % n); I.push(a, a + n, c, c, a + n, c + n); }
  g.setIndex(I); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.length), 3));
  const set = (long, swell = 0, sag = 0) => {
    for (let i = 0; i < rows; i++) { const u = i / (rows - 1), v = (u * folds) % 1, fold = i === rows - 1 ? 0 : [0, 0.72, 1, 0.72][Math.round(v * 4) % 4], r = 0.8 + 0.2 * fold + swell * (0.12 + 0.5 * sin(PI * u)) * (0.75 + 0.25 * fold), k = i * n * 3;
      for (let j = 0; j < n; j++) { const a = (j / n) * 2 * PI, c = cos(a), s = sin(a), e = r / pow(pow(abs(c), 5) + pow(abs(s), 5), 0.2); P[k + j * 3] = c * e * 1.13; P[k + j * 3 + 1] = s * e * 0.95 - sag * sin(PI * u); P[k + j * 3 + 2] = -u * long; } }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  set(SKIN.long); g.computeBoundingSphere(); return { geometry: g, set };
}
// Light steel with fine lines of the grindstone from root to tip; the colors are painted on by height.
let toothPaint; const toothSteel = () => (toothPaint ??= Object.assign(new T.MeshPhysicalMaterial({ vertexColors: true, color: '#e9ebee', metalness: 0.55, roughness: 0.3, envMapIntensity: 1.25 }), {
  onBeforeCompile(s) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;float g1(float x){float i=floor(x),f=fract(x);return mix(fract(sin(i*12.9898)*43758.5453),fract(sin((i+1.)*12.9898)*43758.5453),f*f*(3.-2.*f));}').replace('#include <roughnessmap_fragment>', 'float line_=(g1((vP.x+vP.z)*38.)-.5)*smoothstep(.6,.15,fwidth((vP.x+vP.z)*38.));float roughnessFactor=roughness+line_*.12;diffuseColor.rgb*=1.+line_*.08;'); } }));
// The perfect steam ring: one soft torus that rolls through itself, grows, wears thin and tears. `set(age 0..1, radius)`.
function steamRing() {
  const u = { uAge: { value: 0 }, uR: { value: 1 }, uTube: { value: 0.3 } }, m = new T.MeshStandardMaterial({ color: '#eef1f4', roughness: 1, emissive: '#9aa3ad', emissiveIntensity: 0.22, transparent: true, depthWrite: false }), N = 'uniform float uAge,uR,uTube;varying vec2 vRing;float rh(vec3 p){p=fract(p*.3183+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float rn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1,1,1)),f.x),f.y),f.z);}\nvec3 rw(vec2 r,float k){float a=r.x*6.28318,b=r.y*6.28318-uAge*9.;return vec3(cos(a)*k,sin(a)*k,0.)+vec3(cos(b)*cos(a),cos(b)*sin(a),sin(b))*.9+5.;}\n';
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + N).replace('#include <begin_vertex>', 'vRing=uv;float a_=uv.x*6.28318,l_=rn(rw(uv,1.6)),t_=uTube*(.62+.75*l_);vec3 transformed=vec3(cos(a_),sin(a_),0.)*uR*(1.+.05*sin(a_*3.+uAge*5.))+normal*t_;transformed.z+=.10*sin(a_*2.+uAge*7.)*uAge;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + N).replace('#include <map_fragment>', 'float f1=rn(rw(vRing,2.2)*1.5),f2=rn(rw(vRing,2.2)*3.6),sm=f1*.65+f2*.35;float look=abs(dot(normalize(vNormal),normalize(vViewPosition)));diffuseColor.a*=smoothstep(.06,.75,look-.30*(1.-sm))*smoothstep(uAge*1.25-.55,uAge*1.25-.2,sm)*(1.-smoothstep(.75,1.,uAge))*.88;diffuseColor.rgb*=.72+.42*sm;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(vec3(f1,f2,.5)-.5)*1.1);'); };
  const mesh = new T.Mesh(new T.TorusGeometry(1, 0.3, 10, 40), m); mesh.frustumCulled = false; mesh.castShadow = false; mesh.visible = false; mesh.renderOrder = 7;
  return { mesh, set(age, r) { mesh.visible = age > 0 && age < 1; u.uAge.value = age; u.uR.value = r; u.uTube.value = (0.24 + 0.34 * age) * min(1, 0.3 + age * 8); } };
}
// Light breaking out of the head just before he bursts: ragged lines laid on its front and sides, black (invisible) until then.
function crackLight(f, local) {
  const P = [], run = (l, place, w = 0.045) => { for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), wa = i ? w : 0.004, wb = i < l.length - 2 ? w : 0.004, n = [-dy / L, dx / L], c = [[a[0] + n[0] * wa, a[1] + n[1] * wa], [a[0] - n[0] * wa, a[1] - n[1] * wa], [b[0] - n[0] * wb, b[1] - n[1] * wb], [b[0] + n[0] * wb, b[1] + n[1] * wb]].map(place); for (const k of [0, 1, 2, 0, 2, 3]) P.push(...local('upper', c[k])); } };
  for (const s of [-1, 1]) { const front = ([x, y]) => [s * x, y, f(y) + 0.25], cheek = ([z, y]) => [s * 1.612, y, z], shoulder = ([z, y]) => [s * (1.6 - (y - 4.9) * 0.42 + 0.012), y, z]; if (s > 0) run([[-0.99, 5.3], [-0.72, 5.5], [-0.6, 5.36], [-0.3, 5.74]], front); else run([[0.95, 4.2], [0.6, 4.12], [0.5, 3.92], [0.2, 3.9]], front); run([[2.5, 4.72], [2.1, 4.5], [1.95, 4.8], [1.55, 4.75], [1.4, 4.85]], cheek); run([[2.1, 4.5], [2.0, 4.1], [2.25, 3.8]], cheek); run([[0.75, 4.7], [0.6, 4.3], [0.8, 4.1], [0.66, 3.8]], cheek); run([[1.9, 4.95], [1.5, 5.2], [1.6, 5.45], [1.1, 5.55]], shoulder); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide })); m.castShadow = false; m.visible = false; return m;
}
