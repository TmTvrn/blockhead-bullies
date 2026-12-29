// Cuts what stands still into pieces the camera can skip. In: one long geometry of one material. Out: [{ geometry, coarse, coarsest, faint, tier, sphere }]; the last three = the same with fewer triangles, for far away (or null).
// It finds what hangs together (a screw, a rail, a deck), sorts it by size into tiers and by place into cells. Small things are only drawn when near.
import { BufferAttribute, BufferGeometry } from 'three';
import { fewer } from './fewer.js';
// up to this radius (m), size of a cell (m), throws a shadow
export const TIERS = [
  [0.07, 14, false],
  [0.16, 16, false],
  [0.35, 24, true],
  [0.9, 32, true],
  [Infinity, 34, true],
];
// In a herd (view/engine/herd.js) a piece costs hardly anything, so the cells may be small.
const HERD = [10, 10, 14, 18, 22];
// ... and each of these falls apart again into halves for the picture. Whether it is there and throws a shadow is asked of the whole one, or small things would go sooner.
const HALF = 2;
// How far the versions of a piece may be off, in metres: never more than about a pixel from where they are used (view/engine/kit.js).
const ERRORS = [0.003, 0.012, 0.04, 0.1];
export const FROM = [0, 24, 55, 95]; // from so many metres on, on the highest quality
// How far something of this radius is drawn: always about the same size on the screen when it goes. From 1.3 m on: always.
export const reachOf = (r) => (r > 1.3 ? Infinity : 7 + r * 85);
const { floor, hypot, imul, max, min, round } = Math;
export function chunks(g, herd) {
  const P = g.attributes.position.array,
    A = g.attributes.normal.array,
    E = g.attributes.edge.array,
    I = g.index.array,
    n = P.length / 3,
    up = new Int32Array(n);
  let bits = 4;
  while (1 << bits < n * 2) bits++;
  // Corners at the same place belong together, also where a hard edge doubled them.
  const table = new Int32Array(1 << bits).fill(-1),
    mask = (1 << bits) - 1,
    K = 2000;
  for (let i = 0; i < n; i++) {
    const a = round(P[i * 3] * K),
      b = round(P[i * 3 + 1] * K),
      c = round(P[i * 3 + 2] * K);
    let h = imul(a, 73856093) ^ imul(b, 19349663) ^ imul(c, 83492791);
    h = (h ^ (h >>> 15)) & mask;
    for (;;) {
      const j = table[h];
      if (j < 0) {
        table[h] = i;
        up[i] = i;
        break;
      }
      if (round(P[j * 3] * K) === a && round(P[j * 3 + 1] * K) === b && round(P[j * 3 + 2] * K) === c) {
        up[i] = j;
        break;
      }
      h = (h + 1) & mask;
    }
  }
  const root = (i) => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    },
    join = (a, b) => {
      a = root(a);
      b = root(b);
      if (a !== b) up[max(a, b)] = min(a, b);
    };
  for (let t = 0; t < I.length; t += 3) {
    join(I[t], I[t + 1]);
    join(I[t], I[t + 2]);
  }
  const box = new Map();
  for (let i = 0; i < n; i++) {
    const r = root(i);
    let b = box.get(r);
    if (!b) box.set(r, (b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, null]));
    for (let k = 0; k < 3; k++) {
      const v = P[i * 3 + k];
      if (v < b[k]) b[k] = v;
      if (v > b[k + 3]) b[k + 3] = v;
    }
  }
  // Where little stands, the cells are wider: a draw costs about as much as some thousand triangles.
  const load = TIERS.map(() => 0),
    places = TIERS.map(() => new Set()),
    sort = (b) => {
      const r = hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2;
      return TIERS.findIndex((q) => r <= q[0]);
    };
  for (const b of box.values()) {
    const i = sort(b),
      c = TIERS[i][1];
    places[i].add([0, 1, 2].map((k) => floor((b[k] + b[k + 3]) / 2 / c)).join());
  }
  for (let t = 0; t < I.length; t += 3) load[sort(box.get(root(I[t])))]++;
  const size = TIERS.map((t, i) =>
    herd ? HERD[i] : t[1] * max(1, min(i > 3 ? 2.2 : 5, Math.sqrt((3000 * places[i].size) / max(1, load[i])))),
  );
  const cells = new Map(),
    cellOf = (tier, at, x, y, z) => {
      const whole = tier + '|' + at,
        half = size[tier] / HALF,
        key = herd ? `${whole}|${floor(x / half)},${floor(y / half)},${floor(z / half)}` : whole;
      let cell = cells.get(key);
      if (!cell) cells.set(key, (cell = { tier, whole, tris: [] }));
      return cell;
    };
  for (const b of box.values()) {
    const r = hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2,
      tier = TIERS.findIndex((t) => r <= t[0]),
      c = size[tier],
      long = r > c,
      mid = [0, 1, 2].map((k) => (b[k] + b[k + 3]) / 2);
    b[7] = long ? null : mid.map((v) => floor(v / c)).join();
    b[6] = long || (herd && r > c / HALF) ? null : cellOf(tier, b[7], ...mid);
  }
  for (let t = 0; t < I.length; t += 3) {
    const b = box.get(root(I[t]));
    let to = b[6];
    if (!to) {
      // What is longer than a cell is cut where the cells end.
      const mid = [0, 1, 2].map((k) => (P[I[t] * 3 + k] + P[I[t + 1] * 3 + k] + P[I[t + 2] * 3 + k]) / 3);
      to = cellOf(TIERS.length - 1, b[7] ?? mid.map((v) => floor(v / size.at(-1))).join(), ...mid);
    }
    to.tris.push(t);
  }
  const now = new Int32Array(n).fill(-1),
    out = [];
  for (const { tier, whole, tris } of cells.values()) {
    const used = [],
      index = new Uint32Array(tris.length * 3);
    let w = 0;
    for (const t of tris)
      for (let k = 0; k < 3; k++) {
        const v = I[t + k];
        if (now[v] < 0) {
          now[v] = used.length;
          used.push(v);
        }
        index[w++] = now[v];
      }
    const p = new Float32Array(used.length * 3),
      a = new Float32Array(used.length * 3),
      e = new Float32Array(used.length);
    used.forEach((v, i) => {
      for (let k = 0; k < 3; k++) {
        p[i * 3 + k] = P[v * 3 + k];
        a[i * 3 + k] = A[v * 3 + k];
      }
      e[i] = E[v];
      now[v] = -1;
    });
    if (!tris.length) continue;
    const o = new BufferGeometry();
    o.setAttribute('position', new BufferAttribute(p, 3));
    o.setAttribute('normal', new BufferAttribute(a, 3));
    o.setAttribute('edge', new BufferAttribute(e, 1));
    o.setIndex(new BufferAttribute(used.length < 65536 ? new Uint16Array(index) : index, 1));
    o.computeBoundingSphere();
    o.computeBoundingBox();
    // Each version is made of the one before it, and only as far away as something of this size is drawn at all.
    const reach = reachOf(TIERS[tier][0]);
    let last = o;
    const [fine, coarse, coarsest, faint] = ERRORS.map((e, i) => {
      if (tris.length <= 20 || reach <= FROM[i]) return null;
      const less = lighter(last, e);
      if (less) last = less;
      return less;
    });
    out.push({
      geometry: fine ?? o,
      coarse,
      coarsest,
      faint,
      tier,
      whole,
      sphere: o.boundingSphere,
      tris: tris.length,
    });
  }
  return out;
}
// The same with fewer triangles: error = how far it may be off in metres, size = how many metres a unit of the shape is. null = not worth it.
export function lighter(g, error, size = 1) {
  const index = fewer(g, error / size, size);
  if (index === undefined) return error > 0.01 ? coarser(g, (error * 8) / size) : null;
  if (!index) return null;
  const o = new BufferGeometry();
  for (const name in g.attributes) o.setAttribute(name, g.attributes[name]);
  o.setIndex(new BufferAttribute(g.attributes.position.count < 65536 ? new Uint16Array(index) : index, 1));
  o.boundingSphere = g.boundingSphere;
  o.boundingBox = g.boundingBox;
  return o;
}
// Corners in the same little cube move to one place, so nothing tears; triangles that lost a corner go. null = not worth it.
function coarser(g, grid) {
  const P = g.attributes.position.array,
    A = g.attributes.normal.array,
    E = g.attributes.edge.array,
    I = g.index?.array ?? [...Array(g.attributes.position.count).keys()],
    n = P.length / 3,
    to = new Int32Array(n),
    cubes = new Map(),
    cube = [],
    seen = new Map(),
    p = [],
    a = [],
    e = [],
    k = [];
  for (let i = 0; i < n; i++) {
    const at =
      ((round(P[i * 3] / grid) + 4096) * 8192 + round(P[i * 3 + 1] / grid) + 4096) * 8192 +
      round(P[i * 3 + 2] / grid) +
      4096;
    let c = cubes.get(at);
    if (c === undefined) cubes.set(at, (c = [cubes.size, 0, 0, 0, 0]));
    c[1] += P[i * 3];
    c[2] += P[i * 3 + 1];
    c[3] += P[i * 3 + 2];
    c[4]++;
    const key = c[0] * 27 + (round(A[i * 3]) + 1) * 9 + (round(A[i * 3 + 1]) + 1) * 3 + round(A[i * 3 + 2]) + 1;
    let v = seen.get(key);
    if (v === undefined) {
      seen.set(key, (v = e.length));
      cube.push(c);
      a.push(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]);
      e.push(E[i]);
    }
    to[i] = v;
  }
  for (const c of cube) p.push(c[1] / c[4], c[2] / c[4], c[3] / c[4]);
  for (let t = 0; t < I.length; t += 3) {
    const u = to[I[t]],
      v = to[I[t + 1]],
      w = to[I[t + 2]];
    if (cube[u] !== cube[v] && cube[v] !== cube[w] && cube[u] !== cube[w]) k.push(u, v, w);
  }
  if (k.length > I.length * 0.75 || k.length < 12) return null;
  const o = new BufferGeometry();
  o.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  o.setAttribute('normal', new BufferAttribute(new Float32Array(a), 3));
  o.setAttribute('edge', new BufferAttribute(new Float32Array(e), 1));
  o.setIndex(k);
  o.boundingSphere = g.boundingSphere;
  return o;
}
