// Tools of parts 5, 6 and the way home (used by things/p56.js, decor/p5 p6 slide.js, chute.js). K = ctx.shape.
//   melted(K, kind, path, length, { closed, size, per })   a clean rolled lip along an edge; path(u) => [x, y, z, ox, oz], (ox, oz) = over the edge. (seed and sag of old calls do nothing)
//   goo(K, path, length, { at: [u, ...] | n, seed, size, long }) => part   a few fat green tongues over the same edge
//   lathe(K, kind, [[r, y, edge], ...], sides, m)   tube(K, kind, points, r, sides)   box(K, kind, x, y, z, w, h, d, o)
//   bolts(K, [matrix, ...], r) => parts             drips(K, [[x, y, z, length, r], ...]) => part
//   many(ctx, partId, parts, count) => { set(i, x, y, z, sx, sy, sz, ry), show(n), done() }     equal things in one draw
//   spray(ctx) => burst(x, y, z, n, { vx, vy, vz, spread, size, life })   blobs of slime in the air; one pool for all
//   brass(ctx)                                     the cast brass of the toy world, made once
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials } from '../../../materials/index.js';
const { sin, cos, PI, max, min, abs, hypot, floor, exp } = Math;
export const rnd = (n) => {
    const v = sin(n * 127.1 + 11.7) * 43758.5453;
    return v - floor(v);
  },
  smooth = (u) => ((u = max(0, min(1, u))), u * u * (3 - 2 * u));
export const brass = (ctx) => (ctx.mats.brass ??= materials(['brass']).brass);
// Normals and faces the other way round if point `i` does not look towards `d`.
export const face = (p, i, d) => {
  const N = p.geometry.attributes.normal;
  if (N.getX(i) * d[0] + N.getY(i) * d[1] + N.getZ(i) * d[2] < 0) {
    const I = p.geometry.index.array;
    for (let j = 0; j < I.length; j += 3) [I[j], I[j + 1]] = [I[j + 1], I[j]];
    for (let j = 0; j < N.array.length; j++) N.array[j] *= -1;
  }
  return p;
};
// The rolled lip: one even, soft bead that the edge of a cast plastic part has. Nothing hangs from it, so it stays clean against any wall. Few corners: 7 along the section.
export function melted(K, kind, path, length, { closed = false, size = 1, per = 1.6 } = {}) {
  const nu = max(closed ? 40 : 6, Math.ceil(length * min(per, 2.4))),
    f = size,
    S = [
      [-0.24, -0.004],
      [-0.16, 0.03],
      [0, 0.046],
      [0.085, 0.022],
      [0.122, -0.05],
      [0.112, -0.135],
      [0.04, -0.175],
      [-0.06, -0.12],
    ],
    cache = new Map();
  const m = K.skin(
    kind,
    'lip',
    (u, v) => {
      let g = cache.get(u);
      if (!g) cache.set(u, (g = path(u)));
      const q = v * (S.length - 1),
        i = min(S.length - 2, floor(q)),
        k = q - i,
        a = (S[i][0] + (S[i + 1][0] - S[i][0]) * k) * f,
        b = (S[i][1] + (S[i + 1][1] - S[i][1]) * k) * f;
      return [g[0] + g[3] * a, g[1] + b, g[2] + g[4] * a];
    },
    nu,
    7,
    closed,
  );
  return face(m, 2 * (nu + 1) + (nu >> 1), [0, 1, 0]);
}
// Fat tongues of green goo over an edge, few and unlike each other: a small puddle on the rim, round shoulders, a heavy drop at the end. at: where on the path (0..1), else n of them spread out.
export function goo(K, path, length, { n = max(1, floor(length / 5)), at, seed = 1, size = 1, long = 1 } = {}) {
  const list = at ?? Array.from({ length: n }, (_, i) => (i + 0.2 + 0.6 * rnd(seed + i * 7)) / n),
    all = list.map((c, i) => {
      const w = (0.17 + 0.13 * rnd(seed + i * 3)) * size,
        l = w * (1.6 + 2 * rnd(seed + i * 5 + 1)) * long,
        [x, y, z, ox, oz] = path(c),
        h = hypot(ox, oz) || 1,
        dx = ox / h,
        dz = oz / h,
        R = 0.13 * size;
      // Along it: in from the edge, over the bead, down. [out, up, half width, half thickness]
      const C = [
        [-2.1 * w, 0.02, 0, 0],
        [-1.8 * w, 0.03, 0.8 * w, 0.03 * size],
        [-0.8 * w, 0.05 * size, 1.45 * w, 0.055 * size],
        [R * 0.4, 0.045 * size, 1.5 * w, 0.06 * size],
        [R, -0.05 * size, 1.3 * w, 0.065 * size],
        [R * 1.05, -0.2 * size, 0.92 * w, 0.075 * size],
        [R, -0.2 * size - l * 0.5, 0.66 * w, 0.42 * w],
        [R, -0.2 * size - l * 0.8, 0.82 * w, 0.72 * w],
        [R, -0.2 * size - l - 0.3 * w, 0.86 * w, 0.8 * w],
        [R, -0.2 * size - l - 0.8 * w, 0.55 * w, 0.52 * w],
        [R, -0.2 * size - l - w, 0, 0],
      ];
      const N = C.map((_, j) => {
          const p = C[max(0, j - 1)],
            r = C[min(C.length - 1, j + 1)],
            q = hypot(r[0] - p[0], r[1] - p[1]) || 1;
          return [(p[1] - r[1]) / q, (r[0] - p[0]) / q];
        }),
        last = C.length - 1;
      const m = K.skin(
        'slime',
        'tongue',
        (u, v) => {
          const q = v * last,
            j = min(last - 1, floor(q)),
            k = q - j,
            g = (T_, e) => T_[j][e] + (T_[j + 1][e] - T_[j][e]) * k,
            t = u * 2 * PI,
            side = cos(t) * g(C, 2),
            th = sin(t) * g(C, 3),
            o = g(C, 0) + g(N, 0) * th,
            up = g(C, 1) + g(N, 1) * th;
          return [x + dx * o - dz * side, y + up, z + dz * o + dx * side];
        },
        12,
        last,
        true,
      );
      return clean(face(m, 3 * 13 + 3, [0, 1, 0]).geometry);
    });
  const part = { kind: 'slime', name: 'goo', geometry: mergeGeometries(all) };
  return part;
}
export const lathe = (K, kind, l, n = 40, m) => {
  const b = new K.Board();
  b.turned(l, n, m ? { at: m } : {});
  return b.take(kind);
};
export const tube = (K, kind, p, r, n = 14) => {
  const b = new K.Board();
  b.hose(p, r, n, { steps: max(10, p.length * 3) });
  return b.take(kind);
};
export const box = (K, kind, x, y, z, w, h, d, o = {}) => {
  const b = new K.Board();
  b.box(x, y, z, w, h, d, { bevel: 0.03, ...o });
  return b.take(kind);
};
export function bolts(K, list, r = 0.09) {
  // cheap: there are hundreds of them. 7 sides, and a cross of two flat strips
  const a = new K.Board(),
    h = r * 0.5,
    P = [],
    N = [],
    v = new T.Vector3(),
    up = new T.Vector3();
  for (const m of list) {
    a.turned(
      [
        [r * 1.25, 0],
        [r * 1.05, h * 0.4, 0.8],
        [r, h * 0.9, 1],
        [r * 0.7, h, 0.5],
        [0, h],
      ],
      8,
      { at: m },
    );
    up.set(0, 1, 0).transformDirection(m);
    for (const [w, d] of [
      [0.65, 0.13],
      [0.13, 0.65],
    ])
      for (const [x, z] of [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [-1, -1],
        [1, 1],
        [1, -1],
      ]) {
        v.set(x * w * r, h + 0.004, z * d * r).applyMatrix4(m);
        P.push(v.x, v.y, v.z);
        N.push(up.x, up.y, up.z);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setIndex([...Array(P.length / 3).keys()]);
  return [a.take('steel'), { kind: 'dark', name: 'crosses', geometry: g }];
}
export function drips(K, list, kind = 'slime') {
  const b = new K.Board();
  for (const [x, y, z, l, r] of list)
    b.turned(
      [
        [0, -l],
        [r * 0.55, -l + r * 0.25],
        [r, -l + r],
        [r * 0.85, -l + r * 1.9],
        [r * 0.34, -l + r * 4],
        [r * 0.24, -l * 0.45],
        [r * 0.5, -l * 0.14],
        [r * 1.7, -0.02],
        [r * 1.5, 0.05],
        [0, 0.06],
      ].sort((p, q) => p[1] - q[1]),
      9,
      { at: K.at(x, y, z) },
    );
  return b.take(kind);
}
const clean = (g) => {
  const c = new T.BufferGeometry(),
    n = g.attributes.position.count;
  for (const a of ['position', 'normal']) c.setAttribute(a, g.attributes[a]);
  c.setAttribute('edge', g.attributes.edge ?? new T.Float32BufferAttribute(new Float32Array(n), 1));
  c.setIndex(g.index ?? [...Array(n).keys()]);
  return c;
};
export function many(ctx, id, parts, count) {
  const by = {};
  for (const p of parts) (by[p.kind] ??= []).push(clean(p.geometry));
  const M = new T.Matrix4(),
    Q = new T.Quaternion(),
    E = new T.Euler(),
    P = new T.Vector3(),
    S = new T.Vector3();
  const list = Object.entries(by).map(([kind, l]) => {
    const m = new T.InstancedMesh(mergeGeometries(l), ctx.mats[kind], count);
    m.name = kind;
    m.frustumCulled = false;
    m.count = 0;
    m.castShadow = !['clear', 'lamp', 'slime', 'bubble'].includes(kind);
    if (kind === 'clear' || kind === 'bubble') m.renderOrder = 2;
    ctx.group(id).add(m);
    return m;
  });
  return {
    list,
    put(i, at) {
      for (const m of list) {
        m.setMatrixAt(i, at);
        m.instanceMatrix.needsUpdate = true;
      }
    },
    set(i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) {
      M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));
      for (const m of list) m.setMatrixAt(i, M);
    },
    show(n) {
      for (const m of list) m.count = n;
    },
    done() {
      for (const m of list) m.instanceMatrix.needsUpdate = true;
    },
  };
}
export function spray(ctx) {
  if (ctx.p56spray) return ctx.p56spray;
  const N = 240,
    a = Array.from({ length: N }, () => ({ t: 1, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1 })),
    g = new T.SphereGeometry(1, 10, 8),
    m = many(ctx, 'p6', [{ kind: 'slime', geometry: g }], N);
  let next = 0;
  const burst = (x, y, z, n, { vx = 0, vy = 0, vz = 0, spread = 2, size = 0.14, life = 0.9 } = {}) => {
    if (ctx.calm) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const o = a[(next = (next + 1) % N)],
        r = Math.random;
      Object.assign(o, {
        t: 0,
        life: life * (0.6 + 0.7 * r()),
        x,
        y,
        z,
        vx: vx + (r() - 0.5) * 2 * spread,
        vy: vy + (r() - 0.4) * 2 * spread,
        vz: vz + (r() - 0.5) * 2 * spread,
        s: size * (0.45 + 0.9 * r() * r()),
      });
    }
  };
  burst.tick = (dt) => {
    let n = 0;
    for (const o of a) {
      if (o.t >= o.life) continue;
      o.t += dt;
      o.vy -= 17 * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.z += o.vz * dt;
      const k = o.s * min(1, (o.life - o.t) * 5),
        v = min(0.8, hypot(o.vx, o.vy, o.vz) * 0.06);
      m.set(n++, o.x, o.y, o.z, k * (1 - v * 0.35), k * (1 + v * (abs(o.vy) > 2 ? 0.7 : 0)), k * (1 - v * 0.35));
    }
    m.show(n);
    if (n) m.done();
  };
  return (ctx.p56spray = burst);
}
// Lamps that can be on or off: two meshes in one place.
export function lampOf(ctx, id, at, on, off) {
  const a = ctx.moving(id, on),
    b = ctx.moving(id, off);
  a.applyMatrix4?.(at);
  b.applyMatrix4?.(at);
  return (v) => {
    a.visible = v;
    b.visible = !v;
  };
}
void PI;
void cos;
