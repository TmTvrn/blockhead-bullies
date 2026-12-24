// Solids for the floor: a surface-nets mesher that may close on itself along x, and the rim of the hole.
import * as T from 'three';
import { HOLE, SHOT } from './place.js';

const { min, max, abs, hypot, floor, ceil, cos, sin, PI, exp } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const ease = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
const hash = (i, j, k) => {
  const x = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return x - floor(x);
};
export function noise(x, y = 0, z = 0) {
  const i = floor(x), j = floor(y), k = floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), m = (a, b, t) => a + (b - a) * t;
  const f = (c) => m(m(hash(i, j, c), hash(i + 1, j, c), u), m(hash(i, j + 1, c), hash(i + 1, j + 1, c), u), v);
  return m(f(k), f(k + 1), w);
}
export const melt = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
export const rng = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

// f(x, y, z) < 0 is inside. With `wrap` the grid closes on itself along x, which must then run from 0 to hi[0].
export function nets(f, lo, hi, step, wrap = false) {
  const nx = wrap ? Math.round(hi[0] / step) : ceil((hi[0] - lo[0]) / step) + 1,
    sx = wrap ? hi[0] / nx : step,
    ny = ceil((hi[1] - lo[1]) / step) + 1,
    nz = ceil((hi[2] - lo[2]) / step) + 1,
    at = (i, j, k) => (wrap ? (i + nx) % nx : i) + nx * (j + ny * k),
    d = new Float32Array(nx * ny * nz),
    id = new Int32Array(nx * ny * nz).fill(-1),
    pos = [], nor = [], index = [], e = step * 0.3;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[at(i, j, k)] = f(lo[0] + i * sx, lo[1] + j * step, lo[2] + k * step);
  const grad = (x, y, z) => [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)].map((v) => v / (2 * e));
  const ends = wrap ? nx : nx - 1;
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < ends; i++) {
        let x = 0, y = 0, z = 0, m = 0;
        for (let c = 0; c < 8; c++)
          for (let b = 1; b < 8; b <<= 1) {
            if (c & b) continue;
            const o = c | b,
              da = d[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))],
              db = d[at(i + (o & 1), j + ((o >> 1) & 1), k + (o >> 2))];
            if (da < 0 === db < 0) continue;
            const t = da / (da - db);
            x += (c & 1) + (b === 1 ? t : 0);
            y += ((c >> 1) & 1) + (b === 2 ? t : 0);
            z += (c >> 2) + (b === 4 ? t : 0);
            m++;
          }
        if (!m) continue;
        let p = [lo[0] + (i + x / m) * sx, lo[1] + (j + y / m) * step, lo[2] + (k + z / m) * step], g;
        for (let r = 0; r < 2; r++) {
          g = grad(...p);
          const l = max(hypot(...g), 0.3), v = clamp(f(...p) / l, -step, step) * 0.9;
          p = p.map((c, q) => c - (g[q] / l) * v);
        }
        g = grad(...p);
        id[at(i, j, k)] = pos.length / 3;
        pos.push(...p);
        nor.push(...g);
      }
  const quad = (a, b, c, q, flip) => (flip ? index.push(a, c, b, a, q, c) : index.push(a, b, c, a, c, q));
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < ends; i++) {
        const s = d[at(i, j, k)] < 0, w = wrap || i > 0;
        if (j && k && s !== d[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
        if (w && k && s !== d[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
        if (w && j && s !== d[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
      }
  return { pos, nor, index };
}

// ---- the rim, as a closed line with a direction outward. r runs outward from it, s along it.
const N = 1200,
  line = new T.CatmullRomCurve3(HOLE.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal');
line.arcLengthDivisions = 1200;
export const LONG = line.getLength();
const P = line.getSpacedPoints(N).slice(0, N);
const turn = (() => {
  let a = 0;
  P.forEach((p, i) => (a += p.x * P[(i + 1) % N].z - P[(i + 1) % N].x * p.z));
  return a > 0 ? 1 : -1;
})();
const OUT = P.map((p, i) => {
  const a = P[(i + N - 12) % N], b = P[(i + 12) % N], l = hypot(b.x - a.x, b.z - a.z);
  return [(turn * (b.z - a.z)) / l, (-turn * (b.x - a.x)) / l];
});
export function rim(s, r = 0) {
  const u = ((((s / LONG) * N) % N) + N) % N, i = floor(u) % N, j = (i + 1) % N, t = u - floor(u),
    nx = OUT[i][0] * (1 - t) + OUT[j][0] * t, nz = OUT[i][1] * (1 - t) + OUT[j][1] * t;
  return { x: P[i].x * (1 - t) + P[j].x * t + nx * r, z: P[i].z * (1 - t) + P[j].z * t + nz * r, nx, nz };
}
// How far outside the rim a point lies, less than nothing over the hole.
export function away(x, z) {
  let best = 1e9, at = 0;
  for (let i = 0; i < N; i += 4) {
    const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2;
    if (d < best) ((best = d), (at = i));
  }
  return Math.sqrt(best) * ((x - P[at].x) * OUT[at][0] + (z - P[at].z) * OUT[at][1] < 0 ? -1 : 1);
}
// Where on the rim a drip hangs that the picture shows with its tip at a pixel: [s, height of the tip].
const see = (x, y, z) => {
  const c = cos(SHOT.pitch), s = sin(SHOT.pitch), Y = y - SHOT.eye, d = -z * c - Y * s;
  return [SHOT.w / 2 + (x * SHOT.f) / d, SHOT.h / 2 - ((Y * c - z * s) * SHOT.f) / d];
};
export function hang(px, py) {
  let best = 1e9, at = null;
  for (let i = 0; i < N; i += 2) {
    const s = (i / N) * LONG, q = rim(s, -0.08);
    if (q.nz > 0.35) continue; // the near side turns its back
    const e = abs(see(q.x, -0.3, q.z)[0] - px);
    if (e < best) ((best = e), (at = [s, q]));
  }
  let y = -0.4;
  while (y > -2.6 && see(at[1].x, y, at[1].z)[1] < py) y -= 0.02;
  return [at[0], y];
}

// The slab with its melted edge and all its drips, one smooth solid.
export function meltedRim(slime, step = 0.0715) {
  const r = rng(77), drips = [];
  const drip = (s, tip, a, b, big) => ((a *= big ? 1 : 1.3), (b *= big ? 1 : 1.3)) && drips.push({ s, tip, a, b, big, lean: (r() - 0.5) * 0.08, in: 0.02 + r() * 0.06, drop: b * (1.12 + r() * 0.25) });
  // [pixel, pixel of the tip, half width at the root, at the tip]
  for (const [px, py, a, b] of [[702, 915, 0.16, 0.07], [772, 934, 0.34, 0.125], [735, 870, 0.12, 0.07], [905, 880, 0.27, 0.085], [970, 838, 0.1, 0.055], [985, 826, 0.12, 0.08], [1034, 850, 0.17, 0.08], [1122, 799, 0.26, 0.095], [1160, 777, 0.13, 0.075], [1194, 746, 0.1, 0.07], [1262, 797, 0.27, 0.1], [1232, 757, 0.1, 0.07], [1314, 790, 0.12, 0.075], [1352, 864, 0.12, 0.075], [1404, 826, 0.11, 0.07]]) drip(...hang(px, py), a, b);
  const main = hang(1376, 900)[0];
  drip(main, slime - 0.12, 0.44, 0.1);
  const near = (s) => drips.some((d) => abs(((s - d.s + LONG * 1.5) % LONG) - LONG / 2) < 0.42);
  const from = hang(1535, 850)[0], to = hang(694, 900)[0], dir = turnWay(from, main);
  for (let s = 0.3 + r(); s < LONG; s += 0.55 + r() * 1.3) {
    // The rest of the way round, where the picture does not look.
    const at = from + dir * s;
    if (abs((((at - to) % LONG) + LONG) % LONG) < 0.6 || near(at)) continue;
    { const q = rim(at, -0.08), [x] = see(q.x, -0.3, q.z); if (q.nz <= 0.35 && x > 690 && x < 1545) continue; }
    if (s > LONG * 0.62) break;
    const a = 0.1 + r() * 0.15;
    drip((at + LONG) % LONG, -0.75 - r() * r() * 1.2, a, max(0.075, a * 0.45));
  }
  const bins = Array.from({ length: 256 }, () => []);
  for (const d of drips) {
    const w = (d.a + 0.7) / LONG;
    for (let i = floor((d.s / LONG - w) * 256); i <= (d.s / LONG + w) * 256; i++) bins[(i + 512) % 256].push(d);
  }
  const wave = (s, k, o) => {
    // Noise that meets itself after one round.
    const a = (s / LONG) * 2 * PI;
    return noise(cos(a) * k + 20, sin(a) * k + 20, o) - 0.5;
  };
  const swell = Float32Array.from({ length: 1025 }, (_, i) => 0.1 + 0.03 * wave((i / 1024) * LONG, 9, 1) + 0.02 * wave((i / 1024) * LONG, 24, 4)),
    thick = Float32Array.from({ length: 1025 }, (_, i) => 0.66 + 0.14 * wave((i / 1024) * LONG, 8, 7) + 0.09 * wave((i / 1024) * LONG, 22, 9));
  const pick = (a, s) => {
    const u = clamp((((s % LONG) + LONG) % LONG) / LONG) * 1024, i = min(1023, floor(u));
    return a[i] + (a[i + 1] - a[i]) * (u - i);
  };
  const solid = (s, y, q) => {
    const out = pick(swell, s), h = pick(thick, s), top = -0.016 * ease(0.42, 0.7, q) + 0.012 * exp(-(((q - 0.02) / 0.16) ** 2));
    // A slab with a round nose.
    const R = min(0.13, h * 0.45), dx = R - out - q, dy = abs(y - top + h / 2) - h / 2 + R;
    let d = hypot(max(dx, 0), max(dy, 0)) + min(max(dx, dy), 0) - R;
    const u = (((s % LONG) + LONG) % LONG) / LONG;
    for (const o of bins[min(255, floor(u * 256))]) {
      let ds = s - o.s;
      ds -= LONG * Math.round(ds / LONG);
      const t = clamp((y + 0.22) / (o.tip + 0.22)), px = ds - o.lean * t, pz = q - (o.in - out + 0.17 - 0.1 * t);
      const y0 = -max(0.22, o.a * 1.1), yy = clamp(y, o.tip + o.drop, y0), n = o.big ? 1.5 : 0.75;
      let w = o.b + (o.a - o.b) * (1 - clamp((yy - y0) / (o.tip - y0))) ** (n * 2);
      if (o.big) w += 0.12 * ease(slime + 0.4, slime, y);
      let e = (hypot(px, pz, y - yy) - w) * 0.92;
      e = melt(e, hypot(px, pz, y - (o.tip + o.drop)) - o.drop, 0.08);
      d = melt(d, e, 0.12 + 0.24 * ease(-1.0, -0.5, y));
    }
    return d;
  };
  const m = nets(solid, [0, slime - 0.3, -0.78], [LONG, 0.16, 0.72], step, true),
    g = new T.BufferGeometry(), n = m.pos.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), lip = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [s, y, q] = m.pos.slice(i * 3, i * 3 + 3), [gs, gy, gr] = m.nor.slice(i * 3, i * 3 + 3), o = rim(s, q), p1 = rim(s + 0.05, q), p0 = rim(s - 0.05, q),
      l = hypot(p1.x - p0.x, p1.z - p0.z) / 0.1, tx = (p1.x - p0.x) / (0.1 * l * l), tz = (p1.z - p0.z) / (0.1 * l * l);
    const a = tx * gs + o.nx * gr, b = gy, c = tz * gs + o.nz * gr, k = hypot(a, b, c) || 1;
    pos.set([o.x, y, o.z], i * 3);
    nor.set([a / k, b / k, c / k], i * 3);
    // Above 1: how close to the lower edge or to the tip of a drip, where the lime gathers.
    let tip = ease(pick(thick, s) - 0.16, pick(thick, s) + 0.02, -y) * 0.5;
    for (const d of bins[min(255, floor(((((s % LONG) + LONG) % LONG) / LONG) * 256))]) {
      let ds = s - d.s;
      ds -= LONG * Math.round(ds / LONG);
      const w = 1 - ease(d.a * 0.9 + 0.02, d.a * 1.3 + 0.12, abs(ds)), low = clamp(y / d.tip);
      tip = tip * (1 - w) + w * ease(0.35, 1, low) * ease(0.3, 0.75, -y);
    }
    lip[i] = 1 - ease(-0.02, 0.4, q) * ease(-0.12, -0.02, y) + tip;
  }
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  g.setAttribute('lip', new T.BufferAttribute(lip, 1));
  // Which way round the faces look depends on which way round the rim runs.
  const v = (i) => new T.Vector3().fromArray(pos, i * 3), idx = m.index;
  let same = 0;
  for (let i = 0; i < 300; i += 3) {
    const a = v(idx[i]), f = v(idx[i + 1]).sub(a).cross(v(idx[i + 2]).sub(a));
    same += Math.sign(f.dot(new T.Vector3().fromArray(nor, idx[i] * 3)));
  }
  if (same < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  g.setIndex(idx);
  return { g, screw: main, face: (s, y) => { let q = -0.7; while (q < 0.3 && solid(s, y, q) > 0) q += 0.01; return q; } };
}
// The way along the rim from a that leads away from b.
function turnWay(a, b) {
  let d = b - a;
  d -= LONG * Math.round(d / LONG);
  return d > 0 ? -1 : 1;
}
