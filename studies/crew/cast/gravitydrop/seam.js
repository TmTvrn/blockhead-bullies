// Hit in the opening of his attack he lies, sits or hangs, and the clip that follows was drawn for somebody who stands. This carries him from the pose he is in into what comes: no hard cut.
// From a standing start, tools still on him, nothing here does anything: the clips stay as they are.
//   const seam = makeSeam(me, 'body>thigh*>shin*>foot* body>head')   in makeActing, once everything is built. The words say what hangs on what when it is not the parent in model.js (most joints hang straight on `all` there);
//                                                   * stands for L and for R; the very first name is what carries him. What nobody names and what hangs on `all` goes its own way (props).
//                                                   A third text: joints that spin and carry something ('rotor').
//   downed = seam.next(s, wasK, wasT)               in pose(), when the clip changes, before the joints are moved. s = the state, wasK = his name for the last clip (begins with its phase). true: he comes from the opening.
//                                                   A fourth word, true: this clip has a beginning of its own from the floor, leave it alone.
//   seam.free(); apply(); seam.mend(t)              around EVERY apply() of pose() and tick(). Every joint goes from where it was to where it belongs; a shin stays on its thigh, a thigh on its hip, and nothing goes under the floor
//   seam.k(t), seam.lag(t)                          for those with skins of their own (chains, ribbons, tails) that hang on his numbers, not on joints: how much of the OLD numbers still counts; lag for boots and hands, a moment later
// While he only takes the blow (`ouch`) he stays nearly as he lies, and gets up in the clip after it. The weight goes first, limbs follow.
import * as T from 'three';
const { min, max, abs } = Math,
  ease = (x) => {
    x = max(0, min(1, x));
    return x * x * (3 - 2 * x);
  },
  LONG = 0.48,
  LATE = 0.08,
  STAY = 0.93,
  NEAR = 0.12,
  V = () => new T.Vector3(),
  Q = () => new T.Quaternion(),
  M = () => new T.Matrix4();
const WAYS = [];
for (let x = -1; x < 2; x++)
  for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) WAYS.push([x, y, z]);
export function makeSeam(me, tree = '', spin = '') {
  const root = me.root,
    tools = (me.mounts ?? [])
      .flatMap((m) => m.tool ?? m.node)
      .map((n) => me.joints[n])
      .filter(Boolean),
    byJoint = new Map(),
    list = [];
  // a, b: old and new place in his own space. up: the joint it hangs on. deep: how far from the body. leaf: nothing hangs on it (a key, a fan).
  root.traverse((j) => {
    if (j !== root && Object.values(me.joints).includes(j)) {
      const e = {
        j,
        up: null,
        deep: 0,
        was: { p: V(), q: Q(), s: V(), on: false },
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
      };
      list.push(e);
      byJoint.set(j, e);
    }
  }); // parents first
  const seen = (o) => {
    for (; o; o = o.parent) {
      if (!o.visible || o.userData.off || abs(o.scale.x) < 0.02) return false;
      if (o === root) break;
    }
    return true;
  };
  let start = -99,
    wince = false,
    live = false,
    taken = false,
    down = false,
    lowWas = 0,
    order = [];
  const k = (t) => (!live ? 0 : wince ? 1 - (1 - STAY) * ease((t - start) / 0.3) : 1 - ease((t - start) / LONG)),
    lag = (t) => (!live ? 0 : wince ? k(t) : 1 - ease((t - start - LATE) / (LONG - LATE))),
    first = (t) => (wince ? k(t) : 1 - ease((t - start) / (LONG - LATE)));
  const s0 = V(),
    m0 = M(),
    q0 = Q(),
    q1 = Q(),
    qd = Q(),
    q3 = Q(),
    v0 = V(),
    v1 = V();
  // `way` = the turn from new to old. It never changes sides from one picture to the next, so nothing flips over at half a turn. For a leaf it is taken once and fades: a key goes on turning meanwhile.
  const back = (e, now, old, w, out) => {
    const fresh = e.way.w > 1;
    if (fresh || !e.leaf) {
      q3.copy(now).invert().premultiply(old);
      if (fresh ? q3.w < 0 : q3.dot(e.way) < 0) q3.set(-q3.x, -q3.y, -q3.z, -q3.w);
      e.way.copy(q3);
    }
    const { x, y, z } = e.way,
      l = Math.hypot(x, y, z);
    if (l < 1e-6) return out.copy(now);
    const a = Math.atan2(l, e.way.w) * w,
      n = Math.sin(a) / l;
    return out.copy(now).premultiply(qd.set(x * n, y * n, z * n, Math.cos(a)));
  };
  // apply() often writes only one angle or one height of a joint. So before it comes, everything gets back what it had (the angles, not the quaternion: read back from that, they can be other angles for the same turn).
  const undo = () => {
    for (const e of list)
      if (e.wrote) {
        e.wrote = false;
        e.j.position.copy(e.own.p);
        e.j.rotation.copy(e.own.r);
        e.j.scale.copy(e.own.s);
      }
  };
  // Where everything is in his own space, without his place in the world.
  const above = (o) =>
    o === root
      ? m0.identity()
      : byJoint.has(o)
        ? byJoint.get(o).full
        : new T.Matrix4().compose(o.position, o.quaternion, o.scale).premultiply(above(o.parent));
  const read = (to) => {
    for (const e of list) {
      const u = above(e.j.parent);
      e.full.multiplyMatrices(u, e.full.clone().compose(e.j.position, e.j.quaternion, e.j.scale));
      e.full.decompose(e[to].p, e[to].q, s0);
    }
  };
  const sound = (w) =>
    list.every((e) => Number.isFinite(e[w].p.x + e[w].p.y + e[w].p.z + e[w].q.x + e[w].q.y + e[w].q.z + e[w].q.w)); // one picture with a bad number must not stay
  // The outermost corners of a joint's own meshes, for the floor.
  const corners = (e) => {
    if (e.pts) return e.pts;
    const best = WAYS.map(() => [-1e9, null]);
    for (const m of me.meshes ?? [])
      if (m.parent === e.j && m.geometry?.attributes.position && !m.isInstancedMesh) {
        m.updateMatrix();
        const A = m.geometry.attributes.position;
        for (let i = 0; i < A.count; i++) {
          v0.fromBufferAttribute(A, i).applyMatrix4(m.matrix);
          WAYS.forEach((w, n) => {
            const d = w[0] * v0.x + w[1] * v0.y + w[2] * v0.z;
            if (d > best[n][0]) best[n] = [d, v0.clone()];
          });
        }
      }
    return (e.pts = [...new Set(best.map((b) => b[1]).filter(Boolean))]);
  };
  const lowOf = (w) => {
    let y = 1e9;
    for (const e of order)
      if (e.up || e === order[0])
        /* props may lie where they like */ for (const c of corners(e))
          y = min(y, v0.copy(c).applyQuaternion(w ? e[w].q : e.q).y + (w ? e[w].p : e.p).y);
    return y;
  };
  // What hangs on what. A part that is lost or hidden is skipped: what hung on it hangs on the next one.
  const over = new Map(),
    named = tree
      .split(/\s+/)
      .filter(Boolean)
      .flatMap((c) => (c.includes('*') ? [c.replaceAll('*', 'L'), c.replaceAll('*', 'R')] : [c]))
      .map((c) => c.split('>')),
    first0 = me.joints[named[0]?.[0]] ?? null;
  for (const c of named)
    c.forEach((n, i) => {
      if (!me.joints[n]) throw new Error(`seam: no joint "${n}"`);
      if (i) over.set(me.joints[n], me.joints[c[i - 1]]);
    });
  over.set(first0, null);
  const spins = new Set(spin.split(/\s+/).map((n) => me.joints[n]));
  const upOf = (j) => {
    const u = over.has(j) ? over.get(j) : j.parent;
    return byJoint.has(u) && u !== me.joints.all ? byJoint.get(u) : null;
  };
  function hang() {
    order = [];
    const put = (e) => {
      if (order.includes(e)) return;
      let u = upOf(e.j);
      while (u && !u.on) u = upOf(u.j);
      if (u) put(u);
      e.up = u;
      e.deep = u ? u.deep + 1 : 0;
      e.leaf = spins.has(e.j) || !!u;
      if (u && !spins.has(u.j)) u.leaf = false;
      order.push(e);
    };
    if (first0 && byJoint.get(first0).on) put(byJoint.get(first0));
    for (const e of list) if (e.on) put(e);
  }
  return {
    k,
    lag,
    free: undo,
    next(s, wasK, wasT, own = false) {
      const t = s.time ?? 0,
        phase = s.phase,
        act = s.extra?.act,
        cont = t >= wasT && t - wasT < NEAR,
        hurt = phase === 'ouch' || phase === 'gasp' || (phase === 'act' && (act === 'disarmed' || act === 'surrender')),
        cut =
          phase === 'idle' &&
          /^act.*disarmed/.test(wasK) &&
          tools.some((j) => j.userData.off) /* in a fight that clip is stopped half way */,
        going = live && (wince || t - start < LONG);
      down = cont && ((hurt && /^(strike|recover|stun)/.test(wasK)) || (down && wasK.startsWith('ouch')));
      live = cont && (down || cut || going || (hurt && tools.some((j) => j.userData.off)));
      if (own) live = false;
      if (!live) {
        undo();
        return down;
      }
      start = t;
      wince = down && phase === 'ouch';
      taken = false;
      read('a');
      for (const e of list) {
        e.was.on = seen(e.j);
        e.was.s.copy(e.j.scale);
      }
      undo();
      if (!sound('a')) live = false;
      return down;
    },
    mend(t) {
      if (!live) return;
      if (t < start - 1e-3 || (!wince && t - start >= LONG)) {
        live = false;
        return;
      }
      read('b');
      if (!Number.isFinite(t) || !sound('b')) {
        live = false;
        return;
      }
      if (!taken || t <= start) {
        taken = true;
        /* again after the first tick: his springs have only just heard of the new clip */ for (const e of list) {
          e.on = e.was.on && seen(e.j);
          e.way.set(0, 0, 0, 2);
        }
        hang();
        lowWas = min(0, lowOf('a'));
      }
      const now = [first(t), (first(t) + lag(t)) / 2, lag(t)];
      for (const e of order) {
        const w = now[min(2, e.deep)],
          u = e.up;
        if (!u) {
          e.p.lerpVectors(e.b.p, e.a.p, w);
          back(e, e.b.q, e.a.q, w, e.q);
          continue;
        }
        q0.copy(u.a.q).invert();
        q1.copy(u.b.q).invert();
        v0.subVectors(e.a.p, u.a.p).applyQuaternion(q0);
        v1.subVectors(e.b.p, u.b.p).applyQuaternion(q1);
        e.p.copy(v1.lerp(v0, w)).applyQuaternion(u.q).add(u.p);
        q0.multiply(e.a.q);
        q1.multiply(e.b.q);
        back(e, q1, q0, w, e.q).premultiply(u.q);
      }
      const under = min(0, now[1] * lowWas + (1 - now[1]) * min(0, lowOf('b'))) - lowOf(''),
        up = under > 0 ? under : 0;
      for (const e of list) {
        const u = above(e.j.parent);
        if (e.on && !e.j.userData.off) {
          e.own.p.copy(e.j.position);
          e.own.r.copy(e.j.rotation);
          e.own.s.copy(e.j.scale);
          u.decompose(v0, q0, s0);
          e.p.y += up;
          e.j.position.copy(e.p).applyMatrix4(e.full.copy(u).invert());
          e.j.quaternion.copy(q0.invert().multiply(e.q));
          e.j.scale.lerp(e.was.s, now[1]);
          e.wrote = true;
        }
        const own = new T.Matrix4().compose(e.j.position, e.j.quaternion, e.j.scale);
        e.full.multiplyMatrices(above(e.j.parent), own);
      }
    },
  };
}
