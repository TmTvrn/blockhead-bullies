// Light that breaks out of him just before he bursts: ragged lines laid on his plates, black and unseen until acting.js lights them.
//   const lines = crackLines((p) => local('body', p));   lines.run(points, place);   return lines.mesh();
import * as T from 'three';
const THIN = 0.004; // half the width at both ends of a line
export function crackLines(local) {
  const P = [];
  return {
    // One line through points of a flat drawing, `w` = half its width; `place` puts a point of the drawing on his plate.
    run(points, place, w = 0.05) {
      for (let i = 0; i < points.length - 1; i++) {
        const [a, b] = [points[i], points[i + 1]],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          L = Math.hypot(dx, dy),
          wa = i ? w : THIN,
          wb = i < points.length - 2 ? w : THIN,
          n = [-dy / L, dx / L],
          c = [
            [a[0] + n[0] * wa, a[1] + n[1] * wa],
            [a[0] - n[0] * wa, a[1] - n[1] * wa],
            [b[0] - n[0] * wb, b[1] - n[1] * wb],
            [b[0] + n[0] * wb, b[1] + n[1] * wb],
          ].map(place);
        for (const k of [0, 1, 2, 0, 2, 3]) P.push(...local(c[k]));
      }
    },
    mesh() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide }));
      m.castShadow = false;
      m.visible = false;
      return m;
    },
  };
}
