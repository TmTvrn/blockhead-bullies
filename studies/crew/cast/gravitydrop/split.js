// What is one mesh while he lives, but several things when he bursts: a chain, seven balls, two disks with nothing between them, a steel band. kit/burst.js throws one piece per joint,
// so for the burst each of these is swapped for its pieces. Until then they hang nowhere and cost no draw. Call after weld(me), which gives him me.unweld and me.reweld.
//   split(me, chain, 9, (i) => i >> 2)              an InstancedMesh: instance i goes to piece 0..8
//   split(me, 'discs', 2, (v) => (v.x > 0 ? 1 : 0)) all painted parts on a joint: v = middle of a triangle, in the joint's space
//   split(me, mesh, 6, null, { ring: 16, rings: 109, cuts: () => [18, 36, ...] })   a long thing bent anew every frame, `ring` corners per ring: cut there, the cuts are closed
import * as T from 'three';
const nop = () => {};
function take(g, tris) {
  // these triangles only, with their corners
  const at = new Map(),
    list = [],
    I = tris.map((v) => {
      let k = at.get(v);
      if (k === undefined) {
        at.set(v, (k = list.length));
        list.push(v);
      }
      return k;
    }),
    out = new T.BufferGeometry();
  for (const [n, a] of Object.entries(g.attributes)) {
    const s = a.itemSize,
      A = new a.array.constructor(list.length * s);
    list.forEach((v, i) => {
      for (let c = 0; c < s; c++) A[i * s + c] = a.array[v * s + c];
    });
    out.setAttribute(n, new T.BufferAttribute(A, s, a.normalized));
  }
  out.setIndex(I);
  return out;
}
// One length of a bent thing, from ring a to ring b, with a lid on both ends.
function length(g, ring, rings, a, b) {
  const ix = g.index.array,
    tris = [],
    of = (v) => Math.min(rings - 1, Math.floor(v / ring)),
    last = b === rings - 1,
    body = ring * rings;
  for (let i = 0; i < ix.length; i += 3) {
    const v = ix[i],
      lid = v >= body,
      r = lid
        ? v < body + (g.attributes.position.count - body) / 2
          ? 0
          : rings - 1
        : Math.min(of(v), of(ix[i + 1]), of(ix[i + 2]));
    if (r >= a && (r < b || (last && r === b))) tris.push(v, ix[i + 1], ix[i + 2]);
  }
  if (!tris.length) return null;
  const P = g.attributes.position,
    p = (v) => new T.Vector3().fromBufferAttribute(P, v),
    mid = (r) => {
      const m = new T.Vector3();
      for (let k = 0; k < ring; k++) m.add(p(r * ring + k));
      return m.divideScalar(ring);
    };
  // The lid: the corners of the ring in order round its middle (the cut is convex).
  const lids = [];
  for (const [r, to] of [
    [a, a + 1],
    [b, b - 1],
  ]) {
    if (r === 0 || r === rings - 1) continue;
    const m = mid(r),
      out = m.clone().sub(mid(to)).normalize(),
      x = p(r * ring).sub(m);
    x.addScaledVector(out, -x.dot(out)).normalize();
    const y = out.clone().cross(x),
      w = [];
    for (let k = 0; k < ring; k++) {
      const q = p(r * ring + k).sub(m);
      w.push([Math.atan2(q.dot(y), q.dot(x)), r * ring + k]);
    }
    w.sort((c, d) => c[0] - d[0]);
    lids.push([w.map((c) => c[1]), out]);
  }
  const h = take(g, tris),
    base = h.attributes.position.count,
    more = lids.flatMap(([w]) => w),
    I = Array.from(h.index.array);
  for (const [n, q] of Object.entries(h.attributes)) {
    const s = q.itemSize,
      src = g.attributes[n].array,
      A = new q.array.constructor((base + more.length) * s);
    A.set(q.array);
    more.forEach((v, i) => {
      for (let c = 0; c < s; c++) A[(base + i) * s + c] = src[v * s + c];
    });
    h.setAttribute(n, new T.BufferAttribute(A, s, q.normalized));
  }
  let o = base;
  for (const [w, out] of lids) {
    for (let k = 0; k < w.length; k++) {
      out.toArray(h.attributes.normal.array, (o + k) * 3);
      if (k > 1) I.push(o, o + k - 1, o + k);
    }
    o += w.length;
  }
  h.setIndex(I);
  return h;
}
export function split(me, what, n, key, soft) {
  const from =
      typeof what === 'string'
        ? me.meshes.filter((m) => m.parent === me.joints[what] && !(me.own ?? []).includes(m))
        : [what],
    up = from[0].parent,
    shards = [],
    G = Array.from({ length: n }, (_, k) => {
      const g = new T.Group();
      g.name = `${from[0].name || up.name} ${k}`;
      g.matrixAutoUpdate = false;
      return g;
    }),
    c = new T.Color(),
    M = new T.Matrix4(),
    v = new T.Vector3(),
    q = new T.Vector3();
  const add = (m, k, s, fill = nop) => {
    s.name = m.name;
    s.visible = false;
    s.frustumCulled = m.frustumCulled;
    s.receiveShadow = m.receiveShadow;
    s.renderOrder = m.renderOrder;
    G[k].add(s);
    shards.push({ m, s, fill });
  };
  for (const m of from) {
    if (soft)
      for (let k = 0; k < n; k++)
        add(
          m,
          k,
          new T.Mesh(
            new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)),
            m.material,
          ),
          (s, cuts) => {
            const e = [0, ...cuts, soft.rings - 1];
            if (k > e.length - 2 || e[k + 1] <= e[k]) return false;
            const g = length(m.geometry, soft.ring, soft.rings, e[k], e[k + 1]);
            if (!g) return false;
            s.geometry.dispose();
            s.geometry = g;
            return true;
          },
        );
    else if (m.isInstancedMesh) {
      const all = Array.from({ length: m.count }, (_, i) => i);
      for (let k = 0; k < n; k++) {
        const l = all.filter((i) => key(i) === k);
        if (!l.length) continue;
        const s = new T.InstancedMesh(m.geometry, m.material, l.length);
        if (m.instanceColor)
          l.forEach((i, j) => {
            m.getColorAt(i, c);
            s.setColorAt(j, c);
          });
        add(m, k, s, () => {
          let seen = false;
          l.forEach((i, j) => {
            m.getMatrixAt(i, M);
            s.setMatrixAt(j, M);
            if (i < m.count && M.getMaxScaleOnAxis() > 1e-3) seen = true;
          });
          s.instanceMatrix.needsUpdate = true;
          return seen;
        });
      }
    } else {
      const ix = m.geometry.index.array,
        P = m.geometry.attributes.position,
        lists = Array.from({ length: n }, () => []);
      for (let i = 0; i < ix.length; i += 3) {
        v.set(0, 0, 0);
        for (let j = 0; j < 3; j++) v.add(q.fromBufferAttribute(P, ix[i + j]));
        lists[key(v.divideScalar(3))].push(ix[i], ix[i + 1], ix[i + 2]);
      }
      lists.forEach((l, k) => {
        if (l.length) add(m, k, new T.Mesh(take(m.geometry, l), m.material), () => true);
      });
    }
  }
  me.own = [...(me.own ?? []), ...shards.map((x) => x.s)];
  let was = null;
  const { unweld = nop, reweld = nop } = me;
  me.unweld = (j) => {
    unweld(j);
    if (j || was) return;
    was = from.map((m) => m.visible);
    me.root.updateWorldMatrix(true, true);
    const W = me.root.matrixWorld.clone().invert().multiply(up.matrixWorld),
      cuts = soft?.cuts();
    for (const g of G) {
      g.matrix.copy(W);
      me.root.add(g);
    }
    for (const x of shards) {
      x.s.castShadow = x.m.castShadow;
      x.s.visible = x.m.visible && x.fill(x.s, cuts);
    }
    let lit = true;
    for (let o = up; o && o !== me.root; o = o.parent) lit &&= o.visible;
    if (!lit) for (const x of shards) x.s.visible = false;
    for (const m of from) m.visible = false;
  };
  me.reweld = () => {
    if (was) {
      from.forEach((m, i) => {
        m.visible = was[i];
      });
      was = null;
      for (const x of shards) x.s.visible = false;
      for (const g of G) g.removeFromParent();
    }
    reweld();
  };
}
