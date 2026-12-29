// Soft shade in corners and under overhangs, worked out once while he loads.
// The parts are filled into a grid of small cubes, then every point of a mesh
// looks around with a few short rays. `shade` is 0 in the open and 1 when buried.
import * as T from 'three';

const CELL = 0.042,
  RAYS = 26,
  REACH = 0.75;
const dirs = Array.from({ length: RAYS }, (_, i) => {
  const y = 1 - (2 * i + 1) / RAYS,
    r = Math.sqrt(1 - y * y),
    a = i * 2.39996;
  return new T.Vector3(r * Math.cos(a), y, r * Math.sin(a));
});

// `blockers` throw shade, `takers` receive it. World matrices must be up to date.
export function shade(blockers, takers) {
  const box = new T.Box3();
  for (const m of blockers) box.expandByObject(m);
  box.expandByScalar(CELL * 2);
  const lo = box.min,
    [nx, ny, nz] = ['x', 'y', 'z'].map((k) => Math.ceil((box.max[k] - lo[k]) / CELL)),
    full = new Uint8Array(nx * ny * nz),
    at = (x, y, z) => {
      const i = ((x - lo.x) / CELL) | 0,
        j = ((y - lo.y) / CELL) | 0,
        k = ((z - lo.z) / CELL) | 0;
      return x < lo.x || y < lo.y || z < lo.z || i >= nx || j >= ny || k >= nz ? -1 : i + nx * (j + ny * k);
    },
    [a, b, c, p, n] = Array.from({ length: 5 }, () => new T.Vector3());
  for (const m of blockers) {
    const P = m.geometry.attributes.position,
      I = m.geometry.index.array;
    for (let t = 0; t < I.length; t += 3) {
      a.fromBufferAttribute(P, I[t]).applyMatrix4(m.matrixWorld);
      b.fromBufferAttribute(P, I[t + 1])
        .applyMatrix4(m.matrixWorld)
        .sub(a);
      c.fromBufferAttribute(P, I[t + 2])
        .applyMatrix4(m.matrixWorld)
        .sub(a);
      const s = Math.ceil(Math.max(b.length(), c.length(), p.subVectors(b, c).length()) / (CELL * 0.8));
      for (let u = 0; u <= s; u++)
        for (let v = 0; v <= s - u; v++) {
          p.copy(a)
            .addScaledVector(b, u / s)
            .addScaledVector(c, v / s);
          const q = at(p.x, p.y, p.z);
          if (q >= 0) full[q] = 1;
        }
    }
  }
  const turn = new T.Matrix3();
  for (const m of takers) {
    const P = m.geometry.attributes.position,
      N = m.geometry.attributes.normal,
      out = new Float32Array(P.count);
    turn.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
      n.fromBufferAttribute(N, i).applyMatrix3(turn).normalize();
      p.addScaledVector(n, CELL * 1.7);
      let hit = 0,
        sum = 0;
      for (const d of dirs) {
        const w = d.dot(n);
        if (w < 0.12) continue;
        sum += w;
        for (let r = CELL; r < REACH; r += CELL) {
          const q = at(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r);
          if (q < 0) break;
          if (full[q]) {
            hit += w * (1 - (r / REACH) ** 2);
            break;
          }
        }
      }
      out[i] = hit / sum;
    }
    m.geometry.setAttribute('shade', new T.BufferAttribute(out, 1));
  }
}
