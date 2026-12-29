// A body that only throws the shadow of another one: for things that stand there many times, turn, and are made of more than their shadow can show.
//   const s = shade(ctx, group, geometry, n);  s.count, s.setMatrixAt(i, matrix) like the Flock whose shadow it is (that one: cast: false)
import * as T from 'three';
import { Flock } from '../engine/flock.js';

// Never seen: a flock that finds nothing of itself in the picture draws only its shadow.
const plain = new T.MeshBasicMaterial();
const unseen = { ball: () => false, shade: null };
class Shade extends Flock {
  gather(eye, seen, light, z) {
    unseen.shade = seen.shade;
    super.gather(eye, unseen, light, z);
  }
}
export const shade = (ctx, group, geometry, n) =>
  new Shade(geometry, plain, n, { name: 'shade', cast: true }).addTo(ctx, group);

// A drum along z, of radius r and h long to both sides.
export const barrel = (r, h) => new T.CylinderGeometry(r, r, h * 2, 20).rotateX(Math.PI / 2);
