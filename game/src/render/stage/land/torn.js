// The hill next door, with a house on it and a cut line round it. It sits there
// for a minute, then hangs over the rest of the day. What it leaves behind is a
// wound: the core of the column, open to the sky.
import * as T from 'three';
import { gold, ink, valley } from '../../../core/valley.js';
import { cutChunk } from './chunk.js';
import { Sheet, disc, grown, paint } from './shape.js';

const { cos, sin, PI } = Math;
const oval = (rx, rz) => disc(1, 24).map(([x, z]) => [x * rx, z * rz]);

// Where Hums live: a striped dome with a round door and a bobble on top.
function dome(sheet, x, y, z, r, a, b, turn = 0) {
  const N = 14;
  const M = 6;
  const at = (i, j) => {
    const up = i * PI / 2 / M;
    const round = j * 2 * PI / N;
    const n = [cos(up) * sin(round), sin(up), cos(up) * cos(round)];
    return [[x + n[0] * r, y + n[1] * r * 1.1, z + n[2] * r], n];
  };
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) {
    const q = [at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), at(i, j)];
    sheet.quad(...q.map((p) => p[0]), paint(i % 2 ? b : a), undefined, q.map((p) => p[1]));
  }
  const bob = new T.IcosahedronGeometry(r * 0.17, 1).attributes.position;
  for (let i = 0; i < bob.count; i += 3) sheet.tri(...[0, 1, 2].map((k) => [x + bob.getX(i + k), y + r * 1.2 + bob.getY(i + k), z + bob.getZ(i + k)]), paint(valley.apricot));
  const c = cos(turn);
  const s = sin(turn);
  for (const [w, d, k] of [[0.5, 1.0, valley.cream], [0.37, 1.03, valley.core]]) {
    const on = (u, v) => [x + (u * c + s * d) * r, y + v * r, z + (c * d - u * s) * r];
    const arch = Array.from({ length: 11 }, (_, i) => on(cos(i * PI / 10) * w, 0.3 + sin(i * PI / 10) * w));
    const pts = [on(-w, 0), on(w, 0), ...arch];
    for (let i = 1; i < pts.length - 1; i++) sheet.tri(pts[0], pts[i], pts[i + 1], paint(k));
  }
}

// Yellow and black, the way they mark whatever goes next.
function cutLine(sheet, poly, y) {
  const inner = grown(poly, -0.3);
  poly.forEach((a, i) => {
    const j = (i + 1) % poly.length;
    const mid = (p, q, t) => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t];
    for (const [u, w, k] of [[0, 0.5, gold], [0.5, 1, ink]]) {
      sheet.quad(mid(a, poly[j], u), mid(a, poly[j], w), mid(inner[i], inner[j], w), mid(inner[i], inner[j], u), paint(k));
    }
  });
}

export function makeTornHill(data, paper) {
  const { rx, rz, top, house } = data;
  const body = new Sheet();
  const lace = new Sheet();
  const poly = oval(rx, rz);
  cutChunk({ body, lace }, { skin: 'lawn', poly, round: true, x: 0, z: 0, top, depth: top + 4 });
  cutLine(body, grown(poly, -1.15), top + 0.012);
  const x = house.x - data.x;
  const y = house.y - data.y;
  const z = house.z - data.z;
  dome(body, x, y, z, 1.75, valley.cream, valley.apricot, -0.25);
  dome(body, x + 2.5, y, z + 0.5, 1.05, valley.butter, valley.cream, -0.1);
  const root = new T.Group();
  root.add(body.mesh(paper), lace.mesh(paper));
  root.name = 'hill';
  return {
    root,
    update(thing, t) {
      const up = Math.min(1, Math.max(0, (thing.y - data.y) / 6));
      root.position.set(thing.x, thing.y, thing.z);
      root.rotation.set(0.03 * up * sin(t * 0.7), 0, 0.05 * up * sin(t * 0.9 + 1));
    },
  };
}

// What is left of the column. A solid like any other, in a skin of its own.
export const wound = ({ x, y, z, rx, rz }) => ({ skin: 'wound', held: 'root', poly: oval(rx * 0.92, rz * 0.92), round: true, x, z, top: y - 5.2, depth: 3 });
