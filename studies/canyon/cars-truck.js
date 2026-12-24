// The stubby truck that Bomb rides in, in the worn painted metal of the bullies.
import * as T from 'three';
import valley from 'valley-textures';
import { PAINT, metal } from '../valley/bullies.js';
import { Toy, at, circle } from '../valley/shapes.js';
import { melt, skin } from '../lab/goo-mesh.js';
import { lamps, wheelPaint } from './cars-paint.js';
import { thin, wheelGeometry, wheels } from './cars-racer.js';

const { abs, hypot, max, min, sin, cos, PI } = Math;
// The chips and scratches keep the size that they have on the bullies: Bomb is drawn at about this scale.
const S = 0.62,
  AXLES = [1.06, -0.95],
  R = 0.6;
const { red, blue, black, dark, steel } = PAINT,
  chrome = { color: new T.Color('#c9c4c0'), metal: 1, rough: 0.2, glow: 0 },
  old = { color: new T.Color('#dcd6d2'), metal: 1, rough: 0.34, glow: 0 },
  gun = { color: new T.Color('#4c4844'), metal: 0.75, rough: 0.42, glow: 0 };
const block = (x, y, z, cx, cy, cz, hx, hy, hz, r) => {
  const a = abs(x - cx) - hx + r,
    b = abs(y - cy) - hy + r,
    c = abs(z - cz) - hz + r;
  return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r;
};
const less = (a, b, k) => -melt(-a, b, k);

// Rounded sheet metal as a skin, added to the toy with the curve of its edges for the chips.
function press(t, f, lo, hi, paint, { cell = 0.097, mirror = false } = {}) {
  const g = skin((x, z) => (y) => f(x, y, z), [], lo, hi, cell),
    P = g.attributes.position.array,
    N = g.attributes.normal.array,
    h = 0.05,
    v = new T.Vector3(),
    n = new T.Vector3();
  for (const s of mirror ? [1, -1] : [1]) {
    const base = t.pos.length / 3;
    for (let i = 0; i < P.length; i += 3) {
      const [x, y, z] = [P[i], P[i + 1], P[i + 2]],
        l = f(x + h, y, z) + f(x - h, y, z) + f(x, y + h, z) + f(x, y - h, z) + f(x, y, z + h) + f(x, y, z - h) - 6 * f(x, y, z);
      t.put(v.set(x * s, y, z), n.set(N[i] * s, N[i + 1], N[i + 2]), { paint, at: SIZE }, max(0, min(1, (l / h - 0.35) * 1.3)));
    }
    const I = g.index.array;
    for (let i = 0; i < I.length; i += 3) s > 0 ? t.tri(base + I[i], base + I[i + 1], base + I[i + 2]) : t.tri(base + I[i], base + I[i + 2], base + I[i + 1]);
  }
}
const SIZE = new T.Matrix4().makeScale(1 / S, 1 / S, 1 / S),
  on = (...a) => SIZE.clone().multiply(at(...a));

function body() {
  const t = new Toy();
  t.on(0);
  // Hood: narrower and lower to the front, with a raised spine.
  const hood = (X, y, z) => {
    const x = abs(X),
      k = (1.6 - z) / 1.3,
      w = 0.74 + 0.10 * k,
      top = 2.1 + 0.16 * k;
    return melt(block(x, y, z, 0, (top + 0.9) / 2, 0.98, w, (top - 0.9) / 2, 0.62, 0.13), block(x, y, z, 0, top - 0.02, 0.92, 0.2, 0.075, 0.6, 0.06), 0.08);
  };
  press(t, hood, [-1.05, 0.8, 0.2], [1.05, 2.45, 1.75], blue, { cell: 0.09 });
  // Front fenders: a rounded box over the wheel, melting into the pod of the headlight.
  const fender = (x, y, z) => {
    let d = block(x, y, z, 1.22, 1.24, 0.95, 0.43, 0.56, 0.78, 0.18);
    d = melt(d, max(hypot(x - 1.1, y - 1.46) - 0.27 - max(0, 1.75 - z) * 0.12, z - 1.75, 1.2 - z), 0.12);
    d = max(d, (y - 1.8) * 0.96 + max(0, z - 0.9) * 0.22);
    const h = y - R;
    return less(d, max((h > 0 ? hypot(h, z - AXLES[0]) : abs(z - AXLES[0])) - 0.67, 0.86 - x), 0.04);
  };
  press(t, fender, [0.6, 0.5, 0.0], [1.8, 2.0, 1.95], blue, { mirror: true });
  const put = (o, ...a) => ({ bevel: 0.03, ...o, at: on(...a) });
  // Rear fenders of bare, dark sheet: an arch over each pair of wheels.
  const hoop = (a, b, from = 0) => {
    const turn = (i) => from + (i / 18) * (PI - 2 * from);
    return [...Array.from({ length: 19 }, (_, i) => [-cos(turn(i)) * a, sin(turn(i)) * a]), ...Array.from({ length: 19 }, (_, i) => [cos(turn(i)) * b, sin(turn(i)) * b])];
  };
  for (const d of [-1, 1]) {
    t.plate(hoop(0.9, 0.77), -0.43, 0.43, put({ paint: gun, bevel: 0.025 }, d * 1.25, R + 0.02, AXLES[1], 0, PI / 2));
    // A rubber lining in the front arches.
    t.plate(hoop(0.71, 0.645, 0.4), -0.4, 0.4, put({ paint: gun, bevel: 0.012, wear: 0 }, d * 1.265, R - 0.01, AXLES[0], 0, PI / 2));
  }
  // Frame, floor and the deck behind the hood.
  t.box(0, 0, 0, 1.5, 0.26, 3.5, put({ paint: dark, wear: 0.3 }, 0, 0.74, -0.1));
  t.box(0, 0, 0, 1.62, 0.75, 0.32, put({ paint: blue, bevel: 0.05 }, 0, 1.36, 0.22));
  t.box(0, 0, 0, 1.6, 0.42, 1.95, put({ paint: blue, bevel: 0.05 }, 0, 1.12, -0.88));
  t.box(0, 0, 0, 1.9, 0.2, 0.12, put({ paint: old }, 0, 0.86, -1.92));
  for (const d of [-1, 1]) t.turned([[0.1, 0], [0.1, 0.05, 1], [0.05, 0.08], [0, 0.085]], 14, put({ paint: { ...red, glow: 0.6 }, wear: 0 }, d * 0.72, 0.86, -1.97, -PI / 2));
  // Cowl with a small black windshield on each side of the ball.
  for (const d of [-1, 1]) {
    t.block([[0.0, 0, 0.13], [0.34, 0, 0.13], [0.0, 0, -0.13], [0.34, 0, -0.13], [0.05, 0.5, 0.05], [0.3, 0.42, 0.05], [0.05, 0.5, -0.1], [0.3, 0.42, -0.1]].map(([x, y, z]) => [d * (x + 0.56), y, z]), put({ paint: blue, bevel: 0.035 }, 0, 1.78, 0.28));
    t.box(0, 0, 0, 0.17, 0.2, 0.03, put({ paint: dark, bevel: 0.01, wear: 0.2 }, d * 0.75, 2.06, 0.375, -0.16));
    // Tool box behind the stack.
    t.box(0, 0, 0, 0.42, 0.72, 0.5, put({ paint: blue, bevel: 0.05 }, d * 1.12, 2.02, -0.98));
    t.box(0, 0, 0, 0.4, 0.1, 0.46, put({ paint: gun, bevel: 0.03 }, d * 1.12, 2.41, -0.98));
    t.box(0, 0, 0, 0.3, 0.12, 0.3, put({ paint: old, bevel: 0.03 }, d * 1.12, 1.6, -0.98));
    // Exhaust stack: a ribbed sleeve, and a pipe with a round cap.
    const s = put({ paint: chrome, wear: 0 }, d * 1.16, 1.42, -0.5);
    t.turned([[0.12, 0], [0.12, 0.16], [0.17, 0.18, 1], [0.17, 0.86, 1], [0.13, 0.9], [0.12, 0.91]], 20, s);
    for (let i = 0; i < 4; i++) t.turned([[0.168, 0.27 + i * 0.13], [0.182, 0.285 + i * 0.13, 1], [0.182, 0.32 + i * 0.13, 1], [0.168, 0.335 + i * 0.13]], 20, { ...s, paint: old });
    t.turned([[0.115, 0.88], [0.115, 1.06], [0.1, 1.12], [0.06, 1.165], [0, 1.18]], 18, { ...s, paint: gun });
    // Headlight ring.
    t.turned([[0.29, -0.12], [0.295, 0.05, 1], [0.27, 0.085, 1], [0.235, 0.075], [0.215, 0.0], [0, -0.03]], 28, put({ paint: chrome, wear: 0 }, d * 1.1, 1.46, 1.75, PI / 2));
    screw(t, d * 0.78, 1.86, 1.12, 0.07, (d * PI) / 2);
    screw(t, d * 1.64, 1.3, 0.34, 0.05, (d * PI) / 2);
  }
  // Grille: a fat frame, slats in the dark.
  const G = put({ paint: old, bevel: 0.032, band: 0.03, wear: 0.5 }, 0, 0, 0),
    arc = (w, lo, hi, c) => [[-w, lo], [w, lo], [w, hi - c], [w - c * 0.35, hi - c * 0.3], [w - c, hi], [-w + c, hi], [-w + c * 0.35, hi - c * 0.3], [-w, hi - c]];
  t.plate(arc(0.67, 0.92, 2.02, 0.16), 1.55, 1.7, G, [arc(0.49, 1.13, 1.86, 0.08)]);
  t.box(0, 0, 0, 1.06, 0.84, 0.04, put({ paint: dark, wear: 0 }, 0, 1.48, 1.585));
  for (let i = 0; i < 5; i++) t.box(0, 0, 0, 1.02, 0.062, 0.07, put({ paint: old, bevel: 0.018, wear: 0 }, 0, 1.21 + i * 0.145, 1.635, 0.35));
  // Bumper: a heavy beam, bent by many bumps.
  const beam = [];
  for (const y of [-0.24, 0.24]) for (const [x, z] of [[-1.48, -0.1], [-1.47, 0.05], [-1.2, 0.13], [1.25, 0.12 - y * 0.06], [1.48, 0.03 + y * 0.12], [1.48, -0.1]]) beam.push([x, y, z]);
  t.block(beam, put({ paint: old, bevel: 0.045 }, 0, 0.82, 1.82));
  for (const x of [-0.98, -0.6, 0.6, 0.98]) t.turned([[0.085, 0], [0.085, 0.03, 1], [0.07, 0.055], [0.035, 0.07], [0, 0.074]], 14, put({ paint: abs(x) > 0.8 ? gun : steel, wear: 0 }, x, 0.82, 1.945, PI / 2));
  for (const x of [-0.5, 0.5]) t.box(0, 0, 0, 0.18, 0.2, 0.4, put({ paint: gun }, x, 0.8, 1.6));
  // Knobs on the hood, like the rivets of the bullies.
  for (const [x, z] of [[-0.28, 0.62], [0.42, 1.2], [0.0, 1.46]]) t.turned([[0.085, 0], [0.085, 0.03], [0.06, 0.06], [0, 0.075]], 14, put({ paint: steel, wear: 0 }, x, 2.1 + (0.16 * (1.6 - z)) / 1.3 + (abs(x) < 0.2 ? 0.05 : -0.005), z));
  // The round seat: a black cushion in a red ring.
  t.turned([[0.98, 0], [1.02, 0.06, 1], [1.02, 0.3, 1], [0.94, 0.38, 1], [0.84, 0.36]], 32, put({ paint: red }, 0, 1.32, -0.78));
  t.turned([[0.9, 0.3], [0.84, 0.44], [0.7, 0.46], [0.45, 0.38], [0, 0.34]], 28, put({ paint: black, wear: 0 }, 0, 1.32, -0.78));
  for (const [x, z] of circle(1.03, 8, 0, 0, PI / 8)) t.turned([[0.05, 0], [0.04, 0.03], [0, 0.04]], 8, { paint: steel, wear: 0, at: on(x, 1.5, -0.78 + z, 0, Math.atan2(x, z), 0).multiply(at(0, 0, 0, PI / 2)) });
  return t;
}
// A cross-head screw. It looks along +z, or `turn` around y from there.
function screw(t, x, y, z, r, turn = 0) {
  const M = on(x, y, z, 0, turn, 0).multiply(at(0, 0, 0, PI / 2, 0, 0)),
    o = { paint: steel, wear: 0, at: M };
  t.turned([[r, -0.03], [r, r * 0.3], [r * 0.7, r * 0.6], [0, r * 0.7]], 14, o);
  for (const a of [0.5 + x, 0.5 + x + PI / 2]) {
    const c = cos(a) * r * 0.62,
      s = sin(a) * r * 0.62,
      w = 0.2,
      v = [[c - s * w, s + c * w], [c + s * w, s - c * w], [-c + s * w, -s - c * w], [-c - s * w, -s + c * w]].map(([q, k]) => t.put(new T.Vector3(q, r * 0.73, k), new T.Vector3(0, 1, 0), { ...o, paint: dark }, 0));
    t.tri(v[0], v[1], v[2]);
    t.tri(v[0], v[2], v[3]);
  }
}
function picture() {
  const t = new T.Texture(),
    i = new Image();
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  t.image = i;
  i.onload = () => (t.needsUpdate = true);
  i.src = valley.chips;
  return t;
}
export function truckGeometry() {
  const t = body(),
    full = t.index.length;
  // What the shadow sees: a few boxes.
  for (const [w, h, d, x, y, z] of [[1.6, 1.3, 1.4, 0, 1.5, 0.95], [3.2, 0.75, 1.5, 0, 1.25, 1.0], [3.3, 0.8, 1.7, 0, 1.1, -0.95], [2.0, 0.5, 2, 0, 1.4, -0.8], [2.9, 0.45, 0.25, 0, 0.82, 1.82], [2.6, 0.9, 0.5, 0, 2.0, -0.95]]) {
    const g = new T.BoxGeometry(w, h, d).translate(x, y, z).applyMatrix4(SIZE),
      base = t.pos.length / 3,
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) t.put(new T.Vector3().fromBufferAttribute(p, i), new T.Vector3().fromBufferAttribute(g.attributes.normal, i), { paint: dark }, 0);
    for (const i of g.index.array) t.index.push(base + i);
  }
  const g = t.geometry(false);
  g.setDrawRange(0, full);
  g.userData = { full, coarse: t.index.length - full };
  return g;
}
export const truckWheel = () => wheelGeometry({ seg: 17, ribs: 2, nuts: 0 });
export function makeTruck(mist) {
  const root = new T.Group(),
    bounce = new T.Group(),
    speed = { value: 0.75 },
    paint = metal(picture(), mist, 0.6, 0.6),
    body_ = thin(new T.Mesh(truckGeometry(), paint)),
    set = wheels(truckWheel(), wheelPaint(mist, speed), [
      { x: -1.3, y: R, z: AXLES[0], turns: true, size: 1.02 },
      { x: 1.3, y: R, z: AXLES[0], turns: true, size: 1.02 },
      ...[-1, 1].flatMap((d) => [1.44, 1.04].map((x) => ({ x: d * x, y: R, z: AXLES[1], size: 1.02, wide: 0.64 }))),
    ]),
    light = lamps([-1, 1].map((d) => new T.Matrix4().makeTranslation(d * 1.1, 1.46, 1.765)), 0.22, 0.75),
    seat = new T.Object3D(),
    grip = [-1, 1].map((d) => {
      const g = new T.Object3D();
      g.position.set(d * 0.5, 2.3, 0.4);
      return g;
    });
  paint.customProgramCacheKey = () => 'truck';
  body_.name = 'truck';
  body_.scale.setScalar(S);
  body_.receiveShadow = true;
  seat.position.set(0, 1.74, -0.78);
  bounce.add(body_, light.lens, light.air, seat, ...grip);
  root.add(bounce, set.mesh);
  return { root, bounce, seat, grip, wheel: null, wheels: set, blur: speed, lights: light.set };
}
