// What takes long to work out about him and is the same on every load: his glove in all its poses, and where the pieces of his skin lie on their sheet.
// A build script may do it once and put the bytes into its page (goo-level/bake.js). Pages without them work it out themselves.
//   pack()          in node, seconds   -> Uint8Array
//   unpack(bytes)   in the page        -> { glove, placed }, what build() in hero.js takes as `packed`
// Nothing old or foreign is taken: hands.js asks some depths anew, unfold.js compares every piece.
// The open hand is kept to the last bit. In the other poses a corner may lie a sixteen-thousandth of his unit off (0.03 mm), a normal a 512th.
import * as T from 'three';
import { pieces } from './hero.js';
import { gloveToPack } from './hands.js';
import { lay } from './rig.js';

const SIZES = [2048, 1024], // sheets that pages ask for: large screens, and phones or low quality
  // What changes from pose to pose, and in which steps it is kept. The shade in the folds is gray: one number is enough.
  MOVED = { position: [3, 1 / 8192], normal: [3, 1 / 256], color: [1, 1 / 255] },
  POSES = 10;

// ---- bytes one after the other: each list begins with its length, at a multiple of 8
function writer() {
  const all = [];
  let long = 0;
  const put = (bytes) => {
    all.push([long, bytes]);
    long += Math.ceil(bytes.length / 8) * 8;
  };
  return {
    add(list) {
      put(new Uint8Array(Float64Array.of(list.length).buffer));
      put(new Uint8Array(list.buffer, list.byteOffset, list.byteLength));
    },
    end() {
      const out = new Uint8Array(long);
      for (const [at, bytes] of all) out.set(bytes, at);
      return out;
    },
  };
}
function reader(bytes) {
  const { buffer } = bytes.slice();
  let at = 0;
  const next = (Kind) => {
    const [n] = new Float64Array(buffer, at, 1),
      list = new Kind(buffer, at + 8, n);
    at += 8 + Math.ceil(list.byteLength / 8) * 8;
    return list;
  };
  return { next, more: () => at < buffer.byteLength };
}

// ---- whole numbers as the step from the corner before, of what was added since the pose before: small, so they pack well. High and low bytes apart.
function stepsOf(poses, many, step) {
  const n = poses[0].count,
    out = new Uint8Array(poses.length * n * many * 2),
    half = out.length / 2,
    last = new Int32Array(n * many);
  let w = 0;
  for (const { array } of poses)
    for (let c = 0; c < many; c++)
      for (let i = 0, before = 0; i < n; i++) {
        const v = Math.round(array[i * 3 + c] / step),
          d = v - last[i * many + c],
          e = d - before,
          z = (e << 1) ^ (e >> 31);
        last[i * many + c] = v;
        before = d;
        out[w] = z & 255;
        out[half + w++] = z >> 8;
      }
  return out;
}
function posesFrom(bytes, many, step) {
  const half = bytes.length / 2,
    n = half / POSES / many,
    last = new Int32Array(n * many);
  let r = 0;
  return Array.from({ length: POSES }, () => {
    const a = new Float32Array(n * 3);
    for (let c = 0; c < many; c++)
      for (let i = 0, d = 0; i < n; i++, r++) {
        const z = bytes[r] | (bytes[half + r] << 8);
        d += (z >>> 1) ^ -(z & 1);
        a[i * 3 + c] = (last[i * many + c] += d) * step;
      }
    if (many === 1) for (let i = 0; i < a.length; i += 3) a[i + 1] = a[i + 2] = a[i];
    return new T.BufferAttribute(a, 3);
  });
}

const gray = (a) => a.filter((_, i) => i % 3 === 0);
export function pack() {
  const { shape, depths } = gloveToPack(),
    { position, normal, color } = shape.attributes,
    { add, end } = writer();
  add(depths);
  add(Uint16Array.from(shape.index.array));
  for (const list of [position.array, normal.array, gray(color.array)]) add(list);
  for (const [name, [many, step]] of Object.entries(MOVED)) add(stepsOf(shape.morphAttributes[name], many, step));
  // The sheet is laid with the glove as the page will have it.
  const { glove } = unpack(end());
  for (const size of SIZES) {
    const { parts, rest } = pieces(glove),
      { texels, spots } = lay(parts, rest, size).sheet.placed;
    add(Float64Array.of(size, texels));
    add(spots);
  }
  return end();
}
export function unpack(bytes) {
  const { next, more } = reader(bytes),
    depths = next(Float32Array),
    index = next(Uint16Array),
    [position, normal, light] = [1, 2, 3].map(() => next(Float32Array)),
    moved = Object.keys(MOVED).map((name) => [name, next(Uint8Array)]),
    placed = {};
  while (more()) {
    const [size, texels] = next(Float64Array);
    placed[size] = { texels, spots: next(Uint16Array) };
  }
  const shape = () => {
    const g = new T.BufferGeometry(),
      color = Float32Array.from({ length: light.length * 3 }, (_, i) => light[(i / 3) | 0]);
    for (const [name, a] of Object.entries({ position, normal, color }))
      g.setAttribute(name, new T.BufferAttribute(a.slice(), 3));
    for (const [name, steps] of moved) g.morphAttributes[name] = posesFrom(steps, ...MOVED[name]);
    g.setIndex(new T.BufferAttribute(index.slice(), 1));
    return g;
  };
  return { glove: { shape, depths }, placed };
}
