// The lists of far.js as short text: whole numbers in 1 to 5 bytes, small ones in one, then base64. Written by lists.mjs, read at load.
const zig = (x) => (x << 1) ^ (x >> 31),
  zag = (x) => (x >>> 1) ^ -(x & 1);
function writer() {
  const b = [];
  return {
    put(x) {
      x >>>= 0;
      while (x > 127) {
        b.push((x & 127) | 128);
        x >>>= 7;
      }
      b.push(x);
    },
    text: () => {
      let s = '';
      for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.slice(i, i + 4096));
      return btoa(s);
    },
  };
}
function reader(text) {
  const s = atob(text);
  let i = 0;
  return () => {
    let x = 0,
      k = 0,
      c;
    do {
      c = s.charCodeAt(i++);
      x |= (c & 127) << k;
      k += 7;
    } while (c > 127);
    return x >>> 0;
  };
}
// { old, mates, bone, bent, index, lit, out, error }, see build() in far.js. The index counts back from the newest corner: 0 = the next new one.
export function pack({ old, mates, bone, bent, index, lit, out, error }) {
  const w = writer();
  for (const x of [old.length, index.length, lit, out, Math.round(error * 1e4)]) w.put(x);
  let a = 0,
    b = 0,
    top = 0;
  old.forEach((o, i) => {
    w.put(zig(o - a));
    a = o;
    w.put(zig(mates[i * 2] - o));
    w.put(zig(mates[i * 2 + 1] - o));
    w.put((zig(bone[i] - b) << 1) | (bent[i] ? 1 : 0));
    b = bone[i];
    if (bent[i]) for (const x of bent[i]) w.put(zig(Math.round(x * 63)));
  });
  for (const i of index) {
    w.put(top - i);
    if (i === top) top++;
  }
  return w.text();
}
export function unpack(text) {
  const get = reader(text),
    nc = get(),
    ni = get(),
    lit = get(),
    out = get(),
    error = get() / 1e4,
    old = new Uint32Array(nc),
    mates = new Uint32Array(nc * 2),
    bone = new Uint16Array(nc),
    bent = new Array(nc).fill(null),
    index = new Uint32Array(ni);
  let a = 0,
    b = 0,
    top = 0;
  for (let i = 0; i < nc; i++) {
    old[i] = a += zag(get());
    mates[i * 2] = a + zag(get());
    mates[i * 2 + 1] = a + zag(get());
    const x = get();
    bone[i] = b += zag(x >>> 1);
    if (x & 1) {
      const n = [zag(get()), zag(get()), zag(get())],
        l = Math.hypot(...n) || 1;
      bent[i] = n.map((v) => v / l);
    }
  }
  for (let i = 0; i < ni; i++) {
    const x = get();
    index[i] = top - x;
    if (!x) top++;
  }
  return { old, mates, bone, bent, index, lit, out, error };
}
export function packSoft({ index, from }) {
  const w = writer();
  w.put(from.length);
  w.put(index instanceof Uint32Array ? 1 : 0);
  let a = 0;
  for (const f of from) {
    w.put(f - a);
    a = f;
  }
  a = 0;
  for (const i of index) {
    w.put(zig(i - a));
    a = i;
  }
  return w.text();
}
export function unpackSoft(text) {
  const get = reader(text),
    n = get(),
    big = get(),
    from = new Uint32Array(n),
    index = new (big ? Uint32Array : Uint16Array)(n * 3);
  let a = 0;
  for (let i = 0; i < n; i++) from[i] = a += get();
  a = 0;
  for (let i = 0; i < n * 3; i++) index[i] = a += zag(get());
  return { index, from };
}
