// What saw, bomb and walker need to survive, laid over the originals of studies/bullies-v2 without touching them. Used by all three.
//   extend(me, makeOld, acts, { loose, after })   the original's acting; acts = { disarmed(t, p, state), surrender, helps }: each sets every joint it moves, from `p` alone. `loose` joints never glide in from what was before: they fly or lie. `after()` once more when the joints have glided.
// While one of these plays, the original stands still underneath (his idle), all joints go back to where the model has them, then the act sets its own.
// As soon as it is over the joints are the original's again, exactly: every old clip stays as it was.
import * as T from 'three';
import { ease } from '../../../game/src/core/math.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board } from '../../bullies-v2/kit/solid.js';
const { min, max, abs, cos, sin } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
// The corners of a joint that lie farthest out in 160 directions (as in cast/striker/feet.js), and how far down they go when it is turned.
function round(J) {
  const kept = {};
  return (n) =>
    (kept[n] ??= (() => {
      const pts = new Set(),
        c = V(),
        all = [];
      for (const o of J[n].children)
        if (o.isMesh) {
          o.updateMatrix();
          const A = o.geometry.attributes.position;
          for (let i = 0; i < A.count; i++) all.push(c.fromBufferAttribute(A, i).applyMatrix4(o.matrix).clone());
        }
      for (let k = 0; k < 160; k++) {
        const y = 1 - (2 * k + 1) / 160,
          r = Math.sqrt(1 - y * y),
          g = k * 2.39996;
        c.set(r * cos(g), y, r * sin(g));
        let best = null,
          most = -1e9;
        for (const p of all) {
          const d = p.dot(c);
          if (d > most) {
            most = d;
            best = p;
          }
        }
        if (best) pts.add(best);
      }
      return [...pts];
    })());
}
export const lowest = (pts, q, v = V()) => {
  let y = 9;
  for (const p of pts) y = min(y, v.copy(p).applyQuaternion(q).y);
  return pts.length ? y : 0;
};
// The outermost corners of a joint: round about, and a small hub in the middle of a big wheel is not forgotten.
export function hulls(J) {
  const some = round(J),
    kept = {};
  return (n) =>
    (kept[n] ??= (() => {
      const all = some(n),
        v = V(),
        best = [...'xyzxyz'].map((a, k) => ({ a, s: k < 3 ? 1 : -1, d: -1e9, p: V() }));
      for (const o of J[n].children)
        if (o.isMesh && o.geometry.attributes.position) {
          o.updateMatrix();
          const P = o.geometry.attributes.position;
          for (let i = 0; i < P.count; i++) {
            v.fromBufferAttribute(P, i).applyMatrix4(o.matrix);
            for (const b of best)
              if (v[b.a] * b.s > b.d) {
                b.d = v[b.a] * b.s;
                b.p.copy(v);
              }
          }
        }
      return [...all, ...best.filter((b) => b.d > -1e9).map((b) => b.p)];
    })());
}
// Fear: ten shakes a second in bouts [from, to, how much], breath held between them. 1 = his whole body once left and right; ask again with .04 s less for whatever comes after it.
export const shiver = (s, bouts) => {
  let a = 0;
  for (const [x, y, k = 1] of bouts) if (s > x && s < y) a = max(a, k * sin((Math.PI * (s - x)) / (y - x)) ** 0.6);
  return a * sin(2 * Math.PI * 10 * s);
};
export function extend(me, makeOld, acts, { fade = 0.16, loose = [], after } = {}) {
  // Not welded: kit/weld.js turns the light on him a little wherever he is squashed, and shifts a few edges. His old pictures must stay the same to the last pixel. burst.js finds what it asks for.
  me.unweld ??= () => {};
  me.reweld ??= () => {};
  const J = me.joints,
    names = Object.keys(J),
    rest = names.map((n) => ({ j: J[n], p: J[n].position.clone(), q: J[n].quaternion.clone(), s: J[n].scale.clone() }));
  const old = makeOld(me),
    home = () => {
      for (const { j, p, q, s } of rest) {
        j.position.copy(p);
        j.quaternion.copy(q);
        j.scale.copy(s);
      }
    };
  let S = null,
    on = '',
    from = null,
    start = 0,
    was = -9,
    key = '';
  const find = (s) => (s?.phase === 'act' && acts[s.extra?.act] ? s.extra.act : '');
  function mine(s, passed) {
    home();
    acts[on](s.time ?? 0, min(1, max(0, s.p ?? 0)), s, passed);
    const left = from ? 1 - ease(((s.time ?? 0) - start) / fade) : 0;
    if (!(left > 0)) return;
    const lie = loose.map((n) => matrixOf(me, J[n]));
    for (const [i, f] of from.entries()) {
      const j = rest[i].j;
      if (loose.includes(names[i])) continue;
      j.position.lerp(f.p, left);
      j.quaternion.slerp(f.q, left);
      j.scale.lerp(f.s, left);
    }
    loose.forEach((n, i) => {
      matrixOf(me, J[n].parent, M).invert().multiply(lie[i]).decompose(J[n].position, J[n].quaternion, s1);
    });
    after?.();
  }
  // Underneath he makes no faces: two moods in one picture would pull his brow to pieces.
  const still = (f) => {
    const F = me.face,
      was = F.express;
    F.express = () => {};
    try {
      f();
    } finally {
      F.express = was;
    }
  };
  // The original takes what it is handed as optional numbers: missing ones have its own defaults.
  function pose(s = {}) {
    const next = find(s),
      t = s.time ?? 0;
    if (next !== key) {
      from =
        next && abs(t - was) < 0.12 && t >= was
          ? rest.map(({ j }) => ({ p: j.position.clone(), q: j.quaternion.clone(), s: j.scale.clone() }))
          : null;
      start = t;
      if (key && !next) {
        home();
        acts.leave?.();
      }
      key = next;
    } else if (t < was) from = null;
    was = t;
    on = next;
    S = s;
    if (!on) return old.pose(s);
    still(() => old.pose({ ...s, phase: 'idle', p: 0, move: 0, mode: '', yaw: 0, extra: {} }));
    mine(s, 0);
  }
  function tick(dt, camera) {
    if (!on) return old.tick(dt, camera);
    still(() => old.tick(dt, camera));
    {
      mine(S, dt);
      acts.tick?.(dt, on, S);
    }
  }
  return { ...old, pose, tick };
}
// ---- matrices in his own space (rig units, soles on y = 0)
const M = new T.Matrix4(),
  M2 = new T.Matrix4(),
  s1 = V(),
  ONE = V(1, 1, 1);
export function matrixOf(me, joint, out = new T.Matrix4()) {
  out.identity();
  for (let o = joint; o && o !== me.root; o = o.parent) {
    o.updateMatrix();
    out.premultiply(o.matrix);
  }
  return out;
}
// Lets a joint stand at a place of his own space, wherever its parents are.
export function place(me, joint, at, turn) {
  matrixOf(me, joint.parent, M)
    .invert()
    .multiply(M2.compose(at, turn, ONE))
    .decompose(joint.position, joint.quaternion, s1);
}
export const euler = (x, y = 0, z = 0, o = 'YXZ') => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, o));
// One number through stations [when, value, how]: soft unless told `lin`, `in` or `out`.
const HOW = { lin: (u) => u, in: (u) => u * u, out: (u) => 1 - (1 - u) ** 2 };
export function way(t, list) {
  let [ta, a] = list[0];
  for (const [b, v, how] of list) {
    if (t <= b) return b > ta ? a + (v - a) * (HOW[how] ?? ease)((t - ta) / (b - ta)) : v;
    a = v;
    ta = b;
  }
  return a;
}
// The little ones: a body, a cap, two eyes, on a board that hangs on two flat straps. 38 triangles, one mesh for all. The straps' pin is the origin, the board hangs `long` below.
export function hanging(count, long) {
  const pos = [],
    nor = [],
    col = [],
    idx = [],
    C = new T.Color();
  const quad = (p, hex) => {
    const a = V(...p[0]),
      n = V(...p[1])
        .sub(a)
        .cross(V(...p[2]).sub(a))
        .normalize(),
      i = pos.length / 3;
    C.set(hex);
    for (const q of p) {
      pos.push(...q);
      nor.push(n.x, n.y, n.z);
      col.push(C.r, C.g, C.b);
    }
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  const box = ([x0, x1], [y0, y1], [z0, z1], hex, skip = '') => {
    const f = {
      f: [
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
      b: [
        [x1, y0, z0],
        [x0, y0, z0],
        [x0, y1, z0],
        [x1, y1, z0],
      ],
      r: [
        [x1, y0, z1],
        [x1, y0, z0],
        [x1, y1, z0],
        [x1, y1, z1],
      ],
      l: [
        [x0, y0, z0],
        [x0, y0, z1],
        [x0, y1, z1],
        [x0, y1, z0],
      ],
      t: [
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y1, z0],
        [x0, y1, z0],
      ],
      d: [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y0, z1],
        [x0, y0, z1],
      ],
    };
    for (const n in f) if (!skip.includes(n)) quad(f[n], hex);
  };
  const y = -long;
  box([-0.3, 0.3], [y, y + 0.6], [-0.24, 0.26], '#f2ae12', 'd');
  box([-0.34, 0.34], [y + 0.6, y + 0.74], [-0.28, 0.4], '#1b46b8', 'b');
  quad(
    [
      [-0.5, y, 0.34],
      [0.5, y, 0.34],
      [0.5, y, -0.3],
      [-0.5, y, -0.3],
    ],
    '#b9b4ae',
  );
  quad(
    [
      [-0.5, y - 0.1, 0.34],
      [0.5, y - 0.1, 0.34],
      [0.5, y, 0.34],
      [-0.5, y, 0.34],
    ],
    '#b9b4ae',
  );
  quad(
    [
      [-0.09, y + 0.13, 0.265],
      [0.09, y + 0.13, 0.265],
      [0.05, y + 0.2, 0.265],
      [-0.05, y + 0.2, 0.265],
    ],
    '#0b0a0c',
  );
  for (const s of [-1, 1]) {
    const x = s * 0.13;
    quad(
      [
        [x - 0.06, y + 0.29, 0.265],
        [x + 0.06, y + 0.29, 0.265],
        [x + 0.06, y + 0.5, 0.265],
        [x - 0.06, y + 0.5, 0.265],
      ],
      '#0b0a0c',
    );
    quad(
      [
        [x - 0.1, y - 0.36, 0.42],
        [x + 0.1, y - 0.36, 0.42],
        [x + 0.08, y + 0.02, 0.35],
        [x - 0.08, y + 0.02, 0.35],
      ],
      '#1b46b8',
    );
    quad(
      [
        [s * 0.44 - 0.045, y, -0.02],
        [s * 0.44 + 0.045, y, -0.02],
        [s * 0.06 + 0.045, 0, -0.02],
        [s * 0.06 - 0.045, 0, -0.02],
      ],
      '#c79a4c',
    );
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const m = new T.InstancedMesh(
    g,
    new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.45,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
      side: T.DoubleSide,
    }),
    count,
  );
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  m.visible = false;
  return m;
}
// The little ones on their own feet, fresh from the box: about 300 triangles each, one mesh for all. Soles at 0, 1.05 tall, looking along +z. `asleep`: their eyes are shut.
export function littles(count, asleep = false) {
  const b = new Board(),
    list = [],
    P = V(),
    Q1 = V(),
    R1 = V(),
    paint = (hex) => {
      const g = b.take('kids', 'red').geometry,
        k = new T.Color(hex),
        e = g.attributes.edge,
        C = new Float32Array(e.count * 3),
        at = (i, v) => v.fromBufferAttribute(g.attributes.position, g.index.getX(i)),
        keep = [];
      for (let i = 0; i < e.count; i++)
        for (let j = 0; j < 3; j++) C[i * 3 + j] = min(1, k.toArray()[j] * (1 + 0.35 * e.getX(i)) + 0.05 * e.getX(i));
      for (let i = 0; i < g.index.count; i += 3)
        if (
          at(i + 1, Q1)
            .sub(at(i, P))
            .cross(at(i + 2, R1).sub(P))
            .length() > 1e-7
        )
          keep.push(g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2));
      g.setIndex(keep);
      for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
      g.setAttribute('color', new T.BufferAttribute(C, 3));
      list.push(g);
    };
  const sq = (w, y, d) => [
    [-w, y, -d],
    [w, y, -d],
    [w, y, d],
    [-w, y, d],
  ];
  b.block([...sq(0.26, 0.12, 0.22), ...sq(0.33, 0.24, 0.27), ...sq(0.31, 0.72, 0.26), ...sq(0.24, 0.8, 0.2)], {
    bevel: 0.04,
  });
  paint('#f2ae12');
  b.block([...sq(0.33, 0.78, 0.28), ...sq(0.33, 0.86, 0.28), ...sq(0.2, 1.0, 0.17)], { bevel: 0.03 });
  b.box(0, 0.8, 0.34, 0.5, 0.06, 0.2, { bevel: 0 });
  for (const s of [-1, 1]) b.box(s * 0.16, 0.07, 0.05, 0.22, 0.14, 0.34, { bevel: 0 });
  paint('#1b46b8');
  for (const s of [-1, 1])
    b.box(s * 0.13, asleep ? 0.5 : 0.54, 0.272, asleep ? 0.14 : 0.08, asleep ? 0.03 : 0.16, 0.012, { bevel: 0 });
  b.box(0, 0.36, 0.274, asleep ? 0.06 : 0.12, 0.045, 0.012, { bevel: 0 });
  paint('#0b0a0c');
  const m = new T.InstancedMesh(
    mergeGeometries(list),
    new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.25 }),
    count,
  );
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  m.visible = false;
  return m;
}
