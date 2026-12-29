// The one mesh of the far bully, made from the plan (plan.js, or read from far/lists/): only old corners, each with the paint of its place.
import * as T from 'three';
import { BRIGHT, BRIGHT_KIND, KINDS } from './paint.js';
import { withNormals } from './plan.js';

const INWARD = 0.8; // how far from a corner towards the middle of its face the corner shadow is read

/**
 * `looks`, `colors`, `sheets`: per mesh of `src` its paint, its attribute `color` and its places on the baked sheet, or null.
 * -> { g, lit, total, corners, ball: one sphere per bone or null }
 */
export function makeBody(src, bones, { old, mates, bone, bent, index, lit }, { looks, colors, sheets }) {
  const corners = old.length;
  const list = (n) => new Float32Array(corners * n);
  const position = list(3);
  const normal = list(3);
  const paintuv = list(2);
  const tint = list(4);
  const feel = list(4);
  const skinIndex = new Uint16Array(corners * 4);
  const skinWeight = list(4);
  const reach = Array.from({ length: bones }, () => new T.Box3());
  const meshOf = finder(src.map((s) => s.from));
  const v = new T.Vector3();
  for (let c = 0; c < corners; c++) {
    const mesh = meshOf(old[c]);
    const s = src[mesh];
    const i = old[c] - s.from;
    const sheet = sheets[mesh];
    if (!s.g.attributes.normal && !bent[c]) s.g = withNormals(s.g);
    const { attributes } = s.g;
    v.fromBufferAttribute(attributes.position, i).toArray(position, c * 3);
    reach[bone[c]].expandByPoint(v);
    if (bent[c]) normal.set(bent[c], c * 3);
    else v.fromBufferAttribute(attributes.normal, i).toArray(normal, c * 3);

    const kind = s.own ? undefined : attributes.kind?.array[i];
    if (kind === undefined) {
      const color = colors[mesh];
      for (let k = 0; k < 3; k++) tint[c * 4 + k] = looks[mesh].tone * (color ? color.getComponent(i, k) : 1);
    }
    const look = lookOf(kind) ?? looks[mesh];
    if (kind !== undefined) look.color.toArray(tint, c * 4);
    tint[c * 4 + 3] = look.coat;
    feel.set([look.rough, look.metal, sheet ? 1 : 0, mesh], c * 4);
    skinIndex[c * 4] = bone[c];
    skinWeight[c * 4] = 1;
    if (sheet) {
      const others = [mates[c * 2] - s.from, mates[c * 2 + 1] - s.from];
      for (let k = 0; k < 2; k++) {
        const here = sheet[i * 2 + k];
        const middle = (here + sheet[others[0] * 2 + k] + sheet[others[1] * 2 + k]) / 3;
        paintuv[c * 2 + k] = here + (middle - here) * INWARD;
      }
    }
  }
  const g = new T.BufferGeometry();
  const attributes = { position, normal, paintuv, tint, feel, skinIndex, skinWeight };
  for (const [name, array] of Object.entries(attributes))
    g.setAttribute(name, new T.BufferAttribute(array, array.length / corners));
  g.setIndex(new T.BufferAttribute(corners > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1));
  g.setDrawRange(0, lit);
  const ball = reach.map((box) => (box.isEmpty() ? null : box.getBoundingSphere(new T.Sphere())));
  return { g, lit, total: index.length, corners, ball };
}

const lookOf = (kind) => {
  if (kind === undefined) return undefined;
  return kind === BRIGHT_KIND ? BRIGHT : KINDS[kind | 0];
};

/** Which list a number falls into; `starts` rise. */
const finder = (starts) => (x) => {
  let low = 0;
  let high = starts.length;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (starts[middle] <= x) low = middle;
    else high = middle;
  }
  return low;
};
