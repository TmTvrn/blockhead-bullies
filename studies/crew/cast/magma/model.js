// Magma: a V4 engine that struts. The crank lies along z behind a round window over his face; its two throws stand opposite each other.
// Four glass cylinders ride like a fan on the round rim of the engine block, so the outer two can wave about as arms and every rod still
// fits. The whole block is hinged to the crankcase along its front edge, like a hood: he tips it to aim, and hides his face under it.
// Joints: all > body > block > crank, cyl0..3 (all turn about the crank's axis) > piston > rod, flap; body > exhR/exhL, kick; all > legs.
// How to disarm him: each outer cylinder is held by one brass wing bolt on its shoe (`mounts`).
import * as T from 'three';
import { Board, at, circle, cog } from '../../../bullies-v2/kit/solid.js';
import { screw, bolt, pin, rivet } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { glass, lava, clock } from '../../kit/stuff.js';
import { marks } from './marks.js';
const { sin, cos, PI, sqrt, asin } = Math, both = [-1, 1], ZX = -PI / 2, V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
// Height of the body's origin, of the crank; hinge of the block [y, z]; crank radius, rod length, half the gap between the rows of cylinders.
export const MID = 1.75, CRANK = 4.95, HINGE = [3.98, 1.3], THROW = 0.45, ROD = 1.9, ROW = 0.6;
export const REST = [-50, -16, 16, 50].map((a) => (a * PI) / 180), FRONT = [1, 0, 1, 0]; // angles from upright towards +x; on the front throw?
export const STOUT = 1.2, HIP = [0.92, 0.24, 0], THIGH = 0.95, SHIN = 0.95, ANKLE = 0.52, MOUTH = 3.86, KICK = { at: [-1.62, 0.35, 0.25], long: 1.15, peg: -0.5 };
const EXH = [1.62, 1.5, -0.3], PIPE = [[0, 0, 0], [0.42, -0.1, -0.02], [0.92, 0.0, -0.12], [1.22, 0.5, -0.28], [1.42, 1.12, -0.5]];
// Distance of the wrist pin from the crank and the lean of the rod, for a throw that points `a` away from the cylinder.
export const slider = (a) => ({ d: THROW * cos(a) + sqrt(ROD ** 2 - (THROW * sin(a)) ** 2), lean: asin((THROW * sin(a)) / ROD) });
const lying = (x, y, z) => at(x, y, z, PI / 2, 0, 0), roundZ = (x, y) => ({ axis: [[x, y, 0], [0, 0, 1]] }), roundY = { axis: [[0, 0, 0], [0, 1, 0]] };
const arc = (r, a0, a1, n, x = 0, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + r * sin(a), y + r * cos(a)]; });
const pipe = (s) => new T.CatmullRomCurve3(PIPE.map(([x, y, z]) => V(s * x, y, z)));

export function makeModel() {
  const nodes = [{ name: 'all', at: [0, 0, 0] }, { name: 'body', parent: 'all', at: [0, MID, 0] }, { name: 'block', parent: 'body', at: [0, HINGE[0] - MID, HINGE[1]], shade: 'body' }], parts = [], b = new Board(), take = (...a) => parts.push(b.take(...a));
  crankcase(b, parts, take); block(b, take); crank(b, nodes, take);
  REST.forEach((a, i) => cylinder(b, nodes, take, a, i));
  both.forEach((s) => exhaust(b, nodes, take, s));
  // The kick-starter on his right: a brass lever about a pin across his hip, and a peg for the boot.
  nodes.push({ name: 'kick', parent: 'body', at: KICK.at, shade: 'kick' });
  b.plate([...arc(0.2, 0, PI, 8), [-KICK.long, -0.09], [-KICK.long, 0.09]], -0.2, -0.05, { at: at(0, 0, 0, 0, PI / 2, 0), bevel: 0.025 });
  b.turned([[0.2, -0.05], [0.24, 0.02, 1], [0.24, 0.2, 1], [0.12, 0.26, 1], [0, 0.26]], 16, { at: at(0, 0, 0, 0, 0, PI / 2) }); take('kick', 'brass', 'kick lever', { axis: [[0, 0, 0], [1, 0, 0]] });
  { const o = { at: at(-0.12, 0, KICK.long - 0.08, 0, 0, -PI / 2) }; b.turned([[0, -0.62], [0.1, -0.62, 1], [0.13, -0.58, 1], [0.13, 0.06, 1], [0, 0.1]], 12, o); for (const k of [-0.48, -0.26]) b.turned([[0.13, k - 0.04], [0.155, k - 0.03, 1], [0.155, k + 0.03, 1], [0.13, k + 0.04]], 12, o); } take('kick', 'steel', 'peg');
  const above = parts.length; both.forEach((s, i) => leg(b, nodes, parts, take, s, i)); for (const p of parts.slice(above)) p.geometry.scale(STOUT, 1, STOUT);

  for (const p of parts) { const e = p.geometry.attributes.edge; for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (/cylinder|boot|thigh|shin|toe/.test(p.name) ? 0.8 : 0.88)); }
  const pane = glass(new T.LatheGeometry([[0.57, 1.88], [0.64, 1.86], [0.64, 3.36], [0.57, 3.36], [0.57, 1.88]].map((p) => new T.Vector2(...p)), 28), { strength: 0.13 }), panes = new T.InstancedMesh(pane.geometry, pane.material, 4); Object.assign(panes, { renderOrder: 6, frustumCulled: false });
  const col = many(new T.LatheGeometry([[0, 0], [0.56, 0], [0.56, 0.5], [0.56, 0.93], [0.5, 0.985], [0.3, 1.02], [0, 1.03]].map((p) => new T.Vector2(...p)), 20), 4), balls = many(new T.IcosahedronGeometry(1, 2), 20), fire = flames();
  parts.push({ node: 'all', mesh: panes, name: 'glass' }, { node: 'all', mesh: col.mesh, name: 'lava' }, { node: 'all', mesh: balls.mesh, name: 'balls' }, { node: 'body', mesh: fire.mesh, name: 'flames' });
  const face = makeFace('saw', { node: 'body', size: 2.2, y: 2.88 - MID, z: 1.62 }); parts.push(...face.parts);
  const mouths = both.map((s) => { const l = pipe(s); return { node: s < 0 ? 'exhR' : 'exhL', at: l.getPoint(1).toArray(), dir: l.getTangent(1).toArray() }; });
  return { nodes, parts, face, panes, col, balls, fire, mouths, marks: marks(nodes, parts),
    mounts: [{ node: 'cyl0', at: [-0.84, 1.5, 0], r: 0.5 }, { node: 'cyl3', at: [0.84, 1.5, 0], r: 0.5 }], core: { node: 'body', at: [0, 2.88 - MID, 1.62], r: 1.15 },
    sockets: [
      ...mouths.map((m, i) => ({ fx: 'steam', node: m.node, live: 'smoke', i, o: { at: m.at, dir: m.dir, r: 0.22, tone: 'soot' } })),
      ...REST.map((_, i) => ({ fx: 'steam', node: 'cyl' + i, live: 'puff', i, o: { at: [0, MOUTH, 0], dir: [0, 1, 0], r: 0.2 } })),
      { fx: 'stars', node: 'block', live: 'dizzy', o: { at: [0, 5.0, -1.3], r: 1.5, size: 0.4 } },
    ] };
}

function crankcase(b, parts, take) {
  const y = (v) => v - MID, mirrored = (l) => [...l, ...l.toReversed().map(([x, v]) => [-x, v])].map(([x, v]) => [x, y(v)]);
  // One deep casting, narrow at the hips and wide at the shoulders.
  b.plate(mirrored([[1.18, 1.72], [1.42, 2.05], [1.66, 2.75], [1.66, 3.68], [1.42, 3.95]]), -1.22, 1.25, { bevel: 0.07 });
  for (const s of both) for (const v of [2.7, 3.62]) b.box(s * 1.68, y(v), 0.05, 0.2, 0.16, 2.0, { bevel: 0.025 });
  b.plate(mirrored([[1.3, 1.86], [1.42, 2.1], [1.42, 3.7], [1.24, 3.88]]), 1.2, 1.46, { bevel: 0.05 }); b.plate(circle(0.8, 12, 0, y(2.8)), -1.4, -1.2, { bevel: 0.04 });
  take('body', 'red', 'crankcase');
  // What shows when the block is tipped up: the open sump with the starter gear in it.
  b.box(0, y(3.955), -0.05, 2.0, 0.012, 1.7, { bevel: 0.003 }); take('body', 'dark', 'sump');
  b.plate(cog(8, 0.56, 0.72, 0.62, 0.36), 0, 0.05, { bareSides: true, at: at(0, y(3.95), -0.1, ZX, 0, 0), bevel: 0.012 }, [circle(0.2, 14)]); b.turned([[0.34, 1.38], [0.34, 1.5, 1], [0.26, 1.54, 1], [0.24, 1.7, 1], [0.16, 1.74, 1], [0, 1.74]], 20, { at: at(0, y(2.8), 0, ZX, 0, 0) }); take('body', 'brass', 'starter gear and drain', roundZ(0, y(2.8)));
  // Hip block with the sockets of the legs, the lower knuckles of the hood hinge, the boss of the kick-starter.
  b.box(0, 0.02, 0, 2.5, 0.34, 1.7, { bevel: 0.05 }); for (const s of both) { b.turned([[0.3, -0.3], [0.46, -0.24, 1], [0.48, 0.1, 1], [0.4, 0.2]], 20, { at: at(s * HIP[0], HIP[1], 0) }); for (const k of [0.62, 1.12]) { b.turned([[0, -0.11], [0.12, -0.11, 1], [0.13, -0.09, 1], [0.13, 0.09, 1], [0.12, 0.11, 1], [0, 0.11]], 9, { at: at(s * k, HINGE[0] - MID, HINGE[1], 0, 0, PI / 2) }); } b.box(s * 0.87, HINGE[0] - MID - 0.13, HINGE[1] - 0.02, 0.7, 0.16, 0.18, { bevel: 0.02 }); }
  b.turned([[0.36, 0], [0.36, 0.08, 1], [0.3, 0.1, 1], [0, 0.1]], 20, { at: at(KICK.at[0] + 0.22, KICK.at[1], KICK.at[2], 0, 0, PI / 2) }); take('body', 'black', 'hip block');
  b.plate(mirrored([[1.13, 1.98], [1.22, 2.07], [1.22, 3.68], [1.13, 3.77]]), 1.44, 1.62, { bevel: 0.045, band: 0.06 }); take('body', 'yellow', 'face plate');
  [[-1.04, 2.16], [1.04, 2.16], [-1.04, 3.59], [1.04, 3.59]].forEach(([x, v], i) => parts.push(...screw('body', { at: [x, y(v), 1.62], r: 0.095, spin: i * 1.3 + 0.4, n: 10 })));
  for (let i = 0; i < 6; i++) { const a = (i * PI) / 3 + 0.3; parts.push(...rivet('body', { at: [0.62 * sin(a), y(2.8) + 0.62 * cos(a), -1.4], out: [0, 0, -1], r: 0.085, n: 8, gap: false })); }
  for (const s of both) parts.push(...bolt('body', { at: [s * 1.66, y(3.2), 0.75], out: [s, 0, 0], r: 0.14, gap: false }));
}

// The upper half: three round-topped walls that carry the crank; the front one has the window.
function block(b, take) {
  const O = at(0, CRANK - HINGE[0], -HINGE[1]), low = HINGE[0] - CRANK, wall = [...arc(1.3, -2.15, 2.15, 18), [1.25, low], [-1.25, low]];
  b.plate(wall, 1.0, 1.24, { at: O, bevel: 0.04, bareSides: true }, [circle(0.93, 22)]); b.plate(wall, -0.1, 0.1, { at: O, bevel: 0.03, bareSides: true }); b.plate(wall, -1.24, -1.0, { at: O, bevel: 0.04, bareSides: true });
  for (const s of both) b.box(s * 1.12, low + 0.13, 0, 0.24, 0.24, 2.1, { at: O, bevel: 0.03 }); take('block', 'red', 'block walls');
  b.turned([[0.90, 1.2], [0.90, 1.3, 1], [0.94, 1.33, 1], [1.04, 1.33, 1], [1.08, 1.29, 1], [1.08, 1.2]].reverse(), 24, { at: O.clone().multiply(lying(0, 0, 0)) }); b.turned([[0.40, 1.04], [0.40, 1.16, 1], [0.24, 1.17]], 20, { at: O.clone().multiply(lying(0, 0, 0)) });
  b.box(0, -0.64, 1.1, 0.34, 0.6, 0.12, { at: O, bevel: 0.025 }); take('block', 'brass', 'window ring', roundZ(0, CRANK - HINGE[0]));
  // Steel rails on which the shoes of the cylinders ride.
  for (const [z0, z1] of [[0.98, 1.26], [-0.12, 0.12], [-1.26, -0.98]]) b.plate([...arc(1.335, -1.75, 1.75, 15), ...arc(1.27, -1.75, 1.75, 15).reverse()], z0, z1, { at: O, bevel: 0.01, bareSides: true }); take('block', 'steel', 'rails', roundZ(0, CRANK - HINGE[0]));
  for (const s of both) { b.turned([[0, -0.13], [0.12, -0.13, 1], [0.13, -0.11, 1], [0.13, 0.11, 1], [0.12, 0.13, 1], [0, 0.13]], 9, { at: at(s * 0.87, 0, 0, 0, 0, PI / 2) }); b.box(s * 0.87, 0.09, -0.04, 0.24, 0.2, 0.2, { bevel: 0.02 }); } take('block', 'black', 'hinge');
}

// Two throws, four webs with counterweights, a ringed flywheel behind, a brass pulley nut in front.
function crank(b, nodes, take) {
  nodes.push({ name: 'crank', parent: 'block', at: [0, CRANK - HINGE[0], -HINGE[1]], shade: 'body' });
  for (const [s, z] of [[1, ROW], [-1, -ROW]]) {
    const web = [...arc(0.27, -1.75, 1.75, 6, 0, THROW), ...arc(0.8, 1.98, 2 * PI - 1.98, 9)].map(([x, y]) => [x, y * s]);
    for (const e of both) b.plate(web, z + e * 0.355 - 0.07, z + e * 0.355 + 0.07, { bevel: 0.03, bareSides: true }); b.turned([[0.17, -0.3], [0.17, 0.3]], 14, { at: lying(0, s * THROW, z) });
  }
  b.turned([[0.21, -1.3], [0.21, 1.2]], 16, { at: lying(0, 0, 0) });
  b.plate(cog(16, 1.08, 1.22, 0.62, 0.36), -1.62, -1.42, { bevel: 0.035, bareSides: true }, [circle(0.78, 18)]); for (let i = 0; i < 3; i++) b.box(0, 0.5, -1.52, 0.26, 0.72, 0.1, { at: at(0, 0, 0, 0, 0, (i * 2 * PI) / 3), bevel: 0.02 }); take('crank', 'steel', 'crank and flywheel', roundZ(0, 0));
  b.turned([[0, -1.77], [0.24, -1.76, 1], [0.36, -1.68, 1], [0.36, -1.4, 1], [0.32, -1.32]], 20, { at: lying(0, 0, 0) }); b.turned([[0.36, 1.1], [0.36, 1.36, 1], [0.32, 1.4, 1], [0.2, 1.41], [0.18, 1.5, 1], [0, 1.52]], 16, { at: lying(0, 0, 0) });
  for (let i = 0; i < 4; i++) b.box(0.36 * sin((i * PI) / 2), 0.36 * cos((i * PI) / 2), 1.24, 0.12, 0.12, 0.2, { bevel: 0.02 }); take('crank', 'brass', 'pulley', roundZ(0, 0));
}

function cylinder(b, nodes, take, a, i) {
  const N = (n) => n + i, side = a < 0 ? -1 : 1, outer = i === 0 || i === 3;
  nodes.push({ name: N('cyl'), parent: 'block', at: [0, CRANK - HINGE[0], (FRONT[i] ? ROW : -ROW) - HINGE[1]], turn: [0, 0, -a], shade: N('cyl') }, { name: N('piston'), parent: N('cyl'), at: [0, slider(1).d, 0], shade: N('p') }, { name: N('rod'), parent: N('piston'), at: [0, 0, 0], shade: N('p') }, { name: N('flap'), parent: N('cyl'), at: [side * 0.46, MOUTH - 0.03, 0], shade: N('cyl') });
  // A shoe that rides on the rails, a ring that grips the glass, the head.
  b.plate([...arc(1.34, -0.4, 0.4, 4), [0.62, 1.56], [0.5, 1.72], [-0.5, 1.72], [-0.62, 1.56]], -0.58, 0.58, { bevel: 0.045, bareSides: true });
  b.turned([[0.60, 1.68], [0.72, 1.7, 1], [0.72, 1.86, 1], [0.56, 1.9, 1]], 22); b.plate(circle(0.80, 8, 0, 0, PI / 8), 3.4, 3.7, { at: at(0, 0, 0, ZX, 0, 0), bevel: 0.06 }); take(N('cyl'), 'red', 'cylinder head');
  b.turned([[0.60, 3.32], [0.69, 3.34, 1], [0.69, 3.42, 1]], 22); b.turned([[0.54, 3.68], [0.54, 3.74, 1], [0.48, 3.76], [0.48, MOUTH - 0.05, 1], [0.40, MOUTH - 0.04, 1], [0.38, 3.7]], 18);
  // The mount: one big wing bolt through the shoe.
  if (outer) { const o = (z) => ({ at: at(side * 0.6, 1.5, 0, 0, 0, -side * PI / 2), ...z }); b.turned([[0.26, 0], [0.26, 0.07, 1], [0.2, 0.09, 1], [0.15, 0.1], [0.15, 0.22, 1], [0, 0.24]], 16, o()); b.plate([[-0.12, 0.08], [0.12, 0.08], [0.42, 0.26], [0.42, 0.42], [0.3, 0.46], [0.08, 0.26], [-0.08, 0.26], [-0.3, 0.46], [-0.42, 0.42], [-0.42, 0.26]], -0.06, 0.06, o({ at: o().at.multiply(at(0, 0, 0, 0, PI / 2, 0)), bevel: 0.025 })); }
  take(N('cyl'), 'brass', 'stack', roundY);
  b.turned([[0.41, 3.72], [0, 3.72]], 20); take(N('cyl'), 'dark', 'throat');
  for (let k = 0; k < 4; k++) { const q = PI / 4 + (k * PI) / 2, x = 0.70 * sin(q), z = 0.70 * cos(q); b.turned([[0.05, 1.6], [0.05, 3.4]], 6, { at: at(x, 0, z) }); b.turned([[0.11, 3.69], [0.11, 3.78, 1], [0.05, 3.79, 1], [0.05, 3.84, 1], [0, 3.85]], 6, { at: at(x, 0, z) }); } take(N('cyl'), 'steel', 'tie rods', roundY);
  // Piston: a fat brass drum with ring grooves, open below. Rod with a split big end.
  b.turned([[0, -0.12], [0.46, -0.24], [0.54, -0.24, 1], [0.54, -0.04, 1], [0.49, -0.02], [0.54, 0.0, 1], [0.54, 0.1, 1], [0.49, 0.12], [0.54, 0.14, 1], [0.54, 0.28, 1], [0, 0.28]], 20); take(N('piston'), 'brass', 'piston', roundY);
  const z = i === 0 || i === 1 ? 0.125 : -0.125, O = { at: at(0, 0, z), bevel: 0.03, bareSides: true };
  b.plate([...arc(0.17, -1.9, 1.9, 4), [0.12, -0.5], [0.15, -ROD + 0.35], ...arc(0.30, 0.5, 2 * PI - 0.5, 8, 0, -ROD), [-0.15, -ROD + 0.35], [-0.12, -0.5]], -0.11, 0.11, O, [circle(0.18, 8, 0, -ROD)]);
  for (const e of both) { b.turned([[0.08, -0.2], [0.08, 0.2, 1], [0, 0.21]], 6, { at: at(e * 0.3, -ROD, z) }); } take(N('rod'), 'brass', 'rod');
  b.turned([[0, -0.01], [0.46, 0.0], [0.46, 0.05, 1], [0.40, 0.09, 1], [0.12, 0.12], [0.10, 0.17, 1], [0, 0.18]], 16, { at: at(-side * 0.46, 0.02, 0) }); b.turned([[0, -0.24], [0.1, -0.24, 1], [0.1, 0.24, 1], [0, 0.24]], 8, { at: lying(0, 0, 0) });
  take(N('flap'), 'brass', 'flap', { axis: [[-side * 0.46, 0, 0], [0, 1, 0]] });
}

function exhaust(b, nodes, take, s) {
  const n = s < 0 ? 'exhR' : 'exhL', line = pipe(s), end = line.getPoint(1), d = line.getTangent(1), seat = (u, p = line.getPoint(u)) => new T.Matrix4().compose(p, new T.Quaternion().setFromUnitVectors(UP, line.getTangent(u)), V(1, 1, 1));
  nodes.push({ name: n, parent: 'body', at: [s * EXH[0], EXH[1], EXH[2]], shade: n });
  b.hose(PIPE.map(([x, y, z]) => [s * x, y, z]), 0.25, 12, { steps: 10 }); b.turned([[0.25, -0.3], [0.31, -0.12], [0.41, 0.1, 1], [0.42, 0.16, 1], [0.36, 0.17, 1], [0.27, -0.06]], 16, { at: seat(1) }); take(n, 'steel', 'exhaust', { axis: [end.toArray(), d.toArray()] });
  b.turned([[0.3, -0.04], [0, -0.04]], 16, { at: seat(1) }); take(n, 'dark', 'pipe mouth');
  b.plate(circle(0.42, 8, 0, 0, PI / 8), -0.02, 0.12, { at: at(0, 0, 0, 0, (s * PI) / 2, 0), bevel: 0.03 }); b.turned([[0.24, -0.07], [0.31, -0.05, 1], [0.31, 0.05, 1], [0.24, 0.07]], 16, { at: seat(0.46) }); take(n, 'brass', 'flange');
}

function leg(b, nodes, parts, take, s, i) {
  const N = (n) => n + i, turned = (z = {}) => ({ at: at(0, 0, 0, 0, PI / 2, 0), ...z });
  nodes.push({ name: N('thigh'), parent: 'all', at: [s * HIP[0], MID + HIP[1], 0], shade: N('t') }, { name: N('shin'), parent: 'all', at: [s * HIP[0], ANKLE + SHIN, 0.4], shade: N('s') }, { name: N('foot'), parent: 'all', at: [s * 1.05, ANKLE, 0], turn: [0, s * 0.2, 0], shade: N('f') });
  const oct = (y, w, d, c) => both.flatMap((e) => both.flatMap((f) => [[e * (w - c), y, f * d], [e * w, y, f * (d - c)]]));
  b.turned([[0.33, -0.15], [0.36, 0], [0.33, 0.15], [0.2, 0.3], [0, 0.36]], 12); take(N('thigh'), 'black', 'hip ball');
  b.block([...oct(-0.2, 0.34, 0.34, 0.12), ...oct(-0.62, 0.43, 0.42, 0.14)], { bevel: 0.04 }); b.plate(circle(0.3, 10, 0, -THIGH), -0.2, 0.2, turned({ bevel: 0.04 })); b.box(0, -0.7, 0, 0.38, 0.4, 0.5, { bevel: 0.03 }); take(N('thigh'), 'blue', 'thigh');
  // Knee: two cheeks on the shin hug the thigh; a red cap in front.
  for (const e of both) b.plate([...arc(0.33, -PI / 2, PI / 2, 6), [0.33, -0.42], [-0.33, -0.42]], e > 0 ? 0.22 : -0.4, e > 0 ? 0.4 : -0.22, turned({ bevel: 0.03 }));
  b.block([...oct(-0.34, 0.41, 0.36, 0.12), ...oct(-0.78, 0.49, 0.44, 0.14)], { bevel: 0.045 }); take(N('shin'), 'blue', 'shin');
  b.block([[0.26, 0.30, 1], [-0.36, 0.34, 1.1], [0.2, 0.46, 0.8], [-0.28, 0.5, 0.8]].flatMap(([y, z, x]) => both.map((e) => [e * x * 0.36, y, z])), { bevel: 0.04 }); take(N('shin'), 'red', 'knee cap');
  parts.push(...pin(N('shin'), { from: [-0.4, 0, 0], to: [0.4, 0, 0], caps: 0.17, r: 0.1, bare: true, n: 10 }));
  b.turned([[0.36, -0.86], [0.36, -0.74]], 16); take(N('shin'), 'black', 'cuff');
  const Y = (y) => y - ANKLE, plan = (w, back, mid, tip, y, nose = 0.7) => [[-w, Y(y), back], [w, Y(y), back], [w, Y(y), mid], [w * nose, Y(y), tip], [-w * nose, Y(y), tip], [-w, Y(y), mid]];
  b.plate(plan(0.6, -0.7, 0.72, 1.08, 0).map(([x, , z]) => [x, -z]), 0.03 - ANKLE, 0.15 - ANKLE, { at: at(0, 0, 0, ZX, 0, 0), bevel: 0.025 }); for (let k = 0; k < 3; k++) b.box(0, Y(0.025), -0.46 + k * 0.55, 0.95, 0.05, 0.36, { bevel: 0.012 }); take(N('foot'), 'black', 'sole');
  b.block([...plan(0.58, -0.68, 0.7, 1.05, 0.14), ...plan(0.56, -0.66, 0.66, 1.0, 0.36), ...plan(0.44, -0.52, 0.2, 0.34, 0.66, 0.85)], { bevel: 0.05 }); take(N('foot'), 'blue', 'boot');
  b.block([[0.42, 0.13, 1.09], [0.42, 0.4, 1.06], [0.38, 0.52, 0.72], [0.52, 0.13, 0.86], [0.42, 0.3, 0.6]].flatMap(([x, y, z]) => both.map((e) => [e * x, Y(y), z])), { bevel: 0.035 }); take(N('foot'), 'red', 'toe cap');
  b.turned([[0.4, Y(0.6)], [0.4, Y(0.7), 1], [0.34, Y(0.72), 1], [0.3, Y(0.68)], [0, Y(0.68)]], 12); take(N('foot'), 'black', 'boot cuff');
}

// Many pieces of lava in one draw, each with its own heat.
function many(g, n) {
  const m = lava(new T.BufferGeometry()).material, mesh = new T.InstancedMesh(g, m, n), hot = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2), old = m.onBeforeCompile; for (let i = 0; i < n; i++) hot.setXY(i, 1, i * 3.7);
  g.setAttribute('hot', hot); m.onBeforeCompile = (s) => { old(s); s.vertexShader = s.vertexShader.replace('varying vec3 vP;', 'varying vec3 vP;attribute vec2 hot;varying float vHot;').replace('vP=position;', 'vHot=hot.x;vP=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz))*1.15+hot.y;'); s.fragmentShader = s.fragmentShader.replace('uniform float uPow;', 'varying float vHot;').replaceAll('uPow', 'vHot').replace('vec3(2.6,.50,.03)', 'vec3(.95,.13,.002)').replace('vec3(2.2,1.5,.35)', 'vec3(.9,.42,.02)').replace('vec3(.35,.04,0.)', 'vec3(.22,.02,0.)'); }; m.customProgramCacheKey = () => 'magma-lava';
  mesh.frustumCulled = false; mesh.castShadow = true; const none = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) mesh.setMatrixAt(i, none);
  return { mesh, heat(i, k) { hot.setX(i, k); hot.needsUpdate = true; } };
}
// Two tongues of flame in one draw: tapering sleeves that lick and tear, white heart to red tip. `at` = where they burn, `power` 0..1.4.
function flames() {
  const P = [], I = [], n = 9, m = 10; for (const s of [0, 1]) for (const layer of [0, 1]) { const o = P.length / 4; for (let j = 0; j <= n; j++) for (let k = 0; k <= m; k++) P.push(k / m, j / n, s, layer); for (let j = 0; j < n; j++) for (let k = 0; k < m; k++) { const a = o + j * (m + 1) + k; I.push(a, a + 1, a + m + 2, a, a + m + 2, a + m + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('q', new T.Float32BufferAttribute(P, 4)); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((P.length / 4) * 3), 3)); g.setIndex(I);
  const u = { uT: clock, uA: { value: [new T.Matrix4(), new T.Matrix4()] }, uK: { value: new T.Vector2() } };
  const mat = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `attribute vec4 q;uniform mat4 uA[2];uniform vec2 uK;uniform float uT;varying vec3 vQ;
    void main(){float k=q.z<.5?uK.x:uK.y,h=q.y,a=q.x*6.2832,t=uT*(9.+3.*q.z);float r=.36*(1.-.42*q.w)*sin(min(h*1.5+.5,1.57))*(1.-h*h*h)*(1.+.22*sin(a*3.+h*7.-t*1.7)*h+.14*sin(a*2.-h*11.+t*2.3)*h)*(.55+.45*min(k,1.4));
    float L=(.3+1.3*k)*(1.-.32*q.w)*(1.+.12*sin(t*3.1+a));vec3 p=vec3(cos(a)*r+.16*h*h*sin(t*1.3+h*4.)*k,h*L,sin(a)*r+.13*h*h*cos(t*1.1+h*5.)*k)*step(.02,k);
    vec4 w=(q.z<.5?uA[0]:uA[1])*vec4(p,1.);vQ=vec3(q.x,h,q.w);gl_Position=projectionMatrix*modelViewMatrix*w;}`,
  fragmentShader: `varying vec3 vQ;uniform float uT;void main(){float h=vQ.y,a=vQ.x*6.2832,n=.5+.5*sin(a*3.+h*9.-uT*15.),cut=smoothstep(.0,.08,1.-h-.32*n*h);vec3 c=mix(vec3(1.,.55,.06),vec3(1.,.17,.01),smoothstep(.12,.62,h+.15*n));c=mix(c,vec3(.6,.03,.005),smoothstep(.6,1.,h));if(vQ.z>.5)c=mix(vec3(1.,.9,.5),vec3(1.,.5,.05),h);gl_FragColor=vec4(c*1.2,cut*(vQ.z>.5?.95:.8));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
  const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 7; return { mesh, at: u.uA.value, power: u.uK.value };
}
