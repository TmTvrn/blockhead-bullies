// What stands about in Helps: a wooden cart, the mud it is stuck in, and the little one who rides in it. All of it is hidden otherwise.
// The cart stands with its wheels on y = 0, its nose to +z; its own joint is the middle between the axles.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { little } from '../../kit/little.js';
const { PI, atan2, cos, exp, hypot, max, min, sin } = Math;
export const WHEEL = 0.48, // radius
  BASE = 0.68, // from the middle to an axle
  FLOOR = 0.82, // how high the bench in it is
  POOL = 1.22; // how much bigger the hole is than drawn below
const WOOD = ['#7d5230', '#8e6039', '#704826'],
  DARK = '#4f3220',
  PALE = '#e2b878';

// A plain body in one colour; turn and place as in three.js.
function dyed(g, color, [x, y, z] = [0, 0, 0], [a, b, c] = [0, 0, 0]) {
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(a, b, c)).setPosition(x, y, z));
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
const board = (color, size, at, turn) => dyed(new T.BoxGeometry(...size), color, at, turn);

// Two boards on every side, posts at the corners, a pole in front.
function tub() {
  const list = [board(DARK, [1.3, 0.1, 2.0], [0, 0.4, 0])];
  for (const s of [-1, 1]) {
    list.push(
      board(WOOD[0], [0.1, 0.3, 2.16], [0.71 * s, 0.6, 0], [0, 0, -0.06 * s]),
      board(WOOD[1], [0.1, 0.3, 2.24], [0.735 * s, 0.93, 0], [0, 0, -0.06 * s]),
      board(WOOD[1], [1.4, 0.3, 0.1], [0, 0.6, 1.06 * s], [0.06 * s, 0, 0]),
      board(WOOD[2], [1.44, 0.3, 0.1], [0, 0.93, 1.09 * s], [0.06 * s, 0, 0]),
      board(DARK, [1.62, 0.09, 0.09], [0, 0, BASE * s]),
    );
    for (const z of [-1, 1]) list.push(board(DARK, [0.15, 0.86, 0.15], [0.7 * s, 0.76, 1.04 * z]));
  }
  list.push(board(WOOD[1], [1.36, 0.1, 0.9], [0, FLOOR - 0.05, -0.12]));
  list.push(board(DARK, [0.12, 0.12, 0.7], [0, 0.42, 1.36], [-0.25, 0, 0]));
  return mergeGeometries(list);
}
// A slice of a trunk: bark round it, pale wood on its face, and a board across, so that one sees it turn.
const wheelPair = () =>
  mergeGeometries(
    [-1, 1].flatMap((s) => [
      dyed(new T.CylinderGeometry(WHEEL, WHEEL, 0.2, 12, 1, true), DARK, [0.88 * s, 0, 0], [0, 0, PI / 2]),
      dyed(new T.CircleGeometry(WHEEL, 12), PALE, [0.98 * s, 0, 0], [0, (s * PI) / 2, 0]),
      dyed(new T.CircleGeometry(WHEEL, 12), PALE, [0.78 * s, 0, 0], [0, (-s * PI) / 2, 0]),
      board(WOOD[2], [0.06, WHEEL * 1.7, 0.18], [1.0 * s, 0, 0]),
      board(DARK, [0.1, 0.16, 0.16], [1.02 * s, 0, 0], [PI / 4, 0, 0]),
    ]),
  );
// The mud hole: a soft rim round a pool that stands a third up the wheels.
function hole() {
  const g = new T.RingGeometry(0.001, 1, 32, 11),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      a = atan2(y, x),
      q = hypot(x, y),
      lump = 1 + 0.07 * sin(a * 3 + 1) + 0.05 * sin(a * 5),
      r = q * 1.36 * lump * POOL,
      up = exp(-(((q - 0.76) / 0.12) ** 2)) * (0.2 + 0.05 * sin(a * 4 + 2) + 0.03 * sin(a * 9)),
      pool = q < 0.98 ? 0.2 * (1 - min(1, max(0, (q - 0.7) / 0.28)) ** 2) : 0;
    P.setXYZ(i, cos(a) * r * 1.12, sin(a) * r * 0.98, q > 0.99 ? 0.004 : 0.012 + pool + up);
  }
  g.rotateX(-PI / 2);
  g.computeVertexNormals();
  return g;
}

export function makeCart() {
  const wood = new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.6,
      clearcoat: 0.25,
      clearcoatRoughness: 0.4,
    }),
    mud = new T.MeshPhysicalMaterial({ color: '#4a2c18', roughness: 0.42, envMapIntensity: 0.8 }),
    cart = {
      tub: new T.Mesh(tub(), wood),
      wheels: [new T.Mesh(wheelPair(), wood), new T.Mesh(wheelPair(), wood)],
      mud: new T.Mesh(hole(), mud),
      kids: little(1),
    };
  for (const m of [cart.tub, ...cart.wheels, cart.mud, cart.kids]) {
    m.castShadow = m !== cart.mud;
    m.receiveShadow = true;
    m.visible = false;
    m.userData.stays = true; // when he bursts it goes out with him and does not fly
  }
  return cart;
}
