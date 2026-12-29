// The lists of far.js as short text: whole numbers in 1 to 5 bytes, small ones in one, then base64. Written by lists.mjs, read at load.
const LOW = 127; // seven bits of a number per byte
const MORE = 128; // the eighth: another byte follows
const ERROR = 1e4; // the error is kept in ten-thousandths
const CHUNK = 4096;

const SAME = 0.01; // the marks of two equal bodies differ by less

/** The list begins with these: is it from this very model? `mark` as far.js reckons it. */
export const fits = (list, mark) =>
  Object.keys(mark).every((key) => (key === 'mark' ? Math.abs(list.mark - mark.mark) < SAME : list[key] === mark[key]));

// Small numbers of both signs become small numbers without one: 0 -1 1 -2 2 -> 0 1 2 3 4.
const unsigned = (x) => (x << 1) ^ (x >> 31);
const signed = (x) => (x >>> 1) ^ -(x & 1);

function writer() {
  const bytes = [];
  return {
    put(x) {
      x >>>= 0;
      while (x > LOW) {
        bytes.push((x & LOW) | MORE);
        x >>>= 7;
      }
      bytes.push(x);
    },
    text() {
      let s = '';
      for (let i = 0; i < bytes.length; i += CHUNK) s += String.fromCharCode(...bytes.slice(i, i + CHUNK));
      return btoa(s);
    },
  };
}

function reader(text) {
  const bytes = atob(text);
  let i = 0;
  return () => {
    let x = 0;
    let shift = 0;
    let byte;
    do {
      byte = bytes.charCodeAt(i++);
      x |= (byte & LOW) << shift;
      shift += 7;
    } while (byte > LOW);
    return x >>> 0;
  };
}

// Triangles as a walk: nearly each one shares an edge with one of the last, and its third corner is new or was used a moment ago. So most take one byte:
// the edge (how many edges ago, NO_EDGE = none, it starts anew) and the corner (NEW, how many corners ago, or OLDER = its number follows in `far`).
const NO_EDGE = 15;
const EDGES = 15;
const NEW = 0;
const RECENT = 13;
const OLDER = 14;

/** What both sides know while they walk. */
function makeTrail() {
  const edges = []; // open ones, the newest first
  const recent = []; // corners, the newest first
  return {
    edges,
    recent,
    use(corner) {
      recent.unshift(corner);
      if (recent.length > RECENT) recent.length = RECENT;
    },
    leave(...open) {
      edges.unshift(...open);
      if (edges.length > EDGES) edges.length = EDGES;
    },
  };
}

/** `bytes`, `far`: see above. `number`: old corner -> its place in the row of all that were used, in the order of their first use. */
function walk(tri, { bytes, far, number }) {
  const { edges, recent, use, leave } = makeTrail();
  const left = new Map(); // edge -> triangles that have it
  for (let t = 0; t < tri.length; t += 3)
    for (let j = 0; j < 3; j++) {
      const edge = `${tri[t + j]} ${tri[t + ((j + 1) % 3)]}`;
      if (!left.has(edge)) left.set(edge, []);
      left.get(edge).push({ t, third: tri[t + ((j + 2) % 3)] });
    }
  const done = new Set();
  const codeOf = (corner) => {
    if (!number.has(corner)) {
      number.set(corner, number.size);
      use(corner);
      return NEW;
    }
    const ago = recent.indexOf(corner);
    if (ago >= 0) return ago + 1;
    far.push(number.size - 1 - number.get(corner));
    use(corner);
    return OLDER;
  };
  /** The next triangle along one of the open edges. */
  const along = () => {
    for (let e = 0; e < edges.length; e++) {
      const [a, b] = edges[e];
      const next = left.get(`${b} ${a}`)?.find(({ t }) => !done.has(t));
      if (next) return { e, a, b, ...next };
    }
    return null;
  };
  let start = 0;
  while (done.size < tri.length / 3) {
    const next = along();
    if (next) {
      const { e, a, b, t, third } = next;
      done.add(t);
      bytes.push((e << 4) | codeOf(third));
      edges.splice(e, 1);
      leave([a, third], [third, b]);
      continue;
    }
    while (done.has(start)) start += 3;
    done.add(start);
    const [a, b, c] = [tri[start], tri[start + 1], tri[start + 2]];
    for (const corner of [a, b, c]) bytes.push((NO_EDGE << 4) | codeOf(corner));
    leave([a, b], [b, c], [c, a]);
  }
}

/** The way back. `code()` and `ago()` give the next number of `bytes` and `far`; `row` = the used corners so far, only counted here. */
function walkAgain(triangles, { code, ago, row }) {
  const tri = new Uint32Array(triangles * 3);
  const { edges, recent, use, leave } = makeTrail();
  const cornerOf = (byte) => {
    const how = byte & NO_EDGE;
    if (how !== NEW && how !== OLDER) return recent[how - 1];
    const corner = how === NEW ? row.length++ : row.length - 1 - ago();
    use(corner);
    return corner;
  };
  for (let i = 0; i < tri.length; i += 3) {
    const byte = code();
    const e = byte >> 4;
    const corner = cornerOf(byte);
    if (e === NO_EDGE) {
      const b = cornerOf(code());
      const c = cornerOf(code());
      tri.set([corner, b, c], i);
      leave([corner, b], [b, c], [c, corner]);
      continue;
    }
    const [[a, b]] = edges.splice(e, 1);
    tri.set([b, a, corner], i);
    leave([a, corner], [corner, b]);
  }
  return tri;
}

/** The cut of plan.js: { shape, shade, links: [{ mesh, tri }], out, error }, triangles in old corners. The triangles come back in another order. */
export function pack({ shape, shade, links, out, error }) {
  const { put, text } = writer();
  const walks = { bytes: [], far: [], number: new Map() };
  const lists = [{ mesh: 0, tri: shape }, { mesh: 0, tri: shade }, ...links];
  for (const { tri } of lists) walk(tri, walks);
  const { bytes, far, number } = walks;
  [out, Math.round(error * ERROR), lists.length].forEach(put);
  for (const { mesh, tri } of lists) [mesh, tri.length / 3].forEach(put);
  [bytes.length, far.length].forEach(put);
  bytes.forEach(put);
  far.forEach(put);
  let last = 0;
  for (const corner of number.keys()) {
    put(unsigned(corner - last));
    last = corner;
  }
  return text();
}

export function unpack(text) {
  const get = reader(text);
  const out = get();
  const error = get() / ERROR;
  const heads = Array.from({ length: get() }, () => ({ mesh: get(), triangles: get() }));
  const [bytes, far] = [get(), get()].map((length) => new Uint32Array(length));
  for (const list of [bytes, far]) for (let i = 0; i < list.length; i++) list[i] = get();
  let atByte = 0;
  let atFar = 0;
  const row = { length: 0 };
  const walks = { code: () => bytes[atByte++], ago: () => far[atFar++], row };
  const lists = heads.map(({ mesh, triangles }) => ({ mesh, tri: walkAgain(triangles, walks) }));
  const old = new Uint32Array(row.length);
  let last = 0;
  for (let i = 0; i < old.length; i++) {
    last += signed(get());
    old[i] = last;
  }
  for (const { tri } of lists) for (let i = 0; i < tri.length; i++) tri[i] = old[tri[i]];
  const [{ tri: shape }, { tri: shade }, ...links] = lists;
  return { shape, shade, links, out, error };
}

/** The short list of a soft mesh: { index, from }, see soft.js. */
export function packSoft({ index, from }) {
  const { put, text } = writer();
  put(from.length);
  put(index instanceof Uint32Array ? 1 : 0);
  let last = 0;
  for (const triangle of from) {
    put(triangle - last);
    last = triangle;
  }
  last = 0;
  for (const corner of index) {
    put(unsigned(corner - last));
    last = corner;
  }
  return text();
}

export function unpackSoft(text) {
  const get = reader(text);
  const triangles = get();
  const isLong = get();
  const from = new Uint32Array(triangles);
  const index = new (isLong ? Uint32Array : Uint16Array)(triangles * 3);
  let last = 0;
  for (let i = 0; i < triangles; i++) {
    last += get();
    from[i] = last;
  }
  last = 0;
  for (let i = 0; i < index.length; i++) {
    last += signed(get());
    index[i] = last;
  }
  return { index, from };
}
