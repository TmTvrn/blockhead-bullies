// The walker: a yellow head on a neck post, four recoiling barrels in two racks on an axle, and four legs with real joints:
// a turret that yaws under each corner of the hips, a hinge pin at the hip, one through the red knee collar, one at the ankle,
// and a ball under it that sits in a cup on the boot.
import { Board, at, circle } from '../kit/solid.js';
import { screw, bolt, pin, key, many } from '../kit/hardware.js';
import { ANKLE, HIP, HIPS, LEGS, MOUTH, NECK, POD, RACK, REACH, REST, SHIN, THIGH } from './frame.js';
import { headFace } from './face.js';
import { makeLamps } from './lamps.js';
import { marks } from './marks.js';
const { PI, cos, sin, max, min, sqrt } = Math, both = [-1, 1];
const flip = (s, l) => l.map(([x, y]) => [x * s, y]);
// Corners of a bar with cut edges along y or z: at each end a height, a width, a depth, and how much is cut off.
const bar = (axis, ends) => ends.flatMap(([t, w, h, c]) => both.flatMap((i) => both.flatMap((j) => [[i * (w / 2 - c), j * h / 2], [i * w / 2, j * (h / 2 - c)]]))
  .map(([a, b]) => (axis === 'y' ? [a, t, b] : [a, b, t])));
// A lug of a hinge: a plate across x, round about (y, z), that runs `len` towards angle `a` (0 = +z, PI/2 = +y).
function lug(b, y, z, r, a, len, x0, x1, o = {}, n = 8) {
  const l = [], c = cos(a), s = sin(a);
  for (let i = 0; i <= n; i++) { const k = a + PI / 2 + (i / n) * PI; l.push([-(z + r * cos(k)), y + r * sin(k)]); }
  l.push([-(z + c * len + s * r), y + s * len - c * r], [-(z + c * len - s * r), y + s * len + c * r]);
  b.plate(l, x0, x1, { bevel: 0.04, ...o, at: at(0, 0, 0, 0, PI / 2, 0) });
}
const hexPin = (b, y, z, r, x0, x1, turn = 0, bevel = 0.05) => b.plate(circle(r, 6, -z, y, turn), x0, x1, { at: at(0, 0, 0, 0, PI / 2, 0), bevel });
// Cuts an outline (x, z) down to a strip of z, for the bars of the tread.
function strip(l, z0, z1) {
  for (const [z, s] of [[z0, 1], [z1, -1]]) { const out = []; l.forEach((p, i) => { const q = l[(i + 1) % l.length], a = (p[1] - z) * s, b = (q[1] - z) * s; if (a >= 0) out.push(p); if (a * b < 0) { const k = a / (a - b); out.push([p[0] + (q[0] - p[0]) * k, z]); } }); l = out; }
  return l;
}

export function makeModel() {
  const b = new Board(), nodes = [{ name: 'hips', at: [0, HIPS, 0] }, { name: 'head', parent: 'hips', at: [0, NECK, 0], shade: 'head' }], parts = [], take = (...a) => parts.push(b.take(...a));
  hips(b, parts, take);
  const face = head(b, nodes, parts, take);
  racks(b, nodes, parts, take);
  for (const l of LEGS) leg(b, nodes, parts, take, l);
  const lamps = makeLamps();
  for (const mesh of lamps.meshes) parts.push({ node: 'head', mesh, name: mesh.name });
  const mouths = LEGS.map(({ i }) => ({ node: 'barrel' + i, at: [0, 0, MOUTH], dir: [0, 0, 1] }));
  return {
    nodes, parts, face, lamps, marks: marks(nodes, parts),
    anchors: { mouths, feet: LEGS.map(({ i }) => ({ node: 'foot' + i, at: [0, -ANKLE, 0.05] })), crown: { node: 'head', at: [0, 4.05, 0] }, chest: { node: 'head', at: [0, 1.7, 0] }, key: { node: 'key', at: [0, 0, 0] } },
    sockets: [
      ...mouths.map((m, i) => ({ fx: 'beam', node: m.node, live: 'beam', i, o: { at: [0, 0, MOUTH - 0.05], r: 0.36, wide: 0.16, long: 9 } })),
      ...mouths.map((m, i) => ({ fx: 'steam', node: m.node, live: 'smoke', i, o: { at: [0, 0, MOUTH], dir: [0, 0.7, 0.7], r: 0.3 } })),
      { fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 4.7, 0], r: 1.9, size: 0.45, n: 4 } },
    ],
  };
}

function hips(b, parts, take) {
  b.box(0, 0.08, 0, 2.2, 0.9, 2.3, { bevel: 0.06 });
  // A black arm to every corner; the turret of the leg hangs under it.
  for (const { d, f } of LEGS) {
    const X = (x) => d * x, Z = (z) => f * z, l = [[0.8, 0.5], [1.42, 0.42], [1.98, 0.72], [1.98, 1.2], [1.68, 1.52], [1.12, 1.52], [0.8, 1.3]];
    b.block([...l.map(([x, z]) => [X(x), 0.24, Z(z)]), ...l.map(([x, z]) => [X(1.38 + (x - 1.38) * 0.84), 0.57, Z(1.0 + (z - 1.0) * 0.84)])], { bevel: 0.05 });
  }
  b.turned([[0.5, 0.45], [0.74, 0.45, 1], [0.74, 0.66, 1], [0.69, 0.71, 1], [0.55, 0.71, 1], [0.52, 0.66]], 32);
  take('hips', 'black', 'hip block');
  for (const f of both) {
    const side = [[1.0, 0.68, 1.46], [1.02, 0.60, 1.56], [0.98, -0.10, 1.56], [0.84, -0.44, 1.30], [0.84, -0.44, 1.0], [1.0, 0.68, 1.0]];
    b.block(side.flatMap(([x, y, z]) => both.map((s) => [s * x, y, z * f])), { bevel: 0.05 });
  }
  for (const d of both) b.block([[1.1, 0.42, 0.40], [1.30, 0.36, 0.34], [1.30, -0.16, 0.34], [1.1, -0.36, 0.34]].flatMap(([x, y, z]) => both.map((s) => [d * x, y, s * z])), { bevel: 0.045 });
  take('hips', 'blue', 'hip plates');
  for (const f of both) {
    parts.push(...many([[-0.74, 0.28], [0.74, 0.28]], (p, i) => screw('hips', { at: [...p, f * 1.558], out: [0, 0, f], r: 0.115, spin: i * 1.3 + f, washer: true })));
    parts.push(...many([[-0.60, -0.27], [0.60, -0.27]], (p, i) => screw('hips', { at: [p[0], p[1], f * 1.43], out: [0, -0.608, f * 0.794], r: 0.08, spin: 0.4 + i, n: 12 })));
  }
  for (const d of both) parts.push(...bolt('hips', { at: [d * 1.30, 0.1, 0], out: [d, 0, 0], r: 0.13, washer: true }));
}

function head(b, nodes, parts, take) {
  b.turned([[0.5, -0.90], [0.5, 0.2]], 32);
  b.box(0, 1.80, 0.56, 3.16, 3.38, 0.2, { bevel: 0.03 });
  b.box(0, 0.075, 0, 2.3, 0.10, 2.3, { bevel: 0.03 });
  take('head', 'black', 'neck and gasket');
  b.box(0, 1.80, 1.075, 3.32, 3.50, 0.87, { bevel: 0.07 });
  b.box(0, 1.80, -0.58, 3.32, 3.50, 2.10, { bevel: 0.075 });
  b.box(0, 1.80, -1.66, 3.04, 3.20, 0.12, { bevel: 0.04 });
  take('head', 'yellow', 'head', { covered: (x, y, z) => (z < 0.75 && z > 0.4) || (y > 3.5 && Math.abs(x) < 1.4 && Math.abs(z) < 1.4) || (Math.abs(z + 1.63) < 0.03 && Math.abs(x) < 1.48 && y > 0.25 && y < 3.35) || (z > 1.5 && Math.abs(x) < 1.55 && y > 0.15 && y < 3.45) });
  b.box(0, 3.62, 0, 2.92, 0.16, 2.94, { bevel: 0.04 });
  b.box(0, 3.985, 0, 1.36, 0.15, 1.40, { bevel: 0.04 });
  take('head', 'black', 'hat', { covered: (x, y, z) => y < 3.545 || (y > 3.69 && y < 3.72 && Math.abs(x) < 1.12 && Math.abs(z) < 1.14) || (y > 3.8 && y < 3.92) });
  b.box(0, 3.80, 0, 2.30, 0.26, 2.34, { bevel: 0.055 });
  take('head', 'red', 'hat band', { covered: (x, y, z) => y < 3.69 || (y > 3.92 && Math.abs(x) < 0.66 && Math.abs(z) < 0.68) });
  // The axle that carries the racks.
  for (const d of both) b.turned([[0.62, 0], [0.62, 0.05, 1], [0.58, 0.09, 1], [0.44, 0.09], [0.44, 0.16]], 28, { at: at(d * 1.655, RACK[1], 0, 0, 0, -d * PI / 2) });
  take('head', 'black', 'axle');
  const k = key('walker', { parent: 'head', at: [0, 1.95, -1.72], out: [0, 0, -1], size: 2.25 });
  nodes.push(k.node); parts.push(...k.parts);
  parts.push(...many([[-1.34, 0.40], [1.34, 0.40], [-1.34, 3.20], [1.34, 3.20]], (p, i) => screw('head', { at: [...p, -1.72], out: [0, 0, -1], r: 0.125, spin: i * 1.9 + 0.4, washer: true })));
  return headFace(b, parts, take);
}

function racks(b, nodes, parts, take) {
  const hex = (r) => circle(r, 6);
  both.forEach((d) => {
    const node = d < 0 ? 'rackR' : 'rackL';
    nodes.push({ name: node, parent: 'head', at: [d * RACK[0], RACK[1], 0], shade: 'head' });
    // Outwards the housing is a hexagon, towards the head it is square, with the corners cut.
    const shell = (g) => flip(d, [[0.985 - g, 0], [0.50 - g * 0.5, 0.825 - g], [-0.72 + g, 0.825 - g], [-0.86 + g, 0.69 - g], [-0.86 + g, -0.69 + g], [-0.72 + g, -0.825 + g], [0.50 - g * 0.5, -0.825 + g]]);
    for (const s of both) {
      const o = { at: at(d * POD[0], s * POD[1], 0), bevel: 0.05 };
      b.plate(shell(0), -1.42, 0.55, { ...o, bevel: 0.016, band: 0.006 }, [hex(0.872)]);
      const slot = (y) => { const l = []; for (const e of both) for (let i = 0; i <= 3; i++) { const a = e * (PI / 2) * (1 - (2 * i) / 3) ; l.push(e > 0 ? [0.35 + 0.07 * cos(a), y + 0.07 * sin(a)] : [-0.35 - 0.07 * cos(a), y + 0.07 * sin(a)]); } return l.map(([x, z]) => [x - d * 0.04, z]); };
      b.plate(shell(0.045), -1.62, -1.40, { ...o, bevel: 0.025, band: 0.012, bareSides: true }, [0.255, 0, -0.255].map(slot));
    }
    take(node, 'blue', 'housings');
    for (const s of both) b.box(d * POD[0], s * POD[1], -1.36, 1.0, 0.7, 0.03, { bevel: 0.005 });
    take(node, 'dark', 'vents');
    b.box(d * 0.045, 0, -0.2, 0.09, 1.5, 1.7, { bevel: 0.025 });
    b.box(d * 0.85, 0, -0.45, 0.9, 0.12, 1.6, { bevel: 0.02 });
    take(node, 'black', 'spine');
  });
  LEGS.forEach(({ i, d }) => {
    const s = i < 2 ? 1 : -1, node = 'barrel' + i;
    nodes.push({ name: node, parent: d < 0 ? 'rackR' : 'rackL', at: [d * POD[0], s * POD[1], 0] });
    b.plate(hex(0.86), 1.0, MOUTH, { bevel: 0.05, band: 0.018 }, [circle(0.575, 24)]);
    b.block([...hex(0.855).map(([x, y]) => [x, y, -0.4]), ...hex(0.855).map(([x, y]) => [x, y, 1.0])], { bevel: 0.03 });
    take(node, 'red', 'barrel');
    b.turned([[0.60, MOUTH - 0.12], [0.60, MOUTH - 0.05], [0.555, MOUTH - 0.03, 0.6], [0.53, MOUTH - 0.06, 0.6], [0.53, MOUTH - 0.14]].reverse(), 24, { at: at(0, 0, 0, PI / 2, 0, 0) });
    take(node, 'black', 'lamp ring');
  });
}

function leg(b, nodes, parts, take, { i, d, f }) {
  const R = REST[i], N = (n) => n + i;
  nodes.push(
    { name: N('yaw'), parent: 'hips', at: [d * HIP[0], 0, f * HIP[1]], turn: [0, R.yaw, 0] },
    { name: N('thigh'), parent: N('yaw'), at: [0, 0, REACH], turn: [R.thigh, 0, 0] },
    { name: N('shin'), parent: N('thigh'), at: [0, 0, THIGH], turn: [R.shin, 0, 0] },
    { name: N('ankle'), parent: N('shin'), at: [0, -SHIN, 0], turn: [-R.thigh - R.shin, 0, 0] },
    { name: N('foot'), parent: N('ankle'), at: [0, 0, 0], turn: [0, R.foot, 0] },
  );
  // Turret: a drum on the vertical axis, and a fork for the hip pin.
  b.turned([[0.3, -0.36], [0.36, -0.36, 1], [0.42, -0.30, 1], [0.42, 0.13, 1], [0.38, 0.17], [0.38, 0.28]], 16);
  for (const s of both) {
    const [x0, x1] = s > 0 ? [0.35, 0.56] : [-0.56, -0.35];
    lug(b, 0, REACH, 0.32, PI, 0.55, x0, x1);
    hexPin(b, 0, REACH, 0.2, s > 0 ? 0.55 : -0.66, s > 0 ? 0.66 : -0.55, 0.2, 0.03);
  }
  take(N('yaw'), 'black', 'turret', { covered: (x, y, z) => x * x + z * z < 0.41 ** 2 && y > -0.34 && y < 0.12 });
  // Thigh: tongue, boxed beam with a raised cover, tongue.
  const end = THIGH - 0.84;
  lug(b, 0, 0, 0.30, 0, 0.6, -0.33, 0.33); lug(b, 0, THIGH, 0.50, PI, 0.95, -0.34, 0.34, {}, 12);
  b.block(bar('z', [[0.50, 1.0, 0.90, 0.18], [0.64, 1.12, 1.02, 0.21], [end, 1.10, 1.0, 0.21]]), { bevel: 0.05, wear: 0.87 });
  b.block(bar('z', [[0.76, 0.58, 0.10, 0.03], [end - 0.12, 0.56, 0.10, 0.03]]).map(([x, y, z]) => [x, y + 0.495, z]), { bevel: 0.03, wear: 0.4 });
  take(N('thigh'), 'blue', 'thigh', { covered: (x, y, z) => (z > 0.52 && z < end - 0.02 && Math.abs(x) < 0.36 && Math.abs(y) < 0.40) || (y > 0.43 && y < 0.515 && z > 0.7 && z < end - 0.06 && Math.abs(x) < 0.27) });
  // Knee collar: two six-sided cheeks around the tongue, joined under it, and a black pin through all three.
  for (const s of both) hexPin(b, 0, 0, 0.80, s > 0 ? 0.37 : -0.66, s > 0 ? 0.66 : -0.37, 0, 0.055);
  b.block(bar('y', [[-0.55, 1.32, 0.84, 0.12], [-0.74, 1.42, 1.24, 0.23], [-0.95, 1.34, 1.22, 0.23]]), { bevel: 0.05, wear: 0.87 });
  take(N('shin'), 'red', 'knee collar');
  for (const s of both) { hexPin(b, 0, 0, 0.38, s > 0 ? 0.64 : -0.82, s > 0 ? 0.82 : -0.64, PI / 6, 0.055); hexPin(b, 0, 0, 0.22, s > 0 ? 0.80 : -0.85, s > 0 ? 0.85 : -0.80, PI / 6, 0.025); }
  const low = -SHIN + 0.36;
  for (const s of both) lug(b, -SHIN, 0, 0.27, PI / 2, 0.42, s > 0 ? 0.46 : -0.66, s > 0 ? 0.66 : -0.46);
  b.block(bar('y', [[low - 0.05, 1.12, 0.66, 0.1], [low + 0.1, 1.12, 0.66, 0.1]]), { bevel: 0.03 });
  take(N('shin'), 'black', 'knee pin and ankle fork', { covered: (x, y, z) => (y > -1 && Math.abs(x) < 0.655) || (Math.abs(x) > 0.79 && Math.abs(x) < 0.812 && Math.hypot(y, z) < 0.23) || (y > low + 0.02 && y < -1) });
  b.block(bar('y', [[-0.90, 1.18, 1.06, 0.22], [low + 0.16, 1.46, 1.30, 0.26], [low, 1.36, 1.20, 0.23]]), { bevel: 0.05, wear: 0.87 });
  for (const s of both) b.block(bar('y', [[-1.12, 0.52, 0.10, 0.03], [low + 0.34, 0.70, 0.10, 0.03]]).map(([x, y, z]) => [x, y, z + s * (0.545 + 0.12 * ((-0.90 - y) / (-1.06 - low)))]), { bevel: 0.03, wear: 0.4 });
  take(N('shin'), 'blue', 'shin', { covered: (x, y, z) => y > -0.92 });
  parts.push(...pin(N('shin'), { from: [-0.66, -SHIN, 0], to: [0.66, -SHIN, 0], r: 0.09, caps: 0.17, cross: true, bare: true, n: 12 }));
  // Knuckle: a barrel on the ankle pin with the ball under it.
  b.turned([[0.22, -0.44, 1], [0.26, -0.40, 1], [0.26, 0.40, 1], [0.22, 0.44, 1]], 12, { at: at(0, 0, 0, 0, 0, PI / 2) });
  const ball = []; for (let a = -1.5; a <= -0.70; a += 0.16) ball.push([0.56 * cos(a), 0.56 * sin(a)]);
  b.turned([...ball, [0.40, -0.33], [0.24, -0.1]], 18);
  take(N('ankle'), 'black', 'knuckle');
  foot(b, parts, take, N('foot'), f);
}

function foot(b, parts, take, node, f) {
  const half = [[0.62, 1.30], [0.98, 0.84], [0.98, -0.78], [0.72, -1.08]], plan = (g = 0, k = 1) => { const l = half.map(([x, z]) => [(x - g) * k, z > 0 ? z - g : z + g]); return [...l, ...l.toReversed().map(([x, z]) => [-x, z])]; };
  const Y = (y) => y - ANKLE, slab = (l, y0, y1) => [...l.map(([x, z]) => [x, Y(y0), z]), ...l.map(([x, z]) => [x, Y(y1), z])];
  // Rubber: a slab on nine bars, so the grooves are open on both sides.
  for (let i = 0, n = 6, z0 = -1.08, w = 2.38 / 6; i < n; i++) b.block(slab(strip(plan(0.01), z0 + i * w + 0.03, z0 + (i + 1) * w - 0.03), 0, 0.12), { bevel: 0.018 });
  take(node, 'black', 'sole tread', { covered: (x, y) => y > Y(0.095) });
  b.block(slab(plan(), 0.09, 0.31), { bevel: 0.035 });
  take(node, 'black', 'sole', { covered: (x, y, z) => y > Y(0.30) && Math.abs(x) < 0.9 && Math.abs(z) < 1 });
  const top = [[0.64, 0.56], [0.50, 0.70], [0.64, -0.56], [0.50, -0.70]].flatMap(([x, z]) => both.map((s) => [s * x, Y(0.80), z]));
  b.block([...slab(plan(0.03), 0.315, 0.46), ...top], { bevel: 0.05, wear: 0.87 });
  take(node, 'blue', 'boot', { covered: (x, y) => y < Y(0.33) });
  b.turned([[0.58, Y(0.78)], [0.58, Y(0.84), 1], [0.54, Y(0.885), 1], [0.42, Y(0.885), 1], [0.385, Y(0.85), 1], [0.36, Y(0.80)]], 20);
  take(node, 'black', 'cup');
  if (f > 0) { b.block([[0.575, 0.35, 1.305], [0.575, 0.475, 1.315], [0.50, 0.765, 0.84], [0.50, 0.60, 0.76], [0.575, 0.35, 1.15]].flatMap(([x, y, z]) => both.map((s) => [s * x, Y(y), z])), { bevel: 0.035 }); take(node, 'yellow', 'toe plate'); }
  for (const s of both) parts.push(...many([0.40, -0.40], (z, i) => screw(node, { at: [s * 0.79, Y(0.633), z], out: [s * 0.75, 0.66, 0], r: 0.105, spin: i + s, n: 10, gap: false })));
}
