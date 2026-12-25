// The orange toy track: the road of the whole lap, its two rails with rolled tops, and the clips that hold the pieces together.
import { INNER, M, OUTER, PAIRS, near, top } from '../../layout.js';
import { outline, sweep } from '../../kit/sweep.js';
export const info = { id: 'track', size: [27, 4, 20], triangles: 90000 };
const { hypot, min, max } = Math, smooth = (a, b, x) => ((x = min(1, max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const PIECE = 2.6, HIGH = 0.262, WIDE = 0.19;
export function make({ T, own }) {
  const parts = [], V = (x, y, z) => new T.Vector3(x, y, z), N = PAIRS.length, ACROSS = [0, 0.03, 0.09, 0.18, 0.3, 0.44, 0.58, 0.72, 0.84, 0.93, 0.98, 1];
  // ---- the road
  const P = [], No = [], W = [], I = [], C = ACROSS.length; let run = 0, last = null; const runs = [];
  for (let i = 0; i <= N; i++) {
    const [a, b] = PAIRS[i % N], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (last) run += hypot(m[0] - last[0], m[1] - last[1]); last = m; runs.push(run); const wide = hypot(b[0] - a[0], b[1] - a[1]);
    for (const u of ACROSS) { const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, e = 0.02, n = V((top(x - e, z) - top(x + e, z)) / (2 * e), 1, (top(x, z - e) - top(x, z + e)) / (2 * e)).normalize(); P.push(x, top(x, z), z); No.push(n.x, n.y, n.z); W.push(run, u * wide, 1); }
    if (i) for (let k = 1; k < C; k++) { const p = (i - 1) * C + k - 1, q = p + C; for (const [r, s, t] of [[p, p + 1, q + 1], [p, q + 1, q]]) { const c = (P[3 * s + 2] - P[3 * r + 2]) * (P[3 * t] - P[3 * r]) - (P[3 * s] - P[3 * r]) * (P[3 * t + 2] - P[3 * r + 2]); c > 0 ? I.push(r, s, t) : I.push(r, t, s); } }
  }
  const g = new T.BufferGeometry(); for (const [k, a, q] of [['position', P, 3], ['normal', No, 3], ['way', W, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, q)); g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1)); g.setIndex(I); parts.push(own('track', 'road', g));
  // ---- joints between the pieces: a dark gap with a lip on both sides, straight across the road
  const at = (r, u, up) => { let i = runs.findIndex((q) => q > r); i = max(1, i < 0 ? N : i); const t = (r - runs[i - 1]) / (runs[i] - runs[i - 1] || 1), [a, b] = PAIRS[i - 1], [c, d] = PAIRS[i % N], x = (a[0] + (b[0] - a[0]) * u) * (1 - t) + (c[0] + (d[0] - c[0]) * u) * t, z = (a[1] + (b[1] - a[1]) * u) * (1 - t) + (c[1] + (d[1] - c[1]) * u) * t; return V(x, top(x, z) + up, z); };
  const J = { dark: { p: [], i: [] }, track: { p: [], i: [], e: [] } }, joints = []; for (let r = PIECE * 0.5; r < run - 0.5; r += PIECE) joints.push(r);
  for (const r of joints) for (const [k, off, ups, e] of [['dark', [-0.0035, 0.0035], [0.0012, 0.0012], [0, 0]], ['track', [-0.016, -0.0035], [0.0004, 0.0022], [0, 1]], ['track', [0.0035, 0.016], [0.0022, 0.0004], [1, 0]]]) {
    const o = J[k], base = o.p.length / 3; for (let s = 0; s <= 24; s++) off.forEach((d, j) => { const q = at(r + d, s / 24, ups[j]); o.p.push(q.x, q.y, q.z); o.e?.push(e[j]); });
    for (let s = 0; s < 24; s++) { const q = base + 2 * s; o.i.push(q, q + 1, q + 3, q, q + 3, q + 2); }
  }
  for (const [k, o] of Object.entries(J)) {
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); q.setAttribute('edge', new T.Float32BufferAttribute(o.e ?? new Float32Array(o.p.length / 3), 1)); q.setIndex(o.i); q.computeVertexNormals();
    const n = q.attributes.normal; if (n.getY(2) < 0) { for (let j = 0; j < o.i.length; j += 3) [o.i[j], o.i[j + 1]] = [o.i[j + 1], o.i[j]]; q.setIndex(o.i); q.computeVertexNormals(); } parts.push(own(k, 'joints ' + k, q));
  }
  // ---- rails: hollow profile from its foot over the rolled top and down outside, under the road
  const RAIL = outline([[-0.012, -0.05], [-0.012, 0.012, 0.012, 2, 0], [0, 0.03, 0.02, 2, 0], [0, HIGH, 0.03, 6, 1], [WIDE, HIGH, 0.03, 6, 1], [WIDE, 0.075, 0.006, 2, 0.6], [WIDE + 0.014, 0.066, 0.006, 2, 0.8], [WIDE + 0.014, -0.13, 0.03, 3, 0.8], [0.1, -0.16, 0.02, 2, 0], [-0.56, -0.16]], true);
  const low = (x, z) => 1 - 0.42 * smooth(-21, -18, z / M) * smooth(-6.5, -8.5, z / M) * smooth(20, 15, x / M), back = (x, z) => 1 - 0.5 * smooth(-17.5, -20, z / M) * smooth(-9, -4, x / M) * smooth(22, 16, x / M), clips = [];
  for (const [c, side, tall, name] of [[OUTER, 1, back, 'outer'], [INNER, -1, low, 'inner']]) {
    const frame = (i) => { const [x, z] = c.points[i % c.n], [nx, nz] = c.normal[i % c.n]; return { at: V(x, top(x, z), z), side: V(-nx * side, 0, -nz * side), up: V(0, tall(x, z), 0), run: c.run[i] }; }; parts.push(sweep('rail', name + ' rail', RAIL, Array.from({ length: c.n + 1 }, (_, i) => frame(i))));
    // The clips of the picture first, then one at every joint on.
    const marks = name === 'outer' ? [[-2.98, -5.95], [-8.55, -14.9], [-13.6, -19.3]] : [[6.95, -10]], taken = marks.map(([x, z]) => near(name, side, x * M, z * M).run);
    for (let r = c.long / 40; r < c.long - 1; r += PIECE) if (!taken.some((t) => Math.abs(t - r) < 1.7) && !(name === 'outer' && c.points[c.run.findIndex((q) => q > r) - 1][1] < -17 * M && Math.abs(c.points[c.run.findIndex((q) => q > r) - 1][0]) < 16 * M)) taken.push(r);
    const CLIP = outline([[-0.032, -0.02, 0.008, 2, 0.6], [-0.032, HIGH + 0.03, 0.036, 6, 1], [WIDE + 0.034, HIGH + 0.03, 0.036, 6, 1], [WIDE + 0.034, -0.02, 0.008, 2, 0.6]]);
    for (const r of taken) {
      const long = 0.115, f = []; for (const [d, k] of [[-long, 0.955], [-long + 0.004, 0.982], [-long + 0.013, 1], [0, 1], [long - 0.013, 1], [long - 0.004, 0.982], [long, 0.955]]) {
        const s = (r + d + c.long) % c.long; let i = c.run.findIndex((q) => q > s) - 1; if (i < 0) i = 0; const t = (s - c.run[i]) / (c.run[i + 1] - c.run[i]), a = frame(i), b = frame(i + 1), q = { at: a.at.lerp(b.at, t), side: a.side.lerp(b.side, t).normalize(), up: a.up.lerp(b.up, t), run: r + d };
        const mid = q.at.clone().addScaledVector(q.side, WIDE / 2).addScaledVector(q.up, HIGH / 2); q.at.sub(mid).multiplyScalar(k).add(mid); q.side.multiplyScalar(k); q.up.multiplyScalar(k); f.push(q);
      }
      clips.push(sweep('clip', 'clip', CLIP, f, { caps: true, way: false }));
    }
  }
  parts.push(...clips); return { parts };
}
