// What there is only when he helps: the harvest he shares out, three round fruits, and two little ones. What they do is in helps.js.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { little } from '../../kit/little.js';
const { hypot, max, min } = Math;
// A round green apple with a stem and one leaf: the little ones are orange, so what they eat must not be.
const OUTLINE = [
    [0, -0.24],
    [0.13, -0.27],
    [0.27, -0.13],
    [0.32, 0.06],
    [0.22, 0.23],
    [0.08, 0.2],
    [0.03, 0.17],
    [0.04, 0.4],
    [0, 0.4],
  ],
  GREEN = new T.Color('#86a83c'),
  SUNNY = new T.Color('#d6c95e'),
  STEM = new T.Color('#5a3a17'),
  LEAF = new T.Color('#3f8a35');
function tinted(g, colorAt) {
  const P = g.attributes.position,
    C = new Float32Array(P.count * 3),
    c = new T.Color();
  for (let i = 0; i < P.count; i++) colorAt(c, P.getX(i), P.getY(i), P.getZ(i)).toArray(C, i * 3);
  g.setAttribute('color', new T.BufferAttribute(C, 3));
  return g;
}
function fruitShape() {
  const apple = new T.LatheGeometry(
      OUTLINE.map((p) => new T.Vector2(...p)),
      12,
    ),
    leaf = new T.OctahedronGeometry(1).scale(0.17, 0.025, 0.08).rotateZ(0.45).translate(0.17, 0.4, 0);
  leaf.setIndex([...Array(leaf.attributes.position.count).keys()]);
  return mergeGeometries([
    tinted(apple, (c, x, y, z) =>
      hypot(x, z) < 0.06 && y > 0.16 ? c.copy(STEM) : c.copy(GREEN).lerp(SUNNY, max(0, min(1, x * 2 + 0.2))),
    ),
    tinted(leaf, (c) => c.copy(LEAF)),
  ]);
}
function fruits(count) {
  const m = new T.InstancedMesh(
    fruitShape(),
    new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    count,
  );
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  m.visible = false;
  m.userData.stays = true; // when he bursts it is gone with the little ones
  return m;
}
export function helpers(own) {
  const kids = little(2),
    fruit = fruits(3);
  own(kids, 'little ones');
  own(fruit, 'fruit');
  return { kids, fruit };
}
