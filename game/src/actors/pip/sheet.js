// His soft parts are one mesh: eyes, grin, bandana, blade and the cords to his
// hands. Each part takes its points here and moves them every frame. Plain
// points on the CPU, a few hundred of them, no shader.
import * as T from 'three';

const { sqrt } = Math;

export function makeSheet() {
  const rgb = [],
    index = [];
  let pos = null,
    nor = null,
    geometry = null;

  return {
    // `n` points in one colour. Tells where they begin.
    take(n, tone) {
      const at = rgb.length / 3;
      for (let i = 0; i < n; i++) rgb.push(...tone);
      return at;
    },
    quad(a, b, c, d) {
      index.push(a, c, b, b, c, d);
    },
    // How much of the mesh there is up to here.
    mark: () => ({ points: rgb.length / 3, corners: index.length }),
    store(k, p) {
      pos[k * 3] = p.x;
      pos[k * 3 + 1] = p.y;
      pos[k * 3 + 2] = p.z;
    },

    finish() {
      pos = new Float32Array(rgb.length);
      nor = new Float32Array(rgb.length);
      geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
      geometry.setAttribute('normal', new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage));
      geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
      geometry.setIndex(index);
      return geometry;
    },

    // Fresh normals for everything up to a mark. What lies behind it is not
    // drawn at all.
    light({ points, corners }) {
      nor.fill(0);
      const tri = geometry.index.array;
      for (let i = 0; i < corners; i += 3) {
        const p = tri[i] * 3,
          q = tri[i + 1] * 3,
          r = tri[i + 2] * 3;
        const ux = pos[q] - pos[p],
          uy = pos[q + 1] - pos[p + 1],
          uz = pos[q + 2] - pos[p + 2],
          vx = pos[r] - pos[p],
          vy = pos[r + 1] - pos[p + 1],
          vz = pos[r + 2] - pos[p + 2];
        const nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        nor[p] += nx;
        nor[p + 1] += ny;
        nor[p + 2] += nz;
        nor[q] += nx;
        nor[q + 1] += ny;
        nor[q + 2] += nz;
        nor[r] += nx;
        nor[r + 1] += ny;
        nor[r + 2] += nz;
      }
      for (let i = 0; i < points * 3; i += 3) {
        const l = sqrt(nor[i] ** 2 + nor[i + 1] ** 2 + nor[i + 2] ** 2) || 1;
        nor[i] /= l;
        nor[i + 1] /= l;
        nor[i + 2] /= l;
      }
      geometry.attributes.position.needsUpdate = geometry.attributes.normal.needsUpdate = true;
      geometry.setDrawRange(0, corners);
    },
  };
}
