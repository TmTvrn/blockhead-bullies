// Works out which triangles of a bully are enough from afar, and which of his old corners each of them takes. That is all body.js has to know.
//   src      { m, g, from, own, many, bones } per near mesh, see far.js: `from` = the number of its first corner when all corners stand in one row
//   colors   per mesh: its attribute `color`, or null        casts   per mesh: does it throw a shadow
//   wet      soft meshes with a level: the liquid in something        limits   body, most, wild, shadow, small, thin: see far.js
import * as T from 'three';
import { cellName, count, cross, partsOf, weldCorners } from './mesh.js';
import { simplify } from './simplify.js';

const { floor, max, min, round, sqrt } = Math;

const HEAVY = 40; // how much an error counts where nothing may move
const FREE = 0.012; // units: flat faces are cleaned up as long as nothing moves more than this
const FINE = 0.04; // beyond the goal as long as less would move something by more than this
// Belts and chains: triangles for all links together, the least for one, and which pieces of a link stay (of the biggest one's size).
const LINKS = { all: 640, least: 12, free: 0.02, share: 0.7 };
const FLAT = { face: 0.995, part: 0.6, big: 0.06 }; // cosine between a face and its three normals; how much of a part must be so; twice the area of a new face
const FITS = { round: 0.6, flat: 0.99 }; // cosine between a new face and the normal of an old corner that may stand in for it

// A corner's tag: number of its mesh, kind of its paint in quarters (4.25 = bright steel), and above both its color in 5 bits each.
const KIND_BITS = 6;
const COLOR_AT = 2 ** 16;
const STEEL = 4; // its place in KINDS, bullies-v2/skin/fields.js
const tagOf = (mesh, kind) => (mesh << KIND_BITS) + kind * 4;
const kindIn = (tag) => (tag & (2 ** KIND_BITS - 1)) >> 2;
const five = (x) => round(min(x, 1) * 31);
const colorTag = (hue, i) => (five(hue[i]) * 1024 + five(hue[i + 1]) * 32 + five(hue[i + 2])) * COLOR_AT;

const MOST_BONES = 1024;
const face = new Float64Array(3); // the normal that cross() found last

//   cut      what was worked out before (see cutOf), then only the quick half is left to do
// Gives the plan for body.js, and `cut`: the slow half of the work, as far/lists/ keeps it.
export function workOut(src, { colors, casts, wet, limits, cut }) {
  const near = gather(src, colors);
  const places = weld(near);
  const parts = measure(near, places);
  const work = cut ? inOther(cut, places.of) : thinOut(src, near, places, parts, { wet, limits });
  const { shape, shade, links, out, error } = work;

  const taken = new Uint8Array(places.n);
  for (const tri of [shape, shade, ...links.map((link) => link.tri)]) for (const place of tri) taken[place] = 1;
  const picker = makePicker(src, near, places, parts, { taken, casts });
  picker.take(shape);
  for (const { tri, mesh } of links) for (const bone of src[mesh].bones) picker.take(tri, bone);
  const lit = picker.index.length;
  // The shadow has its own, still shorter list over the same corners. Things that cast none are not in it.
  picker.takeForShadow(shade);
  for (const { tri, mesh } of links) for (const bone of src[mesh].bones) picker.takeForShadow(tri, bone);
  const { old, mates, bone, bent, index } = picker;
  return { old, mates, bone, bent, index, lit, out, error, cut: () => inOther(work, places.first) };
}

/** Which triangles stay, in places. `shape`: to be seen, `shade`: for the shadow, `links`: of belts and chains, `out`: how many were too small. */
function thinOut(src, near, places, parts, { wet, limits }) {
  const weigh = weights(src, near, places, parts, wet);
  const { keep, links, used, out } = sift(src, near, places, parts, limits);
  const { body, shadow, most, wild } = limits;
  const [shape, shade] = simplify(places.W, keep, {
    goals: [max(body - used, body * 0.5), max(shadow - used, shadow * 0.5)],
    free: FREE,
    fine: FINE,
    most: most - used,
    wild: wild - used,
    tone: places.hue,
    weigh,
  });
  return { shape: shape.tri, shade: shade.tri, links, out, error: shape.error };
}

/** The same with other numbers for the corners. On disk they are old corners: places are counted anew each time, and a last digit decides how. */
function inOther({ shape, shade, links, out, error }, number) {
  const change = (tri) => Uint32Array.from(tri, (i) => number[i]);
  return {
    shape: change(shape),
    shade: change(shade),
    links: links.map(({ mesh, tri }) => ({ mesh, tri: change(tri) })),
    out,
    error,
  };
}

/** All corners in one row: place, normal, tag, whose they are, color; and all triangles. */
function gather(src, colors) {
  const corners = src.reduce((sum, s) => sum + s.g.attributes.position.count, 0);
  const P = new Float32Array(corners * 3);
  const N = new Float32Array(corners * 3);
  const tag = new Int32Array(corners);
  const who = new Uint16Array(corners);
  const I = new Int32Array(src.reduce((sum, s) => sum + count(s.g) * 3, 0));
  const hue = colors.some(Boolean) ? new Float32Array(corners * 3).fill(1) : null;
  let k = 0;
  src.forEach((s, mesh) => {
    const { position, kind } = s.g.attributes;
    const normal = s.g.attributes.normal ?? withNormals(s.g).attributes.normal;
    P.set(position.array.subarray(0, position.count * 3), s.from * 3);
    N.set(normal.array.subarray(0, position.count * 3), s.from * 3);
    for (let i = 0; i < position.count; i++) {
      tag[s.from + i] = tagOf(mesh, kind ? kind.array[i] : 0);
      who[s.from + i] = mesh;
      if (colors[mesh]) for (let a = 0; a < 3; a++) hue[(s.from + i) * 3 + a] = colors[mesh].getComponent(i, a);
    }
    const index = s.g.index?.array;
    const entries = count(s.g) * 3;
    for (let i = 0; i < entries; i++) I[k++] = s.from + (index ? index[i] : i);
  });
  return { P, N, tag, who, I, hue, corners };
}

export function withNormals(geometry) {
  const g = geometry.clone();
  g.computeVertexNormals();
  return g;
}

/** One number per place, part and color. `W`: x y z of each, `J`: the triangles in them, `part`: what hangs together. */
function weld({ P, tag, I, hue, corners }) {
  // Two colors in one place are a border, and a border is an edge. Whether something is small is asked without them.
  const colorless = hue && weldCorners(P, tag);
  if (hue) for (let i = 0; i < corners; i++) tag[i] += colorTag(hue, i * 3);
  const { of, first, n } = weldCorners(P, tag);
  const pick = (from) => {
    const list = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) list[i * 3 + a] = from[first[i] * 3 + a];
    return list;
  };
  const J = I.map((corner) => of[corner]);
  let part;
  if (hue) {
    const parts = partsOf(
      I.map((corner) => colorless.of[corner]),
      colorless.n,
    );
    part = { n: parts.n, of: Int32Array.from(first, (corner) => parts.of[colorless.of[corner]]) };
  } else part = partsOf(J, n);
  return { of, first, n, W: pick(P), hue: hue && pick(hue), J, part };
}

/** How big the parts are: their box `lo` `hi`, its three sides from long to short, twice their area, and which share of it is flat. */
function measure({ P, N, I }, { W, J, n, part }) {
  const lo = new Float32Array(part.n * 3).fill(1e9);
  const hi = new Float32Array(part.n * 3).fill(-1e9);
  for (let i = 0; i < n; i++)
    for (let a = 0; a < 3; a++) {
      const o = part.of[i] * 3 + a;
      lo[o] = min(lo[o], W[i * 3 + a]);
      hi[o] = max(hi[o], W[i * 3 + a]);
    }
  const side = (p, a) => hi[p * 3 + a] - lo[p * 3 + a];
  const size = Array.from({ length: part.n }, (_, p) => [side(p, 0), side(p, 1), side(p, 2)].sort((a, b) => b - a));

  // A cast block is flat faces and narrow bevels: its big new faces stay flat, no bevel may shine across them. Round things keep their round normals.
  const flat = new Float32Array(part.n);
  const area = new Float32Array(part.n);
  for (let i = 0; i < I.length; i += 3) {
    const l = cross(P, I[i], I[i + 1], I[i + 2], face);
    const p = part.of[J[i]];
    area[p] += l;
    const least = min(along(N, I[i]), along(N, I[i + 1]), along(N, I[i + 2]));
    if (least > FLAT.face * l) flat[p] += l;
  }
  for (let p = 0; p < part.n; p++) flat[p] /= area[p] || 1;
  return { lo, hi, side, size, area, flat };
}

/** How far the normal of corner i goes along `face`. */
const along = (N, i) => N[i * 3] * face[0] + N[i * 3 + 1] * face[1] + N[i * 3 + 2] * face[2];

/** An error weighs more on a small or narrow part: a peg is a shard sooner than a wall is. */
function weights(src, near, places, parts, wet) {
  const { n, part } = places;
  const weigh = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = part.of[i];
    weigh[i] = min(3, max(1, (6 * parts.size[p][0]) / (parts.area[p] + 1e-3)));
  }
  keepBands(places, parts, weigh);
  keepWalls(src, near, places, wet, weigh);
  return weigh;
}

// What a band is: round, thinner than wide, at least so wide; how far in its inside may lie; how far out a corner lies on its outside; how many there must be.
const BAND = { round: 0.95, thin: 0.6, wide: 0.6, inside: [0.76, 0.92], outside: 0.975, least: 16 };

/** A thin round band lies close on something round (a collar on a pipe). With few sides it would sink in there and show in shreds: its outside keeps them. */
function keepBands({ W, n, part }, { lo, hi, side }, weigh) {
  const axis = Int8Array.from({ length: part.n }, (_, p) => bandAxis([side(p, 0), side(p, 1), side(p, 2)]));
  const inner = new Float32Array(part.n).fill(1);
  const radius = new Float32Array(n); // 1 = on the outside
  for (let i = 0; i < n; i++) {
    const p = part.of[i];
    if (axis[p] < 0) continue;
    let square = 0;
    for (let a = 0; a < 3; a++) if (a !== axis[p]) square += (2 * W[i * 3 + a] - lo[p * 3 + a] - hi[p * 3 + a]) ** 2;
    radius[i] = sqrt(square) / side(p, (axis[p] + 1) % 3);
    inner[p] = min(inner[p], radius[i]);
  }
  const isBand = (p) => axis[p] >= 0 && inner[p] > BAND.inside[0] && inner[p] < BAND.inside[1];
  if (inner.filter((_, p) => isBand(p)).length < BAND.least) return; // a few of them cost more elsewhere than they give
  for (let i = 0; i < n; i++) if (radius[i] > BAND.outside && isBand(part.of[i])) weigh[i] = max(weigh[i], HEAVY);
}

/** The short side of a ring, or -1. */
function bandAxis(sides) {
  const a = sides.indexOf(min(...sides));
  const x = sides[(a + 1) % 3];
  const y = sides[(a + 2) % 3];
  const isRing = min(x, y) > BAND.round * max(x, y) && sides[a] < BAND.thin * x && x > BAND.wide;
  return isRing ? a : -1;
}

const CELL = 0.12; // units: this close to a liquid

/** A wall with a liquid close behind it: flat pieces of it would cut through the liquid. */
function keepWalls(src, { who }, { W, n, first }, wet, weigh) {
  const toWall = new T.Matrix4();
  const v = new T.Vector3();
  const box = new T.Box3();
  const cell = (x) => floor(x / CELL);
  for (const liquid of wet) {
    const drops = liquid.geometry.attributes.position;
    src.forEach(({ m, own }, mesh) => {
      if (own) return;
      toWall.copy(m.matrixWorld).invert().multiply(liquid.matrixWorld);
      const cells = new Set(); // the eight round each drop
      box.makeEmpty();
      for (let i = 0; i < drops.count; i++) {
        v.fromBufferAttribute(drops, i).applyMatrix4(toWall);
        box.expandByPoint(v);
        const [x, y, z] = [v.x, v.y, v.z].map((at) => floor(at / CELL - 0.5));
        for (let k = 0; k < 8; k++) cells.add(cellName(x + (k & 1), y + ((k >> 1) & 1), z + (k >> 2)));
      }
      box.expandByScalar(CELL);
      for (let i = 0; i < n; i++)
        if (
          who[first[i]] === mesh &&
          box.containsPoint(v.fromArray(W, i * 3)) &&
          cells.has(cellName(cell(v.x), cell(v.y), cell(v.z)))
        )
          weigh[i] = max(weigh[i], HEAVY);
    });
  }
}

/** What is too small to be seen goes. Links of belts and chains are looked at one by one, `used` = the triangles of all of them. */
function sift(src, { tag, who }, { W, J, first, part }, { size }, { small, thin }) {
  const keep = [];
  const linksOf = new Map(); // mesh -> triangles
  let out = 0;
  for (let i = 0; i < J.length; i += 3) {
    const corner = first[J[i]];
    const mesh = who[corner];
    const triangle = [J[i], J[i + 1], J[i + 2]];
    if (src[mesh].many) {
      if (!linksOf.has(mesh)) linksOf.set(mesh, []);
      linksOf.get(mesh).push(...triangle);
      continue;
    }
    const [long, middle] = size[part.of[J[i]]];
    const least = kindIn(tag[corner]) === STEEL ? 0.65 : 1; // teeth and other working edges stay longer than a seam or a screw
    if (long < small * least || middle < thin * least) out++;
    else keep.push(...triangle);
  }

  const links = [];
  let used = 0;
  const faceOfPart = (place) => size[part.of[place]][0] * size[part.of[place]][1];
  for (const [mesh, triangles] of linksOf) {
    // Each a plain block: the biggest piece of a link is enough.
    const { many } = src[mesh];
    const biggest = triangles.reduce((most, place) => max(most, faceOfPart(place)), 0);
    const block = triangles.filter((place) => faceOfPart(place) >= biggest * LINKS.share);
    const goal = min(block.length / 3, max(LINKS.least, floor(LINKS.all / many)));
    const [{ tri }] = simplify(W, block, { goals: [goal], free: LINKS.free });
    links.push({ mesh, tri });
    used += (tri.length / 3) * many;
  }
  return { keep, links, used, out };
}

/** Corners for the picture. Each takes normal, paint and corner shadow of that old corner in the same place which looks the way the new face does. */
function makePicker(src, { P, N, I, who, corners }, { W, J, of, first, n, part }, { flat }, { taken, casts }) {
  // The old corners of each place, on a chain.
  const next = new Int32Array(corners).fill(-1);
  const start = new Int32Array(n).fill(-1);
  for (let i = corners - 1; i >= 0; i--) {
    next[i] = start[of[i]];
    start[of[i]] = i;
  }
  const { wide, biggest } = facesOfCorners();
  const picked = { old: [], mates: [], bone: [], bent: [], index: [] };
  const given = new Map(); // old corner and bone -> new corner
  const key = (corner, bone) => corner * MOST_BONES + bone;

  return {
    ...picked,
    take: (tri, bone) => eachFace(tri, bone, takeFace),
    takeForShadow: (tri, bone) =>
      eachFace(tri, bone, (places, bone, mesh) => {
        if (!casts[mesh]) return;
        for (const place of places) picked.index.push(corner(known(place, bone) ?? closest(place).corner, bone));
      }),
  };

  /** How open a place is gets read a little inside of the biggest old face at the corner, not on its very edge. */
  function facesOfCorners() {
    const wide = new Float32Array(corners); // twice the area of all faces round it
    const widest = new Float32Array(corners);
    const biggest = new Int32Array(corners).fill(-1);
    for (let i = 0; i < I.length; i += 3) {
      if (!taken[J[i]] && !taken[J[i + 1]] && !taken[J[i + 2]]) continue;
      const area = cross(P, I[i], I[i + 1], I[i + 2], face) + 1e-9;
      for (let a = 0; a < 3; a++) {
        const corner = I[i + a];
        wide[corner] += area;
        if (area <= widest[corner]) continue;
        widest[corner] = area;
        biggest[corner] = i;
      }
    }
    return { wide, biggest };
  }

  /** `bone`: of the link; without it the one of the mesh the face came from. */
  function eachFace(tri, bone, take) {
    for (let t = 0; t < tri.length; t += 3) {
      const length = cross(W, tri[t], tri[t + 1], tri[t + 2], face);
      for (let a = 0; a < 3; a++) face[a] /= length || 1;
      const mesh = who[first[tri[t]]];
      take([tri[t], tri[t + 1], tri[t + 2]], bone ?? src[mesh].bones[0], mesh, length || 1);
    }
  }

  function takeFace(places, bone, mesh, length) {
    const isFlat = length > FLAT.big && flat[part.of[places[0]]] > FLAT.part;
    for (const place of places) {
      const { corner: old, fit } = closest(place);
      const bends = fit < FITS.round || (isFlat && fit < FITS.flat);
      picked.index.push(corner(old, bone, bends ? [...face] : null));
    }
  }

  /** The old corner in this place that looks along `face`, a wide one rather than a narrow one. */
  function closest(place) {
    let corner = -1;
    let fit = -9;
    for (let i = start[place]; i >= 0; i = next[i]) {
      const f = along(N, i) + min(wide[i], 1) * 0.02;
      if (f <= fit) continue;
      fit = f;
      corner = i;
    }
    return { corner, fit };
  }

  /** An old corner in this place that the lit list has already. */
  function known(place, bone) {
    for (let i = start[place]; i >= 0; i = next[i]) if (given.has(key(i, bone))) return i;
  }

  /** The new corner for an old one. `normal`: the old one's does not fit. */
  function corner(old, bone, normal = null) {
    const same = given.get(key(old, bone));
    if (same !== undefined && !normal) return same;
    const id = picked.old.push(old) - 1;
    picked.bone.push(bone);
    picked.bent.push(normal);
    picked.mates.push(...matesOf(old));
    if (!normal) given.set(key(old, bone), id);
    return id;
  }

  /** The two others of its biggest face. */
  function matesOf(old) {
    const f = biggest[old];
    if (f < 0) return [old, old];
    const others = [I[f], I[f + 1], I[f + 2]].filter((i) => i !== old);
    return [others[0] ?? old, others[1] ?? old];
  }
}
