// What stands about in Helps: a bed of soil, three roots with green tops, a basket, two little ones. All of it lies in the joint `garden`, which is turned towards the picture as he is.
// Only shapes and where they are put; when what happens is in harvest.js. Out of Helps nothing of it is drawn.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { little } from '../../kit/little.js';
const { PI, abs, cos, hypot, max, sin } = Math;
export const BEDZ = 3.7,
  ROW = [-2.15, 2.3, 0], // where the roots stand, in the order in which he pats
  BIG = [1, 1, 1.45],
  BASKET = [-3.95, 4.25],
  DEEP = 1.0; // how tall the basket is
export const LONG = 1.15; // a root from tip to shoulder

// One color per corner; `f` may change it: f(x, y, z) -> how bright.
function painted(g, color, f = () => 1) {
  const o = g.index ? g.toNonIndexed() : g,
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
const lathe = (points, n) =>
  new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    n,
  );
// Loose soil: high in the middle of the row, crumbly, nothing under the floor.
function bed() {
  const g = new T.PlaneGeometry(6.6, 1.9, 44, 12).rotateX(-PI / 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / 3.3,
      z = p.getZ(i) / 0.95,
      far = hypot(max(0, (abs(x) - 0.78) / 0.22), z),
      crumb = 0.05 * sin(i * 12.9898) + 0.05 * sin(p.getX(i) * 7 + 3 * z) * cos(z * 5);
    if (far > 1) p.setXYZ(i, p.getX(i), 0.006, p.getZ(i) / far);
    else p.setY(i, max(0.006, 0.3 * (1 - far * far) + crumb * (1 - far)));
  }
  g.computeVertexNormals();
  return painted(g, '#6b4122', (x, y) => 0.7 + 1.5 * y + 0.12 * sin(x * 31));
}
// A fat orange root, tip at 0. Dark rings, as they have them.
const root = () =>
  painted(
    lathe(
      [
        [0, 0],
        [0.1, 0.09],
        [0.2, 0.34],
        [0.31, 0.7],
        [0.4, 0.98],
        [0.33, 1.12],
        [0.12, 1.15],
        [0, 1.13],
      ],
      14,
    ),
    '#f07a12',
    (x, y) => 0.92 + 0.14 * sin(y * 27) * (y > 0.1 ? 1 : 0),
  );
// Its green: seven leaves that bend outwards, from 0 up.
function tops() {
  const l = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 2 * PI,
      out = i % 2 ? 0.42 : 0.24,
      g = new T.ConeGeometry(0.13, 0.95, 5, 4).translate(0, 0.475, 0),
      p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k) / 0.95,
        fat = 1.5 * sin(PI * (0.12 + 0.8 * y)) + 0.1;
      p.setXYZ(k, p.getX(k) * fat + out * y * y, y * 0.95 - 0.16 * y * y, p.getZ(k) * fat * 0.6);
    }
    g.rotateY(a);
    g.computeVertexNormals();
    l.push(painted(g, i % 2 ? '#4f9a2c' : '#3b8426', (x, y) => 0.75 + 0.5 * y));
  }
  return mergeGeometries(l);
}
// Woven willow: rods round it, over and under.
function basket() {
  const n = 36,
    wall = new T.CylinderGeometry(0.84, 0.62, DEEP, n, 10, true).translate(0, DEEP / 2 + 0.01, 0),
    p = wall.attributes.position,
    weave = (i) => ((i % (n + 1)) >> 1) + Math.floor(i / (n + 1));
  for (let i = 0; i < p.count; i++) {
    const k = 1 + (weave(i) % 2 ? 0.035 : -0.03);
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  wall.computeVertexNormals();
  const shade = (x, y, z) => (hypot(x, z) > 0.62 + 0.22 * y ? 1.08 : 0.62),
    ring = (r, y, w) => new T.TorusGeometry(r, w, 6, 28).rotateX(PI / 2).translate(0, y, 0),
    grip = (s) => new T.TorusGeometry(0.22, 0.05, 5, 10, PI).rotateY(PI / 2).translate(s * 0.87, DEEP, 0);
  return mergeGeometries([
    painted(wall, '#c08a4a', shade),
    painted(ring(0.86, DEEP, 0.075), '#a87238'),
    painted(ring(0.64, 0.07, 0.065), '#a87238'),
    painted(new T.CircleGeometry(0.62, 20).rotateX(-PI / 2).translate(0, 0.05, 0), '#5d3c1c'),
    painted(grip(1), '#a87238'),
    painted(grip(-1), '#a87238'),
  ]);
}

export function makeGarden(parts) {
  const dull = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: T.DoubleSide }),
    waxy = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }),
    own = (name, mesh) => {
      mesh.name = name;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.userData.stays = true; // goes out instead of flying when he bursts
      parts.push({ node: 'garden', mesh, name });
      return mesh;
    };
  const things = {
    bed: own('bed', new T.Mesh(bed(), dull)),
    roots: own('roots', new T.InstancedMesh(root(), waxy, 3)),
    tops: own('tops', new T.InstancedMesh(tops(), dull, 3)),
    basket: own('basket', new T.Mesh(basket(), dull)),
    kids: little(2),
  };
  things.bed.castShadow = false;
  things.bed.position.set(0, 0, BEDZ);
  parts.push({ node: 'garden', mesh: things.kids, name: 'little ones' });
  return things;
}
