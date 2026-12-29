// Soft things (springs, slime, glass) keep their mesh, material and corners. While he is far each one draws a shorter list of triangles, made when it first has a shape.
//   const soft = makeSoft(known.soft, live, shown)      known.soft = the lists worked out so far, one map per kind of bully
//   soft.add(mesh, id)     soft.set(yes)   all of them short, or as they were     soft.update()   each picture while he is far
import * as T from 'three';
import { count, cross, weldCorners, whole } from './mesh.js';
import { simplify } from './simplify.js';

const { floor, imul, max, min, round } = Math;

const LEAST = 60; // triangles: under this nothing is to be won
const LIGHT = 1000; // strokes of light: thin, often shut at first, never in the shadow
const LIQUID = 700; // a thing with a level keeps at least so many
const MOST = 900; // the most a big one keeps
const NEW_LISTS = 3; // at most, for something that opens up
const OPENS = { times: 1.6, more: 0.08 }; // it is that much wider now than when its list was made

const box = new T.Box3();
const v = new T.Vector3();

/** No shape yet. */
export function isFlat(mesh) {
  box.setFromBufferAttribute(mesh.geometry.attributes.position);
  return !(box.getSize(v).length() > 1e-3);
}

export function makeSoft(lists, live, shown) {
  const things = [];
  let on = false;

  /** The geometry with the short list, or null: nothing to win, or no shape yet. */
  function shorten(s) {
    const { geometry, material } = s.m;
    if (s.low && s.g === geometry) return s.low;
    const triangles = count(geometry);
    const many = s.m.isInstancedMesh ? s.m.instanceMatrix.count : 1;
    if (many < 3 && (triangles < LEAST || (triangles <= LIGHT && material.isMeshBasicMaterial))) {
      s.poor = true;
      return null;
    }
    if (!shown(s.m) || isFlat(s.m)) return null;
    const { position } = geometry.attributes;
    const key = [s.id, triangles, position.count, sumOfIndex(geometry), s.turn].join('|');
    if (!lists.has(key)) lists.set(key, shortList(s.m, triangles, many, live));
    const { index, from } = lists.get(key);
    const low = new T.BufferGeometry();
    for (const name in geometry.attributes) low.setAttribute(name, geometry.attributes[name]);
    low.setIndex(index);
    low.boundingSphere = geometry.boundingSphere;
    letGo(s);
    return Object.assign(s, { low, g: geometry, from, drawn: 0, wide: extent(position), version: position.version })
      .low;
  }

  function putOn(s) {
    const low = shorten(s);
    if (!low) return;
    s.was = s.m.geometry;
    s.lit = s.was.attributes.normal?.version;
    s.m.geometry = low;
    drawSameShare(s);
  }

  function takeOff(s) {
    if (!s.was) return;
    if (s.m.geometry === s.low) {
      s.m.geometry = s.was;
      mendNormals(s);
    }
    s.was = null;
  }

  /** Something that was flat or shut when its list was made (a drum skin, rings on the floor) and opens up now gets a new list. */
  function renew(s) {
    const { position } = s.g.attributes;
    if (s.turn >= NEW_LISTS || position.version === s.version || s.m.isInstancedMesh) return;
    s.version = position.version;
    if (!extent(position).some((size, a) => size > s.wide[a] * OPENS.times + OPENS.more)) return;
    takeOff(s);
    s.turn++;
    letGo(s);
    putOn(s);
  }

  return {
    things,
    shorten,
    add(m, id) {
      const s = { m, id, g: null, low: null, turn: 0 };
      things.push(s);
      if (on) putOn(s);
    },
    set(yes) {
      on = yes;
      things.forEach(yes ? putOn : takeOff);
    },
    update() {
      for (const s of things) {
        if (!s.was && !s.poor) putOn(s);
        if (!s.was) continue;
        drawSameShare(s);
        renew(s);
      }
    },
    dispose: () => things.forEach(letGo),
  };
}

/** Another number as soon as his triangles take other corners: then a list from disk does not fit. */
function sumOfIndex({ index }) {
  let sum = 0;
  if (index) for (const corner of index.array) sum = (imul(sum, 31) + corner) | 0;
  return sum;
}

/** The corners belong to the near one: they must not go with the short list. */
function letGo(s) {
  if (!s.low) return;
  for (const name in s.low.attributes) s.low.deleteAttribute(name);
  s.low.setIndex(null);
  s.low.dispose();
  s.low = null;
}

/** Acting that calls computeVertexNormals() did so on the short list: corners that are not in it have none now, and would be black until his next pose (after a burst there is none). */
function mendNormals({ was, lit }) {
  const { normal } = was.attributes;
  if (!normal || normal.version === lit) return;
  for (let i = 0; i < normal.count; i++) {
    if (normal.getX(i) || normal.getY(i) || normal.getZ(i)) continue;
    was.computeVertexNormals();
    return;
  }
}

/** His acting draws only a part of it (cracks that grow, a wire that winds off): the same share here. The triangles are still in their order. */
function drawSameShare(s) {
  const { start, count } = s.was.drawRange;
  if (count === s.drawn && start === s.start) return;
  s.drawn = count;
  s.start = start;
  if (whole(s.was)) {
    s.low.setDrawRange(0, Infinity);
    return;
  }
  const first = numberBelow(s.from, start / 3);
  s.low.setDrawRange(first * 3, (numberBelow(s.from, (start + count) / 3) - first) * 3);
}

/** How many numbers of a rising list are smaller than x. */
function numberBelow(list, x) {
  let low = 0;
  let high = list.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (list[middle] < x) low = middle + 1;
    else high = middle;
  }
  return low;
}

function extent(position) {
  box.makeEmpty();
  const step = max(1, floor(position.count / 300));
  for (let i = 0; i < position.count; i += step) box.expandByPoint(v.fromBufferAttribute(position, i));
  return box.getSize(v).toArray();
}

/** -> { index, from }: triangles into the old corners, and which old triangle each one was. */
function shortList(mesh, triangles, many, live) {
  const { geometry, material } = mesh;
  const { position, normal, color } = geometry.attributes;
  const old = geometry.index?.array;
  const hue = material.vertexColors && color;
  const P = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) v.fromBufferAttribute(position, i).toArray(P, i * 3);
  const places = weldCorners(P, (old || hue) && !mesh.isInstancedMesh ? tagsOf(geometry, !old) : null);
  const perPlace = (attribute) => {
    if (!attribute) return null;
    const list = new Float32Array(places.n * 3);
    for (let i = 0; i < places.n; i++)
      for (let a = 0; a < 3; a++) list[i * 3 + a] = attribute.getComponent(places.first[i], a);
    return list;
  };
  const [{ tri, from }] = simplify(
    perPlace(position),
    Array.from({ length: triangles * 3 }, (_, i) => places.of[old ? old[i] : i]),
    {
      shade: mesh.isInstancedMesh ? null : perPlace(normal),
      tone: perPlace(hue),
      goals: [goalFor(material, triangles, many, live)],
    },
  );
  const corners = cornersFor(P, normal, places, tri);
  const index = position.count > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
  return { index: new T.BufferAttribute(index, 1), from };
}

function goalFor(material, triangles, many, live) {
  if (many > 1) {
    const all = floor((live * 2) / many);
    if (many > 60) return max(8, all);
    return max(many > 30 ? 12 : 40, all);
  }
  if (material.userData?.mid) return max(live, LIQUID);
  return max(live, min(MOST, floor(triangles / 5)));
}

/** A mesh whose corners are shared on purpose: two in one place differ in color, sheet or light, and stay two. */
function tagsOf(geometry, onlyColor) {
  const n = geometry.attributes.position.count;
  const tag = new Int32Array(n);
  for (const name in geometry.attributes) {
    const list = geometry.attributes[name];
    if (onlyColor ? name !== 'color' : name === 'position' || list.count !== n) continue;
    for (let i = 0; i < n; i++)
      for (let k = 0; k < list.itemSize; k++) tag[i] = imul(tag[i], 31) + round(list.getComponent(i, k) * 50);
  }
  return tag;
}

/** Of the corners that share a place, the one whose normal fits the new face: the other side of a ribbon may have another color. */
function cornersFor(P, normal, { of, first, n }, tri) {
  if (!normal || !hasLight(normal)) return Array.from(tri, (place) => first[place]);
  const next = new Int32Array(of.length).fill(-1);
  const start = new Int32Array(n).fill(-1);
  for (let i = of.length - 1; i >= 0; i--) {
    next[i] = start[of[i]];
    start[of[i]] = i;
  }
  const face = new Float64Array(3);
  const closest = (place) => {
    let corner = first[place];
    let most = -Infinity;
    for (let i = start[place]; i >= 0; i = next[i]) {
      const fit = normal.getX(i) * face[0] + normal.getY(i) * face[1] + normal.getZ(i) * face[2];
      if (fit <= most) continue;
      most = fit;
      corner = i;
    }
    return corner;
  };
  const corners = [];
  for (let t = 0; t < tri.length; t += 3) {
    cross(P, first[tri[t]], first[tri[t + 1]], first[tri[t + 2]], face);
    for (let j = 0; j < 3; j++) corners.push(closest(tri[t + j]));
  }
  return corners;
}

/** Its normals have been worked out: one of the first nine is not zero. */
function hasLight(normal) {
  for (let i = 0; i < min(9, normal.count); i++) if (normal.getX(i) || normal.getY(i) || normal.getZ(i)) return true;
  return false;
}
