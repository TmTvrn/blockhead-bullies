// Parts and paint: small baked shapes, the joints they hang from, and the drawn
// faces. Everything here is made once and shared by everybody who looks alike.
import * as T from 'three';
import { bodyInk, gold } from '../../core/palette.js';
import { drawFace } from '../faces.js';

export { bodyInk as ink };

export const cache = new Map();
// Use the same ink for every expression, independent of hit lighting.
export const facePaint = new T.MeshBasicMaterial({ vertexColors: true });
// Single shared un-tinted actor paint for hands, blades, and standby silhouettes.
export const sharedPaint = new T.MeshLambertMaterial({ vertexColors: true });

// Bake each rigid piece once, including its colors. Only the joints move at runtime.
export function shape(key, build) {
  if (cache.has(key)) return cache.get(key);
  const xyz = [],
    rgb = [],
    v = new T.Vector3(),
    c = new T.Color();
  function add(g, color, x, y, z, ax = 0, ay = 0, az = 0) {
    g.rotateX(ax);
    g.rotateY(ay);
    g.rotateZ(az);
    const pos = g.attributes.position,
      idx = g.index;
    c.setHex(color);
    for (let i = 0; i < (idx ? idx.count : pos.count); i++) {
      v.fromBufferAttribute(pos, idx ? idx.getX(i) : i);
      xyz.push(v.x + x, v.y + y, v.z + z);
      rgb.push(c.r, c.g, c.b);
    }
    g.dispose();
  }
  function box(color, x, y, z, w, h, d, ...angles) {
    add(new T.BoxGeometry(w, h, d), color, x, y, z, ...angles);
  }
  function drum(color, x, y, z, lower, upper, h, n, ...angles) {
    add(new T.CylinderGeometry(upper, lower, h, n), color, x, y, z, ...angles);
  }
  function poly(color, pts, z = 0, d = 0, x = 0, y = 0, ...angles) {
    const path = new T.Shape();
    for (let i = 0; i < pts.length; i += 2) path[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]);
    const g = d ? new T.ExtrudeGeometry(path, { depth: d, bevelEnabled: false }) : new T.ShapeGeometry(path);
    add(g, color, x, y, z, ...angles);
  }
  // One continuous shell. Each ring gives the
  // height, half-width, half-depth and paint of the interval beneath it, with an
  // optional toe offset and face color. This avoids hidden interior box faces.
  function shell(rings) {
    function quad(tint, one, two, three, four) {
      c.setHex(tint);
      xyz.push(...one, ...two, ...three, ...one, ...three, ...four);
      for (let i = 0; i < 6; i++) rgb.push(c.r, c.g, c.b);
    }
    let last;
    for (const [y, w, d, tint, z = 0, front = tint] of rings) {
      const rim = [
        [-w, y, z - d],
        [-w, y, z + d],
        [w, y, z + d],
        [w, y, z - d],
      ];
      if (!last) quad(tint, rim[3], rim[2], rim[1], rim[0]);
      else
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          quad(i === 1 ? front : tint, last[i], last[j], rim[j], rim[i]);
        }
      last = rim;
    }
    quad(rings[rings.length - 1][3], ...last);
  }
  build({ box, drum, poly, add, shell });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  g.computeVertexNormals();
  cache.set(key, g);
  return g;
}

export function joint(parent, x = 0, y = 0, z = 0) {
  const j = new T.Group();
  parent.add(j);
  j.position.set(x, y, z);
  return j;
}

// Each expression is one rigid piece, including both eyes and the smile.
export function expression(id, mood) {
  return shape('face/' + id + '/' + mood, ({ poly }) => {
    drawFace(poly, id, mood, bodyInk, gold);
  });
}

// Each arm is a rigid segment with an animated attachment at either end.
// The same construction pins the Walker's feet while the hips recoil.
export function linkage(overlap = 0) {
  const up = new T.Vector3(0, 1, 0),
    delta = new T.Vector3();
  return (mesh, a, b) => {
    delta.subVectors(b, a);
    mesh.position.lerpVectors(a, b, 0.5);
    mesh.scale.y = delta.length() + overlap;
    mesh.quaternion.setFromUnitVectors(up, delta.normalize());
  };
}
