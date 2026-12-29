// The things he needs only in Helps: a garden bed, holes, shoots, seeds and a little one. Shapes and joints; garden.js moves them.
// All of it hangs on the joint `bed`, which stands where he stands and is turned so that its x runs along his left log: x = how far out along the row, z = out of the row, to the front.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { little } from '../../kit/little.js';
const { PI, abs, cos, sin } = Math;

export const SPOT = [-2.15, -1.35], // there he stands
  WAY = 0.2, // so far the row is turned to the front
  SOIL = 0.75, // how high the earth is
  TALL = 1.95; // and a shoot over it
const FROM = 3.85, // the bed, along the row
  TO = 8.5,
  WIDE = 2.7,
  LEAF = [0.09, 0.42, 0.05],
  STEM = [0.13, 0.5, 0.07],
  PETAL = [0.92, 0.88, 0.8],
  HEART = [0.36, 0.17, 0.05];

const tinted = (g, color) => {
  const n = g.attributes.position.count;
  g.setAttribute(
    'color',
    new T.BufferAttribute(
      new Float32Array(n * 3).map((_, i) => color[i % 3]),
      3,
    ),
  );
  return g;
};
// One shoot, 1 high: a stem, two pairs of leaves, a white flower that looks up at the camera.
function shoot() {
  const list = [tinted(new T.CylinderGeometry(0.05, 0.08, 0.86, 6).translate(0, 0.43, 0), STEM)];
  const leaf = (y, turn, long) => {
    const g = new T.SphereGeometry(1, 6, 3).scale(long, 0.035, 0.1).translate(long * 0.95, 0, 0);
    list.push(tinted(g.rotateZ(0.55).rotateY(turn).translate(0, y, 0), LEAF));
  };
  for (const k of [0, 1]) {
    leaf(0.2, 0.5 + k * PI, 0.21);
    leaf(0.45, -0.5 + k * PI, 0.17);
  }
  const face = (g) => g.rotateX(0.75).rotateY(0.6).translate(0.03, 0.9, 0.04);
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    list.push(
      tinted(face(new T.SphereGeometry(1, 5, 3).scale(0.115, 0.03, 0.085).translate(0.14, 0, 0).rotateY(a)), PETAL),
    );
  }
  list.push(tinted(face(new T.SphereGeometry(0.09, 6, 4).scale(1, 0.6, 1).translate(0, 0.03, 0)), HEART));
  return mergeGeometries(list);
}
function earth() {
  const long = TO - FROM,
    g = new T.BoxGeometry(long, SOIL, WIDE, 14, 1, 8).translate((FROM + TO) / 2, SOIL / 2, 0),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++)
    if (P.getY(i) > 0.1) {
      const x = P.getX(i),
        z = P.getZ(i),
        rim = abs(z) > WIDE / 2 - 0.01 || x < FROM + 0.01 || x > TO - 0.01;
      P.setY(i, SOIL - 0.04 + (rim ? 0 : 0.035 * sin(x * 7 + 2 * sin(z * 6)) * cos(z * 6)));
    }
  g.computeVertexNormals();
  return g;
}
function boards(b) {
  const mid = (FROM + TO) / 2,
    long = TO - FROM + 0.3;
  for (const s of [-1, 1]) {
    b.box(mid, 0.34, s * (WIDE / 2 + 0.07), long, 0.68, 0.16, { bevel: 0.03 });
    b.box(s > 0 ? TO + 0.07 : FROM - 0.07, 0.32, 0, 0.16, 0.64, WIDE, { bevel: 0.03 });
    for (const x of [FROM, TO]) b.box(x, 0.41, s * (WIDE / 2 + 0.16), 0.24, 0.82, 0.14, { bevel: 0.03 });
  }
  const { geometry } = b.take('bed', 'black');
  return geometry;
}
export function makeGarden(b, node, own) {
  node('bed', 'all', [SPOT[0], 0, SPOT[1]], [0, -WAY, 0]);
  node('shoots', 'bed', [0, 0, 0]);
  const paint = (o) => new T.MeshStandardMaterial({ roughness: 0.9, ...o }),
    put = (n, m, name) => {
      own(n, m, name);
      m.name = name;
      m.receiveShadow = m.castShadow = m.visible = true;
      m.userData.stays = true; // gone when he bursts
      return m;
    },
    many = (g, m, n = 3) => new T.InstancedMesh(g, m, n);
  put('bed', new T.Mesh(boards(b), paint({ color: '#a06a34', roughness: 0.75 })), 'boards');
  put('bed', new T.Mesh(earth(), paint({ color: '#6b4124' })), 'soil');
  const holes = many(new T.CircleGeometry(0.36, 14).rotateX(-PI / 2), paint({ color: '#170c07' }));
  put('bed', holes, 'holes').castShadow = false;
  return {
    holes,
    shoots: put('shoots', many(shoot(), paint({ vertexColors: true, roughness: 0.6 })), 'shoots'),
    seeds: put(
      'bed',
      many(new T.IcosahedronGeometry(0.15, 0).scale(0.8, 1.2, 0.8), paint({ color: '#ecd7a0' })),
      'seeds',
    ),
    kid: own('bed', little(1), 'little one'),
  };
}
