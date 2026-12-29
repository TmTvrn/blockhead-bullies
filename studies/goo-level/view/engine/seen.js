// What the camera sees, and which shadows fall into what it sees. Both only ever say no when it is certain: a shadow is a body drawn out along the light,
// and it counts as unseen only if all of that lies behind one side of the picture.
//   const seen = makeSeen();  seen.look(camera, way of the light);  seen.ball(x, y, z, r)  seen.shade(x, y, z, r)  seen.box(box)
import * as T from 'three';

const LONG = 60; // metres: longer than any shadow
const M = new T.Matrix4();

// Whether the group of a part is in the picture: a hidden room hangs in a box of its own, which is hidden instead (view/shapes/rooms.js).
export const isShown = (g) => g.visible && (g.parent?.visible ?? true);

export function makeSeen() {
  const frustum = new T.Frustum(),
    sides = Array.from({ length: 6 }, () => ({ x: 0, y: 0, z: 0, w: 0, fall: 0 }));
  // How far a box reaches towards the inner side of a plane.
  const reach = ({ x, y, z, w }, { min, max }) =>
    x * (x > 0 ? max.x : min.x) + y * (y > 0 ? max.y : min.y) + z * (z > 0 ? max.z : min.z) + w;
  return {
    look(camera, way) {
      M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(M, camera.coordinateSystem, camera.reversedDepth);
      frustum.planes.forEach(({ normal: n, constant }, i) => {
        const s = sides[i];
        s.x = n.x;
        s.y = n.y;
        s.z = n.z;
        s.w = constant;
        s.fall = way ? Math.max(0, n.dot(way)) * LONG : 0;
      });
    },
    ball(x, y, z, r) {
      for (const s of sides) if (s.x * x + s.y * y + s.z * z + s.w < -r) return false;
      return true;
    },
    shade(x, y, z, r) {
      for (const s of sides) if (s.x * x + s.y * y + s.z * z + s.w + s.fall < -r) return false;
      return true;
    },
    box(b) {
      for (const s of sides) if (reach(s, b) < 0) return false;
      return true;
    },
  };
}
