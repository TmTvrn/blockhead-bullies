// The stool he mends: planks, four legs, three pegs that will not stay in. And the little one that sits on it. Only there when he helps.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { clamp01 } from '../../../../game/src/core/math.js';
import { little } from '../../kit/little.js';
const { sin, exp } = Math;
// Where it stands, how high one sits, where along it the pegs are, how far they stick out.
export const STOOL = { x: -4.1, z: 2.0 },
  SEAT = 1.05,
  PEGS = [0.3, 0.78, 1.26],
  OUT = 0.5;
const WOOD = ['#b5702f', '#c98440', '#a9652a'],
  LEG = '#8a5428',
  PALE = '#f0d09a',
  WORN = new T.Color('#e2c79a');
// What lies on the board, in one colour, its edges a little paler.
function painted(b, color) {
  const g = b.take('stool', 'wood').geometry,
    E = g.attributes.edge,
    c = new Float32Array(E.count * 3),
    hue = new T.Color();
  for (let i = 0; i < E.count; i++)
    hue
      .set(color)
      .lerp(WORN, E.getX(i) > 0.9 ? 0.4 : 0)
      .toArray(c, i * 3);
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  return g;
}
function seat() {
  const b = new Board(),
    l = [];
  WOOD.forEach((color, i) => {
    b.box(0, SEAT - 0.11, (i - 1) * 0.42, 3.1 - 0.12 * (i % 2), 0.22, 0.4, { bevel: 0.05 });
    l.push(painted(b, color));
  });
  for (const x of [-1, 1]) {
    for (const z of [-1, 1])
      b.box(0, 0.42, 0, 0.26, 0.86, 0.26, { at: at(x * 1.2, 0, z * 0.42, -z * 0.12, 0, x * 0.12), bevel: 0.05 });
    b.box(x * 1.16, 0.4, 0, 0.16, 0.16, 0.86, { bevel: 0.03 });
  }
  l.push(painted(b, LEG));
  return mergeGeometries(l);
}
function peg() {
  const b = new Board();
  b.turned(
    [
      [0, -0.6],
      [0.11, -0.56, 0.6],
      [0.11, 0.0],
      [0.2, 0.02, 1],
      [0.2, 0.1, 1],
      [0.15, 0.16, 1],
      [0, 0.17],
    ],
    9,
  );
  return painted(b, PALE);
}
function stool(parts) {
  const wood = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
    bench = new T.Mesh(seat(), wood),
    pegs = new T.InstancedMesh(peg(), wood, PEGS.length);
  pegs.frustumCulled = false;
  for (const [mesh, name] of [
    [bench, 'stool'],
    [pegs, 'pegs'],
  ]) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.visible = false;
    mesh.userData.stays = true; // when he bursts it is gone with the little one
    parts.push({ node: 'all', mesh, name });
  }
  bench.position.set(STOOL.x, 0, STOOL.z);
  return { bench, pegs };
}
export function helpers(parts) {
  const kids = little(1);
  parts.push({ node: 'all', mesh: kids, name: 'little ones' });
  return { kids, ...stool(parts) };
}
const M = new T.Matrix4();
// How far out each peg is, 0..1.
export function putPegs(pegs, out) {
  PEGS.forEach((x, i) => pegs.setMatrixAt(i, M.makeTranslation(STOOL.x + x, SEAT + OUT * out(i), STOOL.z)));
  pegs.instanceMatrix.needsUpdate = true;
}
// It springs out: over the mark, and rings.
export const sprung = (t) => (t <= 0 ? 0 : clamp01(t / 0.07) + 0.5 * exp(-t * 8) * sin(t * 26));
