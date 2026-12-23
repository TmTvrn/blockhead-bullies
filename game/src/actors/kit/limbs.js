// Shared by the royal household and the building crew: arms and legs with two
// bones, block hands, and faces that are drawn one mood at a time.
import * as T from 'three';
import { ink, facePaint, shape } from './builder.js';
import { max, min } from './curves.js';

export const wine = 0xb3141f,
  navy = 0x1129b8;
const flip = (p) => p.map((v, i) => (i % 2 ? v : -v));
// The same cut on both sides of the nose.
export const pair = (p, color = ink, z = 0) => [
  [color, p, z],
  [color, flip(p), z],
];

// moods = {name: [[colour, points on the 100-unit square, height?], ...]}
export function drawnFace(parent, size, depth, id, moods) {
  const look = (mood) =>
    shape('mug/' + id + '/' + mood, ({ poly }) => {
      for (const [color, p, z = 0] of moods[mood])
        poly(
          color,
          p.map((v) => v * 0.01),
          z,
        );
    });
  let on = Object.keys(moods)[0];
  const mesh = new T.Mesh(look(on), facePaint);
  mesh.name = 'face';
  mesh.position.z = depth;
  mesh.scale.setScalar(size);
  parent.add(mesh);
  return {
    mesh,
    wear(mood) {
      if (mood !== on) mesh.geometry = look((on = mood));
    },
  };
}

// send(x,y,z, pole, turn) puts the hand there, in the parent's space. The
// elbow bends towards the pole.
export function limb(part, parent, at, a, b, draw) {
  const root = new T.Vector3(...at);
  const upper = part(parent, (g) => draw.upper(g, a), ...at),
    lower = part(parent, (g) => draw.lower(g, b)),
    hand = part(parent, draw.hand);
  const goal = new T.Vector3(),
    way = new T.Vector3(),
    pole = new T.Vector3(),
    joint = new T.Vector3(),
    down = new T.Vector3(0, -1, 0);
  return {
    upper,
    lower,
    hand,
    at: root,
    send(x, y, z, px = 0, py = 0, pz = -1, rx = 0, ry = 0, rz = 0) {
      way.subVectors(goal.set(x, y, z), root);
      const l = max(0.001, min(way.length(), a + b - 0.001));
      way.normalize();
      goal.copy(root).addScaledVector(way, l);
      const along = (a * a + l * l - b * b) / (2 * l),
        out = Math.sqrt(max(0, a * a - along * along));
      pole.set(px, py, pz);
      pole.addScaledVector(way, -pole.dot(way)).normalize();
      joint.copy(root).addScaledVector(way, along).addScaledVector(pole, out);
      upper.position.copy(root);
      upper.quaternion.setFromUnitVectors(down, way.subVectors(joint, root).normalize());
      lower.position.copy(joint);
      lower.quaternion.setFromUnitVectors(down, way.subVectors(goal, joint).normalize());
      hand.position.copy(goal);
      hand.rotation.set(rx, ry, rz, 'YXZ');
    },
  };
}

export const bar =
  (color, w = 0.17) =>
  ({ box }, l) =>
    box(color, 0, -l / 2, 0, w, l, w);
// Knuckles up, palm to the front, thumb on the body's side.
export const mitt =
  (color, s, k = 1) =>
  ({ box }) => {
    box(ink, 0, -0.02 * k, 0, 0.27 * k, 0.07 * k, 0.27 * k);
    box(color, 0, 0.17 * k, 0, 0.34 * k, 0.3 * k, 0.3 * k);
    box(color, -s * 0.22 * k, 0.13 * k, 0.04 * k, 0.13 * k, 0.2 * k, 0.16 * k, 0, 0, s * 0.3);
  };
export const shoe =
  (color, s = 1) =>
  ({ box }) => {
    box(ink, 0, 0.05 * s, 0.08 * s, 0.34 * s, 0.1 * s, 0.52 * s);
    box(color, 0, 0.17 * s, 0.05 * s, 0.3 * s, 0.16 * s, 0.42 * s);
  };
