// Small parts that more than one prop is made of.
import * as T from 'three';
import { ink, ivory, pink } from '../../core/palette.js';
import { bake, cloth, ivoryShade, put } from './kit.js';

const { sin, exp, abs } = Math;

// Ages arrive as Infinity until something has happened.
export const ring = (age, rate, speed) => (age < 9 ? exp(-rate * age) * sin(speed * age) : 0);
export const idle = Object.freeze({});

export const pinkBall = () => bake('ball', ({ ball }) => ball(pink, 0, 0, 0, 0.25));

// Three beads and a waist: the same lathe pattern on every ivory post.
export function turnedPost(kit, x, z, bottom, top, r = 0.1) {
  const h = top - bottom,
    y = (v) => bottom + v;
  kit.turn(
    [
      [0, y(0)],
      [r * 2.3, y(0)],
      [r * 2.45, y(0.05)],
      [r * 2.3, y(0.11), ivoryShade],
      [r * 1.55, y(0.15)],
      [r * 1.75, y(0.21)],
      [r * 1.55, y(0.27), ivoryShade],
      [r * 1.02, y(0.31)],
      [r * 1.18, y(h * 0.55)],
      [r * 0.92, y(h - 0.24), pink],
      [r * 0.95, y(h - 0.13), ivoryShade],
      [r * 1.5, y(h - 0.12)],
      [r * 1.9, y(h - 0.05)],
      [r * 1.5, y(h)],
      [0, y(h)],
    ],
    x,
    0,
    z,
  );
}

export const eyeRing = () =>
  bake('ring', ({ hoop }) => {
    hoop(ink, 0, 0, -0.012, 0.33, 0.03, 0, 0, 0, 40, 6);
    hoop(ivory, 0, 0, 0.01, 0.33, 0.021, 0, 0, 0, 40, 6);
  });
export const flash = new T.MeshBasicMaterial({ vertexColors: true });
const spot = new T.Vector3(),
  grow = new T.Vector3();
// Turn a mesh to the lens just before it is drawn.
export function faceLens(mesh) {
  mesh.castShadow = mesh.receiveShadow = false;
  mesh.onBeforeRender = (_r, _s, camera) => {
    spot.setFromMatrixPosition(mesh.matrixWorld);
    mesh.matrixWorld.compose(spot, camera.quaternion, mesh.getWorldScale(grow));
  };
  return mesh;
}

// A swallow-tailed pennant that starts at x=0. `sway` grows towards the loose end.
export function pennant(key, w, h, bands, tail = 0.3, cols = 12) {
  return bake(key, ({ add }) => {
    const step = h / bands.length;
    bands.forEach((color, row) => {
      const g = new T.PlaneGeometry(1, 1, cols, 3),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) + 0.5,
          v = (p.getY(i) + 0.5 + row) / bands.length;
        const cut = tail * (1 - abs(2 * v - 1));
        p.setXY(i, u * (w - cut), (v - 0.5) * h * (1 - 0.12 * u));
      }
      add(g, color);
    });
    return step;
  });
}
export function flag(parent, geo, x, y, z, width) {
  if (!geo.attributes.sway) {
    geo.computeBoundingBox();
    const p = geo.attributes.position,
      s = new Float32Array(p.count),
      w = width || geo.boundingBox.max.x;
    for (let i = 0; i < p.count; i++) s[i] = p.getX(i) / w;
    geo.setAttribute('sway', new T.BufferAttribute(s, 1));
  }
  const m = put(parent, geo, cloth, x, y, z);
  m.receiveShadow = false;
  return m;
}
