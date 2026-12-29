// What stands about in Helps: a patch of grass, a wooden crate with steel bands, and the little one who walks barefoot. Only shapes; who does what when is in clips-helps.js and barefoot.js.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { little } from '../../kit/little.js';
const { PI, abs, cos, sin } = Math;
export const TALL = 1.02, // how high the crate is, and how far it is from its middle to a wall
  HALF = 0.86;

function painted(g, color, f = () => 1) {
  const o = g.toNonIndexed(),
    p = o.attributes.position,
    c = new T.Color(color),
    C = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = f(p.getX(i), p.getY(i), p.getZ(i));
    C.set([c.r * k, c.g * k, c.b * k], i * 3);
  }
  o.setAttribute('color', new T.BufferAttribute(C, 3));
  o.deleteAttribute('uv');
  return o;
}
const box = (x, y, z, w, h, d) => new T.BoxGeometry(w, h, d).translate(x, y, z);
// Three boards on each side with a gap between them, a floor, four posts.
function boards() {
  const l = [],
    grain = (x, y, z) => 0.92 + 0.1 * sin(x * 5 + z * 7 + y * 23),
    tints = ['#a8713a', '#b98247', '#9c6530'];
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1]) {
      const y = 0.2 + i * 0.32;
      l.push(painted(box(0, y, s * (HALF - 0.05), 1.62, 0.28, 0.1), tints[(i + (s > 0 ? 1 : 0)) % 3], grain));
      l.push(painted(box(s * (HALF - 0.05), y, 0, 0.1, 0.28, 1.62), tints[(i + (s > 0 ? 2 : 0)) % 3], grain));
    }
  for (const x of [-1, 1])
    for (const z of [-1, 1]) l.push(painted(box(x * 0.72, 0.5, z * 0.72, 0.16, 0.98, 0.16), '#8a5a2b'));
  l.push(painted(box(0, 0.08, 0, 1.6, 0.1, 1.6), '#6d4520'));
  return mergeGeometries(l);
}
// Two bands round it: they are why it sticks to him.
function bands() {
  const l = [];
  for (const y of [0.24, TALL - 0.09])
    for (const s of [-1, 1]) l.push(box(0, y, s * HALF, 1.8, 0.17, 0.07), box(s * HALF, y, 0, 0.07, 0.17, 1.8));
  return mergeGeometries(l.map((g) => g.toNonIndexed()));
}
// Blades of toy grass, thick at the root and bent: densest in the middle, thin towards the rim.
function tufts() {
  const P = [],
    C = [],
    dark = new T.Color('#2f8a2a'),
    pale = new T.Color('#8ecb3c'),
    c = new T.Color();
  const put = ([x, y, z], u) => {
    P.push(x, y, z);
    c.lerpColors(dark, pale, u);
    C.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < 46; i++) {
    const r = ((i * 0.5698 + 0.5) % 1) ** 0.55,
      a = ((i * 0.7549) % 1) * 2 * PI,
      x = 1.95 * r * cos(a),
      z = 1.2 * r * sin(a),
      w = i * 1.7,
      h = (0.42 + 0.36 * ((i * 0.37) % 1)) * (1.15 - 0.4 * r),
      lean = 0.12 + 0.3 * ((i * 0.71) % 1),
      foot = [0, 1, 2].map((k) => [x + 0.12 * cos(w + k * 2.1), 0.004, z + 0.12 * sin(w + k * 2.1)]),
      mid = foot.map(([p, , q]) => [p + cos(w) * lean * 0.3, h * 0.6, q + sin(w) * lean * 0.3]),
      tip = [x + cos(w) * lean, h, z + sin(w) * lean];
    // Folded like a real blade: two sides, seen from both.
    for (let k = 0; k < 2; k++) {
      const j = k + 1;
      for (const v of [foot[k], mid[k], foot[j], foot[j], mid[k], mid[j]]) put(v, v[1] > 0.1 ? 0.6 : 0);
      for (const v of [mid[k], tip, mid[j]]) put(v, v === tip ? 1 : 0.6);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
}

export function makeMeadow(parts) {
  const own = (node, name, g, o) => {
    const mesh = new T.Mesh(g, new T.MeshStandardMaterial(o));
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
    parts.push({ node, mesh, name });
    return mesh;
  };
  own('chest', 'crate', boards(), { vertexColors: true, roughness: 0.8 });
  own('chest', 'bands', bands(), { color: '#b9b4ae', metalness: 1, roughness: 0.34 });
  const grass = own('all', 'grass', tufts(), { vertexColors: true, roughness: 0.55, side: T.DoubleSide }),
    kids = little(1);
  grass.visible = false;
  parts.push({ node: 'all', mesh: kids, name: 'little ones' });
  return { grass, kids };
}
// Somebody lies or rolls in it: the blades give way. x: where, k: how much.
export const bend = (grass, k) => grass.scale.set(1 + 0.05 * k, 1 - 0.45 * abs(k), 1 + 0.05 * k);
