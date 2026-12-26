// Quakehammer: his whole head is the hammer. A steel striking cap on a waist of violet crystal on a red cast helmet, worn over a small yellow-faced head,
// carried by a two-link arm that grows from the back of a low wide body on two short legs.
//
// All joints hang on `all`; each is drawn in its OWN space and acting puts it where it belongs:
//   body (middle of the chassis), mast (turntable on his back, shoulder pin S on its middle), arm1 (shoulder to elbow, drawn hanging down -y), arm2 (elbow to wrist ball),
//   neck (brass ratchet collar on the ball: leans with the head, never twists), head (small head and face, twists on the collar), helm (hammer shell, crystal, cap: comes off),
//   latch (brass lever on the left of the helm: the mount), tuft (spring that lives squashed under the helm), thigh, shin, foot, ghostA/B (afterimages), post0/1, fence.
import * as T from 'three';
import { Board, at, circle, cog } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, bolt } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { crystal, Coil } from '../../kit/stuff.js';
import { marks } from './marks.js';
const { sin, cos, PI, abs, min, max } = Math;
export const BODY = [0, 2.0, -0.3], SHOULDER = [0, 0.42, -1.1], LINK = 1.75; // shoulder pin from the middle of the body; both links
export const HIPX = 0.8, HIPY = -0.36, HIPZ = 0.12, FOOTX = 0.95, ANKLE = 0.8, THIGH = 0.68, SHIN = 0.68, SOLE = [0.52, -0.62, 0.72, 1.08];
export const CROWN = 3.75, BALD = 2.3, FACEY = 1.36, POST = 1.0; // from the wrist up: top of the cap, top of the bare head, middle of the face
export const WRIST = [0, 3.2, 0.75], FENCE = 2.75, POSTX = 0.95;
const flat = at(0, 0, 0, -PI / 2, 0, 0), side = at(0, 0, 0, 0, -PI / 2, 0); // drawn in [x, -z] lying down; drawn in [z, y] with depth = -x

export function makeModel() {
  const nodes = [], parts = [], b = new Board();
  const node = (name, p, parent = 'all') => nodes.push({ name, parent, at: p, shade: name });
  const add = (name, kind, label = kind, o = {}) => { const p = b.take(name, kind, label, o); parts.push(p); return p; };
  const own = (name, mesh, label) => { mesh.name = label; parts.push({ node: name, mesh, name: label }); return mesh; };
  const fix = (make, name, p, o) => parts.push(...make(name, { at: p, ...o }));
  // Machined flat steel: brushed one way, bright only at the corners.
  const ground = (part, dir, corner) => { const g = part.geometry, P = g.attributes.position, E = g.attributes.edge, a = new Float32Array(P.count * 3), d = new T.Vector3(...dir).normalize(); for (let i = 0; i < P.count; i++) { d.toArray(a, i * 3); if (!corner?.(P.getX(i), P.getY(i), P.getZ(i))) E.setX(i, 0.42); } g.setAttribute('axisdir', new T.BufferAttribute(a, 3)); return part; };
  const X = [[0, 0, 0], [1, 0, 0]], eight = (w, d, c, y, z = 0) => [[-w + c, -d], [w - c, -d], [w, -d + c], [w, d - c], [w - c, d], [-w + c, d], [-w, d - c], [-w, -d + c]].map(([x, q]) => [x, y, z + q]);
  const cross = (r, x, y, z, s) => at(x, y, z, 0, 0, -s * PI / 2); // lathe standing out sideways
  nodes.push({ name: 'all', at: [0, 0, 0], shade: 'all' });
  node('body', BODY); node('mast', [0, BODY[1] + SHOULDER[1], BODY[2] + SHOULDER[2]]); node('arm1', [0, 4.0, -1.0]); node('arm2', [0, 4.0, -1.0]); node('neck', WRIST); node('head', WRIST); node('helm', WRIST);

  // ---- body: a low wide casting, its back cut off slanting for the shoulder
  { const p = []; for (const s of [-1, 1]) p.push([s * 1.1, 0.52, 0.62], [s * 1.1, 0.52, -0.62], [s * 1.5, 0.12, 0.85], [s * 1.5, 0.12, -0.9], [s * 1.42, -0.3, 0.8], [s * 1.42, -0.3, -0.85], [s * 1.02, 0.2, 1.12], [s * 0.95, -0.36, 1.02], [s * 1.0, 0.1, -1.18], [s * 1.0, -0.36, -1.1]); b.block(p, { bevel: 0.055, band: 0.1 }); } add('body', 'red', 'chassis');
  b.block([...eight(1.32, 0.88, 0.25, -0.3), ...eight(1.05, 0.66, 0.2, -0.54)], { bevel: 0.035 }); add('body', 'black', 'belly');
  // chest: a cast plate, nothing else
  b.block([[-0.78, 0.13, 1.1], [0.78, 0.13, 1.1], [-0.7, -0.27, 1.03], [0.7, -0.27, 1.03], [-0.74, 0.1, 1.2], [0.74, 0.1, 1.2], [-0.67, -0.24, 1.13], [0.67, -0.24, 1.13]], { bevel: 0.03 }); add('body', 'red', 'chest plate');
  for (const s of [-1, 1]) { fix(bolt, 'body', [s * 0.57, -0.07, 1.165], { out: [0, -0.16, 1], r: 0.1, gap: false }); fix(bolt, 'body', [s * 1.49, -0.08, 0.0], { out: [s, -0.2, 0], r: 0.13, gap: false }); }
  for (const s of [-1, 1]) { b.box(s * 0.86, 0.5, 0.1, 0.42, 0.09, 0.86, { bevel: 0.03 }); } add('body', 'black', 'tread plates');
  // bearing for the turntable on the slope of his back
  b.turned([[0.74, -0.28], [0.74, 0.04, 1], [0.68, 0.1, 1], [0.5, 0.1]], 24, { at: at(0, 0.0, SHOULDER[2] + 0.14) }); add('body', 'black', 'turntable seat');
  // hips
  for (const s of [-1, 1]) for (const d of [-0.33, 0.33]) b.block([[-0.3, 0.12], [0.3, 0.12], [-0.2, -0.24], [0.2, -0.24]].flatMap(([z, y]) => [-0.06, 0.06].map((o) => [s * HIPX + d + o, HIPY + y - 0.02, HIPZ + z])), { bevel: 0.022 }); add('body', 'black', 'hip ears');

  // ---- mast: brass ring, blue fork, steel shoulder pin (origin = pin)
  b.turned([[0.5, -0.34], [0.66, -0.34, 1], [0.7, -0.3, 1], [0.7, -0.2, 1], [0.64, -0.15, 1], [0.4, -0.15]], 24, { at: at(0, 0, 0.14) }); add('mast', 'brass', 'turntable', { axis: [[0, 0, 0.14], [0, 1, 0]] });
  for (const s of [-1, 1]) b.plate([[-0.34, -0.22], [0.5, -0.22], [0.36, 0.12], ...circle(0.36, 12).filter(([z, y]) => y > 0.1), [-0.36, 0.05]], s * 0.45 - 0.1, s * 0.45 + 0.1, { at: side, bevel: 0.03, band: 0.06 }); b.box(0, -0.17, 0.08, 1.0, 0.16, 0.8, { bevel: 0.03 }); add('mast', 'blue', 'shoulder fork');
  const cap = [[0.2, 0], [0.28, 0.02, 1], [0.28, 0.1, 1], [0.23, 0.15, 1], [0.12, 0.16], [0.1, 0.12], [0, 0.12]];
  for (const s of [-1, 1]) b.turned(cap, 18, { at: cross(0, s * 0.54, 0, 0, s) }); add('mast', 'brass', 'shoulder caps', { axis: X });

  // ---- the arm: two blue links. Elbow: red housing with big brass bosses
  const link = (y0, y1, w0, w1, d0, d1, o = {}) => b.block([...eight(w0, d0, 0.1, y0), ...eight(w1, d1, 0.1, y1)], { bevel: 0.045, band: 0.08, ...o });
  b.turned([[0.26, -0.32], [0.31, -0.29, 1], [0.31, 0.29, 1], [0.26, 0.32]], 18, { at: at(0, 0, 0, 0, 0, PI / 2) }); link(-0.1, -1.28, 0.3, 0.38, 0.25, 0.32); add('arm1', 'blue', 'lower link');
  b.box(0, -0.72, 0.3, 0.38, 0.62, 0.1, { bevel: 0.03 }); b.box(0, -0.72, -0.3, 0.38, 0.62, 0.1, { bevel: 0.03 }); add('arm1', 'black', 'link ribs');
  for (const s of [-1, 1]) b.plate([[-0.34, 0.62], [0.34, 0.62], [0.46, 0.18], ...circle(0.46, 8, 0, 0, PI / 8).filter(([, y]) => y < 0.1).sort((p, q) => q[0] - p[0]).sort((p, q) => Math.atan2(-p[0], -p[1]) - Math.atan2(-q[0], -q[1])), [-0.46, 0.18]], s * 0.42 - 0.1, s * 0.42 + 0.1, { at: at(0, -LINK, 0, 0, -PI / 2, 0), bevel: 0.035, band: 0.07 });
  b.box(0, -1.24, 0, 1.03, 0.2, 0.62, { bevel: 0.04 }); add('arm1', 'red', 'elbow fork');
  for (const s of [-1, 1]) b.turned([[0.28, 0], [0.33, 0.02, 1], [0.33, 0.1, 1], [0.27, 0.15, 1], [0.18, 0.16], [0.17, 0.24, 1], [0.12, 0.28, 1], [0, 0.29]], 20, { at: cross(0, s * 0.51, -LINK, 0, s) }); add('arm1', 'brass', 'elbow boss', { axis: [[0, -LINK, 0], [1, 0, 0]] });
  b.turned([[0.3, -0.29], [0.36, -0.26, 1], [0.36, 0.26, 1], [0.3, 0.29]], 18, { at: at(0, 0, 0, 0, 0, PI / 2) }); link(-0.1, -1.3, 0.28, 0.33, 0.3, 0.27); add('arm2', 'blue', 'upper link');
  b.block([...eight(0.4, 0.34, 0.12, -1.18), ...eight(0.3, 0.28, 0.1, -1.44)], { bevel: 0.03 }); add('arm2', 'black', 'ball clamp');
  b.turned([[0, -LINK - 0.3], [0.12, -LINK - 0.275], [0.22, -LINK - 0.2], [0.29, -LINK - 0.08], [0.29, -LINK + 0.08], [0.22, -LINK + 0.2], [0.17, -LINK + 0.27], [0.17, -1.38]], 18); add('arm2', 'chrome', 'wrist ball', { axis: [[0, 0, 0], [0, 1, 0]] });

  // ---- neck: cup over the ball, ratchet wheel
  b.turned([[0.31, -0.06], [0.42, -0.06, 1], [0.46, -0.02, 1], [0.46, 0.1, 1], [0.4, 0.16, 1], [0.4, 0.42]], 20); b.plate(cog(14, 0.62, 0.72), 0.17, 0.33, { at: flat, bevel: 0.025 }); add('neck', 'brass', 'ratchet collar', { axis: [[0, 0, 0], [0, 1, 0]] });

  // ---- the small head under the shell
  const Z = 0.92; // front of the small head
  b.block([...eight(0.86, 0.72, 0.18, 0.36), ...eight(1.06, 0.88, 0.2, 0.62), ...eight(1.06, 0.88, 0.2, 2.02), ...eight(0.84, 0.68, 0.2, BALD - 0.04)], { bevel: 0.05, band: 0.08 }); add('head', 'red', 'small head');
  b.turned([[0.2, BALD - 0.08], [0.33, BALD - 0.05, 1], [0.33, BALD - 0.02, 1], [0.28, BALD, 1], [0.18, BALD]], 18); add('head', 'brass', 'tuft seat', { axis: [[0, 0, 0], [0, 1, 0]] });
  for (const s of [-1, 1]) { b.turned([[0.24, 0], [0.24, 0.05, 1], [0.19, 0.08, 1], [0.1, 0.08], [0.08, 0.05], [0, 0.05]], 16, { at: cross(0, s * 1.03, 0.98, 0, s) }); } add('head', 'brass', 'ears', { axis: [[0, 0.98, 0], [1, 0, 0]] });
  const S = 0.94, c = 0.21, plate = (s) => [[-s + c, -s], [s - c, -s], [s, -s + c], [s, s - c], [s - c, s], [-s + c, s], [-s, s - c], [-s, -s + c]], F = at(0, FACEY, Z);
  b.plate(plate(S * 0.95), -0.1, 0.03, { at: F, bevel: 0.03 }); add('head', 'black', 'mount');
  b.plate(plate(S), 0.02, 0.18, { at: F, bevel: 0.055, band: 0.085 }); add('head', 'yellow', 'face plate');
  [[-0.73, 0.73], [0.73, 0.73], [-0.73, -0.71], [0.73, -0.71]].forEach(([x, y], i) => fix(screw, 'head', [x, FACEY + y, Z + 0.18], { out: [0, 0, 1], r: 0.08, spin: 0.4 + i * 1.3, n: 14 }));
  nodes.push({ name: 'face', parent: 'head', at: [0, FACEY + 0.02, Z + 0.18], shade: 'head' });
  const face = makeFace('saw', { node: 'face', size: 1.8, z: 0 }); parts.push(...face.parts);

  // ---- the hammer shell: two cheeks, back and roof, open in front and below
  const wall = (s, y, w) => [[1.1, 1.0], [w - 0.14, 1.0], [w, 0.84], [w, -0.86], [w - 0.32, -1.2], [1.1, -1.2]].map(([x, z]) => [s * x, y, z]);
  for (const s of [-1, 1]) b.block([...wall(s, 0.5, 1.36), ...wall(s, 2.36, 1.5)], { bevel: 0.05, band: 0.1 });
  b.block([-1.14, 1.14].flatMap((x) => [[x, 0.62, -1.22], [x, 0.62, -0.94], [x, 2.36, -1.22], [x, 2.36, -0.94]]), { bevel: 0.045, band: 0.08 });
  b.block([...eight(1.56, 1.2, 0.26, 2.36), ...eight(1.56, 1.2, 0.26, 2.52), ...eight(1.34, 1.02, 0.22, 2.7)], { bevel: 0.05, band: 0.09 }); add('helm', 'red', 'hammer shell');
  b.box(0, 1.5, -1.24, 1.5, 1.1, 0.1, { bevel: 0.035 }); add('helm', 'black', 'back plate'); for (const x of [-0.6, 0.6]) for (const y of [1.12, 1.88]) fix(rivet, 'helm', [x, y, -1.29], { out: [0, 0, -1], r: 0.08, gap: false, n: 8 });
  // waist: four steel posts carry the cap, crystal stands between them
  for (const i of [-1, 1]) for (const j of [-1, 1]) b.block([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([p, q]) => [[i * 1.05 + p * 0.17, 2.64, j * 0.76 + q * 0.17], [i * 1.13 + p * 0.17, 3.14, j * 0.84 + q * 0.17]]), { bevel: 0.03 }); add('helm', 'black', 'posts');
  { const rnd = ((a) => () => (a = (a * 16807) % 2147483647) / 2147483647)(91), core = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, k = 0.93 + 0.16 * rnd(); core.push([1.02 * k * Math.sign(cos(a)) * Math.pow(abs(cos(a)), 0.6), 2.66, 0.76 * k * Math.sign(sin(a)) * Math.pow(abs(sin(a)), 0.6)], [1.08 * k * Math.sign(cos(a)) * Math.pow(abs(cos(a)), 0.6), 3.1, 0.82 * k * Math.sign(sin(a)) * Math.pow(abs(sin(a)), 0.6)]); } b.block(core, { bevel: 0.012 });
    const shard = (x, z, nx, nz, l, r, up) => { const tx = -nz, tz = nx, o = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, u = cos(a) * r, v = sin(a) * r * 0.9; o.push([x + tx * u, 2.88 + v, z + tz * u], [x + tx * u * 0.8 + nx * l * 0.6, 2.88 + v * 0.8 + up * 0.5, z + tz * u * 0.8 + nz * l * 0.6]); } o.push([x + nx * l + tx * 0.04, 2.88 + up, z + nz * l + tz * 0.04]); b.block(o, { bevel: 0.01 }); };
    shard(-0.5, 0.74, -0.15, 1, 0.42, 0.21, 0.07); shard(0.08, 0.78, 0.05, 1, 0.52, 0.2, -0.06); shard(0.52, 0.74, 0.25, 1, 0.36, 0.18, 0.05); shard(-0.3, -0.74, 0.1, -1, 0.45, 0.22, 0.05); shard(0.35, -0.74, 0.2, -1, 0.38, 0.2, -0.05); for (const s of [-1, 1]) { shard(s * 1.0, 0.25 * s, s, 0.15, 0.5, 0.21, 0.06 * s); shard(s * 1.0, -0.3 * s, s, -0.2, 0.4, 0.18, -0.05); } }
  const gem = own('helm', crystal(b.take('helm', 'steel').geometry.toNonIndexed(), { color: '#8f2cf0', glow: 0.3 }), 'crystal'); gem.geometry.computeVertexNormals();
  // cap: the striking face, corners battered
  b.block([...eight(1.34, 1.02, 0.26, 3.06), ...eight(1.66, 1.32, 0.34, 3.24), ...eight(1.66, 1.32, 0.34, 3.58), ...eight(1.5, 1.16, 0.32, CROWN)], { bevel: 0.05, band: 0.08 }); ground(add('helm', 'steel', 'striking cap'), [1, 0, 0.12], (x, y, z) => y > 3.5 || abs(x) > 1.55);
  // latches: right one is cast on, the left one is a lever of its own
  b.box(-1.47, 0.82, 0, 0.16, 0.5, 0.5, { bevel: 0.035 }); b.turned([[0.13, 0], [0.13, 0.06, 1], [0, 0.08]], 12, { at: cross(0, -1.54, 0.82, 0, -1) }); b.box(1.5, 1.62, 0, 0.14, 0.3, 0.56, { bevel: 0.03 }); add('helm', 'brass', 'latch hooks');
  node('latch', [1.54, 1.6, 0], 'helm'); b.turned([[0, -0.32], [0.1, -0.32, 1], [0.12, -0.29, 1], [0.12, 0.29, 1], [0.1, 0.32, 1], [0, 0.32]], 14, { at: at(0.02, 0, 0, PI / 2) });
  b.block([[-0.02, 0.05], [0.16, 0.05], [0.13, -0.92], [-0.06, -0.92]].flatMap(([x, y]) => [-0.19, 0.19].map((z) => [x - (y < -0.5 ? 0.07 : 0), y, z])), { bevel: 0.03 }); b.box(0.1, -0.98, 0, 0.26, 0.2, 0.5, { bevel: 0.04 }); add('latch', 'brass', 'latch lever');

  // ---- the tuft: a spring nobody has ever seen, squashed under the shell
  node('tuft', [0, 0, 0]); const coil = new Coil({ r: 0.17, wire: 0.045, turns: 4.5, h: 0.75, fine: 14 }), hair = coil.mesh ?? coil; own('tuft', hair, 'tuft');

  // ---- legs: short and strong, knees forward, the family's boots
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    const A = 'thigh' + n, B = 'shin' + n, C = 'foot' + n; node(A, [s * HIPX, 1.6, 0]); node(B, [s * HIPX, 1.2, 0.2]); node(C, [s * FOOTX, 0, 0]);
    b.turned([[0.22, -0.26], [0.27, -0.24, 1], [0.27, 0.24, 1], [0.22, 0.26]], 18, { at: at(0, 0, 0, 0, 0, PI / 2) }); b.block([...eight(0.24, 0.24, 0.07, -0.02), ...eight(0.27, 0.31, 0.08, -0.3), ...eight(0.22, 0.24, 0.07, -0.52)], { bevel: 0.045, band: 0.07 });
    b.turned([[0.18, -0.3], [0.24, -0.28, 1], [0.24, 0.28, 1], [0.18, 0.3]], 18, { at: at(0, -THIGH, 0, 0, 0, PI / 2) }); add(A, 'blue', 'thigh');
    b.turned([[0, -0.42], [0.1, -0.42, 1], [0.13, -0.39, 1], [0.13, 0.39, 1], [0.1, 0.42, 1], [0, 0.42]], 14, { at: at(0, 0, 0, 0, 0, PI / 2) }); b.turned([[0, -0.36], [0.12, -0.36, 1], [0.15, -0.33, 1], [0.15, 0.33, 1], [0.12, 0.36, 1], [0, 0.36]], 14, { at: at(0, -THIGH, 0, 0, 0, PI / 2) }); add(A, 'steel', 'leg pins', { axis: X });
    b.block([...eight(0.2, 0.2, 0.06, -0.1), ...eight(0.27, 0.28, 0.08, -0.26), ...eight(0.23, 0.24, 0.07, -0.54)], { bevel: 0.04, band: 0.07 }); b.block([[-0.2, -0.02, 0.2], [0.2, -0.02, 0.2], [-0.24, -0.36, 0.26], [0.24, -0.36, 0.26], [-0.16, 0.02, 0.32], [0.16, 0.02, 0.32], [-0.19, -0.32, 0.38], [0.19, -0.32, 0.38]], { bevel: 0.035 }); add(B, 'blue', 'shin'); // with a knee guard
    b.turned([[0, -SHIN - 0.18], [0.11, -SHIN - 0.14], [0.17, -SHIN], [0.13, -SHIN + 0.1], [0.13, -0.5]], 14); add(B, 'black', 'ankle');
    const [w, heel, mid, toe] = SOLE, foot = (g, y, nose = 0.8, h = 0) => [[-w + g, y, heel + g], [w - g, y, heel + g], [w - g, y, mid], [(w - g) * nose, y, toe - g - h], [-(w - g) * nose, y, toe - g - h], [-w + g, y, mid]];
    b.plate(foot(0, 0).map(([a, , z]) => [a, -z]), 0.035, 0.13, { at: flat, bevel: 0.02 }); for (let i = 0; i < 3; i++) b.box(0, 0.025, -0.4 + i * 0.56, w * 1.55, 0.05, 0.3, { bevel: 0.012 }); add(C, 'black', 'sole');
    b.block([...foot(0.02, 0.12), ...[[-1, 0.42], [1, 0.42], [1, -0.55], [-1, -0.55]].map(([i, z]) => [i * (w - 0.09), 0.56, z])], { bevel: 0.05, band: 0.08 }); b.block([...eight(0.37, 0.4, 0.09, 0.52, -0.04), ...eight(0.4, 0.44, 0.1, 0.78, -0.04)], { bevel: 0.045, band: 0.07 }); add(C, 'blue', 'boot');
    b.block([[-1, 0.64], [1, 0.64]].flatMap(([i, z]) => [[i * (w + 0.015), 0.13, z], [i * (w - 0.05), 0.42, z - 0.02], [i * (w + 0.015) * 0.8, 0.13, toe + 0.02], [i * (w - 0.05) * 0.8, 0.32, toe - 0.06]]), { bevel: 0.05 }); ground(add(C, 'steel', 'toe cap'), [1, 0, 0]);
    b.turned([[0.27, 0.77], [0.27, 0.805, 1], [0.23, 0.825, 1], [0.13, 0.82]], 18); add(C, 'black', 'cuff');
  }

  // ---- afterimages of the ringing hammer
  const paint = (hex, name = 'steel') => { const g = b.take('all', name).geometry, k = new T.Color(hex), C = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < C.length; i += 3) k.toArray(C, i); g.setAttribute('color', new T.BufferAttribute(C, 3)); return g; };
  const join = (list) => { const P = [], N = [], C = []; for (const g0 of list) { const g = g0.toNonIndexed(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); C.push(...g.attributes.color.array); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; };
  const thin = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.6 });
  for (const n of ['ghostA', 'ghostB']) { node(n, WRIST); const l = [];
    b.block([...eight(1.38, 1.1, 0.2, 0.5), ...eight(1.52, 1.15, 0.2, 2.6)], { bevel: 0.03 }); l.push(paint('#c4161c')); b.block([...eight(1.1, 0.85, 0.2, 2.6), ...eight(1.1, 0.85, 0.2, 3.1)], { bevel: 0.03 }); l.push(paint('#8f2cf0')); b.block([...eight(1.62, 1.28, 0.3, 3.2), ...eight(1.5, 1.16, 0.3, CROWN)], { bevel: 0.03 }); l.push(paint('#b9bec6')); b.plate(plate(S), 0.02, 0.18, { at: F, bevel: 0.03 }); l.push(paint('#f2b31c'));
    const m = new T.Mesh(join(l), thin); m.castShadow = false; m.renderOrder = 5; own(n, m, 'afterimage'); }

  // ---- a garden fence for later: two posts to drive, two that stand, one rail
  const wood = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }); wood.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat a_=abs(vP.y-.62)<.2&&abs(vP.x)>.0&&vP.z>.2?vP.y*30.+sin(vP.x*2.1)*1.3:(vP.x+vP.z)*26.+sin(vP.y*3.)*1.2;diffuseColor.rgb*=.9+.1*sin(a_)+.05*sin(a_*2.7);'); };
  const stake = (x, h) => b.block([...eight(0.27, 0.27, 0.07, 0).map(([X, y, z]) => [X + x, y, z]), ...eight(0.27, 0.27, 0.07, h - 0.1).map(([X, y, z]) => [X + x, y, z]), ...eight(0.2, 0.2, 0.05, h).map(([X, y, z]) => [X + x, y, z])], { bevel: 0.03 });
  const woods = (n, list) => { const m = new T.Mesh(join(list), wood); m.castShadow = m.receiveShadow = true; own(n, m, 'fence'); };
  for (const i of [0, 1]) { node('post' + i, [(i ? 1 : -1) * POSTX, 0, FENCE]); stake(0, POST); woods('post' + i, [paint('#c08a4a')]); }
  node('fence', [0, 0, FENCE]); stake(-2.75, 0.8); stake(2.75, 0.8); const g1 = paint('#a87338'); b.box(0, 0.4, 0.33, 6.0, 0.26, 0.12, { bevel: 0.03 }); woods('fence', [g1, paint('#c99654')]);

  const cracks = crackLight(); own('helm', cracks, 'cracks');
  const worn = marks(nodes, parts);
  // The big calm surfaces keep their paint: edges of shell and plate wear in broken pieces only.
  const rag = (x, y, z) => { const v = sin(x * 5.1 + z * 2.3) + sin(y * 6.3 + 1.7) + 0.6 * sin((x + y) * 11); return v > 0.5 ? 0.95 : v > -0.4 ? 0.5 : 0.2; };
  for (const p of parts) if (['face plate', 'hammer shell', 'small head', 'chassis'].includes(p.name)) { const P = p.geometry.attributes.position, E = p.geometry.attributes.edge; for (let i = 0; i < P.count; i++) E.setX(i, E.getX(i) * rag(P.getX(i), P.getY(i), P.getZ(i)) * (p.name === 'small head' ? 0.6 : 0.95)); }
  return { nodes, parts, face, gem, coil, hair, thin, cracks, marks: worn,
    mounts: [{ node: 'latch', at: [0.1, -0.5, 0], r: 0.55 }], core: { node: 'face', at: [0, 0, 0], r: 1.0 },
    sockets: [{ fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 4.4, 0], r: 1.7, size: 0.36 } }, { fx: 'stars', node: 'head', live: 'dizzyBare', o: { at: [0, 3.2, 0], r: 1.2, size: 0.3 } }] };
}
// Light breaking out of the shell just before he bursts: ragged lines on cheeks, back and cap.
function crackLight() {
  const P = [], run = (l, place, w = 0.05) => { for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), wa = i ? w : 0.004, wb = i < l.length - 2 ? w : 0.004, n = [-dy / L, dx / L], c = [[a[0] + n[0] * wa, a[1] + n[1] * wa], [a[0] - n[0] * wa, a[1] - n[1] * wa], [b[0] - n[0] * wb, b[1] - n[1] * wb], [b[0] + n[0] * wb, b[1] + n[1] * wb]].map(place); for (const k of [0, 1, 2, 0, 2, 3]) P.push(...c[k]); } };
  for (const s of [-1, 1]) { const cheek = ([z, y]) => [s * (1.36 + (y - 0.5) * 0.0753 + 0.015), y, z], capSide = ([x, y]) => [x, y, 1.335], roof = ([x, y]) => [x, y, 1.215];
    run([[0.7, 2.3], [0.35, 1.9], [0.5, 1.55], [0.1, 1.2], [0.25, 0.8]], cheek); run([[0.5, 1.55], [0.75, 1.25], [0.6, 0.95]], cheek); run([[-0.2, 2.3], [-0.45, 1.8], [-0.3, 1.5], [-0.7, 1.1]], cheek); run([[s * 1.2, 3.57], [s * 0.95, 3.42], [s * 0.8, 3.5], [s * 0.5, 3.27]], capSide); run([[s * 0.2, 2.37], [s * 0.45, 2.48], [s * 0.7, 2.4], [s * 1.1, 2.5]], roof); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide })); m.castShadow = false; m.visible = false; return m;
}
