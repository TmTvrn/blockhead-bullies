// Fewer triangles, same shape: corners slide into a neighbour, the cheapest first (quadric error, half-edge collapse). No corner is ever moved or made,
// so the result is only a shorter list of triangles into the old corners: paint, bones and even geometry that bends keep working.
//   simplify(P, I, { part, goals: [3600, 1500], free })  ->  [{ tri: Uint32Array, from, error }, ...] one list per goal, in corners of P;
//     from[i] = which triangle of I the i-th one was. They keep the order they had
//     P     x y z of every corner, already welded: one number per place and part (see weldCorners)        I   triangles
//     goals how many triangles, falling. `fine`, `most`: up to `most` triangles may stay in the first list as long as less would move something by more than `fine`
//     `wild`: beyond `most` too, up to so many, as long as less would move something by more than `rough` (big bodies of many plates)
//     `weigh`: how much an error counts at each corner (small parts more; it orders the work, `fine` and `rough` are asked without it)      `tone`: a color per corner; borders between colors stay where they are
//     Flat faces are cleaned up in any case, as long as nothing moves more than `free` (units)
const { sqrt, abs, max } = Math;
// Corners at the same place with the same tag (and only those) become one. -> { of: corner -> place, first: place -> corner, n }
export function weldCorners(P, tag, n = P.length / 3) {
  let size = 1;
  while (size < n * 2) size *= 2;
  const table = new Int32Array(size).fill(-1),
    of = new Int32Array(n),
    first = new Int32Array(n),
    Q = new Int32Array(n * 3);
  let m = 0;
  for (let i = 0; i < n * 3; i++) Q[i] = Math.floor(P[i] * 2000 + 0.2371); // the odd shift: round numbers never fall on the border between two cells, where a seam would tear
  for (let i = 0; i < n; i++) {
    const a = Q[i * 3],
      b = Q[i * 3 + 1],
      c = Q[i * 3 + 2],
      t = tag ? tag[i] : 0;
    let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791) ^ Math.imul(t, 2654435761);
    h = (h ^ (h >>> 15)) & (size - 1);
    for (;;) {
      const k = table[h];
      if (k < 0) {
        table[h] = m;
        first[m] = i;
        of[i] = m++;
        break;
      }
      const f = first[k];
      if (Q[f * 3] === a && Q[f * 3 + 1] === b && Q[f * 3 + 2] === c && (!tag || tag[f] === t)) {
        of[i] = k;
        break;
      }
      h = (h + 1) & (size - 1);
    }
  }
  return { of, first: first.subarray(0, m), n: m };
}
// Which triangles hang together. -> { of: place -> part, n }
export function partsOf(I, n) {
  const up = new Int32Array(n);
  for (let i = 0; i < n; i++) up[i] = i;
  const top = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  for (let i = 0; i < I.length; i += 3) {
    const a = top(I[i]),
      b = top(I[i + 1]);
    up[b] = a;
    up[top(I[i + 2])] = a;
  }
  const of = new Int32Array(n),
    num = new Int32Array(n).fill(-1);
  let k = 0;
  for (let i = 0; i < n; i++) {
    const t = top(i);
    if (num[t] < 0) num[t] = k++;
    of[i] = num[t];
  }
  return { of, n: k };
}
export function simplify(
  P,
  I,
  {
    goals = [1000],
    free = 0.006,
    fine = 0,
    most = 0,
    wild = 0,
    rough = 0.08,
    shade = null,
    tone = null,
    weigh = null,
  } = {},
) {
  const n = P.length / 3,
    T = Int32Array.from(I),
    nt = T.length / 3,
    dead = new Uint8Array(nt),
    next = new Int32Array(nt * 3).fill(-1),
    head = new Int32Array(n).fill(-1),
    tail = new Int32Array(n).fill(-1),
    Q = new Float64Array(n * 11);
  let left = 0;
  const N = new Float32Array(nt * 3);
  const quad = (v, a, b, c, d, w) => {
    const o = v * 11;
    Q[o] += a * a * w;
    Q[o + 1] += a * b * w;
    Q[o + 2] += a * c * w;
    Q[o + 3] += a * d * w;
    Q[o + 4] += b * b * w;
    Q[o + 5] += b * c * w;
    Q[o + 6] += b * d * w;
    Q[o + 7] += c * c * w;
    Q[o + 8] += c * d * w;
    Q[o + 9] += d * d * w;
    Q[o + 10] += w;
  };
  for (let t = 0; t < nt; t++) {
    const a = T[t * 3],
      b = T[t * 3 + 1],
      c = T[t * 3 + 2];
    if (a === b || b === c || a === c) {
      dead[t] = 1;
      continue;
    }
    left++;
    const ax = P[a * 3],
      ay = P[a * 3 + 1],
      az = P[a * 3 + 2],
      ux = P[b * 3] - ax,
      uy = P[b * 3 + 1] - ay,
      uz = P[b * 3 + 2] - az,
      vx = P[c * 3] - ax,
      vy = P[c * 3 + 1] - ay,
      vz = P[c * 3 + 2] - az;
    let x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    const l = sqrt(x * x + y * y + z * z);
    for (let k = 0; k < 3; k++) {
      const v = T[t * 3 + k],
        e = t * 3 + k;
      if (tail[v] < 0) head[v] = e;
      else next[tail[v]] = e;
      tail[v] = e;
    }
    if (l < 1e-12) continue;
    x /= l;
    y /= l;
    z /= l;
    N[t * 3] = x;
    N[t * 3 + 1] = y;
    N[t * 3 + 2] = z;
    const d = -(x * ax + y * ay + z * az),
      w = l + 1e-6;
    quad(a, x, y, z, d, w);
    quad(b, x, y, z, d, w);
    quad(c, x, y, z, d, w);
  }
  // Open edges hold on to their line: a wall that stands on the edge.
  const mark = new Int32Array(n).fill(-1),
    seen = new Uint8Array(n);
  for (let v = 0; v < n; v++) {
    for (let e = head[v]; e >= 0; e = next[e]) {
      const t = (e / 3) | 0,
        k = e % 3;
      seen[T[t * 3 + ((k + 1) % 3)]]++;
      seen[T[t * 3 + ((k + 2) % 3)]]++;
    }
    for (let e = head[v]; e >= 0; e = next[e]) {
      const t = (e / 3) | 0,
        k = e % 3,
        o = T[t * 3 + ((k + 1) % 3)];
      if (seen[o] !== 1) continue;
      const x = P[o * 3] - P[v * 3],
        y = P[o * 3 + 1] - P[v * 3 + 1],
        z = P[o * 3 + 2] - P[v * 3 + 2],
        a = N[t * 3],
        b = N[t * 3 + 1],
        c = N[t * 3 + 2];
      let i = y * c - z * b,
        j = z * a - x * c,
        m = x * b - y * a;
      const l = sqrt(i * i + j * j + m * m);
      if (l < 1e-9) continue;
      i /= l;
      j /= l;
      m /= l;
      const d = -(i * P[v * 3] + j * P[v * 3 + 1] + m * P[v * 3 + 2]),
        w = l * l;
      quad(v, i, j, m, d, w);
      quad(o, i, j, m, d, w);
    }
    for (let e = head[v]; e >= 0; e = next[e]) {
      const t = (e / 3) | 0,
        k = e % 3;
      seen[T[t * 3 + ((k + 1) % 3)]] = seen[T[t * 3 + ((k + 2) % 3)]] = 0;
    }
  }
  // What it costs to put u where v is: how far, in the mean, the faces round both of them then lie beside their planes; and a hair for the length.
  const cost = (u, v) => {
    const x = P[v * 3],
      y = P[v * 3 + 1],
      z = P[v * 3 + 2],
      dx = x - P[u * 3],
      dy = y - P[u * 3 + 1],
      dz = z - P[u * 3 + 2];
    let c = 1e-6 * (dx * dx + dy * dy + dz * dz);
    for (let k = 0, a = u * 11; k < 2; k++, a = v * 11)
      c +=
        abs(
          Q[a] * x * x +
            Q[a + 4] * y * y +
            Q[a + 7] * z * z +
            2 * (Q[a + 1] * x * y + Q[a + 2] * x * z + Q[a + 5] * y * z + Q[a + 3] * x + Q[a + 6] * y + Q[a + 8] * z) +
            Q[a + 9],
        ) /
        (Q[a + 10] + 1e-12);
    if (weigh) c *= weigh[u];
    if (tone) {
      const r = tone[u * 3] - tone[v * 3],
        g = tone[u * 3 + 1] - tone[v * 3 + 1],
        b = tone[u * 3 + 2] - tone[v * 3 + 2];
      c += 0.02 * (r * r + g * g + b * b);
    }
    return shade
      ? c +
          0.002 *
            (1 -
              shade[u * 3] * shade[v * 3] -
              shade[u * 3 + 1] * shade[v * 3 + 1] -
              shade[u * 3 + 2] * shade[v * 3 + 2])
      : c;
  };
  // ---- one place in the heap for every corner
  const key = new Float64Array(n),
    to = new Int32Array(n).fill(-1),
    heap = new Int32Array(n),
    at = new Int32Array(n).fill(-1);
  let size = 0;
  const up = (i) => {
    const v = heap[i],
      k = key[v];
    while (i) {
      const p = (i - 1) >> 1,
        o = heap[p];
      if (key[o] <= k) break;
      heap[i] = o;
      at[o] = i;
      i = p;
    }
    heap[i] = v;
    at[v] = i;
  };
  const down = (i) => {
    const v = heap[i],
      k = key[v];
    for (;;) {
      let c = i * 2 + 1;
      if (c >= size) break;
      if (c + 1 < size && key[heap[c + 1]] < key[heap[c]]) c++;
      const o = heap[c];
      if (key[o] >= k) break;
      heap[i] = o;
      at[o] = i;
      i = c;
    }
    heap[i] = v;
    at[v] = i;
  };
  const drop = (v) => {
    const i = at[v];
    if (i < 0) return;
    at[v] = -1;
    const o = heap[--size];
    if (o === v) return;
    heap[i] = o;
    at[o] = i;
    up(i);
    down(at[o]);
  };
  const put = (v, k) => {
    key[v] = k;
    if (at[v] < 0) {
      at[v] = size;
      heap[size++] = v;
      up(size - 1);
    } else {
      up(at[v]);
      down(at[v]);
    }
  };
  const best = (u) => {
    let k = Infinity,
      w = -1;
    for (let e = head[u]; e >= 0; e = next[e]) {
      const t = (e / 3) | 0;
      if (dead[t]) continue;
      for (let j = 0; j < 3; j++) {
        const v = T[t * 3 + j];
        if (v === u) continue;
        const c = cost(u, v);
        if (c < k) {
          k = c;
          w = v;
        }
      }
    }
    to[u] = w;
    if (w < 0) drop(u);
    else put(u, k);
  };
  // May u go to v? No face may turn over, and the skin may not grow a fin.
  let stamp = 0;
  const may = (u, v) => {
    stamp++;
    let shared = 0,
      common = 0;
    for (let e = head[v]; e >= 0; e = next[e]) {
      const t = (e / 3) | 0;
      if (dead[t]) continue;
      mark[T[t * 3]] = mark[T[t * 3 + 1]] = mark[T[t * 3 + 2]] = stamp;
    }
    mark[v] = mark[u] = -1;
    const x = P[v * 3],
      y = P[v * 3 + 1],
      z = P[v * 3 + 2];
    for (let e = head[u]; e >= 0; e = next[e]) {
      const t = (e / 3) | 0;
      if (dead[t]) continue;
      const k = e % 3,
        a = T[t * 3 + ((k + 1) % 3)],
        b = T[t * 3 + ((k + 2) % 3)];
      if (a === v || b === v) shared++;
      if (mark[a] === stamp) {
        common++;
        mark[a] = -1;
      }
      if (mark[b] === stamp) {
        common++;
        mark[b] = -1;
      }
      if (a === v || b === v) continue;
      const ux = P[a * 3] - x,
        uy = P[a * 3 + 1] - y,
        uz = P[a * 3 + 2] - z,
        vx = P[b * 3] - x,
        vy = P[b * 3 + 1] - y,
        vz = P[b * 3 + 2] - z,
        i = uy * vz - uz * vy,
        j = uz * vx - ux * vz,
        m = ux * vy - uy * vx,
        l = sqrt(i * i + j * j + m * m);
      if (l < 1e-9 || i * N[t * 3] + j * N[t * 3 + 1] + m * N[t * 3 + 2] < 0.5 * l) return false;
    }
    return common <= shared;
  };
  const list = [];
  const second = (u) => {
    // the best way that is allowed, or nothing for now
    list.length = 0;
    for (let e = head[u]; e >= 0; e = next[e]) {
      const t = (e / 3) | 0;
      if (dead[t]) continue;
      for (let j = 0; j < 3; j++) {
        const v = T[t * 3 + j];
        if (v !== u && !list.some((q) => q[1] === v)) list.push([cost(u, v), v]);
      }
    }
    list.sort((a, b) => a[0] - b[0]);
    for (const [c, v] of list)
      if (may(u, v)) {
        to[u] = v;
        put(u, c);
        return;
      }
    to[u] = -1;
    drop(u);
  };
  for (let v = 0; v < n; v++)
    if (head[v] >= 0) {
      let k = Infinity,
        w = -1;
      for (let e = head[v]; e >= 0; e = next[e]) {
        const t = (e / 3) | 0;
        for (let j = 0; j < 3; j++) {
          const o = T[t * 3 + j];
          if (o === v) continue;
          const c = cost(v, o);
          if (c < k) {
            k = c;
            w = o;
          }
        }
      }
      to[v] = w;
      key[v] = k;
      at[v] = size;
      heap[size++] = v;
    }
  for (let i = (size >> 1) - 1; i >= 0; i--) down(i);
  const out = [],
    ring = [];
  let worst = 0;
  const snap = () => {
    const tri = new Uint32Array(left * 3),
      from = new Uint32Array(left);
    let k = 0;
    for (let t = 0; t < nt; t++)
      if (!dead[t]) {
        from[k / 3] = t;
        tri[k++] = T[t * 3];
        tri[k++] = T[t * 3 + 1];
        tri[k++] = T[t * 3 + 2];
      }
    out.push({ tri, from, error: sqrt(worst) });
  };
  while (out.length < goals.length) {
    if (!size) {
      snap();
      continue;
    }
    const u = heap[0],
      c = key[u],
      far = weigh ? c / weigh[u] : c;
    if (
      (left <= goals[out.length] && c > free * free) ||
      (!out.length && ((left <= most && far > fine * fine) || (left <= wild && far > rough * rough)))
    ) {
      snap();
      continue;
    }
    const v = to[u];
    if (!may(u, v)) {
      second(u);
      if (to[u] < 0 || key[u] > c || at[u] !== 0) continue;
      continue;
    }
    drop(u);
    worst = max(worst, far);
    ring.length = 0;
    stamp++;
    mark[u] = stamp;
    for (let e = head[u]; e >= 0; e = next[e]) {
      const t = (e / 3) | 0;
      if (dead[t]) continue;
      const o = t * 3;
      if (T[o] === v || T[o + 1] === v || T[o + 2] === v) {
        dead[t] = 1;
        left--;
        for (let j = 0; j < 3; j++) {
          const w = T[o + j];
          if (mark[w] !== stamp) {
            mark[w] = stamp;
            ring.push(w);
          }
        }
        continue;
      }
      T[e] = v;
      const a = T[o] * 3,
        b = T[o + 1] * 3,
        d = T[o + 2] * 3,
        ux = P[b] - P[a],
        uy = P[b + 1] - P[a + 1],
        uz = P[b + 2] - P[a + 2],
        vx = P[d] - P[a],
        vy = P[d + 1] - P[a + 1],
        vz = P[d + 2] - P[a + 2],
        x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx,
        l = sqrt(x * x + y * y + z * z) || 1;
      N[o] = x / l;
      N[o + 1] = y / l;
      N[o + 2] = z / l;
    }
    // v takes over the faces of u, without the dead ones, and what u remembered.
    {
      let h = -1,
        l = -1;
      for (const s of [v, u])
        for (let e = head[s], f; e >= 0; e = f) {
          f = next[e];
          if (dead[(e / 3) | 0]) continue;
          if (l < 0) h = e;
          else next[l] = e;
          next[e] = -1;
          l = e;
        }
      head[v] = h;
      tail[v] = l;
      head[u] = -1;
    }
    for (let k = 0; k < 11; k++) Q[v * 11 + k] += Q[u * 11 + k];
    for (let e = head[v]; e >= 0; e = next[e]) {
      const o = ((e / 3) | 0) * 3;
      for (let j = 0; j < 3; j++) {
        const w = T[o + j];
        if (mark[w] !== stamp) {
          mark[w] = stamp;
          ring.push(w);
        }
      }
    }
    best(v);
    for (const w of ring) {
      if (w === v) continue;
      if (to[w] === u || to[w] === v || to[w] < 0) best(w);
      else {
        const c = cost(w, v);
        if (c < key[w]) {
          to[w] = v;
          put(w, c);
        }
      }
    } // for the others nothing but the way to v has changed
  }
  return out;
}
