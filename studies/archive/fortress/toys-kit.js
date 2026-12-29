// Building toys by the pixels of the picture (after studies/archive/lab/pixels.js): a corner is a pixel and a distance into
// the picture. `frame(m)` says where the part at hand stands; what is built then lands in the space of the toy.
import * as T from 'three';
import { Solid } from './toys-solid.js';
import { SHOT, ray } from './place.js';

const { sin, cos, PI } = Math;
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const paint = (hex, metal = 0, rough = 0.36, glow = 0) => ({ color: new T.Color(hex), metal, rough, glow });
export const C = {
  red: paint('#b0282c'),
  blue: paint('#1f469c'),
  navy: paint('#14234e', 0, 0.42),
  yellow: paint('#ffbe08'),
  black: paint('#130d0c', 0, 0.42),
  dark: paint('#0d0808', 0, 0.7),
  back: paint('#122c74', 0, 0.42),
  ember: paint('#cc3214', 0, 0.36, 0.08), // red paint in the light of its own lamp
  gold: paint('#e8a400'), // yellow in the full light of the key
  bowl: paint('#b04a06', 0, 0.4, 0.2),
  gear: paint('#94601f', 1, 0.4),
  sky: paint('#3c5cb0'), // blue paint high up, in the light of the evening
  brass: paint('#b9802c', 1, 0.34),
  steel: paint('#e8dccf', 0.95, 0.3),
  deep: paint('#1e1312', 0, 0.7),
  pale: paint('#d8a890', 0, 0.5),
  brown: paint('#2a1009', 0, 0.7, 0.05), // the hollow head
  glow: paint('#ffbe00', 0, 0.5, 1.5),
  hot: paint('#ffc800', 0, 0.5, 2.2),
  amber: paint('#ff8a14', 0, 0.35, 0.45),
};
export const zoom = (x0, y0, k) => (list) => list.map(([x, y, ...more]) => [x0 + x / k, y0 + y / k, ...more]);

// Turned parts with real corners: each corner becomes two points close together.
export const crisp = (line, w = 0.012) =>
  line.flatMap((p, i) => {
    const near = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(0.3, w / (l || 1)); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] ?? 0]; };
    return i && i < line.length - 1 ? [near(line[i - 1]), near(line[i + 1])] : [p];
  });

export function makeKit(home) {
  const t = new Solid(),
    toToy = new T.Matrix4(),
    eye = V(0, 0, 0);
  let size = 1;
  const frame = (m) => {
    toToy.copy(m).invert();
    eye.set(0, SHOT.eye, 0).applyMatrix4(toToy);
    size = m.getMaxScaleOnAxis();
  };
  frame(home);
  const P = (x, y, d) => ray(x, y, d).applyMatrix4(toToy);
  // A flat face with its own directions. Takes pixels to points on it.
  function face(o, n, x) {
    const y = V(0, 0, 0).crossVectors(n, x),
      at = new T.Matrix4().makeBasis(x, y, n).setPosition(o),
      back = at.clone().invert(),
      on = (px, py, up = 0) => {
        const d = P(px, py, 25).sub(eye);
        return d.multiplyScalar(V(0, 0, 0).subVectors(o, eye).addScaledVector(n, up).dot(n) / d.dot(n)).add(eye);
      },
      flat = (list, up = 0) => list.map(([px, py]) => { const p = on(px, py, up).applyMatrix4(back); return [p.x, p.y]; });
    return { at, n, on, flat };
  }
  // Through a pixel, looking along a direction of the world.
  const looking = (at, dir) => {
    const n = V(...dir).normalize().transformDirection(toToy);
    return face(P(...at), n, V(0, 1, 0).cross(n).normalize());
  };
  // Through three points of the toy, looking at the eye.
  const through = (a, b, c) => {
    const x = b.clone().sub(a).normalize(),
      n = x.clone().cross(c.clone().sub(a)).normalize();
    if (n.dot(eye.clone().sub(a)) < 0) n.negate();
    return face(a, n, x);
  };
  const block = (list, o) => t.block(list, { bevel: 0.028, flat: 0.985, ...o });
  const pts = (list) => list.map((q) => P(...q));
  // A front of pixels on a face, pushed back: straight, or by the way from one pixel to another. Gives the side faces too.
  function slab(F, line, back, o) {
    const front = line.map(([x, y]) => F.on(x, y)),
      s = typeof back === 'number' ? F.n.clone().multiplyScalar(-back) : P(...back[1]).sub(back[0].length > 2 ? P(...back[0]) : F.on(...back[0]));
    block([...front, ...front.map((p) => p.clone().add(s))], o);
    return { F, side: (i) => through(front[i], front[(i + 1) % front.length], front[i].clone().add(s)) };
  }
  const behind = (front, deep, k = 0.95) => {
    const cx = front.reduce((q, p) => q + p[0], 0) / front.length,
      cy = front.reduce((q, p) => q + p[1], 0) / front.length;
    return pts([...front, ...front.map(([x, y, d]) => [cx + (x - cx) * k, cy + (y - cy) * k, d + deep])]);
  };
  const draw = (F, list, p, up = 0.005, rim) => t.decal(F.flat(list), up, { paint: p, at: F.at, wear: 0 }, rim);
  // Holes: a pale rim, the dark, and a little of the far wall.
  const holes = (F, list, up = 0.005) => {
    for (const [x, y, rx, ry = rx] of list) {
      const n = rx > 3 ? 14 : 9,
        ring = (k, dx = 0, dy = 0) => Array.from({ length: n }, (_, i) => [x + dx * rx + cos((i / n) * 2 * PI) * rx * k, y + dy * ry + sin((i / n) * 2 * PI) * ry * k]);
      if (rx > 1.4) draw(F, ring(1 + 0.45 / rx, 0, 0.12), C.pale, up - 0.002);
      draw(F, ring(1), C.dark, up + 0.002);
      if (rx > 3.4) draw(F, ring(0.6, 0.15, 0.22), C.deep, up + 0.006);
    }
  };
  // A stripe along pixels: seams.
  const seam = (F, list, w = 0.55, up = 0.008) => {
    const a = [], b = [];
    list.forEach(([x, y], i) => {
      const p = list[Math.max(0, i - 1)], q = list[Math.min(list.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      a.push([x - ((q[1] - p[1]) / l) * w, y + ((q[0] - p[0]) / l) * w]);
      b.unshift([x + ((q[1] - p[1]) / l) * w, y - ((q[0] - p[0]) / l) * w]);
    });
    draw(F, [...a, ...b], C.dark, up);
  };
  // y of the matrix looks out of the face.
  const out = (F, x, y, up = 0) => F.at.clone().setPosition(F.on(x, y, up)).multiply(new T.Matrix4().makeRotationX(PI / 2));
  const wide = (F, x, y, r) => F.on(x + r, y).distanceTo(F.on(x, y));
  function bolt(F, x, y, px, p = C.steel, up = 0) {
    const r = wide(F, x, y, px),
      m = out(F, x, y, up);
    t.turned([[r * 1.12, -0.04], [r * 1.12, r * 0.18, 0.5], [r * 0.98, r * 0.32], [r * 0.78, r * 0.36], [r * 0.7, r * 0.52], [r * 0.4, r * 0.7], [0, r * 0.76]], 14, { paint: p, wear: 0, at: m });
    if (p === C.steel)
      for (const a of [0.5, 0.5 + PI / 2]) {
        const c = cos(a) * r * 0.36, s = sin(a) * r * 0.36, w = 0.24, h = r * 0.77,
          v = [[c - s * w, s + c * w], [c + s * w, s - c * w], [-c + s * w, -s - c * w], [-c - s * w, -s + c * w]].map(([q, k]) => t.put(V(q, h, k), V(0, 1, 0), { paint: C.dark, at: m }, 0));
        t.tri(v[0], v[1], v[2]);
        t.tri(v[0], v[2], v[3]);
      }
  }
  // A round disc of brass with a raised middle, on a pixel, looking along a direction of the world.
  function disc(at, dir, px, thick, p = C.brass, mid = 0.6) {
    const F = looking(at, dir), r = P(at[0], at[1] + px, at[2]).distanceTo(P(...at)), m = out(F, at[0], at[1]), h = thick / size, b = Math.min(0.04, h * 0.25);
    t.turned(crisp([[0, -h], [r - b, -h], [r, -h + b, 1], [r, -b, 1], [r - b, 0, 1], [r * mid + 0.01, 0], [r * mid, 0.05], [r * mid - 0.03, 0.08, 0.6], [0, 0.09]]), 24, { paint: p, at: m });
    return { F, r, m };
  }
  function gear(at, dir, tip, root, thick, n, from = 0) {
    const F = looking(at, dir), k = P(at[0], at[1] + 1, at[2]).distanceTo(P(...at)), line = [], h = thick / size;
    for (let i = 0; i < n; i++)
      for (const [a, r] of [[-0.29, root], [-0.2, tip], [0.2, tip], [0.29, root]]) {
        const q = ((i + a) / n) * 2 * PI + from;
        line.push([cos(q) * r * k, sin(q) * r * k]);
      }
    t.plate(line, -h, 0, { paint: C.gear, at: F.at, bevel: 0.022, band: 0.04 });
    const m = out(F, at[0], at[1]);
    t.turned(crisp([[root * 0.97 * k, 0], [root * 0.95 * k, 0.03, 0.8], [root * 0.66 * k, 0.03, 0.8], [root * 0.63 * k, 0.005]]), 32, { paint: C.gear, at: m });
    t.turned([[root * 0.62 * k, 0.006], [0, 0.006]], 24, { paint: C.dark, at: m });
    t.turned([[root * 0.36 * k, 0], [root * 0.36 * k, 0.3]], 16, { paint: C.black, at: m });
    return F;
  }
  return { t, P, frame, looking, through, block, pts, slab, behind, draw, holes, seam, bolt, out, wide, disc, gear, face, get size() { return size; }, get toToy() { return toToy; } };
}
