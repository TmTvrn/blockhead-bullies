// Building toys by the pixels of the picture: every corner is a pixel and a distance into the picture.
// `frame(m)` says where the part at hand stands in the picture; what is built then lands in its resting place.
// (After canyon/pixels.js, with the camera and the paints of the valley.)
import * as T from 'three';
import { Solid } from '../canyon/solid.js';
import { SHOT, ray } from './shot.js';

const { sin, cos, PI, hypot, sqrt, max, min, abs } = Math;
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const paint = (hex, metal = 0, rough = 0.32, glow = 0) => ({ color: new T.Color(hex), metal, rough, glow });
export const TOY = {
  red: paint('#c62420'), blue: paint('#304e9a'), yellow: paint('#ecb806'), black: paint('#241d1b', 0, 0.36), dark: paint('#1f1613', 0, 0.55),
  steel: paint('#d8d2d0', 1, 0.2), brass: paint('#c98a28', 1, 0.36), amber: paint('#ff8a08', 0, 0.28, 0.3), sole: paint('#4d3a2c', 0, 0.6),
};

export function makeKit() {
  const t = new Solid(), toToy = new T.Matrix4(), eye = V(0, SHOT.eye, 0);
  const frame = (m) => {
    toToy.copy(m).invert();
    eye.set(0, SHOT.eye, 0).applyMatrix4(toToy);
  };
  const P = (x, y, d) => ray(x, y, d).applyMatrix4(toToy);
  // Paper laid on a face: `on` takes a pixel to it, `flat` a list of pixels to its own x and y.
  const paper = (at, n) => {
    const back = at.clone().invert(), o = V().setFromMatrixPosition(at),
      on = (px, py, up = 0) => { const d = P(px, py, 25).sub(eye); return d.multiplyScalar((V().subVectors(o, eye).dot(n) + up) / d.dot(n)).add(eye); };
    return { at, n, on, flat: (list, up = 0) => list.map(([x, y]) => { const p = on(x, y, up).applyMatrix4(back); return [p.x, p.y]; }) };
  };
  // A flat face given by three pixels with their distances.
  function plane(a, b, c) {
    const o = P(...a), x = P(...b).sub(o).normalize(), n = V().crossVectors(x, P(...c).sub(o)).normalize();
    if (n.dot(V().subVectors(eye, o)) < 0) n.negate();
    return paper(new T.Matrix4().makeBasis(x, V().crossVectors(n, x), n).setPosition(o), n);
  }
  // A face through one pixel that looks along a direction of the world.
  function looking(at, look, up = [0, 1, 0]) {
    const n = V(...look).normalize().transformDirection(toToy), x = V(...up).transformDirection(toToy).cross(n).normalize();
    return paper(new T.Matrix4().makeBasis(x, V().crossVectors(n, x), n).setPosition(P(...at)), n);
  }
  const block = (list, o) => t.block(list.map((q) => (q.isVector3 ? q : P(...q))), { bevel: 0.03, ...o });
  // The same corners in front and, `deep` further in and moved by (dx, dy) pixels, behind.
  const deepen = (list, d, deep, dx = 0, dy = 0) => list.flatMap(([x, y, e = d]) => [[x, y, e], [x + dx, y + dy, e + deep]]);
  const draw = (F, list, o, h = 0.006) => t.decal(F.flat(list), h, { ...o, at: F.at }, null);
  // A cut stone: the front corners of a ring are read off, the back ones are the same, turned around the middle.
  const stone = (cx, cy, d, r, list) => {
    const c = P(cx, cy, d), k = SHOT.f / d, front = list.map(([x, y]) => P(x, y, d - sqrt(max(0, r * r - ((x - cx) / k) ** 2)) * 0.95));
    return [...front, ...front.map((p) => c.clone().multiplyScalar(2).sub(p))];
  };
  return { t, P, frame, plane, looking, block, deepen, draw, stone };
}
export { sin, cos, PI, hypot, max, min, abs };
// The key: a collar, a stem, two round loops cast in one piece. It turns about z.
export function windKey(t, x, y, z, s = 1, stem = 0.5) {
  const m = new T.Matrix4().makeTranslation(x, y, z).scale(V(s, s, s)), o = { paint: TOY.brass, bevel: 0.035, band: 0.03, wear: 0.15 }, line = [], hole = (c) => Array.from({ length: 18 }, (_, i) => [c + cos((i / 18) * 2 * PI) * 0.2, sin((i / 18) * 2 * PI) * 0.2]);
  t.turned([[0.27, -0.05], [0.27, 0.1, 1], [0.22, 0.16], [0.15, 0.17], [0.15, stem]], 16, { ...o, at: m.clone().multiply(new T.Matrix4().makeRotationX(-PI / 2)) });
  for (const d of [1, -1]) for (let i = 0; i <= 14; i++) { const a = -2.35 + (i / 14) * 4.7; line.push([d * (0.46 + 0.42 * cos(a)), d * 0.42 * sin(a)]); }
  t.plate(line, -0.1, 0.1, { ...o, at: m.clone().multiply(new T.Matrix4().makeTranslation(0, 0, -stem - 0.3)).multiply(new T.Matrix4().makeRotationX(PI / 2)) }, [hole(0.48), hole(-0.48)]);
}
