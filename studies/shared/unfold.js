// Lays every painted part of him out flat in one square, so that one set of maps holds the whole toy.
// Each piece of skin is nearly flat, buried pieces get few texels, and the frame of the normal map is
// worked out in bake.js, so no seam can show between pieces.
// Turned rings and the spring wire (parts with `axisdir`) are unrolled into straight ribbons instead: their lines
// then run along the rows of the sheet, stay crisp, and turns that lie above each other never share a spot.
//   unfold(items, size, pad, known)      all at once
//   unfolding(items, size, pad, known)   the same as a generator that stops every few pieces; what it returns at the end is unfold()'s answer
// `known`: `placed` of an earlier answer for the same toy and size. Then nobody has to search again where the pieces go; if it does not fit, it counts for nothing.
// Written for speed: numbers in flat arrays, no objects in the inner loops. The sums are done in a fixed order, so the same toy always gives the very same sheet.
import * as T from 'three';
const { max, min, ceil, floor, abs, sin, cos, atan2, sqrt, PI } = Math;
const V = () => new T.Vector3(),
  turn = (a) => a - 2 * PI * Math.round(a / (2 * PI));
const ROUND = 1.92,
  LONG = 1.75,
  ALONG = 0.8,
  ACROSS = 1.3; // a ribbon goes this far around the section and around the ring (radians); its texels favour the way across the lines

// Buried pieces get few texels.
const near2 = (deep) => 1 - 0.7 * (min(1, max(0, (deep - 0.55) / 0.3)) || 0);

// Pairs of corners -> a number, for the edges of triangles.
let slots = 0,
  keyP = new Int32Array(0),
  keyQ = keyP,
  held = keyP;
const table = (n) => {
  let s = 64;
  while (s < n * 2) s *= 2;
  if (keyP.length < s) {
    keyP = new Int32Array(s);
    keyQ = new Int32Array(s);
    held = new Int32Array(s);
  }
  slots = s - 1;
  held.fill(-1, 0, s);
};
const slot = (p, q) => {
  let h = Math.imul(p, 0x9e3779b1) ^ Math.imul(q, 0x85ebca6b);
  h = (h ^ (h >>> 15)) & slots;
  while (held[h] >= 0 && (keyP[h] !== p || keyQ[h] !== q)) h = (h + 1) & slots;
  return h;
};
let spot = new Int32Array(0); // corner of the part -> its number in the piece at hand
const room = (n) => {
  if (spot.length < n) spot = new Int32Array(n);
};

// The ribbon of one piece: u runs along `axisdir`, v across it, as true to size as the piece allows (least squares over all edges).
function ribbon(list, I, A, X, W, ids) {
  const n = list.length,
    idx = new Int32Array(n * 3),
    e = new Float64Array(n * 9),
    m = ids.length;
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) idx[i * 3 + c] = spot[I[list[i] * 3 + c]];
  const u = new Float64Array(m),
    v = new Float64Array(m),
    diag = new Float64Array(m),
    bu = new Float64Array(m),
    bv = new Float64Array(m),
    done = new Uint8Array(m);
  for (let i = 0; i < n; i++) {
    const t = list[i];
    for (let c = 0; c < 3; c++) {
      const d = (c + 1) % 3,
        o = I[t * 3 + ((c + 2) % 3)] * 3,
        p = I[t * 3 + c] * 3,
        q = I[t * 3 + d] * 3;
      const ax = A[p] - A[o],
        ay = A[p + 1] - A[o + 1],
        az = A[p + 2] - A[o + 2];
      let bx = A[q] - A[o],
        by = A[q + 1] - A[o + 1],
        bz = A[q + 2] - A[o + 2];
      const cx = ay * bz - az * by,
        cy = az * bx - ax * bz,
        cz = ax * by - ay * bx,
        w = min(20, max(0.05, (ax * bx + ay * by + az * bz) / max(1e-12, sqrt(cx * cx + cy * cy + cz * cz))));
      bx -= ax;
      by -= ay;
      bz -= az;
      const du = bx * X[t * 3] + by * X[t * 3 + 1] + bz * X[t * 3 + 2],
        dv = bx * W[t * 3] + by * W[t * 3 + 1] + bz * W[t * 3 + 2],
        k = i * 9 + c * 3,
        x = idx[i * 3 + c],
        y = idx[i * 3 + d];
      e[k] = w;
      e[k + 1] = du;
      e[k + 2] = dv;
      diag[x] += w;
      diag[y] += w;
      bu[x] -= w * du;
      bu[y] += w * du;
      bv[x] -= w * dv;
      bv[y] += w * dv;
      // The list grew outwards, so walking it gives a good first guess.
      if (!i && !c) done[x] = 1;
      if (done[x] && !done[y]) ((u[y] = u[x] + du), (v[y] = v[x] + dv), (done[y] = 1));
      else if (done[y] && !done[x]) ((u[x] = u[y] - du), (v[x] = v[y] - dv), (done[x] = 1));
    }
  }
  const r = new Float64Array(m),
    d = new Float64Array(m),
    h = new Float64Array(m),
    three = n * 3,
    from = idx,
    to = new Int32Array(three),
    pull = new Float64Array(three);
  for (let i = 0; i < n; i++)
    for (let c = 0; c < 3; c++) {
      to[i * 3 + c] = idx[i * 3 + ((c + 1) % 3)];
      pull[i * 3 + c] = e[i * 9 + c * 3];
    }
  const mul = (x) => {
    h.fill(0);
    for (let i = 0; i < three; i++) {
      const p = from[i],
        q = to[i],
        g = pull[i] * (x[p] - x[q]);
      h[p] += g;
      h[q] -= g;
    }
  };
  for (const [x, g] of [
    [u, bu],
    [v, bv],
  ]) {
    let old = 0;
    mul(x);
    for (let i = 0; i < m; i++) {
      r[i] = g[i] - h[i];
      d[i] = r[i] / diag[i];
      old += r[i] * d[i];
    }
    for (let k = 0; k < 90 && old > 1e-9; k++) {
      mul(d);
      let s = 0;
      for (let i = 0; i < m; i++) s += d[i] * h[i];
      const w = old / max(1e-30, s);
      let now = 0;
      for (let i = 0; i < m; i++) {
        x[i] += w * d[i];
        r[i] -= w * h[i];
        now += (r[i] * r[i]) / diag[i];
      }
      const f = now / old;
      for (let i = 0; i < m; i++) d[i] = r[i] / diag[i] + f * d[i];
      old = now;
    }
  }
  let u0 = 1e9,
    v0 = 1e9,
    u1 = -1e9,
    v1 = -1e9;
  for (let i = 0; i < m; i++) ((u0 = min(u0, u[i])), (u1 = max(u1, u[i])), (v0 = min(v0, v[i])), (v1 = max(v1, v[i])));
  const out = new Float32Array(m * 2);
  for (let i = 0; i < m; i++) ((out[i * 2] = (u[i] - u0) * ALONG), (out[i * 2 + 1] = (v[i] - v0) * ACROSS));
  return { ids, at: out, w: (u1 - u0) * ALONG, h: (v1 - v0) * ACROSS };
}
// Size and direction of every triangle, and its three neighbours (the first two that share an edge know each other).
function look(n, I, flat, area, nor, near) {
  table(n * 3);
  for (let t = 0; t < n; t++) {
    const i = I[t * 3] * 3,
      j = I[t * 3 + 1] * 3,
      k = I[t * 3 + 2] * 3,
      ax = flat[i],
      ay = flat[i + 1],
      az = flat[i + 2],
      bx = flat[j] - ax,
      by = flat[j + 1] - ay,
      bz = flat[j + 2] - az,
      cx = flat[k] - ax,
      cy = flat[k + 1] - ay,
      cz = flat[k + 2] - az;
    const nx = by * cz - bz * cy,
      ny = bz * cx - bx * cz,
      nz = bx * cy - by * cx,
      l = sqrt(nx * nx + ny * ny + nz * nz),
      f = 1 / (l || 1);
    area[t] = l / 2;
    nor[t * 3] = nx * f;
    nor[t * 3 + 1] = ny * f;
    nor[t * 3 + 2] = nz * f;
    for (let e = 0; e < 3; e++) {
      const p = I[t * 3 + e],
        q = I[t * 3 + ((e + 1) % 3)],
        h = p < q ? slot(p, q) : slot(q, p),
        o = held[h];
      if (o < 0) {
        keyP[h] = min(p, q);
        keyQ[h] = max(p, q);
        held[h] = t * 3 + e;
      } else ((near[t * 3 + e] = (o / 3) | 0), (near[o] = t));
    }
  }
}
const SIN = Float64Array.from({ length: 16 }, (_, k) => sin((k / 32) * PI)),
  COS = Float64Array.from({ length: 16 }, (_, k) => cos((k / 32) * PI));

// One part of him into pieces that are nearly flat.
function cut(item, which, charts) {
  const g = item.geometry,
    P = g.attributes.position,
    I = g.index.array,
    n = I.length / 3,
    mine = new Int32Array(n).fill(-1),
    nor = new Float32Array(n * 3),
    area = new Float32Array(n),
    D = g.attributes.shade,
    count = P.count;
  const flat =
    P.array instanceof Float32Array && !P.isInterleavedBufferAttribute && P.itemSize === 3
      ? P.array
      : Float32Array.from({ length: count * 3 }, (_, i) => P.getComponent((i / 3) | 0, i % 3));
  const a = V(),
    b = V(),
    c = V(),
    x = V(),
    near = new Int32Array(n * 3).fill(-1),
    stamp = new Int32Array(count).fill(-1);
  let turnOf = 0,
    mark = 0;
  room(count);
  look(n, I, flat, area, nor, near);
  // The corners of a list of triangles, each once, in the order in which they come up. `spot` then holds the number of each.
  const cornersOf = (l) => {
    const ids = [],
      s = ++turnOf;
    for (let i = 0; i < l.length; i++)
      for (let e = l[i] * 3, z = e + 3; e < z; e++) {
        const v = I[e];
        if (stamp[v] !== s) {
          stamp[v] = s;
          spot[v] = ids.length;
          ids.push(v);
        }
      }
    return ids;
  };
  const sumOf = (l) => {
    let s = 0;
    for (let i = 0; i < l.length; i++) s += area[l[i]];
    return s;
  };
  const lay = (l, u, v, level) => {
    const ids = cornersOf(l),
      m = ids.length,
      across = new Float64Array(m),
      up = new Float64Array(m),
      ux = u.x,
      uy = u.y,
      uz = u.z,
      vx = v.x,
      vy = v.y,
      vz = v.z;
    for (let j = 0; j < m; j++) {
      const i = ids[j] * 3,
        x = flat[i],
        y = flat[i + 1],
        z = flat[i + 2];
      across[j] = x * ux + y * uy + z * uz;
      up[j] = x * vx + y * vy + z * vz;
    }
    let w = 0,
      h = 0,
      left = 0,
      low = 0,
      way = -1;
    for (let k = 0; k < 16; k++) {
      const s = SIN[k],
        o = COS[k];
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9;
      for (let j = 0; j < m; j++) {
        const p = across[j],
          q = up[j],
          X = p * o - q * s,
          Y = p * s + q * o;
        if (X < x0) x0 = X;
        if (X > x1) x1 = X;
        if (Y < y0) y0 = Y;
        if (Y > y1) y1 = Y;
      }
      if (way < 0 || (x1 - x0) * (y1 - y0) < w * h) {
        way = k;
        w = x1 - x0;
        h = y1 - y0;
        left = x0;
        low = y0;
      }
    }
    const at = new Float32Array(m * 2),
      s = SIN[way],
      o = COS[way],
      stands = h > w;
    for (let j = 0; j < m; j++) {
      const p = across[j],
        q = up[j];
      at[j * 2] = p * o - q * s;
      at[j * 2] -= left;
      at[j * 2 + 1] = p * s + q * o;
      at[j * 2 + 1] -= low;
    }
    if (stands) {
      for (let j = 0; j < m * 2; j += 2) {
        const x = at[j];
        at[j] = at[j + 1];
        at[j + 1] = w - x;
      }
      const k = w;
      w = h;
      h = k;
    }
    const sum = sumOf(l),
      full = sum / max(1e-9, w * h);
    // Rings and hooks leave their middle empty: cut them across, up to four times.
    if (full < 0.5 && l.length > 24 && level < 4) {
      const p = [],
        q = [];
      for (const t of l)
        (at[spot[I[t * 3]] * 2] + at[spot[I[t * 3 + 1]] * 2] + at[spot[I[t * 3 + 2]] * 2] < w * 1.5 ? p : q).push(t);
      if (p.length && q.length) {
        lay(p, u, v, level + 1);
        lay(q, u, v, level + 1);
        return;
      }
    }
    charts.push({ which, ids, list: l, w, h, at, k: (item.dense ?? 1) * near2(deepOf(ids)) * roomy(l), area: sum });
  };
  // Skin that stretches (`userData.tight` names the shape it is tightest in) gets room for its larger size.
  const Q = g.morphAttributes.position?.[g.userData.tight],
    roomy = (l) => {
      if (!Q) return 1;
      let small = 1e-9,
        large = 0;
      for (const t of l) {
        a.fromBufferAttribute(Q, I[t * 3]).add(x.fromBufferAttribute(P, I[t * 3]));
        b.fromBufferAttribute(Q, I[t * 3 + 1])
          .add(x.fromBufferAttribute(P, I[t * 3 + 1]))
          .sub(a);
        c.fromBufferAttribute(Q, I[t * 3 + 2])
          .add(x.fromBufferAttribute(P, I[t * 3 + 2]))
          .sub(a);
        small += area[t];
        large += b.cross(c).length() / 2;
      }
      return min(1.5, max(1, Math.sqrt(large / small)));
    };
  const deepOf = (ids) => (D ? ids.reduce((q, i) => q + D.getX(i), 0) / ids.length : 0),
    A = g.attributes.axisdir;
  const wound = () => {
    // The ring's own axis is what all brushing directions stand square to.
    const X = new Float32Array(n * 3),
      W = new Float32Array(n * 3),
      S = new Float32Array(n),
      R = new Float32Array(n),
      ok = new Uint8Array(n),
      C = [0, 0, 0, 0, 0, 0],
      mid = V(),
      N = V();
    let sum = 0;
    for (let t = 0; t < n; t++) {
      x.set(0, 0, 0);
      for (let c = 0; c < 3; c++) x.add(a.fromBufferAttribute(A, I[t * 3 + c]));
      N.fromArray(nor, t * 3);
      x.normalize();
      C[0] += x.x * x.x * area[t];
      C[1] += x.x * x.y * area[t];
      C[2] += x.x * x.z * area[t];
      C[3] += x.y * x.y * area[t];
      C[4] += x.y * x.z * area[t];
      C[5] += x.z * x.z * area[t];
      mid.addScaledVector(a.fromBufferAttribute(P, I[t * 3]), area[t]);
      sum += area[t];
      x.addScaledVector(N, -x.dot(N));
      ok[t] = x.length() > 0.5 ? 1 : 0;
      x.normalize().toArray(X, t * 3);
      a.crossVectors(N, x).toArray(W, t * 3);
    }
    mid.divideScalar(sum);
    const Y = V().set(0.3, 1, 0.2),
      e1 = V(),
      e2 = V();
    for (let k = 0; k < 40; k++)
      Y.set(
        sum * Y.x - C[0] * Y.x - C[1] * Y.y - C[2] * Y.z,
        sum * Y.y - C[1] * Y.x - C[3] * Y.y - C[4] * Y.z,
        sum * Y.z - C[2] * Y.x - C[4] * Y.y - C[5] * Y.z,
      ).normalize();
    e1.set(1, 0, 0).addScaledVector(Y, -Y.x).normalize();
    e2.crossVectors(Y, e1);
    for (let t = 0; t < n; t++) {
      // where on the section it looks, 0 = outwards, and where on the ring it lies
      a.fromBufferAttribute(P, I[t * 3]).sub(mid);
      b.fromArray(X, t * 3);
      c.crossVectors(Y, b).normalize();
      if (c.dot(a) < 0) c.negate();
      N.fromArray(nor, t * 3);
      S[t] = atan2(N.dot(Y), N.dot(c));
      R[t] = atan2(c.dot(e2), c.dot(e1));
    }
    // One closeness for all that looks outwards and one for the inside, so that no step shows where two ribbons meet.
    let deep = 0,
      many = 1e-9;
    if (D)
      for (let t = 0; t < n; t++)
        if (abs(S[t]) >= ROUND) ((deep += (D.getX(I[t * 3]) || 0) * area[t]), (many += area[t]));
    const ps = new Float32Array(n),
      pr = new Float32Array(n),
      seeds = [],
      first = new Float64Array(n),
      then = new Float64Array(n);
    for (let t = 0; t < n; t++)
      if (ok[t] && !(area[t] < 1e-10)) {
        seeds.push(t);
        first[t] = floor(abs(S[t]) * 2);
        then[t] = abs(R[t] - 0.4);
      }
    for (const seed of seeds.sort((p, q) => first[p] - first[q] || then[p] - then[q])) {
      if (mine[seed] >= 0) continue;
      const list = [seed];
      mine[seed] = ++mark;
      ps[seed] = pr[seed] = 0;
      for (let i = 0; i < list.length; i++)
        for (let e = 0; e < 3; e++) {
          const o = list[i],
            t = near[o * 3 + e];
          if (t < 0 || mine[t] >= 0 || !ok[t]) continue;
          const s = ps[o] + turn(S[t] - S[o]),
            r = pr[o] + turn(R[t] - R[o]);
          if (abs(s) < ROUND && abs(r) < LONG) ((mine[t] = mark), (ps[t] = s), (pr[t] = r), list.push(t));
        }
      const r = ribbon(list, I, flat, X, W, cornersOf(list));
      charts.push({
        which,
        list,
        ...r,
        k: (item.dense ?? 1) * near2(abs(S[seed]) < ROUND ? 0 : deep / many),
        area: sumOf(list) * ALONG * ACROSS,
      });
    }
  };
  if (A && [0, 1, 2].some((i) => A.getX(i * 7) || A.getY(i * 7) || A.getZ(i * 7))) wound();
  // From the largest triangle to the smallest, equal ones in their order: size (its bits, turned round) and number in one key.
  const bits = new Uint32Array(area.buffer),
    keys = new Float64Array(n);
  for (let t = 0; t < n; t++) keys[t] = (0xffffffff - bits[t]) * 1048576 + t;
  keys.sort();
  const start = (seed) => {
    const list = [seed],
      N = V().fromArray(nor, seed * 3),
      id = ++mark;
    mine[seed] = id;
    // Grow, then aim along the middle of what was found and grow once more from there.
    const grow = (lim) => {
      const nx = N.x,
        ny = N.y,
        nz = N.z;
      for (let i = 0; i < list.length; i++)
        for (let e = list[i] * 3, z = e + 3; e < z; e++) {
          const t = near[e];
          if (t >= 0 && mine[t] < 0 && nor[t * 3] * nx + nor[t * 3 + 1] * ny + nor[t * 3 + 2] * nz > lim)
            ((mine[t] = id), list.push(t));
        }
    };
    grow(max(0.8, item.bend ?? 0));
    N.set(0, 0, 0);
    for (const t of list) N.addScaledVector(x.fromArray(nor, t * 3), area[t]);
    N.normalize();
    grow(item.bend ?? 0.55);
    const u = V()
      .set(abs(N.x) < 0.9 ? 1 : 0, abs(N.x) < 0.9 ? 0 : 1, 0)
      .cross(N)
      .normalize();
    lay(list, u, V().crossVectors(N, u), 0);
  };
  for (let i = 0; i < n; i++) {
    const seed = keys[i] % 1048576;
    if (mine[seed] < 0 && !(area[seed] < 1e-10)) start(seed);
  }
}

// The outline of a piece: edges that belong to an odd number of its triangles.
function outside(o, I) {
  const { ids, list } = o;
  for (let j = 0; j < ids.length; j++) spot[ids[j]] = j;
  table(list.length * 3);
  const used = [];
  let k = 0;
  for (const t of list)
    for (let c = 0; c < 3; c++) {
      const p = spot[I[t * 3 + c]],
        q = spot[I[t * 3 + ((c + 1) % 3)]],
        h = p < q ? slot(p, q) : slot(q, p);
      if (held[h] < 0) {
        keyP[h] = min(p, q);
        keyQ[h] = max(p, q);
        held[h] = 1;
        used.push(h);
      } else held[h] ^= 1;
    }
  for (const h of used) k += held[h];
  o.rim = new Int32Array(k * 2);
  k = 0;
  for (const h of used)
    if (held[h]) {
      o.rim[k++] = keyP[h];
      o.rim[k++] = keyQ[h];
    }
}
// Pieces drop into the sheet like falling blocks: each looks for the lowest place where its own outline fits onto those below.
function packer(order, size, pad) {
  const CELL = 4,
    COLS = floor(size / CELL);
  // Lower and upper outline per column of 4 texels, border included. `r`: 0 as it lies, 1 a quarter turn, 2 and 3 the same upside down.
  const padOf = (o, s) => (max(o.w, o.h) * o.k * s < 60 ? min(pad, 2) : pad); // crumbs may stand closer
  const shapes = [0, 1, 2, 3].map((r) => ({
    r,
    n: 0,
    W: 0,
    H: 0,
    lo: new Float32Array(COLS + 8),
    hi: new Float32Array(COLS + 8),
  }));
  // Both ways up at once: r and r + 2 cross the same columns.
  const outline = (o, s, r, both) => {
    const q = o.k * s,
      pad = padOf(o, s),
      at = o.at,
      rim = o.rim,
      A = r & 1,
      B = 1 - A,
      W = (A ? o.h : o.w) * q,
      H = (A ? o.w : o.h) * q,
      n = ceil((W + 2 * pad) / CELL),
      f = shapes[r],
      g = shapes[r + 2];
    f.n = g.n = n;
    f.W = g.W = W;
    f.H = g.H = H;
    if (n > COLS) return;
    const lo = f.lo,
      hi = f.hi,
      lo2 = g.lo,
      hi2 = g.hi;
    lo.fill(1e9, 0, n);
    hi.fill(-1e9, 0, n);
    if (both) {
      lo2.fill(1e9, 0, n);
      hi2.fill(-1e9, 0, n);
    }
    for (let t = 0; t < rim.length; t += 2) {
      // every edge marks the columns it crosses
      const i = rim[t] * 2,
        j = rim[t + 1] * 2;
      let x0 = at[i + A] * q,
        y0 = at[i + B] * q,
        x1 = at[j + A] * q,
        y1 = at[j + B] * q;
      if (x0 > x1) {
        let z = x0;
        x0 = x1;
        x1 = z;
        z = y0;
        y0 = y1;
        y1 = z;
      }
      const c0 = floor(x0 / CELL),
        c1 = min(n - 1, floor((x1 + 2 * pad) / CELL)),
        steep = x1 - x0 > 1e-6,
        k = steep ? (y1 - y0) / (x1 - x0) : 0,
        z0 = H - y0,
        k2 = steep ? (H - y1 - z0) / (x1 - x0) : 0;
      for (let c = c0; c <= c1; c++) {
        const l = c * CELL - 2 * pad,
          h = (c + 1) * CELL,
          a = x0 > l ? x0 : l,
          b = x1 < h ? x1 : h,
          da = (a > x0 ? a : x0) - x0,
          db = (b > x0 ? b : x0) - x0;
        let ya = y0 + k * da,
          yb = y0 + k * db;
        if (ya > yb) {
          const z = ya;
          ya = yb;
          yb = z;
        }
        if (ya < lo[c]) lo[c] = ya;
        if (yb > hi[c]) hi[c] = yb;
        if (both) {
          ya = z0 + k2 * da;
          yb = z0 + k2 * db;
          if (ya > yb) {
            const z = ya;
            ya = yb;
            yb = z;
          }
          if (ya < lo2[c]) lo2[c] = ya;
          if (yb > hi2[c]) hi2[c] = yb;
        }
      }
    }
  };
  // Where everything lay the last time it all fitted in.
  const N = order.length,
    keep = { s: -1, x: new Int32Array(N), y: new Float64Array(N), r: new Uint8Array(N), H: new Float64Array(N) },
    trial = { x: new Int32Array(N), y: new Float64Array(N), r: new Uint8Array(N), H: new Float64Array(N) },
    top = new Float32Array(COLS);
  const place = (p, s) => {
    const o = order[p],
      gap = padOf(o, s),
      small = max(o.w, o.h) * o.k * s < 60;
    let best = null,
      cost = 1e9,
      bx = 0,
      by = 0;
    outline(o, s, 0, !small);
    outline(o, s, 1, !small);
    for (let r = 0; r < (small ? 2 : 4); r++) {
      const f = shapes[r],
        n = f.n,
        lo = f.lo,
        half = f.H * 0.5;
      if (n > COLS) continue;
      let bump = 0; // the column that was in the way last time is asked first
      if (half >= cost) continue;
      for (let x = 0; x + n <= COLS; x++) {
        if (top[x + bump] - lo[bump] + half >= cost) continue;
        let y = 0;
        for (let c = 0; c < n; c++) {
          const d = top[x + c] - lo[c];
          if (d > y) {
            y = d;
            bump = c;
            if (y + half >= cost) break;
          }
        }
        const z = y + half;
        if (z < cost && ceil(y) + f.H + 2 * gap <= size) ((cost = z), (best = f), (bx = x), (by = ceil(y)));
      }
    }
    if (!best) return 0;
    const { n, hi } = best;
    for (let c = 0; c < n; c++) if (hi[c] > -1e8) top[bx + c] = by + hi[c] + 2 * gap;
    trial.x[p] = bx * CELL + gap;
    trial.y[p] = by + gap;
    trial.r[p] = best.r;
    trial.H[p] = best.H;
    return n;
  };
  const fits = (s) => {
    keep.s = s;
    for (const k of ['x', 'y', 'r', 'H']) keep[k].set(trial[k]);
  };
  return { N, top, place, keep, fits };
}
// The part once more, cut along the edges of its pieces, with its place on the sheet.
function sheet(g, mine, lo, size) {
  const I = g.index.array;
  let many = 0,
    tris = 0;
  for (const o of mine) ((many += o.ids.length), (tris += o.list.length));
  const from = new Array(many),
    uv = new Float32Array(many * 2),
    index = new (many - 1 >= 65535 ? Uint32Array : Uint16Array)(tris * 3);
  let n = 0,
    w = 0;
  for (const o of mine) {
    const { ids, at, list } = o,
      q = o.k * lo,
      side = o.r & 1,
      over = o.r > 1;
    for (let j = 0; j < ids.length; j++) {
      spot[ids[j]] = n;
      from[n] = ids[j];
      const a = at[j * 2] * q,
        b = at[j * 2 + 1] * q,
        h = side ? a : b;
      uv[n * 2] = (o.x + (side ? b : a)) / size;
      uv[n * 2 + 1] = (o.y + (over ? o.H - h : h)) / size;
      n++;
    }
    for (let i = 0; i < list.length; i++) for (let e = list[i] * 3, z = e + 3; e < z; e++) index[w++] = spot[I[e]];
  }
  const pick = (q) => {
    const k = q.itemSize,
      s = q.array,
      d = new s.constructor(many * k);
    for (let i = 0, w = 0; i < many; i++) for (let j = from[i] * k, z = j + k; j < z; j++) d[w++] = s[j];
    return new T.BufferAttribute(d, k, q.normalized);
  };
  const r = new T.BufferGeometry();
  for (const [name, q] of Object.entries(g.attributes)) r.setAttribute(name, pick(q));
  for (const [name, qs] of Object.entries(g.morphAttributes)) r.morphAttributes[name] = qs.map(pick);
  r.morphTargetsRelative = g.morphTargetsRelative;
  r.setAttribute('uv', new T.BufferAttribute(uv, 2));
  r.setIndex(new T.BufferAttribute(index, 1));
  r.userData.from = from;
  return r;
}

// `items` is a list of { geometry, dense } where dense is a weight for how closely he is looked at there.
export function unfold(items, size, pad = 4, known = null) {
  const w = unfolding(items, size, pad, known);
  for (;;) {
    const { done, value } = w.next();
    if (done) return value;
  }
}
export function* unfolding(items, size, pad = 4, known = null) {
  pad = min(pad, 3); // every gap is filled from the nearest piece (bake.js)
  const charts = [];
  for (let which = 0; which < items.length; which++) {
    cut(items[which], which, charts);
    yield;
  }
  const lo = putBack(charts, known) ? known.texels : yield* arrange(charts, items, size, pad);
  const parts = items.map(() => []);
  for (const o of charts) parts[o.which].push(o);
  const out = items.map((item, which) => sheet(item.geometry, parts[which], lo, size));
  const used = charts.reduce((s, o) => s + o.area * (o.k * lo) ** 2, 0) / size ** 2;
  const per = parts.map((c) => [
    c.length,
    +(c.reduce((q, o) => q + (o.w * o.k * lo + 2 * pad) * (o.h * o.k * lo + 2 * pad), 0) / size ** 2).toFixed(4),
  ]);
  return { geometries: out, texels: lo, pieces: charts.length, used, per, placed: placesOf(charts, lo) };
}
// Where every piece went, five whole numbers each: x, y and way it lies, which piece it is, width and height in quarter texels.
const FIVE = 5;
const placeOf = (o, lo) => [
  o.x,
  o.y | (o.r << 12),
  (Math.imul(o.list[0] + o.which * 40503, 0x9e3779b1) ^ Math.imul(o.list.length, 0x85ebca6b)) >>> 16,
  Math.round(o.w * o.k * lo * 4),
  Math.round(o.h * o.k * lo * 4),
];
const placesOf = (charts, lo) => ({ texels: lo, spots: Uint16Array.from(charts.flatMap((o) => placeOf(o, lo))) });
// Puts the pieces where they lay before. Only if they are the very same ones, none larger or smaller than it was by half a texel.
function putBack(charts, known) {
  if (known?.spots.length !== charts.length * FIVE) return false;
  const { spots, texels } = known;
  const same = charts.every((o, i) => {
    const [, , id, w, h] = placeOf(o, texels),
      at = i * FIVE;
    return id === spots[at + 2] && abs(w - spots[at + 3]) <= 2 && abs(h - spots[at + 4]) <= 2;
  });
  if (!same) return false;
  charts.forEach((o, i) => {
    o.x = spots[i * FIVE];
    o.y = spots[i * FIVE + 1] & 4095;
    o.r = spots[i * FIVE + 1] >> 12;
    o.H = (o.r & 1 ? o.w : o.h) * (o.k * texels);
  });
  return true;
}
// Looks for the largest scale at which everything fits on the sheet. -> texels per unit
function* arrange(charts, items, size, pad) {
  let quota = 0;
  for (const o of charts) {
    outside(o, items[o.which].geometry.index.array);
    if ((quota += o.list.length) > 4000) {
      quota = 0;
      yield;
    }
  }
  const order = [...charts].sort((p, q) => max(q.w, q.h) * q.k - max(p.w, p.h) * p.k),
    { N, top, place, keep, fits } = packer(order, size, pad);
  function* pack(s) {
    top.fill(0);
    let work = 0;
    for (let p = 0; p < N; p++) {
      const n = place(p, s);
      if (!n) return false;
      if ((work += n + 40) > 6000) {
        work = 0;
        yield;
      }
    }
    fits(s);
    return true;
  }
  const full = charts.reduce((s, o) => s + o.area * o.k * o.k, 0) / size ** 2;
  let lo = sqrt(0.4 / full),
    hi = sqrt(0.8 / full);
  for (let i = 0; i < 4; i++) {
    const m = (lo + hi) / 2;
    if (yield* pack(m)) lo = m;
    else hi = m;
  }
  while (keep.s !== lo && !(yield* pack(lo))) lo *= 0.93;
  order.forEach((o, p) => {
    o.x = keep.x[p];
    o.y = keep.y[p];
    o.r = keep.r[p];
    o.H = keep.H[p];
  });
  return lo;
}
