// The things he needs only in Helps: a wooden foot pump, a short hose, a green and white ball, and the little one who sits on it. Shapes and joints; pump.js moves them.
import * as T from 'three';
import { little } from '../../kit/little.js';
import { Tube } from '../../kit/stuff.js';
const { PI, abs, floor } = Math;

export const HINGE = [0.2, -1.3], // of the treadle: how high, how far back
  OPEN = 0.36; // radians: so far it stands open
const WOOD = [0.33, 0.155, 0.055],
  PALE = [0.5, 0.27, 0.1],
  LEATHER = [0.2, 0.1, 0.045],
  GREEN = [0.05, 0.36, 0.09],
  CREAM = [0.86, 0.82, 0.7];

function tinted(g, colorOf) {
  const P = g.attributes.position,
    C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) C.set(colorOf(P, i), i * 3);
  g.setAttribute('color', new T.BufferAttribute(C, 3));
  return g;
}
const planks = (b, color) => {
  const g = b.take('pump', 'black').geometry;
  return tinted(g, () => color);
};
// Three folds between the two boards, drawn for the open treadle: a wedge from the hinge on, so that pressing it is only a scale.
function folds() {
  const g = new T.BufferGeometry(),
    P = [],
    rows = 7,
    out = (k) => (k % 2 ? 0.93 : 0.74);
  const ring = (k) => {
    const x = out(k),
      far = 3.2 + (k % 2 ? 0.16 : 0),
      y = (z) => Math.tan(OPEN) * z * (k / (rows - 1));
    return [
      [-x, 0, 0],
      [-x, y(far), far],
      [x, y(far), far],
      [x, 0, 0],
    ];
  };
  for (let k = 0; k < rows - 1; k++) {
    const a = ring(k),
      c = ring(k + 1);
    for (let j = 0; j < 3; j++) P.push(...a[j], ...a[j + 1], ...c[j + 1], ...a[j], ...c[j + 1], ...c[j]);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return tinted(g, () => LEATHER);
}
function beachBall() {
  const g = new T.SphereGeometry(1, 24, 14).toNonIndexed(),
    P = g.attributes.position;
  tinted(g, (_, i) => {
    const f = i - (i % 3);
    let x = 0,
      y = 0,
      z = 0;
    for (let k = f; k < f + 3; k++) {
      x += P.getX(k) / 3;
      y += P.getY(k) / 3;
      z += P.getZ(k) / 3;
    }
    if (abs(y) > 0.94) return GREEN;
    return floor((Math.atan2(z, x) / (2 * PI) + 1) * 6) % 2 ? GREEN : CREAM;
  });
  return g.rotateX(0.5).rotateZ(-0.35);
}
export function makeProps(b, node, own) {
  for (const n of ['pump', 'treadle', 'folds', 'ball']) node(n, [0, 0, 0]);
  const wood = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }),
    leather = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide }),
    put = (n, g, m, name) => {
      const x = own(n, new T.Mesh(g, m), name);
      x.castShadow = x.receiveShadow = x.userData.stays = true; // gone when he bursts
      return x;
    };
  b.box(0, 0.1, 0.42, 2.1, 0.2, 3.66, { bevel: 0.05 });
  b.box(0, 0.2, -1.36, 1.9, 0.26, 0.22, { bevel: 0.05 });
  put('pump', planks(b, WOOD), wood, 'pump board');
  b.box(0, 0.06, 1.72, 2.0, 0.12, 3.4, { bevel: 0.04 });
  for (const z of [0.6, 1.6, 2.6]) b.box(0, 0.13, z, 1.5, 0.05, 0.16, { bevel: 0.02 });
  put('treadle', planks(b, PALE), wood, 'treadle');
  put('folds', folds(), leather, 'bellows');
  put('ball', beachBall(), skin, 'ball');
  const hose = new Tube(18, 0.13, new T.MeshStandardMaterial({ color: '#7d6a45', roughness: 0.75 }), 8);
  own('all', hose.mesh, 'hose');
  const kid = own('all', little(1), 'little one');
  for (const m of [hose.mesh, kid]) {
    m.frustumCulled = false;
    m.visible = false;
    m.userData.stays = true;
  }
  return { hose, kid };
}
