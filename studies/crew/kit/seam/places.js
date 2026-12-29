// Every joint of him as seam.js sees it: where it was, where it belongs, where it is put in between. All in his own space, without his place in the world.
import * as T from 'three';
import { Farthest, lowPoint } from '../hull.js';
const { abs, atan2, cos, hypot, min, sin } = Math,
  V = () => new T.Vector3(),
  Q = () => new T.Quaternion(),
  M = () => new T.Matrix4();
const FRESH = 2; // w of a turn that has not been taken yet: no real one is over 1
const WAYS = []; // the 26 neighbours of a cell
for (const x of [-1, 0, 1])
  for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) WAYS.push(V().set(x, y, z));

/** a, b: old and new place. p, q: the one in between. up: the entry it hangs on. deep: how far from the body. leaf: nothing hangs on it (a key, a fan). way: the turn from new to old. own: what his acting wrote, while `wrote`. */
const entryOf = (j) => ({
  j,
  up: null,
  deep: 0,
  was: { s: V(), on: false },
  a: { p: V(), q: Q() },
  b: { p: V(), q: Q() },
  way: Q(),
  leaf: false,
  own: { p: V(), r: new T.Euler(), s: V() },
  wrote: false,
  p: V(),
  q: Q(),
  full: M(),
  on: false,
  pts: null,
});

export function placesOf(me) {
  const { root } = me,
    joints = new Set(Object.values(me.joints)),
    byJoint = new Map();
  root.traverse((j) => {
    if (j !== root && joints.has(j)) byJoint.set(j, entryOf(j));
  });
  const list = [...byJoint.values()], // parents first
    here = M(),
    size = V(),
    nowhere = M();
  /** Where a joint is, from the entries that have been read or put so far. */
  const above = (o) => {
    if (o === root) return nowhere.identity();
    return byJoint.get(o)?.full ?? M().compose(o.position, o.quaternion, o.scale).premultiply(above(o.parent));
  };
  const follow = (e) =>
    e.full.multiplyMatrices(above(e.j.parent), here.compose(e.j.position, e.j.quaternion, e.j.scale));

  /** The outermost corners of a joint's own meshes, for the floor. */
  const cornersOf = (e) => {
    if (e.pts) return e.pts;
    const far = new Farthest(WAYS);
    for (const m of me.meshes ?? [])
      if (m.parent === e.j && m.geometry?.attributes.position && !m.isInstancedMesh) {
        m.updateMatrix();
        far.addMesh(m, m.matrix);
      }
    return (e.pts = far.corners());
  };
  return {
    byJoint,
    list,
    above,
    follow,
    /** He can be seen, and has not come off. */
    isThere(o) {
      for (; o; o = o.parent) {
        if (!o.visible || o.userData.off || abs(o.scale.x) < 0.02) return false;
        if (o === root) break;
      }
      return true;
    },
    /** Notes where all joints are now, as `to`: 'a' or 'b'. false: one of the numbers is bad, and one bad picture must not stay. */
    read(to) {
      let sound = true;
      for (const e of list) {
        const { p, q } = e[to];
        follow(e).decompose(p, q, size);
        sound &&= Number.isFinite(p.x + p.y + p.z + q.x + q.y + q.z + q.w);
      }
      return sound;
    },
    /** apply() often writes only one angle or one height of a joint. So before it comes, everything gets back what it had (the angles, not the quaternion: read back from that, they can be other angles for the same turn). */
    undo() {
      for (const e of list) {
        if (!e.wrote) continue;
        e.wrote = false;
        e.j.position.copy(e.own.p);
        e.j.rotation.copy(e.own.r);
        e.j.scale.copy(e.own.s);
      }
    },
    /** The lowest corner of these entries. `which`: 'a', 'b', or nothing = where they are put. Props, which hang on nobody, may lie where they like. */
    lowest(entries, which) {
      let y = 1e9;
      for (const e of entries) {
        if (!e.up && e !== entries[0]) continue;
        const { p, q } = which ? e[which] : e;
        y = min(y, lowPoint(cornersOf(e), q) + p.y);
      }
      return y;
    },
  };
}

const way = Q(),
  part = Q();
/** The next turnBack() of this joint chooses its side anew. */
export const forgetTurn = (e) => e.way.set(0, 0, 0, FRESH);
/**
 * The turn `now`, by `w` back towards `old`, into `out`. The way never changes sides from one picture to the next, so nothing flips over at half a turn.
 * For a leaf it is taken once and fades: a key goes on turning meanwhile.
 */
export function turnBack(e, now, old, w, out) {
  const fresh = e.way.w > 1;
  if (fresh || !e.leaf) {
    way.copy(now).invert().premultiply(old);
    if (fresh ? way.w < 0 : way.dot(e.way) < 0) way.set(-way.x, -way.y, -way.z, -way.w);
    e.way.copy(way);
  }
  const { x, y, z } = e.way,
    l = hypot(x, y, z);
  if (l < 1e-6) return out.copy(now);
  const a = atan2(l, e.way.w) * w,
    n = sin(a) / l;
  return out.copy(now).premultiply(part.set(x * n, y * n, z * n, cos(a)));
}
