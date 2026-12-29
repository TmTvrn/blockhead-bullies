// What he helps with: an old well of gray stones with a wooden rim and some grass round it, and a little one who has fallen in. Both are hidden otherwise.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { little } from '../../kit/little.js';
const { PI, floor, sin } = Math;
// Where the well stands and how high it is inside; where the cup sets the little one down.
export const WELL = { x: -0.1, z: 3.85, high: 1.1, bottom: 0.52 },
  SIZE = 1.3,
  HANGS = 0.8 + 0.86 * SIZE, // from the plunger down to its soles
  LAND = { x: 2.45, y: HANGS + 0.03, z: 3.5 };
const STONE = ['#8b8c88', '#777976', '#9c9b94', '#6c6f6e'],
  WOOD = ['#74492a', '#855632', '#653e24'],
  GRASS = ['#4f9a3a', '#3f8331'],
  INNER = 0.84;

const rnd = (n) => {
  const v = sin(n * 91.7 + 4.1) * 43758.5453;
  return v - floor(v);
};
// A plain body in one colour, facets flat.
function dyed(g, color) {
  g = g.index ? g.toNonIndexed() : g;
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  const hue = new T.Color(color),
    n = g.attributes.position.count,
    paint = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) hue.toArray(paint, i * 3);
  g.setAttribute('color', new T.BufferAttribute(paint, 3));
  return g;
}
// One stone of the ring: a wedge, narrower at the top and inside, never quite in line.
function stone(a, wide, y, high, thick, color, seed) {
  const g = new T.BoxGeometry(1, high, thick, 1, 1, 1),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const out = P.getZ(i) > 0,
      up = P.getY(i) > 0,
      x = P.getX(i) * 2 * Math.tan(wide / 2) * (out ? INNER + thick : INNER) * (up ? 0.93 : 1);
    P.setXYZ(i, x, P.getY(i), INNER + (out ? thick * (up ? 0.92 : 1) + 0.07 * rnd(seed) : 0));
  }
  return dyed(g.translate(0, y + high / 2, 0).rotateY(a), color);
}
function wellShape() {
  const list = [],
    n = 9,
    turn = (2 * PI) / n;
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < n; i++) {
      const k = row * n + i;
      list.push(stone((i + row / 2) * turn, turn * 0.96, row * 0.48, 0.47, 0.34, STONE[floor(rnd(k + 7) * 4)], k));
    }
  for (let i = 0; i < 8; i++)
    list.push(stone((i * PI) / 4 + 0.2, (PI / 4) * 0.98, 0.95, 0.17, 0.42, WOOD[i % 3], i + 40));
  // Dark inside.
  const shaft = new T.CylinderGeometry(INNER - 0.05, INNER - 0.05, 1, 18, 1, true).scale(-1, 1, 1).translate(0, 0.5, 0);
  list.push(dyed(shaft, '#33322f'));
  list.push(dyed(new T.CircleGeometry(INNER + 0.02, 14).rotateX(-PI / 2).translate(0, WELL.bottom, 0), '#17201f'));
  // Grass at its foot, in five tufts.
  for (let i = 0; i < 25; i++) {
    const a = floor(i / 5) * 1.31 + 0.13 * (i % 5) + 0.3,
      r = 1.27 + 0.1 * rnd(i),
      high = 0.42 + 0.3 * rnd(i + 3),
      blade = new T.ConeGeometry(0.075, high, 3, 1, true);
    blade.translate(0, high / 2, 0).rotateX(0.25 + 0.35 * rnd(i + 9));
    list.push(
      dyed(
        blade
          .rotateY(rnd(i + 5) - 0.5)
          .translate(0, 0.05, r)
          .rotateY(a),
        GRASS[i % 2],
      ),
    );
  }
  return mergeGeometries(list);
}

export function makeWell() {
  const well = new T.Mesh(
      wellShape(),
      new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.75, clearcoat: 0.12, clearcoatRoughness: 0.5 }),
    ),
    kids = little(1);
  well.position.set(WELL.x, 0, WELL.z);
  for (const m of [well, kids]) {
    m.castShadow = m.receiveShadow = true;
    m.visible = false;
    m.userData.stays = true; // when he bursts they go out with him and do not fly
  }
  return { well, kids };
}
