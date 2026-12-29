// Fewer triangles, same shape: corners slide into a neighbour, the cheapest first (quadric error, half-edge collapse). No corner is ever moved or made,
// so the result is only a shorter list of triangles into the old corners: paint, bones and even geometry that bends keep working.
//   simplify(P, I, { goals: [3600, 1500], free })  ->  [{ tri: Uint32Array, from, error }, ...] one list per goal, in corners of P;
//     from[i] = which triangle of I the i-th one was. They keep the order they had
//     P     x y z of every corner, already welded: one number per place and part (see weldCorners)        I   triangles
//     goals how many triangles, falling. `fine`, `most`: up to `most` triangles may stay in the first list as long as less would move something by more than `fine`
//     `wild`: beyond `most` too, up to so many, as long as less would move something by more than `rough` (big bodies of many plates)
//     `weigh`: how much an error counts at each corner (small parts more; it orders the work, `fine` and `rough` are asked without it)      `tone`: a color per corner; borders between colors stay where they are
//     `shade`: a normal per corner; borders between directions stay too      Flat faces are cleaned up in any case, as long as nothing moves more than `free` (units)
import { cross } from './mesh.js';

const { sqrt, abs, max } = Math;
const STEEPEST = 0.5; // cosine: no face may turn by more than 60 degrees in one go

// Every triangle has three entries e: e / 3 is the triangle, T[e] its corner. The entries of a corner hang on a chain: head, next, next, ..., tail.
const faceOf = (e) => (e / 3) | 0;
const second = (e) => faceOf(e) * 3 + ((e + 1) % 3);
const third = (e) => faceOf(e) * 3 + ((e + 2) % 3);
const face = new Float64Array(3); // the last one that was asked for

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
  const n = P.length / 3;
  const skin = makeSkin(P, I, n);
  const { T, dead, head, next } = skin;
  const cost = makeCost(P, skin, { shade, tone, weigh });
  const queue = makeQueue(n);
  const { key } = queue;
  const to = new Int32Array(n).fill(-1); // where each corner would go

  /** Finds the neighbour that costs least, allowed or not. */
  const cheapest = (u) => {
    let least = Infinity;
    to[u] = -1;
    for (let e = head[u]; e >= 0; e = next[e]) {
      const t = faceOf(e);
      if (dead[t]) continue;
      for (let j = 0; j < 3; j++) {
        const v = T[t * 3 + j];
        if (v === u) continue;
        const c = cost.of(u, v);
        if (c < least) {
          least = c;
          to[u] = v;
        }
      }
    }
    return least;
  };
  const chooseAgain = (u) => {
    const c = cheapest(u);
    if (to[u] < 0) queue.drop(u);
    else queue.put(u, c);
  };

  /** Finds the best neighbour that is allowed, or nothing for now. */
  const choices = [];
  const chooseAllowed = (u) => {
    choices.length = 0;
    for (let e = head[u]; e >= 0; e = next[e]) {
      const t = faceOf(e);
      if (dead[t]) continue;
      for (let j = 0; j < 3; j++) {
        const v = T[t * 3 + j];
        if (v !== u && !choices.some((choice) => choice[1] === v)) choices.push([cost.of(u, v), v]);
      }
    }
    choices.sort((a, b) => a[0] - b[0]);
    for (const [c, v] of choices)
      if (skin.may(u, v)) {
        to[u] = v;
        queue.put(u, c);
        return;
      }
    to[u] = -1;
    queue.drop(u);
  };

  for (let v = 0; v < n; v++) if (head[v] >= 0) queue.add(v, cheapest(v));
  queue.arrange();

  const out = [];
  let worst = 0;
  const enough = (paid, moved) => {
    const { left } = skin;
    if (left <= goals[out.length] && paid > free * free) return true;
    if (out.length) return false;
    return (left <= most && moved > fine * fine) || (left <= wild && moved > rough * rough);
  };
  while (out.length < goals.length) {
    const u = queue.first();
    const paid = u < 0 ? 0 : key[u];
    const moved = weigh && u >= 0 ? paid / weigh[u] : paid;
    if (u < 0 || enough(paid, moved)) {
      out.push({ ...skin.list(), error: sqrt(worst) });
      continue;
    }
    const v = to[u];
    if (!skin.may(u, v)) {
      chooseAllowed(u);
      continue;
    }
    queue.drop(u);
    worst = max(worst, moved);
    const ring = skin.collapse(u, v);
    cost.join(u, v);
    chooseAgain(v);
    for (const w of ring) {
      if (w === v) continue;
      if (to[w] === u || to[w] === v || to[w] < 0) {
        chooseAgain(w);
        continue;
      }
      // For the others nothing but the way to v has changed.
      const c = cost.of(w, v);
      if (c < key[w]) {
        to[w] = v;
        queue.put(w, c);
      }
    }
  }
  return out;
}

/** The triangles, which of them hang on each corner, and what happens when one corner goes into another. */
function makeSkin(P, I, n) {
  const T = Int32Array.from(I);
  const faces = T.length / 3;
  const N = new Float32Array(faces * 3);
  const dead = new Uint8Array(faces);
  const next = new Int32Array(faces * 3).fill(-1);
  const head = new Int32Array(n).fill(-1);
  const tail = new Int32Array(n).fill(-1);
  const mark = new Int32Array(n).fill(-1);
  const ring = [];
  let stamp = 0;

  const skin = { T, N, dead, next, head, left: 0, may, collapse, list };
  for (let t = 0; t < faces; t++) {
    const [a, b, c] = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]];
    if (a === b || b === c || a === c) {
      dead[t] = 1;
      continue;
    }
    skin.left++;
    for (let e = t * 3; e < t * 3 + 3; e++) {
      const v = T[e];
      if (tail[v] < 0) head[v] = e;
      else next[tail[v]] = e;
      tail[v] = e;
    }
  }
  return skin;

  /** May u go to v? No face may turn over, and the skin may not grow a fin. */
  function may(u, v) {
    stamp++;
    for (let e = head[v]; e >= 0; e = next[e]) {
      const o = faceOf(e) * 3;
      if (!dead[o / 3]) mark[T[o]] = mark[T[o + 1]] = mark[T[o + 2]] = stamp;
    }
    mark[v] = mark[u] = -1;
    let shared = 0; // faces with both of them
    let common = 0; // corners that both of them have beside them
    for (let e = head[u]; e >= 0; e = next[e]) {
      const t = faceOf(e);
      if (dead[t]) continue;
      const a = T[second(e)];
      const b = T[third(e)];
      for (const w of [a, b]) {
        if (mark[w] !== stamp) continue;
        common++;
        mark[w] = -1;
      }
      if (a === v || b === v) {
        shared++;
        continue;
      }
      const l = cross(P, v, a, b, face);
      const turned = face[0] * N[t * 3] + face[1] * N[t * 3 + 1] + face[2] * N[t * 3 + 2];
      if (l < 1e-9 || turned < STEEPEST * l) return false;
    }
    return common <= shared;
  }

  /** Puts u where v is. Returns everybody round v. */
  function collapse(u, v) {
    ring.length = 0;
    stamp++;
    mark[u] = stamp;
    for (let e = head[u]; e >= 0; e = next[e]) {
      const t = faceOf(e);
      if (dead[t]) continue;
      const o = t * 3;
      if (T[o] === v || T[o + 1] === v || T[o + 2] === v) {
        dead[t] = 1;
        skin.left--;
        remember(o);
        continue;
      }
      T[e] = v;
      const l = cross(P, T[o], T[o + 1], T[o + 2], face) || 1;
      for (let k = 0; k < 3; k++) N[o + k] = face[k] / l;
    }
    takeOver(u, v);
    for (let e = head[v]; e >= 0; e = next[e]) remember(faceOf(e) * 3);
    return ring;
  }

  function remember(o) {
    for (let j = 0; j < 3; j++) {
      const w = T[o + j];
      if (mark[w] === stamp) continue;
      mark[w] = stamp;
      ring.push(w);
    }
  }

  /** v gets the living faces of u behind its own. */
  function takeOver(u, v) {
    let start = -1;
    let end = -1;
    for (const w of [v, u])
      for (let e = head[w], after; e >= 0; e = after) {
        after = next[e];
        if (dead[faceOf(e)]) continue;
        if (end < 0) start = e;
        else next[end] = e;
        next[e] = -1;
        end = e;
      }
    head[v] = start;
    tail[v] = end;
    head[u] = -1;
  }

  /** What is left. */
  function list() {
    const tri = new Uint32Array(skin.left * 3);
    const from = new Uint32Array(skin.left);
    let k = 0;
    for (let t = 0; t < faces; t++) {
      if (dead[t]) continue;
      from[k / 3] = t;
      for (let e = t * 3; e < t * 3 + 3; e++) tri[k++] = T[e];
    }
    return { tri, from };
  }
}

const SUMS = 11; // numbers per corner: aa ab ac ad bb bc bd cc cd dd of all planes ax + by + cz + d = 0 that meet there, and their weight

/** What it costs to put one corner where another is. */
function makeCost(P, { T, N, next, head }, { shade, tone, weigh }) {
  const n = head.length;
  const Q = new Float64Array(n * SUMS);
  const add = (v, a, b, c, d, w) => {
    const o = v * SUMS;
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
  addFaces();
  addOpenEdges();
  return { of, join };

  function addFaces() {
    for (let o = 0; o < T.length; o += 3) {
      const [a, b, c] = [T[o], T[o + 1], T[o + 2]];
      if (a === b || b === c || a === c) continue;
      const l = cross(P, a, b, c, face);
      if (l < 1e-12) continue;
      const x = face[0] / l;
      const y = face[1] / l;
      const z = face[2] / l;
      N[o] = x;
      N[o + 1] = y;
      N[o + 2] = z;
      const d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]);
      for (const v of [a, b, c]) add(v, x, y, z, d, l + 1e-6);
    }
  }

  /** Open edges hold on to their line: a wall that stands on the edge. */
  function addOpenEdges() {
    const seen = new Uint8Array(n);
    for (let v = 0; v < n; v++) {
      for (let e = head[v]; e >= 0; e = next[e]) {
        seen[T[second(e)]]++;
        seen[T[third(e)]]++;
      }
      for (let e = head[v]; e >= 0; e = next[e]) if (seen[T[second(e)]] === 1) addWall(v, T[second(e)], faceOf(e) * 3);
      for (let e = head[v]; e >= 0; e = next[e]) seen[T[second(e)]] = seen[T[third(e)]] = 0;
    }
  }

  function addWall(v, w, o) {
    const x = P[w * 3] - P[v * 3];
    const y = P[w * 3 + 1] - P[v * 3 + 1];
    const z = P[w * 3 + 2] - P[v * 3 + 2];
    let a = y * N[o + 2] - z * N[o + 1];
    let b = z * N[o] - x * N[o + 2];
    let c = x * N[o + 1] - y * N[o];
    const l = sqrt(a * a + b * b + c * c);
    if (l < 1e-9) return;
    a /= l;
    b /= l;
    c /= l;
    const d = -(a * P[v * 3] + b * P[v * 3 + 1] + c * P[v * 3 + 2]);
    add(v, a, b, c, d, l * l);
    add(w, a, b, c, d, l * l);
  }

  /** How far, in the mean, the faces round `o` lie beside the place x, y, z. */
  function beside(o, x, y, z) {
    const squares = Q[o] * x * x + Q[o + 4] * y * y + Q[o + 7] * z * z;
    const mixed = Q[o + 1] * x * y + Q[o + 2] * x * z + Q[o + 5] * y * z + Q[o + 3] * x + Q[o + 6] * y + Q[o + 8] * z;
    return abs(squares + 2 * mixed + Q[o + 9]) / (Q[o + 10] + 1e-12);
  }

  /** u goes to v: how far the faces round both of them then lie beside their planes, and a hair for the length. */
  function of(u, v) {
    const x = P[v * 3];
    const y = P[v * 3 + 1];
    const z = P[v * 3 + 2];
    const dx = x - P[u * 3];
    const dy = y - P[u * 3 + 1];
    const dz = z - P[u * 3 + 2];
    let c = 1e-6 * (dx * dx + dy * dy + dz * dz);
    c += beside(u * SUMS, x, y, z);
    c += beside(v * SUMS, x, y, z);
    if (weigh) c *= weigh[u];
    if (tone) {
      const r = tone[u * 3] - tone[v * 3];
      const g = tone[u * 3 + 1] - tone[v * 3 + 1];
      const b = tone[u * 3 + 2] - tone[v * 3 + 2];
      c += 0.02 * (r * r + g * g + b * b);
    }
    if (!shade) return c;
    const i = u * 3;
    const j = v * 3;
    return c + 0.002 * (1 - shade[i] * shade[j] - shade[i + 1] * shade[j + 1] - shade[i + 2] * shade[j + 2]);
  }

  /** v remembers what u remembered. */
  function join(u, v) {
    for (let k = 0; k < SUMS; k++) Q[v * SUMS + k] += Q[u * SUMS + k];
  }
}

/** Corners in the order of what they cost (`key`): a heap that knows where everybody stands. */
function makeQueue(n) {
  const key = new Float64Array(n);
  const heap = new Int32Array(n);
  const at = new Int32Array(n).fill(-1);
  let size = 0;
  const set = (i, v) => {
    heap[i] = v;
    at[v] = i;
  };
  const up = (i) => {
    const v = heap[i];
    while (i) {
      const parent = (i - 1) >> 1;
      if (key[heap[parent]] <= key[v]) break;
      set(i, heap[parent]);
      i = parent;
    }
    set(i, v);
  };
  const down = (i) => {
    const v = heap[i];
    for (;;) {
      let child = i * 2 + 1;
      if (child >= size) break;
      if (child + 1 < size && key[heap[child + 1]] < key[heap[child]]) child++;
      if (key[heap[child]] >= key[v]) break;
      set(i, heap[child]);
      i = child;
    }
    set(i, v);
  };
  return {
    key,
    first: () => (size ? heap[0] : -1),
    /** At the end, out of order: arrange() follows. */
    add(v, k) {
      key[v] = k;
      set(size++, v);
    },
    arrange() {
      for (let i = (size >> 1) - 1; i >= 0; i--) down(i);
    },
    put(v, k) {
      key[v] = k;
      if (at[v] < 0) set(size++, v);
      up(at[v]);
      down(at[v]);
    },
    drop(v) {
      const i = at[v];
      if (i < 0) return;
      at[v] = -1;
      const last = heap[--size];
      if (last === v) return;
      set(i, last);
      up(i);
      down(at[last]);
    },
  };
}
