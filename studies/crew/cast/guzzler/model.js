// Guzzler: a round red diving hull that is mostly mouth. All shells are barrels round ONE axle through his cheeks, so the jaws slide
// over and into the hull like visors: brow over it, lower jaw inside it. He walks on two great fins that hang from his cheeks.
// All hull joints have their origin on that axle (C over the floor), so a plate moves out simply by its position.
//
// Joints: all > body > back0..2, sideL/R, tail (on back1), arm0 (lamp arm, on back0) > arm1; body > jawU (brow and face) > cheekL/R, ringU, crest0;
//   body > jawD > ringD. all > armL/R (upper fin), finL/R, lamp, drum (on back0), wedge (the bolt that props him), chum0/1 (who ride later).
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { glass, liquid, goo, sponge, Tube, clock } from '../../kit/stuff.js';
import { V, RAD, FREE, SEAM, barrel, fin, light, lining, onBoard, spot } from './tools.js';
import { marks } from './marks.js';
const { sin, cos, PI, min, max } = Math;
export const C = 2.36, ARM = 1.6, FIN = 2.3, SHOULDER = [2.3, 0.86, 1.12], TIP = [3.0, 0, 1.0], A0 = [0.55, 1.86, -1.62], A1 = [1.42, 4.72, -0.2], A2 = [1.78, 4.72, 2.7], FACE = [0, 1.63, 2.24], TILT = 0.13;
// Stations [x, half height] of the three shells, middle to cheek.
const HULL = [[0, 2.2], [1.06, 2.2], [1.78, 1.72], [2.2, 0.95]], UP = [[0, 2.37], [1.12, 2.37], [1.88, 1.85], [2.34, 1.02]], LOW = [[0, 1.98], [1.0, 1.98], [1.64, 1.53], [1.98, 0.9]];
const both = (S) => [...S.slice(1).reverse().map(([x, r]) => [-x, r]), ...S.slice(1)], within = (S, d) => S.map(([x, r]) => [x - Math.sign(x) * d * 0.6, r - d]);
export const CORNERS = [...[245, 260, 275, 290, 304].flatMap((a) => [-0.86, 0.86].map((x) => spot(x, 2.35, a))), ...[0, 25, 50, 75, 100, 130, 160, 190, 215, 240].flatMap((a) => [spot(1.06, 2.25, a), spot(-1.06, 2.25, a)]), ...Array.from({ length: 12 }, (_, i) => [spot(1.8, 1.75, i * 30), spot(-1.8, 1.75, i * 30), spot(2.5, 0.8, i * 30), spot(-2.5, 0.8, i * 30)]).flat()];
// Along the lip: u -1..1 from cheek to cheek, `out` further out than the shell. [x, z, the way it faces]
function lip(S, u, out) { const s = Math.sign(u) || 1, P = S.map(([x, r]) => [x, r]).slice(0, 4), L = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])), all = L.reduce((a, b) => a + b); let d = Math.abs(u) * all, i = 0; while (i < 2 && d > L[i]) d -= L[i++]; const k = d / L[i], dx = (P[i + 1][0] - P[i][0]) / L[i], dz = (P[i + 1][1] - P[i][1]) / L[i], n = [-dz, dx]; return [s * (P[i][0] + dx * d + n[0] * out), P[i][1] + dz * d + n[1] * out, Math.atan2(s * n[0], n[1]), k]; }
const FLAT = (y) => at(0, y, 0, -PI / 2, 0, 0); // outline x, z becomes x, -y on the board
const band = (S, out, back, end) => { const side = (d) => { const l = []; for (const u of [0, 1, 2, 3].map((i) => i)) { const [x, r] = S[u], a = S[max(0, u - 1)], c = S[min(3, u + 1)], t = Math.hypot(c[0] - a[0], c[1] - a[1]), n = u ? [-(c[1] - a[1]) / t, (c[0] - a[0]) / t] : [0, 1]; if (u) l.push([x + n[0] * d, r + n[1] * d]); } l.push([S[3][0] + d * 0.96, end]); return l; }; const o = side(out), i = side(-back); return [...o, ...i.reverse(), ...i.reverse().map(([x, z]) => [-x, z]), ...o.reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x, -z]); };
const ROLL = (m) => new T.Matrix4().makeRotationZ(-PI / 2).premultiply(new T.Matrix4().setPosition(...m)); // turned parts along +x

export function makeModel() {
  const nodes = [], parts = [], b = new Board();
  const node = (name, parent, p = [0, 0, 0], shade = name) => nodes.push({ name, parent, at: p, shade }), add = (n, kind, label, o) => { const p = b.take(n, kind, label, o); parts.push(p); return p; }, own = (n, mesh, name) => { mesh.name = name; parts.push({ node: n, mesh, name }); return mesh; };
  node('all'); node('body', 'all', [0, C, 0], 'hull');
  for (let i = 0; i < 3; i++) node('back' + i, 'body', [0, 0, 0], 'hull'); for (const n of 'LR') node('side' + n, 'body', [0, 0, 0], 'hull');
  node('den', 'body', [0, 0, 0], 'hull'); node('jawD', 'body'); node('ringD', 'jawD', [0, 0, 0], 'jawD'); node('jawU', 'body'); node('ringU', 'jawU', [0, 0, 0], 'jawU'); for (const n of 'LR') node('cheek' + n, 'jawU', [0, 0, 0], 'jawU');
  node('crest0', 'jawU', [0, 2.34, 0.42]); node('tail', 'back1', [0, 0.15, -3.02]); node('arm0', 'back0', A0); node('arm1', 'arm0', A1.map((v, i) => v - A0[i]), 'arm1'); node('drum', 'back0', A0);
  node('lamp', 'all', [1.78, C + 3.7, 2.75]); node('wedge', 'all', [0, 1.4, 2.0]); for (const [s, n] of [[1, 'L'], [-1, 'R']]) { node('arm' + n, 'all', [s * 2.3, 3.2, 1.1]); node('fin' + n, 'all', [s * 3.2, 2.2, 1.1]); }
  node('chum0', 'all', [-0.5, 1.2, 1]); node('chum1', 'all', [0.55, 1.2, 1]);

  // ---- the hull behind: three plates down the back, a belly on two brass runners, two sides
  const H = both(HULL), sides = [[0, 1, 'R'], [4, 3, 'L']], ANG = [103, 127, 152, 177, 202, 227, 252, 277, 302];
  [[0, 3], [2, 5], [4, 7]].forEach(([f, t], i) => { barrel(b, H, ANG.slice(f, t), 2, 0.15); add('back' + i, 'red', 'plate'); });
  barrel(b, H, ANG.slice(6), 2, 0.15); add('body', 'red', 'belly');
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const a = [244, 259, 274, 289, 304]; b.block([a[k], a[k + 1]].flatMap((q) => [2.17, 2.35].flatMap((r) => [-0.1, 0.1].map((x) => spot(s * 0.8 + x, r, q)))), { bevel: 0.03 }); } add('body', 'brass', 'runners');
  for (const [o, m, n] of sides) {
    const s = n === 'L' ? 1 : -1; barrel(b, H, ANG, m, 0.15); barrel(b, H, ANG, o, 0.13, s > 0 ? { right: FREE } : { left: FREE });
    b.turned([[0.98, -0.12], [0.98, 0, 1], [0.94, 0.04, 1], [0.8, 0.05]], 24, { at: s > 0 ? ROLL([2.14, 0, 0]) : ROLL([2.14, 0, 0]).premultiply(new T.Matrix4().makeRotationY(PI)) }); add('side' + n, 'red', 'side');
    const M = s > 0 ? ROLL([2.17, 0, 0]) : ROLL([2.17, 0, 0]).premultiply(new T.Matrix4().makeRotationY(PI)), axis = [[0, 0, 0], [1, 0, 0]];
    b.turned([[0.6, 0], [0.84, 0.0, 1], [0.86, 0.06, 1], [0.8, 0.13, 1], [0.64, 0.13, 1], [0.6, 0.06]], 26, { at: M }); add('side' + n, 'brass', 'porthole', { axis });
    b.turned([[0.62, 0.0], [0.6, 0.06], [0.44, 0.1, 0.5], [0, 0.1]], 24, { at: M }); add('side' + n, 'blue', 'cap');
  }
  // The steel axle that both jaws hang on; it shows when his cheeks go out.
  for (const [f, t, n] of [[-2.4, -1.72, 'R'], [1.72, 2.4, 'L']]) { b.turned([[0, f], [0.2, f, 1], [0.2, t, 1], [0, t]], 14, { at: ROLL([0, 0, 0]) }); add('side' + n, 'steel', 'axle', { axis: [[0, 0, 0], [1, 0, 0]] }); }
  // Tail: a red boot of a cone and an upright fin on a brass hinge.
  b.block([...circle(0.95, 8, 0, 0.12, PI / 8).map(([x, y]) => [x, y, -1.9]), ...circle(0.36, 8, 0, 0.15, PI / 8).map(([x, y]) => [x, y, -2.86])], { bevel: 0.05 }); add('back1', 'red', 'tail cone');
  parts.push(...pin('back1', { from: [0, -0.32, -3.02], to: [0, 0.62, -3.02], r: 0.09, caps: 0.15, kind: 'brass' })); b.box(0, 0.45, -2.9, 0.26, 0.16, 0.34, { bevel: 0.03 }); b.box(0, -0.15, -2.9, 0.26, 0.16, 0.34, { bevel: 0.03 }); add('back1', 'brass', 'tail hinge');
  fin(parts, 'tail', [[-148, 1.62], [-118, 1.32], [-90, 1.18], [-62, 1.32], [-32, 1.6]], { hub: 0.12, thick: 0.1, dip: 0.82, pleat: 0 });

  // ---- the brow: five plates and the block that carries his face
  const W = both(UP), UA = [6, 26, 46, 66, 86, 105]; barrel(b, W, UA, 2, 0.15);
  b.block([[-1.16, 0.56, 2.33], [1.16, 0.56, 2.33], [-1.16, 2.72, 2.05], [1.16, 2.72, 2.05], [-0.96, 2.5, 0.62], [0.96, 2.5, 0.62], [-1.1, 0.56, 1.7], [1.1, 0.56, 1.7], [-1.0, 1.9, 0.4], [1.0, 1.9, 0.4]], { bevel: 0.06, band: 0.1 }); add('jawU', 'red', 'brow');
  for (const [o, m, n] of sides) { const s = n === 'L' ? 1 : -1; barrel(b, W, UA, m, 0.14); barrel(b, W, UA, o, 0.12, s > 0 ? { right: FREE } : { left: FREE }); add('cheek' + n, 'red', 'cheek');
    // The arm from the lip to the axle, with an eye round it.
    b.box(s * 2.45, 0.02, 0.62, 0.16, 0.36, 0.9, { bevel: 0.04 }); const M = s > 0 ? ROLL([2.36, 0, 0]) : ROLL([2.36, 0, 0]).premultiply(new T.Matrix4().makeRotationY(PI)); b.turned([[0.2, 0.0], [0.44, 0.0, 1], [0.46, 0.04, 1], [0.46, 0.15, 1], [0.41, 0.2, 1], [0.26, 0.2], [0.24, 0.27, 1], [0.15, 0.33], [0, 0.35]], 20, { at: M }); add('cheek' + n, 'brass', 'jaw arm', { axis: [[0, 0, 0], [1, 0, 0]] });
    // Shoulder of the fin: a black cup on the cheek.
    const q = V(s * 0.93, 0.28, 0.24).normalize(), S = V(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]), Q = new T.Matrix4().compose(S.clone().addScaledVector(q, -0.36), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), q), V(1, 1, 1)); b.turned([[0.5, -0.08], [0.5, 0.1, 1], [0.45, 0.17, 1], [0.32, 0.2, 1], [0.27, 0.12]], 18, { at: Q }); add('cheek' + n, 'black', 'shoulder cup');
  }
  const Fm = at(...FACE, -TILT, 0, 0), f = [1.06, 1.04, 0.2]; b.plate([[-f[0] + f[2], -f[1]], [f[0] - f[2], -f[1]], [f[0], -f[1] + f[2]], [f[0], f[1] - f[2]], [f[0] - f[2], f[1]], [-f[0] + f[2], f[1]], [-f[0], f[1] - f[2]], [-f[0], -f[1] + f[2]]], -0.14, 0.08, { at: Fm, bevel: 0.055, band: 0.09 }); add('jawU', 'yellow', 'face plate');
  const onFace = (x, y, z = 0.08) => V(x, y, z).applyMatrix4(Fm).toArray(), out = V(0, 0, 1).transformDirection(Fm).toArray();
  [[-0.86, 0.84], [0.86, 0.84], [-0.86, -0.84], [0.86, -0.84]].forEach(([x, y], i) => parts.push(...screw('jawU', { at: onFace(x, y), out, r: 0.08, spin: 0.4 + i * 1.1, n: 14 })));
  node('mask', 'jawU', FACE, 'jawU'); nodes.at(-1).turn = [-TILT, 0, 0]; const face = makeFace('walker', { node: 'mask', size: 2.06, y: -0.02, z: 0.08 }); parts.push(...face.parts);
  for (const s of [-1, 1]) for (const [y, z] of [[0.95, 1.8], [2.35, 1.4]]) parts.push(...rivet('jawU', { at: [s * (y > 2 ? 1.07 : 1.135), y, z], out: [s, 0.05, 0], r: 0.075, n: 9, gap: false }));

  // ---- the lower jaw slides up into the hull
  const D = both(LOW), DA = [-6, -25, -44, -63, -82].reverse(); for (const [i, l, r] of [[0, FREE, SEAM], [1, SEAM, SEAM], [2, SEAM, SEAM], [3, SEAM, SEAM], [4, SEAM, FREE]]) barrel(b, D, DA, i, 0.13, { left: l, right: r }); add('jawD', 'red', 'jaw');
  for (const s of [-1, 1]) b.box(s * 2.0, -0.12, 0.42, 0.12, 0.3, 1.3, { bevel: 0.03 }); add('jawD', 'blue', 'jaw rods');

  // ---- the bite: two brass lips full of steel teeth, each held by a pin at the corners of his mouth. They come off; the mouth stays.
  const tooth = (S, u, o, y, h, w) => { const [x, z, a] = lip(S, u, o); b.block([[-w, 0, -0.1], [w, 0, -0.1], [w, 0, 0.12], [-w, 0, 0.12], [-w * 0.22, h, -0.03], [w * 0.22, h, -0.03], [w * 0.22, h, 0.05], [-w * 0.22, h, 0.05]].map((p) => p), { at: at(x, y, z, 0, a, 0), bevel: 0.022, band: 0.05 }); };
  b.plate(band(UP, 0.12, 0.17, 1.12), 0.0, 0.34, { at: FLAT(0), bevel: 0.05, band: 0.07 }); add('ringU', 'brass', 'lip'); for (const u of [-0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78]) tooth(UP, u, 0.02, 0.04, Math.abs(u) === 0.26 ? -0.78 : -0.56, 0.24); add('ringU', 'steel', 'teeth');
  b.plate(band(LOW, 0.1, 0.16, 0.95), -0.32, -0.02, { at: FLAT(0), bevel: 0.05, band: 0.07 }); add('ringD', 'brass', 'lip'); for (const u of [-0.7, -0.42, -0.14, 0.14, 0.42, 0.7]) tooth(LOW, u, -0.05, -0.05, Math.abs(u) === 0.42 ? 0.7 : 0.5, 0.23); add('ringD', 'steel', 'teeth');
  for (const s of [-1, 1]) { b.box(s * 2.5, 0.17, 1.02, 0.18, 0.5, 0.4, { bevel: 0.04 }); add('ringU', 'yellow', 'latch'); parts.push(...screw('ringU', { at: [s * 2.59, 0.17, 1.02], out: [s, 0, 0], r: 0.13, n: 14, spin: s })); }

  // ---- inside: black iron, brass ribs, a whirlpool where his throat should be
  onBoard(b, lining(within(both(UP), 0.17), UA)); add('jawU', 'black', 'palate'); onBoard(b, lining(within(both(LOW), 0.15), DA)); add('jawD', 'black', 'gum'); onBoard(b, lining(within(H, 0.17), ANG)); add('den', 'black', 'cavity');
  for (const x of [-0.72, 0.72]) for (let k = 0; k < 4; k++) { const a = [14, 36, 58, 80, 101]; b.block([a[k], a[k + 1]].flatMap((q) => [2.02, 2.22].flatMap((r) => [-0.09, 0.09].map((d) => spot(x + d, r, q)))), { bevel: 0.025 }); } add('jawU', 'brass', 'palate ribs');
  const flow = { uTurn: { value: 0 }, uPull: { value: 0 }, uHot: { value: 0 }, uClean: { value: 0 } }, throat = new T.Mesh(new T.LatheGeometry([[1.72, 0.55], [1.5, 0.1], [1.12, -0.45], [0.66, -0.95], [0.3, -1.35], [0, -1.5]].reverse().map((p) => new T.Vector2(...p)), 36).rotateX(PI / 2), new T.MeshStandardMaterial({ color: '#fff', roughness: 0.18, side: T.DoubleSide }));
  throat.material.onBeforeCompile = (s) => { Object.assign(s.uniforms, flow); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform float uTurn,uPull,uHot,uClean;vec3 gG;').replace('#include <map_fragment>', `{float r=length(vP.xy),a=atan(vP.y,vP.x),d=clamp((vP.z+1.5)/2.,0.,1.);float w=a*3.+log(r+.12)*(3.2+uPull*1.6)+uTurn,s=sin(w)*.5+.5,f=sin(w*2.+sin(r*9.+uTurn*.4)*1.3)*.5+.5;
    float foam=smoothstep(.86,.97,s*.7+f*.35);vec3 c=mix(vec3(.02,.09,.005),vec3(.22,.62,.02),s*.75+f*.25);c=mix(c,vec3(.75,.95,.45),foam*(.35+.65*uPull));c=mix(c,vec3(.035,.032,.036)*(1.+2.*smoothstep(.93,1.,abs(sin(d*9.)))),uClean);c*=.12+.88*smoothstep(0.,.85,d);diffuseColor.rgb=c;gG=c*(.10+.35*uPull)*smoothstep(0.,.7,d)*(1.-uClean)+vec3(1.6,.75,.12)*uHot*(.25+.75*s)*(1.1-d);}`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gG;'); };
  throat.position.y = -0.1; own('body', throat, 'throat');
  const g = new T.LatheGeometry([[0, -1.72], [1.0, -1.72], [1.72, -0.95], [1.72, 0.95], [1.0, 1.72], [0, 1.72]].map((p) => new T.Vector2(...p)), 28).rotateZ(-PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, min(P.getZ(i), 1.12));
  const gut = own('body', liquid(g, { foam: 1, glow: 0.16 }), 'slime'); gut.set(0.12);

  // ---- light behind the plates
  const glow = { hull: own('body', light(lining(within(H, 0.13), ANG, 1)), 'hull light'), jaw: own('jawU', light(lining(within(both(UP), 0.13), UA, 1)), 'brow light') }; glow.jaw.material = glow.hull.material;

  // ---- the crest behind the brow
  for (const [n, y, z] of [['jawU', 2.34, 0.42]]) { for (const s of [-1, 1]) b.box(s * 0.14, y - 0.02, z, 0.11, 0.3, 0.4, { bevel: 0.03 }); add(n, 'brass', 'crest hinge'); parts.push(...pin(n, { from: [-0.22, y + 0.03, z], to: [0.22, y + 0.03, z], r: 0.06, caps: 0.1, n: 10 })); }
  fin(parts, 'crest0', [[-208, 1.7], [-186, 1.95], [-164, 1.85], [-142, 1.6], [-120, 1.3]], { hub: 0.14, thick: 0.1, rib: 0.14, pleat: 0 });

  // ---- the lamp arm: a drum on the hinge, a bent brass pipe in two lengths, a hook the cable runs out of
  const sub = (p, o) => p.map((v, i) => v - o[i]);
  b.box(A0[0], A0[1] - 0.22, A0[2] + 0.06, 0.62, 0.34, 0.6, { bevel: 0.05, wear: 0.6 }); for (const s of [-1, 1]) b.box(A0[0] + s * 0.25, A0[1] + 0.02, A0[2], 0.1, 0.5, 0.44, { bevel: 0.03 }); add('back0', 'blue', 'arm foot'); parts.push(...pin('back0', { from: [A0[0] - 0.34, A0[1], A0[2]], to: [A0[0] + 0.34, A0[1], A0[2]], r: 0.09, caps: 0.17, kind: 'steel', cross: true }));
  b.turned([[0.1, -0.19], [0.36, -0.19, 1], [0.36, -0.13, 1], [0.24, -0.12], [0.24, 0.12], [0.36, 0.13, 1], [0.36, 0.19, 1], [0.1, 0.19]], 18, { at: ROLL([0, 0, 0]) }); for (let i = 0; i < 3; i++) b.box(0.19, 0, 0, 0.05, 0.5, 0.07, { at: at(0, 0, 0, (i * PI) / 3, 0, 0), bevel: 0.012 }); add('drum', 'yellow', 'drum');
  const collar = (p, d, r) => b.turned([[r, -0.1], [r + 0.07, -0.08, 1], [r + 0.07, 0.08, 1], [r, 0.1]], 14, { at: new T.Matrix4().compose(V(...p), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...d).normalize()), V(1, 1, 1)) });
  b.hose([[0, 0.1, 0], [0.12, 1.2, -0.42], [0.35, 2.25, 0.2], sub(A1, A0)], 0.13, 10, { steps: 12 }); collar([0.02, 0.3, -0.08], [0.1, 1, -0.4], 0.13); collar([0.2, 1.6, -0.36], [0.2, 1, 0.3], 0.13); add('arm0', 'brass', 'pipe');
  b.turned([[0, -0.2], [0.14, -0.15], [0.2, 0], [0.14, 0.15], [0, 0.2]], 12); b.hose([[0, 0, 0], [0.14, 0.5, 0.9], [0.28, 0.62, 2.0], [0.36, 0.38, 2.7], [0.36, 0.06, 2.9]], 0.12, 10, { steps: 12 }); collar([0.17, 0.545, 1.1], [0.1, 0.3, 1], 0.12); collar([0.36, 0.08, 2.895], [0, 1, -0.3], 0.12); add('arm1', 'brass', 'pipe');
  // The lamp hangs from its top (origin).
  b.turned([[0, 0.06], [0.09, 0.05], [0.09, -0.04], [0.2, -0.08, 1], [0.34, -0.2, 1], [0.37, -0.32, 1], [0.37, -0.4, 1], [0.3, -0.42]].reverse(), 20, { wear: 0.35 }); add('lamp', 'blue', 'hood');
  b.turned([[0.3, -0.5], [0.4, -0.49, 1], [0.4, -0.41, 1], [0.3, -0.4]], 20); b.turned([[0, -1.13], [0.13, -1.12, 1], [0.15, -1.06, 1], [0.13, -1.0]], 14); b.turned([[0.36, -0.79], [0.42, -0.78, 1], [0.42, -0.72, 1], [0.36, -0.71]], 20); for (let i = 0; i < 6; i++) { const q = (i * PI) / 3, c = cos(q), s = sin(q); b.hose([[c * 0.36, -0.46, s * 0.36], [c * 0.41, -0.72, s * 0.41], [c * 0.33, -0.98, s * 0.33], [c * 0.1, -1.09, s * 0.1]], 0.035, 5, { steps: 4 }); } add('lamp', 'brass', 'cage');
  const bulb = own('lamp', light(new T.SphereGeometry(0.29, 18, 12).scale(1, 1.08, 1).translate(0, -0.7, 0)), 'bulb');
  const cableTube = new Tube(18, 0.045, new T.MeshStandardMaterial({ color: '#17161a', roughness: 0.6 }), 6); own('all', cableTube.mesh, 'cable');

  // ---- fins on his cheeks: ball, upper arm, hinge, fan
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    b.turned([[0, -0.3], [0.2, -0.22], [0.3, 0], [0.2, 0.22], [0, 0.3]], 14); b.turned([[0.13, 0.2], [0.13, 0.5]], 12); add('arm' + n, 'steel', 'ball', { axis: [[0, 0, 0], [0, 1, 0]] });
    b.block([[0.34, 0.24], [1.3, 0.17]].flatMap(([y, w]) => [-1, 1].flatMap((x) => [[x * w, y, -w * 1.25], [x * w, y, w * 1.25]])).concat([[-0.3, 0.72, -0.36], [0.3, 0.72, -0.36], [-0.3, 0.72, 0.36], [0.3, 0.72, 0.36]]), { bevel: 0.05, wear: 0.6 }); for (const z of [-0.2, 0.2]) b.box(0, ARM - 0.12, z, 0.3, 0.56, 0.13, { bevel: 0.03 }); add('arm' + n, 'blue', 'upper arm');
    parts.push(...screw('arm' + n, { at: [s * 0.29, 0.72, 0], out: [s, 0, 0], r: 0.1, n: 12, gap: false })); parts.push(...pin('arm' + n, { from: [0, ARM, -0.3], to: [0, ARM, 0.3], r: 0.08, caps: 0.14, bare: true, n: 12 }));
    fin(parts, 'fin' + n, [[-44, FIN * 0.93], [-22, FIN * 0.985], [0, FIN], [22, FIN * 0.985], [44, FIN * 0.93]], { hub: 0.36, thick: 0.13, rib: 0.17, dip: 0.84 });
    b.turned([[0.08, -0.12], [0.24, -0.12, 1], [0.24, 0.12, 1], [0.08, 0.12]], 14, { at: at(0, 0, 0, PI / 2, 0, 0) }); b.box(0, -0.3, 0, 0.24, 0.42, 0.24, { bevel: 0.03 }); add('fin' + n, 'blue', 'fin root');
  }

  // ---- what gets stuck in him: a bolt as long as he is hungry
  b.turned([[0.21, -0.95], [0.21, 0.85]], 14); for (let i = 0; i < 6; i++) b.turned([[0.21, -0.86 + i * 0.12], [0.25, -0.83 + i * 0.12, 0.6], [0.21, -0.8 + i * 0.12]], 14); add('wedge', 'steel', 'bolt', { axis: [[0, 0, 0], [0, 1, 0]] });
  const hex = (r, y) => circle(r, 6).map(([x, z]) => [x, y, z]); b.block([...hex(0.46, 0.78), ...hex(0.46, 1.12)], { bevel: 0.05 }); b.block([...hex(0.42, -0.72), ...hex(0.42, -0.98)], { bevel: 0.05 }); add('wedge', 'steel', 'bolt head');
  // Two little sponges who will ride in him one day.
  const chums = [0, 1].map((i) => { const m = own('chum' + i, sponge(new T.BoxGeometry(0.8, 0.84, 0.6, 3, 3, 3), { color: i ? '#f0a02c' : '#f2c531' }), 'chum'), e = new T.Mesh(new T.SphereGeometry(0.075, 10, 8), new T.MeshStandardMaterial({ color: '#0b0a0c', roughness: 0.15 })); for (const s of [-1, 1]) { const x = e.clone(); x.position.set(s * 0.16, 0.1, 0.27); m.add(x); } const q = m.geometry.attributes.position; for (let k = 0; k < q.count; k++) { const v = V().fromBufferAttribute(q, k), r = v.length(); v.multiplyScalar(0.72 + 0.28 * (0.5 / r)); q.setXYZ(k, v.x, v.y, v.z); } m.geometry.computeVertexNormals(); return m; });

  // ---- slime that flies: drops, and the great gush
  const slime = goo({ glow: 0.2 }), blobs = own('all', new T.InstancedMesh(new T.SphereGeometry(1, 12, 9), new T.MeshPhysicalMaterial({ color: '#58c40c', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, emissive: '#2f7a04', emissiveIntensity: 0.35 }), 34), 'blobs'); blobs.frustumCulled = false; blobs.castShadow = true;
  const jet = new Tube(22, 0.6, slime, 14); own('all', jet.mesh, 'gush'); jet.mesh.visible = false;
  return { nodes, parts, face, glow, gut, bulb, flow, throat, blobs, jet, chums, clock, cableTube, marks: marks(nodes, parts),
    core: { node: 'mask', at: [0, 0, 0.08], r: 1.05 }, mounts: [-1, 1].map((s) => ({ node: 'ringU', at: [s * 2.59, 0.17, 1.02], r: 0.34 })),
    sockets: [{ fx: 'lamp', node: 'lamp', live: 'lamp', o: { at: [0, -0.7, 0], r: 0.34, lens: false } }, { fx: 'beam', node: 'lamp', live: 'beam', o: { at: [0, -0.7, 0], dir: [0, -0.32, 1], r: 0.28, wide: 0.24, long: 8 } }, { fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 2.6, 0.4], r: 1.6, size: 0.36 } }, { fx: 'steam', node: 'body', live: 'steam', o: { at: [0, 0, 2.3], dir: [0, 0.6, 1], r: 0.35 } }] };
}
