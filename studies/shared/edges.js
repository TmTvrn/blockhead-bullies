import * as T from 'three';

// How sharply every point of a mesh bends: up to 1 on edges and tips that stick
// out, down to -1 in hollows. `lo` and `hi` are one over the radius of the bend.
export function edges(g, lo, hi) {
  const n = g.attributes.position.count,
    P = g.attributes.position.array,
    N = g.attributes.normal.array,
    I = g.index.array,
    sum = new Float32Array(n),
    hits = new Float32Array(n);
  const pair = (i, j) => {
    const p = i * 3,
      q = j * 3,
      x = P[q] - P[p],
      y = P[q + 1] - P[p + 1],
      z = P[q + 2] - P[p + 2],
      l = x * x + y * y + z * z;
    if (l < 1e-9) return;
    sum[i] += (-2 * (x * N[p] + y * N[p + 1] + z * N[p + 2])) / l;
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
