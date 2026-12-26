// Building toys by the pixels of the picture: every corner is a pixel and a distance into the picture.
// `kit.frame(m)` says where the part at hand stands in the picture; what is built then lands in its resting place.
import * as T from 'three';
import { SHOT, ray } from './place.js';
import { Solid } from './solid.js';

const { sin, cos, PI, hypot } = Math;
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const paint = (hex, metal = 0, rough = 0.3, glow = 0) => ({ color: new T.Color(hex), metal, rough, glow });
export const TOY = {
  red: paint('#c21410'), blue: paint('#335ab2'), pale: paint('#4a6ec2'), yellow: paint('#f4b200', 0, 0.3, 0.10), black: paint('#1a171b', 0, 0.32), dark: paint('#130f13', 0, 0.5),
  steel: paint('#d8d2d0', 1, 0.2), amber: paint('#ff8a08', 0, 0.28, 0.3), rubber: paint('#231d1e', 0, 0.55),
};
const { dark, steel } = TOY,
  LINE = paint('#ffc21a', 0, 0.4, 0.25); // the lacquer shines at the edge of a cut
export const B = { bevel: 0.03, wear: 1 };
const HIGH = SHOT.eye;
// A crop of the picture, enlarged `k` times, starting at (x0, y0): its coordinates to pixels.
export const zoom = (x0, y0, k) => (list) => list.map(([x, y, ...d]) => [x0 + x / k, y0 + y / k, ...d]);

export function makeKit() {
  const t = new Solid(),
    toToy = new T.Matrix4(),
    eye = V(0, HIGH, 0);
  let size = 1;
  const frame = (m) => {
    toToy.copy(m).invert();
    eye.set(0, HIGH, 0).applyMatrix4(toToy);
    size = m.getMaxScaleOnAxis();
  };
  const P = (x, y, d) => ray(x, y, d).applyMatrix4(toToy);
  // Paper laid on a face: `on` takes a pixel to it, `flat` a list of pixels to its own x and y.
  const paper = (at, n) => {
    const back = at.clone().invert(),
      o = V().setFromMatrixPosition(at),
      on = (px, py, up = 0) => {
        const d = P(px, py, 25).sub(eye);
        return d.multiplyScalar((V().subVectors(o, eye).dot(n) + up) / d.dot(n)).add(eye);
      };
    return { at, n, on, flat: (list, up = 0) => list.map(([x, y]) => { const p = on(x, y, up).applyMatrix4(back); return [p.x, p.y]; }) };
  };
  // A flat face given by three pixels with their distances.
  function plane(a, b, c) {
    const o = P(...a),
      x = P(...b).sub(o).normalize(),
      n = V().crossVectors(x, P(...c).sub(o)).normalize();
    if (n.dot(V().subVectors(eye, o)) < 0) n.negate();
    return paper(new T.Matrix4().makeBasis(x, V().crossVectors(n, x), n).setPosition(o), n);
  }
  // A face through one pixel that looks along a direction of the world.
  function looking(at, look, up = [0, 1, 0]) {
    const n = V(...look).normalize().transformDirection(toToy),
      x = V(...up).transformDirection(toToy).cross(n).normalize();
    return paper(new T.Matrix4().makeBasis(x, V().crossVectors(n, x), n).setPosition(P(...at)), n);
  }
  // Stands on a pixel, its y along an axis of the world. Lengths are then those of the toy.
  const facing = (at, axis) => new T.Matrix4().compose(P(...at), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...axis).normalize().transformDirection(toToy)), V(1, 1, 1));
  // Out of a face, its y along the way the face looks.
  const upon = (F, x, y, h = 0) => new T.Matrix4().compose(F.on(x, y, h), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), F.n), V(1, 1, 1));
  // A big domed screw with a cross.
  function bolt(m, r, o = {}) {
    r *= 0.88 / size;
    t.turned([[r * 1.14, -0.05], [r * 1.14, r * 0.1, 1], [r, r * 0.24], [r * 0.72, r * 0.44], [r * 0.35, r * 0.56], [0, r * 0.6]], 14, { paint: steel, wear: 0, at: m, ...o });
    for (const a of [0.4, 0.4 + PI / 2]) {
      const c = cos(a) * r * 0.5, s = sin(a) * r * 0.5, w = 0.26, y = r * 0.6,
        v = [[c - s * w, s + c * w], [c + s * w, s - c * w], [-c + s * w, -s - c * w], [-c - s * w, -s + c * w]].map(([q, k]) => t.put(V(q, y, k), V(0, 1, 0), { paint: dark, at: m }, 0));
      t.tri(v[0], v[1], v[2]);
      t.tri(v[0], v[2], v[3]);
    }
  }
  const pts = (list) => list.map((q) => P(...q));
  const block = (list, o) => t.block(list.map((q) => (q.isVector3 ? q : P(...q))), { ...B, ...o });
  // A solid from its front corners alone: the rest lies straight behind them, seen from the eye, and shows nowhere.
  const behind = (list, deep, k = 0.93) => {
    const n = list.length, cx = list.reduce((q, p) => q + p[0], 0) / n, cy = list.reduce((q, p) => q + p[1], 0) / n;
    return [...list, ...list.map(([x, y, d]) => [cx + (x - cx) * k, cy + (y - cy) * k, d + deep])];
  };
  // Flat paint on a face.
  const draw = (F, list, o, h = 0.004) => t.decal(F.flat(list), h, { ...o, at: F.at }, LINE);
  // A six-sided lamp: [its front, its widest ring, its back] as pixels, all from the left corner over the top. `d`: how far each ring is.
  function lamp(rings, d, look, blue, r) {
    const F = looking([...rings[0][0], d[0]], look),
      front = rings[0].map(([x, y]) => F.on(x, y)),
      line = F.flat(rings[0]),
      cx = line.reduce((s, q) => s + q[0], 0) / 6, cy = line.reduce((s, q) => s + q[1], 0) / 6,
      body = [...front, ...rings[1].map(([x, y]) => P(x, y, d[1])), ...rings[2].map(([x, y]) => P(x, y, d[2]))];
    block(body, { paint: TOY.red, open: (n) => n.dot(F.n) > 0.93, flat: 0.985, bevel: 0.022 });
    const R = r * Math.min(...line.map(([x, y], i) => { const [u, v] = line[(i + 1) % 6], l = hypot(u - x, v - y); return Math.abs((cx - x) * (v - y) - (cy - y) * (u - x)) / l; })), N = 26,
      ring = (k) => Array.from({ length: N }, (_, i) => [cx + cos((i / N) * 2 * PI) * R * k, cy + sin((i / N) * 2 * PI) * R * k]);
    t.plate(line, -0.05, 0.004, { paint: TOY.red, at: F.at, bevel: 0.012, band: 0.012 }, [ring(1.03)]);
    // An amber bowl, and the glass at its bottom.
    const m = F.at.clone().multiply(new T.Matrix4().makeTranslation(cx, cy, 0)).multiply(new T.Matrix4().makeRotationX(PI / 2));
    t.turned([[R * 0.8, -0.16], [R * 0.86, -0.12], [R * 0.93, -0.03], [R * 0.97, 0.015], [R * 1.02, 0.028], [R * 1.07, 0.012], [R * 1.08, -0.02]].reverse(), 28, { paint: TOY.amber, wear: 0, at: m });
    if (blue) block([...blue[0], ...blue[1]], { paint: TOY.blue });
    return { m: F.at.clone().multiply(new T.Matrix4().makeTranslation(cx, cy, -0.12)), r: R * 0.86 };
  }
  return { t, P, frame, plane, looking, facing, upon, bolt, behind, pts, block, draw, lamp, get size() { return size; }, get eye() { return eye; }, get toToy() { return toToy; } };
}
