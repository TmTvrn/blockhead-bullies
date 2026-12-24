// PLACEHOLDERS. Their finish is on hold until the 8K material pictures arrive.
// Saw, Bomb and Walker, measured off assets/requests/bully-sheets/v1.
// One unit is 100 pixels of a sheet, y is up from the soles, they face +z.
// Each is one skinned mesh: one draw, and one more for its shadow.
import * as T from 'three';
import { Toy, at, circle, cog } from './shapes.js';

const { sin, cos, PI, min, max, abs, exp } = Math;
const paint = (hex, metal = 0, rough = 0.36, glow = 0) => ({ color: new T.Color(hex), metal, rough, glow });
export const PAINT = {
  red: paint('#c4141c'),
  blue: paint('#1c3aa6'),
  yellow: paint('#f3b50a'),
  black: paint('#15161c', 0, 0.42),
  dark: paint('#0b0b0f', 0, 0.75),
  steel: paint('#b9b4ac', 1, 0.34),
  iron: paint('#7f6a58', 1, 0.45),
  brass: paint('#c08a34', 1, 0.36),
  bare: paint('#e6d9b4', 0, 0.5),
  amber: paint('#ff8a12', 0, 0.3, 0.55),
  lamp: paint('#ffd27a', 0, 0.3, 2.2),
};
const { red, blue, yellow, black, dark, steel, iron, brass, bare, amber, lamp } = PAINT,
  navy = paint('#16244f', 0, 0.45);
// Pixels of a sheet to units.
export const px = (cx, base, list) => list.map(([x, y]) => [(x - cx) / 100, (base - y) / 100]);

// A cross-head screw. It looks along +z, or `turn` around y from there.
export function screw(t, x, y, z, r = 0.085, turn = 0) {
  const o = { paint: steel, at: at(x, y, z, 0, turn, 0).multiply(at(0, 0, 0, PI / 2, 0, 0)), wear: 0 };
  t.turned([[r, -0.02], [r, r * 0.25], [r * 0.7, r * 0.55], [0, r * 0.62]], 10, o);
  for (const a of [0.5 + x, 0.5 + x + PI / 2]) {
    const c = cos(a) * r * 0.72,
      s = sin(a) * r * 0.72,
      w = 0.17,
      v = [[c - s * w, s + c * w], [c + s * w, s - c * w], [-c + s * w, -s - c * w], [-c - s * w, -s + c * w]].map(([q, k]) => t.put(new T.Vector3(q, r * 0.64, k), new T.Vector3(0, 1, 0), { ...o, paint: dark }, 0));
    t.tri(v[0], v[1], v[2]);
    t.tri(v[0], v[2], v[3]);
  }
}
// A brass key along -z, its bow spread along x.
export function windKey(t, x, y, z, s = 1, stem = 0.5) {
  const M = at(x, y, z, 0, 0, 0, s),
    o = { paint: brass, bevel: 0.035, wear: 0.4 },
    line = [];
  t.turned([[0.3, -0.05], [0.3, 0.1, 1], [0.24, 0.16], [0.13, 0.17], [0.13, stem]], 12, { ...o, at: M.clone().multiply(at(0, 0, 0, -PI / 2, 0, 0)) });
  for (const d of [1, -1])
    for (let i = 0; i <= 12; i++) {
      const a = -2.45 + (i / 12) * 4.9;
      line.push([d * (0.46 + 0.42 * cos(a)), d * 0.42 * sin(a)]);
    }
  t.plate(line, -0.09, 0.09, { ...o, at: M.clone().multiply(at(0, 0, -stem - 0.3, PI / 2, 0, 0)) }, [circle(0.2, 12, 0.48), circle(0.2, 12, -0.48)]);
}
const mirror = (list) => [...list, ...list.map(([x, y, z]) => [-x, y, z])];
export const prism = (n, r, a, b, r2 = r, from = PI / n) => {
  const p = [];
  for (let i = 0; i < n; i++) {
    const q = from + (i / n) * 2 * PI;
    p.push([cos(q) * r, sin(q) * r, a], [cos(q) * r2, sin(q) * r2, b]);
  }
  return p;
};
const side = (d, list) => list.map(([x, y, z]) => [x * d, y, z]);

// A blunt boot with a rounded toe and a ribbed sole. The ankle sits at the origin.
export function boot(t, M, w, long, high, paint = blue) {
  const line = (g, y) => {
      const a = (w / 2) * g,
        f = long * 0.6 * g,
        b = -long * 0.4 * g;
      return [[-a, y, b], [a, y, b], [a, y, f * 0.52], [a * 0.8, y, f * 0.85], [a * 0.36, y, f], [-a * 0.36, y, f], [-a * 0.8, y, f * 0.85], [-a, y, f * 0.52]];
    },
    ankle = [[-0.34, -0.3], [0.34, -0.3], [0.34, 0.12], [-0.34, 0.12]].map(([x, z]) => [x * w, high, z * long]);
  t.block([...line(1, 0.05), ...line(1.02, high * 0.42), ...ankle], { paint, at: M, bevel: 0.05 });
  t.block([...line(0.9, 0), ...line(0.9, 0.08)], { paint: navy, at: M, bevel: 0.02 });
  for (let i = 0; i < 5; i++) t.box(0, 0, long * (-0.28 + i * 0.17), w * 0.72, 0.05, long * 0.075, { paint, at: M, bevel: 0.015 });
}

// ---- the three models. `rest` is where each joint sits in the resting pose.
function saw() {
  const t = new Toy(),
    rest = { body: [0, 1.6, 0], head: [0, 2.78, 0], crest: [0, 4.45, -0.05], left: [-2.1, 2.3, 0], right: [2.1, 2.3, 0], footL: [-0.62, 0.55, 0], footR: [0.62, 0.55, 0], key: [0, 2.12, -0.95], armL: [-1.86, 2.3, 0], armR: [1.86, 2.3, 0], legL: [-0.62, 0.55, 0], legR: [0.62, 0.55, 0] },
    id = Object.keys(rest);
  t.on(0);
  // The chest is a cut stone: rings of flat faces, like the inside of a bowl turned out.
  const ring = (r, y, deep = 0.82, n = 10) => Array.from({ length: n }, (_, i) => [sin(((i + 0.5) / n) * 2 * PI) * r, y, cos(((i + 0.5) / n) * 2 * PI) * r * deep]);
  t.block([...ring(0.84, 2.78), ...ring(1.12, 2.42), ...ring(1.14, 2.08), ...ring(0.86, 1.4), ...ring(0.48, 1.08)], { paint: red, bevel: 0.04 });
  t.turned([[0.62, 2.7], [0.62, 2.82]], 20, { paint: black });
  // Arms with a shoulder, an elbow and a wrist: they reach from the blade to the chest.
  for (const d of [-1, 1]) {
    t.on(d < 0 ? 8 : 9);
    const arm = at(d * 1.86, 2.3, 0, 0, (-d * PI) / 2, 0);
    t.block(prism(6, 0.3, -0.1, 0.22, 0.3, 0), { paint: yellow, at: arm, bevel: 0.05 });
    t.turned([[0.24, 0.2], [0.24, 0.3]], 16, { paint: black, at: arm.clone().multiply(at(0, 0, 0, PI / 2, 0, 0)) });
    t.block(prism(6, 0.35, 0.27, 0.62, 0.39, 0), { paint: blue, at: arm, bevel: 0.05 });
    t.block(prism(6, 0.36, 0.66, 1.3, 0.33, 0), { paint: blue, at: arm, bevel: 0.05 });
  }
  t.on(0);
  screw(t, 0, 2.5, -0.9, 0.1, PI);
  screw(t, 0, 1.62, -0.78, 0.1, PI);
  t.on(1);
  t.box(0, 3.55, 0, 1.61, 1.52, 1.6, { paint: yellow, bevel: 0.055 });
  t.box(0, 4.38, 0, 1.3, 0.15, 1.3, { paint: black, bevel: 0.03 });
  for (const x of [-0.55, 0.55]) for (const z of [-0.55, 0.55]) t.turned([[0.06, 0], [0.05, 0.05], [0, 0.06]], 8, { paint: steel, at: at(x, 4.45, z) });
  const F = (l) => px(292, 754, l);
  for (const l of [[[226, 374], [281, 384], [245, 405]], [[345, 355], [357, 404], [305, 396]], [[235, 428], [264, 433], [277, 424], [291, 438], [304, 424], [318, 434], [358, 408], [342, 438], [325, 446], [312, 439], [292, 455], [276, 442], [262, 449]]]) t.decal(F(l), 0.803, { paint: dark }, bare);
  for (const [x, y] of [[-0.69, 4.18], [0.69, 4.18], [-0.69, 2.92], [0.69, 2.92]]) {
    screw(t, x, y, 0.8, 0.055);
    screw(t, x, y, -0.8, 0.065, PI);
    for (const d of [-1, 1]) screw(t, d * 0.805, y, x, 0.055, (d * PI) / 2);
  }
  t.on(2);
  t.plate([[0.55, 4.45], [0.42, 4.72], [0.18, 4.96], [-0.18, 5.12], [-0.62, 5.13], [-0.5, 4.8], [-0.42, 4.45]], -0.27, 0.27, { paint: red, at: at(0, 0, 0, 0, -PI / 2, 0), bevel: 0.05 });
  for (const d of [-1, 1]) {
    t.on(d < 0 ? 3 : 4);
    const m = at(d * 2.1, 2.3, 0, 0, PI / 2, 0);
    t.plate(cog(12, 1.2, 1.58, 0.74, 0.26), -0.15, 0.15, { paint: yellow, at: m, bevel: 0.045, band: 0.09, bareSides: true, wear: 0.86 });
    for (const s of [-1, 1]) {
      const face = m.clone().multiply(at(0, 0, 0, (s * PI) / 2, 0, 0)),
        flat = m.clone().multiply(at(0, 0, 0, 0, s < 0 ? PI : 0, 0));
      t.turned([[1.1, 0.13], [1.1, 0.19, 1], [1.05, 0.21], [0.8, 0.21]], 36, { paint: black, at: face });
      t.plate(circle(0.82, 8, 0, 0, PI / 8), 0.14, 0.27, { paint: red, at: flat, bevel: 0.04 });
      t.plate(circle(0.27, 6), 0.24, 0.46, { paint: yellow, at: flat, bevel: 0.045 });
      for (const k of [-1, 1]) t.turned([[0.09, 0.26], [0.09, 0.29], [0, 0.31]], 12, { paint: steel, wear: 0, at: face.clone().multiply(at(0, 0, 0.53 * k)) });
    }
  }
  for (const d of [-1, 1]) {
    t.on(d < 0 ? 10 : 11);
    // Shin and thigh in one, from the ankle up into the chest.
    const M = new T.Matrix4().compose(new T.Vector3(0.62 * d, 0.55, 0), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(-0.24 * d, 0.85, 0).normalize()), new T.Vector3(1, 1, 1));
    t.block(prism(6, 0.27, 0.1, 0.62, 0.23, 0), { paint: red, at: M, bevel: 0.04 });
    t.block(prism(6, 0.2, 0.55, 1.0, 0.2, 0), { paint: dark, at: M, bevel: 0.03 });
    t.on(d < 0 ? 5 : 6);
    boot(t, at(0.62 * d, 0, 0, 0, 0.16 * d, 0), 0.84, 1.26, 0.58);
  }
  t.on(7);
  windKey(t, 0, 2.12, -0.95, 0.62, 0.35);
  return { t, rest, id, tall: 5.13, wide: 1.5, chest: 2 };
}

function bomb() {
  const t = new Toy(),
    rest = { body: [0, 1.3, 0], fuse: [0.36, 5.4, 0], star: [-0.34, 6.5, 0.2], footL: [-1.1, 0.8, 0], footR: [1.1, 0.8, 0], key: [0, 3.18, -2.2], legL: [-1.1, 0.7, 0], legR: [1.1, 0.7, 0] },
    id = Object.keys(rest),
    ring = (r, y, n = 14) => Array.from({ length: n }, (_, i) => [sin(((i + 0.5) / n) * 2 * PI) * r, y, cos(((i + 0.5) / n) * 2 * PI) * r]);
  t.on(0);
  t.block([...ring(2.1, 4.16), ...ring(1.74, 4.78), ...ring(1.02, 5.2)], { paint: red, bevel: 0.045 });
  t.block([...ring(2.13, 4.04), ...ring(2.34, 3.26), ...ring(2.2, 2.42), ...ring(1.74, 1.7), ...ring(1.0, 1.25)], { paint: red, bevel: 0.045 });
  t.turned([[2.02, 4.0], [2.02, 4.2]], 28, { paint: dark });
  t.turned([[0.82, 5.14], [0.82, 5.3, 0.7], [0.76, 5.36], [0, 5.36]], 24, { paint: black });
  const F = (l) => px(272, 858, l);
  t.plate(F([[172, 398], [376, 398], [408, 430], [408, 630], [376, 662], [172, 662], [140, 630], [140, 430]]), 1.85, 2.34, { paint: yellow, bevel: 0.055 });
  for (const l of [[[176, 472], [268, 466], [214, 524]], [[361, 443], [376, 519], [298, 503]], [[198, 580], [235, 543], [270, 560], [299, 541], [336, 570], [340, 600], [306, 583], [275, 604], [250, 590], [213, 602]]]) t.decal(F(l), 2.343, { paint: dark }, bare);
  for (const [x, y] of F([[180, 423], [373, 423], [175, 632], [372, 632]])) screw(t, x, y, 2.34, 0.11);
  t.turned([[1.2, 0], [1.2, 0.14, 1], [1.14, 0.17], [0, 0.17]], 28, { paint: red, at: at(0, 3.18, -2.08, -PI / 2, 0, 0) });
  for (const [x, y] of circle(0.98, 6, 0, 3.18, PI / 2)) screw(t, x, y, -2.25, 0.11, PI);
  t.on(1);
  t.hose([[0.36, 5.3, 0], [0.38, 5.75, 0], [0.28, 6.15, 0.02], [-0.02, 6.4, 0.08]], 0.25, 12, { paint: black });
  t.on(2);
  // Six points, on the sheet and in the game.
  const o = { paint: { ...yellow, glow: 0.12 }, at: at(-0.36, 6.5, 0.32, 0, 0, 0.17) },
    P = [];
  for (let i = 0; i < 12; i++) {
    const r = i % 2 ? 0.45 : [0.98, 0.8, 0.98, 0.84, 0.98, 0.8][i / 2],
      a = (i * PI) / 6 + PI / 2;
    P.push([cos(a) * r, sin(a) * r]);
  }
  for (const s of [1, -1])
    for (let i = 0; i < 12; i++) {
      const [a, b] = [P[i], P[(i + 1) % 12]],
        A = new T.Vector3(a[0], a[1], s * 0.08),
        B = new T.Vector3(b[0], b[1], s * 0.08),
        C = new T.Vector3(0, 0, s * 0.3),
        n = new T.Vector3().subVectors(B, A).cross(new T.Vector3().subVectors(C, A)).normalize().multiplyScalar(s),
        v = [t.put(A, n, o, 0.85), t.put(B, n, o, 0.85), t.put(C, n, o, 0.1)];
      if (s < 0) {
        t.tri(v[1], v[0], v[2]);
        continue;
      }
      t.tri(...v);
      const m = new T.Vector3(b[1] - a[1], a[0] - b[0], 0).normalize(),
        w = [A, B, B.clone().setZ(-0.08), A.clone().setZ(-0.08)].map((p) => t.put(p, m, o, 0.8));
      t.tri(w[0], w[2], w[1]);
      t.tri(w[0], w[3], w[2]);
    }
  for (const d of [-1, 1]) {
    t.on(d < 0 ? 3 : 4);
    boot(t, at(1.1 * d, 0, 0), 1.3, 1.95, 0.86);
    t.on(d < 0 ? 6 : 7);
    const M = new T.Matrix4().compose(new T.Vector3(1.1 * d, 0.7, 0), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(-0.2 * d, 1.1, 0).normalize()), new T.Vector3(1, 1, 1));
    t.block(prism(8, 0.44, 0.1, 0.46, 0.46), { paint: black, at: M, bevel: 0.04 });
    t.block(prism(8, 0.52, 0.3, 1.0, 0.5), { paint: blue, at: M, bevel: 0.05 });
  }
  t.on(5);
  windKey(t, 0, 3.18, -2.25, 1.12, 0.55);
  return { t, rest, id, tall: 7.4, wide: 2.2, chest: 3 };
}

const LEGS = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([d, f]) => ({ d, f, hip: [0.72 * d, 3.32, 0.55 * f], knee: [1.66 * d, 2.35, 1.12 * f], ankle: [1.8 * d, 0.72, 1.3 * f] }));
function walker() {
  const t = new Toy(),
    rest = { hips: [0, 3.3, 0], head: [0, 3.68, 0], key: [0, 4.8, -1.05] };
  LEGS.forEach((l, i) => Object.assign(rest, { ['thigh' + i]: l.hip, ['shin' + i]: l.knee, ['foot' + i]: l.ankle }));
  const id = Object.keys(rest);
  t.on(0);
  t.block(mirror([[0.68, 3.62, 0.86], [0.68, 3.62, -0.86], [0.68, 3.24, 0.86], [0.68, 3.24, -0.86], [0.5, 2.98, 0.66], [0.5, 2.98, -0.66]]), { paint: blue, bevel: 0.05 });
  for (const s of [1, -1]) for (const x of [-0.46, 0.46]) screw(t, x, 3.42, 0.86 * s, 0.085, s < 0 ? PI : 0);
  t.on(1);
  t.turned([[0.5, 3.6], [0.5, 3.76]], 12, { paint: black });
  t.box(0, 4.76, 0, 1.97, 2.06, 2, { paint: yellow, bevel: 0.06 });
  t.box(0, 5.83, 0, 1.8, 0.12, 1.85, { paint: black, bevel: 0.03 });
  t.box(0, 5.93, 0, 1.36, 0.16, 1.4, { paint: red, bevel: 0.05 });
  t.box(0, 6.04, 0, 0.8, 0.13, 0.85, { paint: black, bevel: 0.03 });
  const F = (l) => px(272, 827, l);
  for (const l of [[[201, 292], [256, 334], [206, 353]], [[349, 302], [333, 356], [284, 341]], [[192, 367], [225, 386], [241, 371], [257, 387], [272, 371], [288, 387], [305, 371], [317, 385], [350, 367], [326, 422], [312, 407], [298, 424], [283, 407], [269, 426], [255, 408], [241, 425], [224, 402], [214, 418]]]) t.decal(F(l), 1.003, { paint: dark }, bare);
  for (const [x, y] of [[-0.82, 5.5], [-0.82, 3.94], [0.82, 3.94], [0.82, 5.5]]) {
    screw(t, x, y, 1, 0.085);
    screw(t, x, y, -1, 0.09, PI);
  }
  for (const d of [-1, 1])
    for (const y of [5.14, 4.1]) {
      const c = at(d * 1.52, y, 0);
      t.block(prism(6, 0.56, -0.95, 0.36, 0.56, 0), { paint: blue, at: c, bevel: 0.05 });
      t.plate(circle(0.53, 6), 0.36, 1.12, { paint: red, at: c, bevel: 0.05 }, [circle(0.36, 18)]);
      const eye = c.clone().multiply(at(0, 0, 0, PI / 2, 0, 0));
      t.turned([[0.29, 1.02], [0.32, 1.1], [0.37, 1.08], [0.37, 0.9]].reverse(), 18, { paint: amber, at: eye, wear: 0 });
      t.turned([[0.3, 0.98], [0.2, 1.04], [0, 1.07]], 18, { paint: lamp, at: eye, wear: 0 });
      for (const k of [-0.16, 0, 0.16]) t.box(d * 1.52, y + k, -0.95, 0.44, 0.06, 0.03, { paint: dark, bevel: 0.01 });
    }
  t.on(2);
  windKey(t, 0, 4.8, -1.02, 0.78, 0.4);
  const along = (a, b) => {
    const p = new T.Vector3(...a),
      q = new T.Vector3(...b);
    return new T.Matrix4().compose(p, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), q.sub(p).normalize()), new T.Vector3(1, 1, 1));
  };
  LEGS.forEach((l, i) => {
    const B = new T.Vector3(...l.knee),
      long = B.distanceTo(new T.Vector3(...l.hip)),
      low = B.distanceTo(new T.Vector3(...l.ankle));
    t.on(id.indexOf('thigh' + i));
    t.block(prism(6, 0.38, -0.26, 0.3, 0.36, PI / 6), { paint: black, at: along(l.hip, l.knee), bevel: 0.04 });
    t.block(prism(6, 0.46, 0.18, long - 0.12, 0.41, PI / 6), { paint: blue, at: along(l.hip, l.knee), bevel: 0.045 });
    t.on(id.indexOf('shin' + i));
    // Knee: a red six-sided collar with a black bolt through it.
    t.block(prism(6, 0.52, -0.36, 0.36, 0.52, 0), { paint: red, at: at(...l.knee), bevel: 0.05 });
    t.block(prism(6, 0.2, -0.44, 0.44, 0.2, 0.2), { paint: black, at: at(l.knee[0], l.knee[1] + 0.05, l.knee[2]), bevel: 0.05 });
    t.block(prism(6, 0.33, 0.3, low - 0.06, 0.54, PI / 6), { paint: blue, at: along(l.knee, l.ankle), bevel: 0.045 });
    t.on(id.indexOf('foot' + i));
    const c = at(l.ankle[0], 0, l.ankle[2]);
    t.box(0, 0.66, 0, 0.7, 0.28, 0.46, { paint: black, at: c, bevel: 0.05 });
    const sole = [];
    for (const y of [0, 0.2]) for (const s of [-1, 1]) sole.push([s * 0.74, y, -0.72], [s * 0.74, y, 0.66], [s * 0.54, y, 0.88]);
    t.block(sole, { paint: black, at: c, bevel: 0.04, wear: 0.5 });
    const top = [];
    for (const s of [-1, 1]) top.push([s * 0.72, 0.2, -0.7], [s * 0.72, 0.2, 0.64], [s * 0.52, 0.2, 0.84], [s * 0.72, 0.34, -0.7], [s * 0.72, 0.34, 0.64], [s * 0.52, 0.34, 0.84], [s * 0.45, 0.62, 0.42], [s * 0.45, 0.62, -0.48]);
    t.block(top, { paint: blue, at: c, bevel: 0.045 });
    if (l.f > 0) t.block([[-0.5, 0.23, 0.87], [0.5, 0.23, 0.87], [-0.5, 0.37, 0.87], [0.5, 0.37, 0.87], [-0.48, 0.56, 0.58], [0.48, 0.56, 0.58], [-0.48, 0.3, 0.5], [0.48, 0.3, 0.5]], { paint: yellow, at: c, bevel: 0.035 });
    for (const s of [-1, 1]) screw(t, l.ankle[0] + s * 0.37, 0.68, l.ankle[2] + 0.05, 0.08, (s * PI) / 2);
  });
  return { t, rest, id, tall: 6.1, wide: 2.3, chest: 3.6, dents: [[0.62, 5.42, 1.0, 0.34]] };
}

// ---- painted metal
const VERT = 'attribute vec4 kind;varying vec4 vKind;varying vec3 vAt,vOut;\n';
const FRAG = `varying vec4 vKind;varying vec3 vAt,vOut;uniform sampler2D tChips;uniform vec4 uDents[8];uniform float uHit,uWorn;
float gRough,gMetal,gDeep;vec3 gGlow;
vec3 tri(vec3 p,vec3 w){return texture2D(tChips,p.zy).rgb*w.x+texture2D(tChips,p.xz).rgb*w.y+texture2D(tChips,p.xy).rgb*w.z;}
const mat3 TURN=mat3(.79,.41,-.45,-.36,.91,.20,.49,0.,.87);
`;
// `mist` is a last change to the shader: the haze of the place.
// `worn`: 1 is a long life of fights, 0 is new.
export function metal(chips, mist = () => {}, worn = 1, gloss = 0) {
  const m = gloss ? new T.MeshPhysicalMaterial({ vertexColors: true, clearcoat: gloss, clearcoatRoughness: 0.1 }) : new T.MeshStandardMaterial({ vertexColors: true });
  const dents = Array.from({ length: 8 }, () => new T.Vector4(0, 0, 0, 0)),
    hit = { value: 0 };
  m.userData = { dents, hit };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tChips: { value: chips }, uDents: { value: dents }, uHit: hit, uWorn: { value: worn } });
    s.vertexShader = VERT + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vOut=normal;vKind=kind;');
    s.fragmentShader = (FRAG + s.fragmentShader)
      .replace(
        '#include <color_fragment>',
        `vec3 w=pow(abs(normalize(vOut)),vec3(5.));w/=w.x+w.y+w.z;
        // Two sizes, turned against each other, so that no chip is seen twice.
        vec3 a=tri(vAt*.21,w),b=tri((TURN*vAt)*.47+.37,w);
        float tone=(a.g+b.g)*.5-.5,edge=max(vKind.x,0.),painted=1.-smoothstep(.3,.7,vKind.y);
        float bite=a.b*.45+b.b*.40+(b.g-.5)*.9+(a.g-.5)*.4+b.r*.5;
        float line=edge*1.12+bite*.60-1.27-(1.-uWorn)*.42;
        float spot=smoothstep(.55,.8,a.r-(1.-uWorn)*.3)*.9;
        float dig=0.;gDeep=0.;
        for(int i=0;i<8;i++){vec4 d=uDents[i];if(d.w<=0.)continue;float r=length(vAt-d.xyz)/d.w;
          float in1=1.-smoothstep(.78,1.,r+(b.g-.5)*.5);dig=max(dig,in1*(.55+.6*b.r+.5*a.b));
          gDeep-=d.w*.55*pow(max(0.,1.-r*r*.7),2.);
          line=max(line,(1.-smoothstep(1.,1.35,r))*.55+b.r-.42);}
        float open=clamp(max(max(smoothstep(.0,.07,line),spot),smoothstep(.45,.62,dig)),0.,1.)*painted;
        float primer=smoothstep(-.10,.0,line)*(1.-smoothstep(.0,.07,line))*painted*(1.-min(1.,spot));
        float rust=smoothstep(.42,.85,a.b*.8+b.b*.5+open*.12)*.8;
        vec3 col=vColor.rgb*(1.+tone*.55);
        col=mix(col,vec3(.30,.27,.24),primer*.55);
        vec3 raw=mix(vec3(.50,.47,.43)*(1.+tone),vec3(.27,.105,.035),rust);
        col=mix(col,raw,open);
        // Rust creeps out of the seams and down the paint.
        float creep=smoothstep(.62,1.1,b.b*.6+a.b*.5+edge*.35)*painted*(1.-open);
        col=mix(col,col*vec3(.62,.40,.28),creep*.6);
        col=mix(col,col*vec3(.55,.47,.40),(1.-painted)*smoothstep(.3,.9,a.b)*.6);
        gMetal=mix(vKind.y,.82*(1.-rust),open);gRough=vKind.z+tone*.25+creep*.25;gRough=mix(gRough,.42+.4*rust,open);
        gGlow=vColor.rgb*vKind.w;col=mix(col,vec3(1.),uHit*.4);gDeep-=open*.006;
        diffuseColor.rgb=col;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough,.08,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace(
        '#include <normal_fragment_maps>',
        `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 g=sign(det)*(dFdx(gDeep)*r1+dFdy(gDeep)*r2);normal=normalize(abs(det)*normal-g);}`,
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlow;');
    mist(s);
  };
  m.customProgramCacheKey = () => 'bully' + gloss;
  return m;
}

// ---- one toy, wound up and walking about
export class Spring {
  constructor(w, damp, x = 0) {
    Object.assign(this, { x, v: 0, to: x, w, damp });
  }
  step(dt) {
    this.v += (this.w * this.w * (this.to - this.x) - 2 * this.damp * this.w * this.v) * dt;
    this.x += this.v * dt;
  }
}
// A stage may put its own builder in here before the first toy is made (see lab/toys.js).
export const MODELS = { saw, bomb, walker };
export const KINDS = Object.keys(MODELS);
const cache = {};
const e1 = new T.Euler(),
  v1 = new T.Vector3(),
  v2 = new T.Vector3(),
  v3 = new T.Vector3(),
  inv = new T.Matrix4();
// Limbs that reach from what they carry to a point on the body, wherever both are.
const REACH = {
  saw: [['armL', 'left', 'body', [-0.7, 2.3, 0]], ['armR', 'right', 'body', [0.7, 2.3, 0]], ['legL', 'footL', 'body', [-0.38, 1.4, 0]], ['legR', 'footR', 'body', [0.38, 1.4, 0]]],
  bomb: [['legL', 'footL', 'body', [-0.9, 1.8, 0]], ['legR', 'footR', 'body', [0.9, 1.8, 0]]],
  walker: [],
};
export function makeBully(kind, chips, mist, worn, gloss) {
  if (!cache[kind]) {
    const { t, ...m } = MODELS[kind]();
    cache[kind] = { ...m, geometry: t.geometry() };
  }
  const made = cache[kind],
    { rest, id } = made,
    material = metal(chips, mist, worn, gloss),
    root = new T.Group(),
    bones = id.map((n) => {
      const b = new T.Bone();
      b.position.set(...rest[n]);
      root.add(b);
      return b;
    }),
    J = Object.fromEntries(id.map((n, i) => [n, bones[i]])),
    skin = new T.SkinnedMesh(made.geometry, material);
  root.add(skin);
  root.updateMatrixWorld(true);
  skin.bind(new T.Skeleton(bones));
  skin.castShadow = skin.receiveShadow = true;
  skin.frustumCulled = false;
  skin.name = kind;
  const S = { sway: new Spring(9, 0.16), nod: new Spring(11, 0.15), roll: new Spring(10, 0.15), bob: new Spring(15, 0.2), tipX: new Spring(9, 0.18), tipZ: new Spring(9, 0.18), wire: new Spring(13, 0.1), wireZ: new Spring(12, 0.1) };
  const me = { t: Math.random() * 9, walk: 0, step: 0, spin: 0, wind: 0, dizzy: 0, hit: 0, next: 0, vlast: 0 },
    dents = material.userData.dents;
  (made.dents ?? []).forEach((d) => dents[me.next++].set(...d));
  const kept = me.next;
  const set = (n, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const r = rest[n];
    J[n].position.set(r[0] + x, r[1] + y, r[2] + z);
    J[n].rotation.set(rx, ry, rz);
  };
  // Hang a joint on another one.
  const follow = (n, on, rx = 0, ry = 0, rz = 0) => {
    const b = J[n],
      p = J[on],
      r = rest[n],
      s = rest[on];
    b.position.set(r[0] - s[0], r[1] - s[1], r[2] - s[2]).applyQuaternion(p.quaternion).add(p.position);
    b.quaternion.setFromEuler(e1.set(rx, ry, rz)).premultiply(p.quaternion);
  };
  const reach = REACH[kind].map(([n, on, body, p]) => ({ n, on, body, p, d: v1.set(...p).sub(v2.set(...rest[n])).normalize().clone() }));
  // Last step of every pose: arms and legs find their way between what has moved.
  function link() {
    for (const { n, on, body, p, d } of reach) {
      const b = J[n],
        s = rest[on],
        o = rest[body];
      b.position.set(rest[n][0] - s[0], rest[n][1] - s[1], rest[n][2] - s[2]);
      // A blade spins; its arm must not swing round with it.
      if (on === 'left' || on === 'right') b.position.applyQuaternion(J[body].quaternion);
      else b.position.applyQuaternion(J[on].quaternion);
      b.position.add(J[on].position);
      v1.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]).applyQuaternion(J[body].quaternion).add(J[body].position).sub(b.position).normalize();
      b.quaternion.setFromUnitVectors(d, v1);
    }
    if (kind === 'walker')
      legs.forEach((l, i) => {
        const C = J['foot' + i].position;
        l.hip.copy(l.h).sub(v1.set(...rest.hips)).applyQuaternion(J.hips.quaternion).add(J.hips.position);
        // Two bones: where must the knee be?
        const D = v1.subVectors(C, l.hip),
          dist = min(D.length(), l.upper + l.lower - 0.01),
          k = (l.upper ** 2 - l.lower ** 2 + dist * dist) / (2 * dist),
          h = Math.sqrt(max(0, l.upper ** 2 - k * k));
        D.normalize();
        const pole = v2.copy(l.pole).addScaledVector(D, -l.pole.dot(D)).normalize();
        l.knee.copy(l.hip).addScaledVector(D, k).addScaledVector(pole, h);
        J['thigh' + i].position.copy(l.hip);
        J['thigh' + i].quaternion.setFromUnitVectors(l.d1, v3.subVectors(l.knee, l.hip).normalize());
        J['shin' + i].position.copy(l.knee);
        J['shin' + i].quaternion.setFromUnitVectors(l.d2, v3.subVectors(C, l.knee).normalize());
      });
  }
  // A builder may bring legs of its own; then the knees point exactly where it put them.
  const legs = (made.legs ?? LEGS).map((l) => {
    const [h, k, a] = [l.hip, l.knee, l.ankle].map((p) => new T.Vector3(...p));
    return { h, k, a, upper: h.distanceTo(k), lower: k.distanceTo(a), d1: k.clone().sub(h).normalize(), d2: a.clone().sub(k).normalize(), pole: made.legs ? k.clone().sub(h) : new T.Vector3(k.x - h.x, 0.2, (k.z - h.z) * 0.8), knee: new T.Vector3(), hip: new T.Vector3() };
  });
  return {
    kind,
    root,
    J,
    rest,
    follow,
    link,
    skin,
    S,
    me,
    lenses: made.lenses, // where lamps go, if the builder says so
    tall: made.tall,
    wide: made.wide,
    chest: made.chest,
    // A fist lands: `spot` and `way` are in the world. Returns where the dent went.
    punch(spot, way, power) {
      root.updateMatrixWorld(true);
      inv.copy(root.matrixWorld).invert();
      const p = v1.copy(spot).applyMatrix4(inv),
        d = v2.copy(way).transformDirection(inv),
        k = 0.6 + power;
      S.tipX.v += 6.5 * d.z * k;
      S.tipZ.v -= 6.5 * d.x * k;
      S.nod.v -= 9 * d.z * k;
      S.roll.v += 9 * d.x * k;
      S.bob.v -= 5 * k;
      S.wire.v += 14 * k;
      me.hit = 1;
      me.dizzy = 1.2 + power;
      // The dent goes on the nearest plate that faces the fist.
      const P = made.geometry.attributes.position,
        N = made.geometry.attributes.normal,
        K = made.geometry.attributes.kind;
      let best = 1e9;
      const hitAt = new T.Vector3().copy(p);
      for (let i = 0; i < P.count; i++) {
        if (K.getY(i) > 0.5 || N.getX(i) * d.x + N.getY(i) * d.y + N.getZ(i) * d.z > -0.35) continue;
        v3.fromBufferAttribute(P, i);
        const e = v3.distanceToSquared(p);
        if (e < best) {
          best = e;
          hitAt.copy(v3);
        }
      }
      dents[me.next].set(hitAt.x * 0.8, hitAt.y + (made.chest - hitAt.y) * 0.15, hitAt.z, 0.34 + 0.3 * power);
      me.next = me.next + 1 < 8 ? me.next + 1 : kept;
      return hitAt.applyMatrix4(root.matrixWorld);
    },
    update(dt, speed, calm) {
      me.t += dt;
      const t = me.t,
        q = calm ? 0.3 : 1,
        going = min(1, speed / 1.2);
      me.walk += (going - me.walk) * min(1, dt * 6);
      me.dizzy = max(0, me.dizzy - dt);
      me.hit = max(0, me.hit - dt * 7);
      material.userData.hit.value = me.hit * q;
      const W = me.walk,
        rate = kind === 'walker' ? 3.6 : kind === 'bomb' ? 6.4 : 5.2,
        slack = me.dizzy > 0 ? 1 : 0;
      if (W > 0.02) me.step += dt * rate * (0.25 + 0.75 * W);
      const g = me.step;
      S.sway.to = 0.1 * W * sin(g);
      S.bob.to = 0.02 * sin(t * 2.1) * q + W * 0.09 * abs(cos(g)) - 0.12 * slack * q;
      S.nod.to = 0.03 * sin(t * 1.4) * q + 0.22 * slack - 0.2 * (speed - me.vlast);
      S.roll.to = -S.sway.v * 0.05 + 0.18 * slack * sin(t * 5) * q;
      S.tipX.to = 0.07 * W;
      S.wire.to = -S.nod.v * 0.03 - S.tipX.v * 0.05;
      S.wireZ.to = -S.sway.v * 0.12 - S.roll.v * 0.03;
      me.vlast += (speed - me.vlast) * min(1, dt * 8);
      for (let left = min(dt, 0.1); left > 1e-6; left -= 1 / 120) for (const k in S) S[k].step(min(left, 1 / 120));
      for (const k of ['tipX', 'tipZ', 'nod', 'roll', 'wire', 'wireZ']) S[k].x = max(-0.75, min(0.75, S[k].x));
      const tipX = S.tipX.x,
        tipZ = S.tipZ.x + S.sway.x,
        // Keys turn in clicks: a slow tick with a snap.
        beat = t * 1.6;
      me.wind = calm ? t * 0.4 : ((Math.floor(beat) + 1 - exp(-6 * (beat % 1))) * PI) / 6 + S.wire.x * 0.4;
      const foot = (n, d, high, long) => {
        const p = g + (d > 0 ? 0 : PI),
          up = max(0, sin(p)) * W;
        set(n, 0, up * high, -cos(p) * long * W, up * 0.5 * -cos(p));
      };
      if (kind === 'saw') {
        me.spin += dt * (calm ? 2 : slack ? 5 : 17);
        set('body', S.sway.x * 1.2, S.bob.x, 0, tipX, 0, tipZ);
        follow('head', 'body', S.nod.x, 0.12 * sin(t * 0.7) * q, S.roll.x);
        follow('crest', 'head', S.wire.x * 0.5, 0, S.wireZ.x * 0.5);
        follow('left', 'body', me.spin);
        follow('right', 'body', me.spin + 0.2);
        follow('key', 'body', 0, 0, me.wind);
        foot('footL', -1, 0.42, 0.5);
        foot('footR', 1, 0.42, 0.5);
      } else if (kind === 'bomb') {
        set('body', S.sway.x * 2, S.bob.x * 1.3, 0, tipX + S.nod.x * 0.5, 0, tipZ * 1.3 + S.roll.x * 0.5);
        follow('fuse', 'body', S.wire.x * 0.5, 0, S.wireZ.x * 0.6);
        follow('star', 'fuse', S.wire.x * 0.5, 0, S.wireZ.x + 0.12 * sin(t * 3) * q);
        follow('key', 'body', 0, 0, me.wind + PI / 2);
        foot('footL', -1, 0.62, 0.85);
        foot('footR', 1, 0.62, 0.85);
      } else {
        set('hips', S.sway.x * 1.4, S.bob.x * 1.5 - 0.04, 0, tipX * 0.6, 0, tipZ * 0.6);
        follow('head', 'hips', S.nod.x * 0.8, 0.16 * sin(t * 0.55) * q, S.roll.x * 0.8);
        follow('key', 'head', 0, 0, me.wind);
        legs.forEach((l, i) => {
          const p = g + (i === 0 || i === 3 ? 0 : PI),
            up = max(0, sin(p)) * W;
          J['foot' + i].position.set(l.a.x, l.a.y + up * 0.6, l.a.z - cos(p) * 0.55 * W);
          J['foot' + i].rotation.set(up * -0.3 * cos(p), 0, 0);
        });
      }
      link();
    },
  };
}
