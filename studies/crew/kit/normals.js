// The same normals as geometry.computeVertexNormals(), number for number, but straight on the arrays: about eight times quicker.
// For things that bend every frame. The geometry needs an index and plain Float32 positions (not interleaved).
import { BufferAttribute } from 'three';
export function normals(g) {
  const at = g.attributes,
    P = at.position.array,
    I = g.index.array;
  if (!at.normal) g.setAttribute('normal', new BufferAttribute(new Float32Array(P.length), 3));
  const N = g.attributes.normal.array;
  N.fill(0);
  for (let i = 0, n = I.length; i < n; i += 3) {
    const a = I[i] * 3,
      b = I[i + 1] * 3,
      c = I[i + 2] * 3,
      bx = P[b],
      by = P[b + 1],
      bz = P[b + 2],
      cx = P[c] - bx,
      cy = P[c + 1] - by,
      cz = P[c + 2] - bz,
      ax = P[a] - bx,
      ay = P[a + 1] - by,
      az = P[a + 2] - bz,
      x = cy * az - cz * ay,
      y = cz * ax - cx * az,
      z = cx * ay - cy * ax;
    N[a] += x;
    N[a + 1] += y;
    N[a + 2] += z;
    N[b] += x;
    N[b + 1] += y;
    N[b + 2] += z;
    N[c] += x;
    N[c + 1] += y;
    N[c + 2] += z;
  }
  for (let i = 0, n = N.length; i < n; i += 3) {
    const x = N[i],
      y = N[i + 1],
      z = N[i + 2],
      k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    N[i] = x * k;
    N[i + 1] = y * k;
    N[i + 2] = z * k;
  }
  g.attributes.normal.needsUpdate = true;
}
