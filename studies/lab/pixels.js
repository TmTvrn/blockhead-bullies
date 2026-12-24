// Building toys by the pixels of the picture: every corner is a pixel and a distance into the picture.
// `kit.frame(m)` says where the part at hand stands in the picture; what is built then lands in its resting place.
import * as T from 'three';
import { Solid } from './solid.js';
import { ray } from './place.js';

const { sin, cos, PI } = Math;
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const paint = (hex, metal = 0, rough = 0.3, glow = 0) => ({ color: new T.Color(hex), metal, rough, glow });
export const TOY = {
  red: paint('#c80d14'), blue: paint('#16288c'), yellow: paint('#ffbe00'), black: paint('#17141b', 0, 0.3), dark: paint('#120e14', 0, 0.45),
  steel: paint('#d8d2d4', 1, 0.2), amber: paint('#ff9a12', 0, 0.3, 0.35), paper: paint('#d9ccca', 0, 0.6),
};
const { dark, steel } = TOY;
export const B = { bevel: 0.03, wear: 1 };


export function makeKit() {
  const t = new Solid(), toToy = new T.Matrix4(), eye = V(0, 3.4, 0);
  let size = 1;
  const frame = (m) => {
    toToy.copy(m).invert();
    eye.set(0, 3.4, 0).applyMatrix4(toToy);
    size = m.getMaxScaleOnAxis();
  };
  const P = (x, y, d) => ray(x, y, d).applyMatrix4(toToy);
  // A flat face given by three pixels with their distances: takes pixels to points on it, and back again.
  function plane(a, b, c) {
    const o = P(...a), x = P(...b).sub(o).normalize(), n = V().crossVectors(x, P(...c).sub(o)).normalize();
    if (n.dot(V().subVectors(eye, o)) < 0) n.negate();
    const y = V().crossVectors(n, x), at = new T.Matrix4().makeBasis(x, y, n).setPosition(o), back = at.clone().invert();
    const on = (px, py) => {
      const d = P(px, py, 25).sub(eye), t = V().subVectors(o, eye).dot(n) / d.dot(n);
      return d.multiplyScalar(t).add(eye);
    };
    return { at, n, on, flat: (list) => list.map(([px, py]) => { const p = on(px, py).applyMatrix4(back); return [p.x, p.y]; }) };
  }
  // A disc with rounded edges: middle, axis (in the world), radius and thickness in units of the world.
  function disc(at, axis, r, thick, o, seg = 24, inner = 0.8) {
    const m = new T.Matrix4().compose(ray(...at), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...axis).normalize()), V(1, 1, 1)).premultiply(toToy),
      b = Math.min(0.06, thick * 0.25);
    t.turned([[r - b, -thick / 2], [r, -thick / 2 + b, 1], [r, thick / 2 - b, 1], [r - b, thick / 2, 1], [r * inner, thick / 2], [0, thick / 2]], seg, { ...o, at: m });
    return m;
  }
  // A big domed screw with a cross, on a point, looking along an axis of the world.
  function bolt(m, r, o = {}) {
    t.turned([[r * 1.12, -0.05], [r * 1.12, r * 0.12], [r, r * 0.3], [r * 0.7, r * 0.5], [r * 0.3, r * 0.6], [0, r * 0.62]], 16, { paint: steel, wear: 0, at: m, ...o });
    for (const a of [0.4, 0.4 + PI / 2]) {
      const c = cos(a) * r * 0.6, s = sin(a) * r * 0.6, w = 0.24, y = r * 0.63;
      const v = [[c - s * w, s + c * w], [c + s * w, s - c * w], [-c + s * w, -s - c * w], [-c - s * w, -s + c * w]].map(([q, k]) => t.put(V(q, y, k), V(0, 1, 0), { paint: dark, at: m }, 0));
      t.tri(v[0], v[1], v[2]);
      t.tri(v[0], v[2], v[3]);
    }
  }
  const facing = (at, axis) => new T.Matrix4().compose(ray(...at), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...axis).normalize()), V(1, 1, 1)).premultiply(toToy);
  // A solid from a front face of pixels, pushed back by a step in the world.
  const push = (front, step) => {
    const s = V(...step), a = front.map((q) => ray(...q));
    return [...a, ...a.map((p) => p.clone().add(s))].map((p) => p.applyMatrix4(toToy));
  };
  // The same, but straight away from the eye, so that nothing of it shows at the sides.
  const behind = (front, deep) => {
    const cx = front.reduce((q, p) => q + p[0], 0) / front.length, cy = front.reduce((q, p) => q + p[1], 0) / front.length;
    return [...front, ...front.map(([x, y, d]) => [cx + (x - cx) * 0.93, cy + (y - cy) * 0.95, d + deep])].map((q) => P(...q));
  };
  const pts = (list) => list.map((q) => P(...q));

  const block = (list, o) => t.block(list, { ...B, ...o });
  // A face that looks along a direction of the world, through one pixel.
  const looking = (at, n) => {
    const o = ray(...at), N = V(...n).normalize(), x = V(0, 1, 0).cross(N).normalize(), y = V().crossVectors(N, x),
      q = [o, o.clone().add(x), o.clone().add(y)].map((p) => p.applyMatrix4(toToy)),
      m = new T.Matrix4().makeBasis(q[1].sub(q[0]).normalize(), q[2].sub(q[0]).normalize(), N.clone().transformDirection(toToy)).setPosition(q[0]), back = m.clone().invert();
    const on = (px, py, up = 0) => {
      const d = P(px, py, 25).sub(eye), k = m.clone().multiply(new T.Matrix4().makeTranslation(0, 0, up)), c = V().setFromMatrixPosition(k), nn = N.clone().transformDirection(toToy);
      return d.clone().multiplyScalar(V().subVectors(c, eye).dot(nn) / d.dot(nn)).add(eye);
    };
    return { at: m, on, flat: (list, up = 0) => list.map(([px, py]) => { const p = on(px, py, up).applyMatrix4(back); return [p.x, p.y]; }) };
  };
  return { t, P, frame, plane, disc, bolt, facing, push, behind, pts, block, looking, get size() { return size; }, get eye() { return eye; }, get toToy() { return toToy; } };
}
