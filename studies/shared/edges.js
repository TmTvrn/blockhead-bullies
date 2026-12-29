import * as T from 'three';

// How sharply every point of a mesh bends: up to 1 on edges and tips that stick
// out, down to -1 in hollows. `lo` and `hi` are one over the radius of the bend.
export function edges(g, lo, hi) {
  const P = g.attributes.position,
    N = g.attributes.normal,
    I = g.index.array,
    n = P.count,
    sum = new Float32Array(n),
    hits = new Float32Array(n),
    a = new T.Vector3(),
    b = new T.Vector3(),
    k = new T.Vector3();
  const pair = (i, j) => {
    a.fromBufferAttribute(P, i);
    b.fromBufferAttribute(P, j).sub(a);
    const l = b.lengthSq();
    if (l < 1e-9) return;
    sum[i] += (-2 * b.dot(k.fromBufferAttribute(N, i))) / l;
    hits[i]++;
  };
  let e;
  for (let t = 0; t < I.length; t += 3)
    for (let c = 0; c < 3; c++) {
      pair(I[t + c], I[t + ((c + 1) % 3)]);
      pair(I[t + c], I[t + ((c + 2) % 3)]);
    }
  e = sum.map((x, i) => {
    x /= hits[i] || 1;
    return x > 0 ? Math.min(1, Math.max(0, (x - lo) / (hi - lo))) : Math.max(-1, x / hi);
  });
  g.setAttribute('edge', new T.BufferAttribute(e, 1));
  return g;
}
