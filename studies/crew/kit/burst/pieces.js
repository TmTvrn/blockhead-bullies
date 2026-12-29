// Takes meshes off him, without a jump, and later puts every one back exactly as it was.
import * as T from 'three';
import { cornersOf, farthest } from '../../../shared/tumble.js';
const { max, hypot } = Math,
  THIN = 0.03, // metres: nothing is flatter than this when it tumbles
  V = (x, y, z) => new T.Vector3(x, y, z);
const glows = (o) => o.material?.blending === T.AdditiveBlending;
const drawn = (o) => o.isMesh || o.isPoints || o.isLine || o.isSprite;
const stays = (o) => !!o.userData.stays;
const tiny = (o) => o.matrixWorld.getMaxScaleOnAxis() < 0.01;
export const solid = (o) => o.geometry && o.visible && !glows(o) && o.material?.depthWrite !== false;

/** The outer corners of these meshes, in the space of `inv`. What only glows counts if there is nothing else. */
function pointsOf(list, inv) {
  const pts = [],
    here = new T.Matrix4(),
    each = new T.Matrix4(),
    show = list.some(solid) ? solid : (o) => o.geometry;
  for (const m of list)
    m.traverse((o) => {
      if (!show(o)) return;
      here.multiplyMatrices(inv, o.matrixWorld);
      const corners = cornersOf(o.geometry);
      if (!o.isInstancedMesh) for (const v of corners) pts.push(v.clone().applyMatrix4(here));
      else
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, each);
          each.premultiply(here);
          for (const v of corners) pts.push(v.clone().applyMatrix4(each));
        }
    });
  if (!pts.length) pts.push(V());
  return pts;
}

/** What shared/tumble.js wants to know of a piece: its corners from its middle, its size, and how easily it turns about each axis. */
function bodyOf(name, g, corners, half) {
  const c = new Float64Array(corners.length * 3);
  corners.forEach((v, i) => v.toArray(c, i * 3));
  return {
    name,
    g,
    p: g.position,
    q: g.quaternion,
    v: V(),
    w: V(),
    c,
    n: corners.length,
    reach: max(...corners.map((v) => v.length())),
    size: hypot(half.x, half.y, half.z),
    girth: (half.x + half.y + half.z) / 3,
    ix: 3 / (half.y ** 2 + half.z ** 2),
    iy: 3 / (half.x ** 2 + half.z ** 2),
    iz: 3 / (half.x ** 2 + half.y ** 2),
    stay: 0,
    calm: 0,
    age: 0,
    state: 'fly',
    touched: false,
    from: g.position.y,
    rest: 0,
    under: 0,
    quiet: 0,
  };
}

/**
 * `into` = where the pieces go, or nothing: the scene he stands in.
 * -> { pieces, begin(), free(): the meshes that can still fly, piece(joint, list), hideRest(), putBack(), size: how many meshes are off }
 */
export function makePieces(rig, into) {
  const all = [...rig.meshes, ...(rig.own ?? [])],
    pieces = [],
    taken = new Map(), // mesh -> where it was and how
    hidden = new Set(); // what was switched off
  let home = into;
  for (const m of all) m.traverse((o) => o.geometry?.attributes.position && cornersOf(o.geometry)); // now, not in the middle of the fight

  const hide = (o) => {
    hidden.add(o);
    o.visible = false;
  };
  const seen = (o) => {
    for (; o; o = o.parent) {
      if (!o.visible) return false;
      if (o === rig.root) return true;
    }
    return true;
  };
  // Still on him, can be seen, and may fly.
  const flies = (m) => m.visible && !stays(m) && !taken.has(m) && seen(m.parent) && !tiny(m.parent);

  /** Moves one mesh into the group `g`; `inv` = from the world into it. */
  function take(m, g, inv) {
    const up = m.parent;
    taken.set(m, {
      up,
      i: up.children.indexOf(m),
      auto: m.matrixAutoUpdate,
      matrix: m.matrix.clone(),
      visible: m.visible,
    });
    g.add(m);
    m.matrixAutoUpdate = false;
    m.matrix.multiplyMatrices(inv, m.matrixWorld);
    if (glows(m)) m.visible = false;
    m.traverse((o) => {
      if (o !== m && o.visible && (stays(o) || glows(o))) hide(o);
    });
  }
  function giveBack(m, { up, i, auto, matrix, visible }) {
    up.add(m);
    up.children.pop();
    up.children.splice(i, 0, m);
    m.matrixAutoUpdate = auto;
    m.matrix.copy(matrix);
    m.matrixWorldNeedsUpdate = true;
    m.visible = visible;
  }

  return {
    pieces,
    get size() {
      return taken.size;
    },
    begin() {
      if (!home) {
        home = rig.root;
        while (home.parent) home = home.parent;
      }
      if (home === rig.root) throw new Error('burst: he stands in no scene');
      rig.root.updateWorldMatrix(true, true);
    },
    free: () => all.filter(flies),
    /** Moves these meshes off him into one piece of their own. `joint` gives it its axes. */
    piece(joint, list) {
      const g = new T.Group(),
        q = new T.Quaternion(),
        p = V();
      g.name = joint.name + '-piece';
      joint.matrixWorld.decompose(p, q, V());
      const inv = new T.Matrix4().makeRotationFromQuaternion(q).setPosition(p).invert(),
        pts = pointsOf(list, inv),
        box = new T.Box3().setFromPoints(pts),
        mid = box.getCenter(V()),
        half = box.getSize(V()).multiplyScalar(0.5).clampScalar(THIN, 99),
        corners = farthest(pts.length, (i, v) => v.copy(pts[i]).sub(mid));
      inv.premultiply(new T.Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z));
      for (const m of list) take(m, g, inv);
      g.position.copy(mid).applyQuaternion(q).add(p);
      g.quaternion.copy(q);
      home.add(g);
      const b = bodyOf(joint.name, g, corners, half);
      pieces.push(b);
      return b;
    },
    /** What is left of him now has nothing to hang on. */
    hideRest() {
      rig.root.traverse((o) => {
        if (drawn(o) && o.visible) hide(o);
      });
    },
    putBack() {
      for (const o of hidden) o.visible = true;
      hidden.clear();
      for (const [m, was] of [...taken].reverse()) giveBack(m, was);
      taken.clear();
      for (const b of pieces) b.g.removeFromParent();
      pieces.length = 0;
    },
  };
}
