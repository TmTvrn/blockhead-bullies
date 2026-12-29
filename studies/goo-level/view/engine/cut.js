// The long work of joining what stands still: cutting it into pieces (chunks.js), finding the versions with fewer triangles (fewer.js), and laying it all
// out for the graphics card. It touches nothing but lists of numbers, so helpers beside the page do it (helper.js) while the page builds the hero and
// the bullies and the card its programs. Where a page may have no helpers it is done here, only later.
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
// Up to three, one core left for the page: a single one would be the last to finish, and the page would stand and wait for him.
const MOST = 3;
let helpers = [];
export function callHelpers() {
  try {
    const code = document.getElementById('helper').textContent, // build.mjs puts it there
      url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })),
      many = Math.max(1, Math.min(MOST, (navigator.hardwareConcurrency || 2) - 1));
    for (let i = 0; i < many; i++) {
      const helper = new Worker(url);
      helpers.push(helper);
      // Some pages forbid helpers only in this way, seconds before anybody asks them.
      helper.onerror = () => (helpers = helpers.filter((h) => h !== helper));
    }
  } catch {
    // not allowed here
  }
}
async function ask(helper, job) {
  try {
    return await new Promise((done, fail) => {
      helper.onmessage = ({ data }) => (data ? done(data) : fail());
      helper.onerror = helper.onmessageerror = fail;
      helper.postMessage(job);
    });
  } catch {
    return cut(job);
  } finally {
    helper.terminate();
  }
}
// Shares the lots out, the largest first, each to whoever has least to do. The shapes stay together, because they share their numbers; one of their
// triangles is half the work of one in a lot, which has to be cut up first.
export async function order(job) {
  const mine = helpers;
  helpers = [];
  if (!mine.length) return cut(job);
  const size = (list) => list.reduce((n, g) => n + g.index.length, 0),
    shares = mine.map(() => ({ work: 0, lots: [] })),
    bySize = job.lots.map((lot, i) => [i, size(lot)]).sort((a, b) => b[1] - a[1]);
  shares[0].work = size(job.shapes) / 2;
  for (const [i, work] of bySize) {
    const share = shares.reduce((a, b) => (b.work < a.work ? b : a));
    share.lots.push(i);
    share.work += work;
  }
  const answers = await Promise.all(
      shares.map((share, k) => ask(mine[k], { lots: share.lots.map((i) => job.lots[i]), shapes: k ? [] : job.shapes })),
    ),
    lots = [];
  shares.forEach((share, k) => share.lots.forEach((i, j) => (lots[i] = answers[k].lots[j])));
  return { lots, shapes: answers[0].shapes };
}
