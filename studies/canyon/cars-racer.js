// His race car: body, chrome and black parts, four fat wheels, steering wheel and headlights.
import * as T from 'three';
import { Bag, V, round, stand } from '../lab/machines-shapes.js';
import { AXLE, BACK, LAMP, MOUTH, TIRE, TRACK, bodyGeometry, lips, archLine, onto, rim } from './cars-body.js';
import { bodyPaint, lamps, trimPaint, wheelPaint } from './cars-paint.js';

const { PI, sin, cos } = Math;
const GRIP = 0.51; // radius of the steering wheel
export const NAMES = ['color', 'edge', 'shade', 'sort'];
export const CHROME = { tint: '#bcc2d0', metal: 1, rough: 0.22 },
  BLACK = { tint: '#0d0c0f', metal: 0.05, rough: 0.3 },
  BRONZE = { tint: '#a08874', metal: 1, rough: 0.26 },
  PEARL = { tint: '#d6ced6', metal: 0.14, rough: 0.25 },
  RUBBER = { tint: '#17151a', metal: 0, rough: 0.62 };

// A tire with rounded shoulders and grooves, and a deep dish of chrome. Its axis is x, outside is +x.
export function wheelGeometry({ r = TIRE, w = 0.58, rim: q = 0.61, seg = 25, ribs = 3, nuts = 0 } = {}) {
  const b = new Bag(),
    h = w / 2,
    R = r * q,
    tread = [];
  // Ribs with grooves between them, a little rounder towards the shoulders.
  for (let i = -ribs; i < ribs; i++) {
    const s = 0.6 / ribs,
      y = (i * h * s),
      out = (v) => r - 0.028 * (v / 0.6) ** 2;
    tread.push([out(i * s), y + h * s * 0.15], [out((i + 0.85) * s), y + h * s * 0.82], [out(i * s) - 0.028, y + h * s * 0.88], [out((i + 1) * s) - 0.028, y + h * s * 1.09]);
  }
  const shoulder = r - 0.012 * 9 * 0.35;
  const line = [[0.0001, -h * 0.5, 0], [R * 0.98, -h * 0.55, 0.01], [R + 0.02, -h * 0.95, 0.03], [r - 0.13, -h, 0.05], [shoulder, -h * 0.72, 0.09], ...tread.map(([a, y, e]) => [a, y, e]), [shoulder, h * 0.72, 0.1], [r - 0.13, h, 0.06], [R + 0.022, h * 0.96, 0.025], [R - 0.004, h * 0.8, 0]];
  const at = new T.Matrix4().makeRotationZ(-PI / 2);
  b.lathe([...round(line.slice(0, 6), 0.02, 2).slice(0, -1), ...tread, ...round(line.slice(-5), 0.02, 2).slice(1)].map(([a, y]) => [a, y, 0]), seg, { ...RUBBER, at });
  // Rim: a rolled lip, the barrel, the dish, the hub with its nut.
  const face = h * 0.94,
    deep = h * 0.12,
    dish = [[R - 0.012, h * 0.74, 0], [R + 0.012, face - 0.02, 0.012], [R + 0.006, face + 0.016, 0.014], [R - 0.034, face + 0.012, 0.014], [R - 0.055, face - 0.035, 0.02], [R * 0.86, deep + 0.05, 0.035], [R * 0.72, deep - 0.01, 0.03], [R * 0.36, deep + 0.055, 0.03], [R * 0.29, deep + 0.07, 0.01], [R * 0.27, deep + 0.15, 0.02], [R * 0.17, deep + 0.17, 0.015], [R * 0.155, deep + 0.225, 0.018], [0.0001, deep + 0.24, 0]];
  b.lathe(round(dish, 0.02, 1).map(([a, y]) => [a, y, 0]), seg, { ...CHROME, at, each: ([a]) => ({ shade: a > R * 0.3 && a < R * 0.86 ? 0.35 : 0 }) });
  for (let i = 0; i < nuts; i++) {
    const a = (i / nuts) * 2 * PI;
    b.lathe([[0.03, 0], [0.028, 0.03], [0.0001, 0.036]], 8, { ...BRONZE, at: at.clone().multiply(new T.Matrix4().makeTranslation(cos(a) * R * 0.385, deep + 0.05, sin(a) * R * 0.385)) });
  }
  // What the shadow sees.
  b.coarse.length = 0;
  b.low(new T.CylinderGeometry(r, r, w, 14, 1).applyMatrix4(at));
  return b.build(NAMES);
}
// Shadows are drawn with the coarse triangles at the end of the mesh.
export function thin(mesh) {
  const g = mesh.geometry,
    { full, coarse } = g.userData;
  mesh.castShadow = true;
  mesh.onBeforeShadow = () => g.setDrawRange(full, coarse);
  mesh.onAfterShadow = () => g.setDrawRange(0, full);
  return mesh;
}
// Instanced wheels: each has a place, which side it is on, and may steer.
export function wheels(geometry, material, spots) {
  const mesh = thin(new T.InstancedMesh(geometry, material, spots.length)),
    m = new T.Matrix4(),
    p = new T.Vector3(),
    q = new T.Quaternion(),
    e = new T.Euler(0, 0, 0, 'YXZ'),
    s = V(1, 1, 1);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return {
    mesh,
    set(roll, steer) {
      spots.forEach(({ x, y, z, turns, size = 1, wide = 1, out = Math.sign(x) }, i) => {
        // The outside of a left and of a right wheel both look outward; both roll the same way.
        e.set(roll + i, (turns ? steer : 0) + (out < 0 ? PI : 0), 0);
        if (out < 0) e.x = -e.x;
        q.setFromEuler(e);
        mesh.setMatrixAt(i, m.compose(p.set(x, y, z), q, s.set(size * wide, size, size)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

function trim() {
  const b = new Bag();
  // Grille: a fat black ring, and curved bars in the dark behind it.
  b.tube(lips(56, 0.05).map((p) => p.add(V(0, 0, -0.05))), 0.096, 10, { ...BLACK, rough: 0.24 });
  for (let i = 0; i < 3; i++) {
    const y = MOUTH.y + 0.125 - i * 0.092,
      v = y - MOUTH.y,
      k = v > 0 ? MOUTH.n : MOUTH.m,
      w = MOUTH.x * Math.pow(1 - Math.pow(Math.abs(v) / (v > 0 ? MOUTH.up : MOUTH.down), k), 1 / k) + 0.02,
      line = [];
    for (let k = 0; k <= 12; k++) {
      const x = (k / 6 - 1) * w;
      line.push(onto(V(x, MOUTH.y + 0.3, 3), V(0, 0, -1)).p.setY(y).add(V(0, 0, -0.075)));
    }
    b.tube(line, 0.021, 8, { ...CHROME, tint: '#b9a99c' });
  }
  // The rolled edge of the cockpit.
  const edge = rim(56).map((p) => p.add(V(0, 0.004, 0)));
  // Black along the doors and the windshield; the hoop behind his back is bare paint.
  b.tube([...edge.slice(36), ...edge.slice(1, 21)], 0.028, 9, { ...BLACK, rough: 0.38 });
  b.tube(edge.slice(20, 37), 0.043, 10, PEARL);
  // The rolled edge of each wheel arch.
  const worn = b.a.edge.length;
  for (const d of [-1, 1]) for (const f of [true, false]) b.tube(archLine(d, f, 22), 0.013, 5, { ...BRONZE, tint: '#7d6558', cap: true });
  b.a.edge.fill(0.8, worn);
  // Headlight rings.
  for (const d of [-1, 1]) {
    const at = stand(V(d * LAMP.x, LAMP.y, LAMP.z), V(d * sin(LAMP.out), 0, cos(LAMP.out))).multiply(new T.Matrix4().makeTranslation(0, -0.03, 0)),
      r = LAMP.r;
    b.lathe(round([[r + 0.035, -0.04], [r + 0.035, 0.02, 0.02], [r + 0.015, 0.04, 0.015], [r + 0.0, 0.05, 0.012], [r - 0.018, 0.045, 0.01], [r - 0.028, 0.01, 0.01], [r - 0.05, 0.0]], 0.02, 2), 28, { ...CHROME, at, tint: '#a08a7e', metal: 0.9, rough: 0.26 });
    b.lathe([[r - 0.03, 0.002], [0.0001, -0.05]], 20, { ...CHROME, at });
  }
  // Screws, each lying on the skin.
  const put = (p, way, r) => {
    const { p: q, n } = onto(p, way);
    q.addScaledVector(n, -0.002);
    b.lathe(round([[r * 1.32, -0.02], [r * 1.3, 0.012, 0.008], [r * 1.05, 0.018]], 0.01, 1), 12, { ...BRONZE, tint: '#6f6058', at: stand(q, n) });
    b.screw(r, stand(q.clone().addScaledVector(n, 0.012), n, p.x * 7 + p.z * 3), 0.28);
  };
  // Where the picture has them.
  for (const [x, z, r] of [[-1.21, 1.9, 0.074], [1.04, 1.94, 0.06], [-0.09, 2.1, 0.058], [0.63, 2.07, 0.05]]) put(V(x, 2.5, z), V(0, -1, 0), r);
  for (const d of [-1, 1]) {
    put(V(d * 1.1, 0.55, 3), V(0, 0, -1), 0.05);
    put(V(d * 2, 1.15, -0.31), V(-d, 0, 0), 0.055);
    // Door handle.
    const { p, n } = onto(V(d * 2, 1.14, -0.12), V(-d, 0, 0));
    b.box(0.05, 0.045, 0.15, 0.02, stand(p.addScaledVector(n, 0.03), V(0, 1, 0)), { ...CHROME });
    // At the back: a round red light in a ring, a tail pipe.
    const a = onto(V(d * 0.98, 0.92, -3), V(0, 0, 1)),
      M = stand(a.p, V(0, 0.05, -1));
    b.lathe(round([[0.135, -0.04], [0.135, 0.03, 0.015], [0.10, 0.035]], 0.02, 2), 22, { ...CHROME, at: M });
    b.lathe([[0.105, 0.03], [0.08, 0.06], [0.0001, 0.075]], 18, { tint: '#ff1410', metal: 0, rough: 0.15, glow: 0.55, at: M });
    const pipe = stand(V(d * 0.52, 0.34, -2.62), V(0, 0.06, -1));
    b.lathe(round([[0.075, -0.35], [0.075, 0.1, 0.01], [0.05, 0.1, 0.01], [0.05, -0.2]], 0.01, 2), 16, { ...CHROME, at: pipe });
    b.lathe([[0.05, -0.08], [0.0001, -0.08]], 12, { ...BLACK, rough: 0.9, at: pipe });
  }
  // Floor pan, springs of the axles, and the seat he sits in.
  b.box(1.69, 0.14, 4.0, 0.05, stand(V(0, 0.31, -0.05)), { ...BLACK, rough: 0.7 });
  for (const z of [AXLE, -AXLE]) b.lathe([[0.07, -1], [0.07, 1]], 10, { ...BRONZE, tint: '#4a4038', at: stand(V(0, TIRE, z), V(1, 0, 0)) });
  b.box(1.02, 0.18, 0.86, 0.08, stand(V(0, 0.66, -0.55), V(0, 1, 0)), { ...BLACK, rough: 0.55 });
  b.box(1.02, 0.86, 0.16, 0.08, stand(V(0, 1.05, -1.12), V(0, 1, 0)).multiply(new T.Matrix4().makeRotationX(-0.2)), { ...BLACK, rough: 0.55 });
  // Column and a small dial.
  b.tube([V(0, 1.18, 1.3), V(0, 1.45, 0.95)], 0.05, 10, { ...BLACK });
  return b.build(NAMES);
}
function steeringWheel() {
  const b = new Bag(),
    R = GRIP,
    ring = [];
  for (let i = 0; i <= 40; i++) ring.push(V(sin((i / 40) * 2 * PI) * R, cos((i / 40) * 2 * PI) * R, 0));
  b.tube(ring, 0.078, 12, { ...BLACK, rough: 0.3 });
  for (const a of [PI / 2, -PI / 2, PI]) b.tube([V(0, 0, 0.05), V(sin(a) * R * 0.5, cos(a) * R * 0.5, 0.045), V(sin(a) * R, cos(a) * R, 0)], (t) => 0.045 - 0.012 * t, 8, { ...BLACK, rough: 0.35 });
  const at = stand(V(0, 0, 0.01), V(0, 0, -1));
  b.lathe(round([[0.12, -0.05], [0.12, 0.03, 0.03], [0.08, 0.05, 0.01]], 0.02, 2), 20, { ...BLACK, at });
  b.lathe([[0.085, 0.045], [0.06, 0.065], [0.0001, 0.072]], 16, { ...CHROME, at });
  return b.build(NAMES);
}

export function makeRacer(mist) {
  const root = new T.Group(),
    bounce = new T.Group(),
    speed = { value: 0.75 },
    paint = trimPaint(mist),
    body = thin(new T.Mesh(bodyGeometry(0.073), bodyPaint(mist))),
    parts = new T.Mesh(trim(), paint),
    column = new T.Group(),
    wheel = new T.Mesh(steeringWheel(), paint),
    set = wheels(
      wheelGeometry(),
      wheelPaint(mist, speed),
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([d, f]) => ({ x: d * TRACK, y: f > 0 ? 0.6 : 0.64, z: f * AXLE, turns: f > 0, size: f > 0 ? 0.9 : 0.92 })),
    ),
    light = lamps([-1, 1].map((d) => new T.Matrix4().makeRotationY(d * LAMP.out).setPosition(d * LAMP.x, LAMP.y, LAMP.z).multiply(new T.Matrix4().makeTranslation(0, 0, -0.005))), LAMP.r - 0.022, 0.62),
    seat = new T.Object3D(),
    grip = [new T.Object3D(), new T.Object3D()];
  body.name = 'racer';
  body.receiveShadow = parts.receiveShadow = wheel.receiveShadow = true;
  column.position.set(0.12, 1.32, 0.85);
  column.rotation.set(0.824, -0.18, 0);
  column.add(wheel);
  grip.forEach((g, i) => {
    const a = (i ? 1 : -1) * 1.25;
    g.position.set(sin(a) * GRIP, cos(a) * GRIP, 0);
    wheel.add(g);
  });
  seat.position.set(0, 0.78, -0.42);
  bounce.add(body, parts, column, light.lens, light.air, seat);
  root.add(bounce, set.mesh);
  return { root, bounce, seat, grip, wheel, wheels: set, blur: speed, lights: light.set };
}
