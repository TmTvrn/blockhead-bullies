// The camera that saw the picture. Its trees, posts and bolts all stand upright, near and far, so it looked
// straight ahead, not down; the horizon lies high (row 200) because the picture is a cut-out of a taller one.
// The flat round things on the ground (studs, coils, spring seats) say how long the lens was.
import * as T from 'three';

export const SHOT = { w: 1536, h: 1024, f: 1500, eye: 7, row: 200 };
const V = (x, y, z) => new T.Vector3(x, y, z);
// The point under a pixel, at a distance d into the picture.
export const ray = (px, py, d) => V(((px - SHOT.w / 2) / SHOT.f) * d, SHOT.eye - ((py - SHOT.row) / SHOT.f) * d, -d);
// The point under a pixel, at height y.
export const spot = (px, py, y = 0) => ray(px, py, ((SHOT.eye - y) * SHOT.f) / (py - SHOT.row));
// Shifts the picture of a camera up, as that cut-out does: `k` 1 is the picture, 0 an ordinary camera.
export function shift(camera, k) {
  const tall = Math.tan((camera.fov * Math.PI) / 360) * SHOT.f;
  camera.projectionMatrix.elements[9] = (k * -(SHOT.h / 2 - SHOT.row)) / tall;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
