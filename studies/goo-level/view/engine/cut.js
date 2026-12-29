// The long work of joining what stands still: cutting it into pieces (chunks.js), finding the versions with fewer triangles (fewer.js), and laying it all
// out for the graphics card. It touches nothing but lists of numbers, so a helper beside the page does it (helper.js) while the page builds the hero and
// the bullies and the card its programs. Where a page may have no helper it is done here, only later.
//   const answer = order(job);   await answer
//   job: { lots: [[{ position, normal, edge, index }, ...], ...], shapes: [{ attributes: { name: numbers }, index, error, size }] }
//   answer: { lots: [{ position, normal, edge, index, ball, pieces: [{ at, box, tier, whole }] }], shapes: [index, null or undefined] }
import { BufferAttribute, BufferGeometry } from 'three';
import { chunks, lighter } from './chunks.js';
import { prepared } from './fewer.js';

const WIDE = { position: 3, normal: 3, edge: 1, color: 3 }; // numbers per corner
const VERSIONS = ['fine', 'coarse', 'coarsest', 'faint'];
export const NAMES = ['position', 'normal', 'edge'];

function geometryOf(attributes, index) {
  const g = new BufferGeometry();
  for (const name in attributes) g.setAttribute(name, new BufferAttribute(attributes[name], WIDE[name]));
  return g.setIndex(new BufferAttribute(index, 1));
}
function join(list) {
  const sum = (name) => list.reduce((n, g) => n + g[name].length, 0),
    all = Object.fromEntries(NAMES.map((name) => [name, new Float32Array(sum(name))])),
    index = new Uint32Array(sum('index')),
    at = { position: 0, normal: 0, edge: 0 };
  let to = 0;
  for (const g of list) {
    const from = at.edge;
    for (const name of NAMES) {
      all[name].set(g[name], at[name]);
      at[name] += g[name].length;
    }
    for (let i = 0; i < g.index.length; i++) index[to++] = g.index[i] + from;
  }
  return geometryOf(all, index);
}
// All pieces one after the other. at[level] = where the corners of that version begin (in bytes) and how many they are.
function layOut(pieces) {
  let points = 0,
    corners = 0;
  const all = [];
  for (const p of pieces) {
    const own = [];
    p.at = [null];
    let g = p.fine;
    for (const k of VERSIONS) {
      g = p[k] ?? g;
      let e = own.find((q) => q.g === g);
      if (!e) {
        // The versions of a piece mostly share their corners.
        const same = own.find((q) => q.g.attributes.position === g.attributes.position);
        own.push((e = { g, from: same?.from ?? points, isNew: !same, at: [corners * 4, g.index.count] }));
        if (!same) points += g.attributes.position.count;
        corners += g.index.count;
      }
      p.at.push(e.at);
    }
    all.push(...own);
  }
  const out = Object.fromEntries(NAMES.map((name) => [name, new Float32Array(points * WIDE[name])])),
    index = new Uint32Array(corners);
  for (const { g, from, at, isNew } of all) {
    if (isNew) for (const name of NAMES) out[name].set(g.attributes[name].array, from * WIDE[name]);
    const a = g.index.array;
    for (let i = 0, o = at[0] / 4; i < a.length; i++) index[o + i] = a[i] + from;
  }
  const whole = geometryOf(out, index);
  whole.computeBoundingSphere();
  const { center, radius } = whole.boundingSphere;
  return {
    ...out,
    index,
    ball: [...center, radius],
    pieces: pieces.map(({ at, box, tier, whole: lot }) => ({ at, box: [...box.min, ...box.max], tier, whole: lot })),
  };
}

export async function cut({ lots, shapes }) {
  await prepared;
  return {
    lots: lots.map((list) => layOut(chunks(join(list)))),
    shapes: shapes.map(({ attributes, index, error, size }) => {
      const g = geometryOf(attributes, index),
        less = lighter(g, error, size);
      // Corners of its own: only where wasm is missing, and then the page finds it itself.
      return less && less.attributes.position !== g.attributes.position ? undefined : (less?.index.array ?? null);
    }),
  };
}

// Called at the very start: a helper needs the page's attention until he is there, and once he is asked the page is busy for seconds.
let helper = null;
export function callHelper() {
  try {
    const code = document.getElementById('helper').textContent; // build.mjs puts it there
    helper = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    // Some pages forbid helpers only in this way, seconds before anybody asks him.
    helper.onerror = () => (helper = null);
  } catch {
    helper = null; // not allowed here
  }
}
export async function order(job) {
  const mine = helper;
  if (!mine) return cut(job);
  try {
    return await new Promise((done, fail) => {
      mine.onmessage = ({ data }) => (data ? done(data) : fail());
      mine.onerror = mine.onmessageerror = fail;
      mine.postMessage(job);
    });
  } catch {
    return cut(job);
  } finally {
    mine.terminate();
  }
}
