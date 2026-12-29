// The lists of far.js as short text: whole numbers in 1 to 5 bytes, small ones in one, then base64. Written by lists.mjs, read at load.
const LOW = 127; // seven bits of a number per byte
const MORE = 128; // the eighth: another byte follows
const ERROR = 1e4; // the error is kept in ten-thousandths
const NORMAL = 63; // a normal in so many steps
const CHUNK = 4096;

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

/** The plan of plan.js: { old, mates, bone, bent, index, lit, out, error }. The index counts back from the newest corner: 0 = the next new one. */
export function pack({ old, mates, bone, bent, index, lit, out, error }) {
  const { put, text } = writer();
  [old.length, index.length, lit, out, Math.round(error * ERROR)].forEach(put);
  let lastOld = 0;
  let lastBone = 0;
  old.forEach((corner, i) => {
    put(unsigned(corner - lastOld));
    put(unsigned(mates[i * 2] - corner));
    put(unsigned(mates[i * 2 + 1] - corner));
    put((unsigned(bone[i] - lastBone) << 1) | (bent[i] ? 1 : 0));
    if (bent[i]) for (const x of bent[i]) put(unsigned(Math.round(x * NORMAL)));
    lastOld = corner;
    lastBone = bone[i];
  });
  let newest = 0;
  for (const i of index) {
    put(newest - i);
    if (i === newest) newest++;
  }
  return text();
}

export function unpack(text) {
  const get = reader(text);
  const corners = get();
  const entries = get();
  const lit = get();
  const out = get();
  const error = get() / ERROR;
  const old = new Uint32Array(corners);
  const mates = new Uint32Array(corners * 2);
  const bone = new Uint16Array(corners);
  const bent = new Array(corners).fill(null);
  const index = new Uint32Array(entries);
  let lastOld = 0;
  let lastBone = 0;
  for (let i = 0; i < corners; i++) {
    lastOld += signed(get());
    old[i] = lastOld;
    mates[i * 2] = lastOld + signed(get());
    mates[i * 2 + 1] = lastOld + signed(get());
    const boneAndBent = get();
    lastBone += signed(boneAndBent >>> 1);
    bone[i] = lastBone;
    if (boneAndBent & 1) bent[i] = unit([signed(get()), signed(get()), signed(get())]);
  }
  let newest = 0;
  for (let i = 0; i < entries; i++) {
    const back = get();
    index[i] = newest - back;
    if (!back) newest++;
  }
  return { old, mates, bone, bent, index, lit, out, error };
}

function unit(v) {
  const length = Math.hypot(...v) || 1;
  return v.map((x) => x / length);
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
