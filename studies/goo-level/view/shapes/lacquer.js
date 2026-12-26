// Shapes parts 1 and 2 are built of: lacquered violet toy machinery with brass fittings. Everything returns parts { kind, geometry } around its own origin.
//   brass(ctx)                       makes the kind 'brass' known to ctx.mats; call it before anything here is drawn
//   deck(K, s)                       a landing place from its solid: worn rim, brass inlay, plates, lamps round the side, s.feet [[x, z, r], ...] columns down to y s.down
//   column(K, x, z, r, y0, y1)       rail(K, [[x, y, z], ...])        lamp post(K, h)
//   pipe(K, points, r, { kind, every, glass })   bent pipe with collars; glass: clear with slime in it. Points are smoothed
//   tube(K, points, r, kind)   ring(K, x, y, z, r, thick, kind)   merge(parts) joins what has the same kind
import { materials } from '../../../materials/index.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { sin, cos, PI, min, max, hypot, round, abs, floor, ceil } = Math,
  TAU = PI * 2;
export const brass = (ctx) => (ctx.mats.brass ??= materials(['brass'], { low: ctx.quality?.name === 'low' }).brass);
const dice = (n) => {
  const v = sin(n * 91.7 + 3.1) * 43758.5453;
  return v - floor(v);
};
export const merge = (parts) => {
  const by = new Map();
  for (const p of parts) {
    const g = p.geometry;
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'edge'].includes(n)) g.deleteAttribute(n);
    if (!g.attributes.edge) {
      const a = g.attributes.position.clone();
      g.setAttribute('edge', new a.constructor(new Float32Array(a.count), 1));
    }
    by.has(p.kind) ? by.get(p.kind).push(g) : by.set(p.kind, [g]);
  }
  return [...by].map(([kind, l]) => ({ kind, name: kind, geometry: l.length > 1 ? mergeGeometries(l) : l[0] }));
};
// Outline seen from above, y of the drawing = -z of the world.
export const box = (w, d, r, n = 5) => {
  const o = [];
  r = max(0.02, min(r, w / 2 - 0.01, d / 2 - 0.01));
  for (const [sx, sy, a] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ])
    for (let i = 0; i <= n; i++) {
      const t = ((a + i / n) * PI) / 2;
      o.push([sx * (w / 2 - r) + r * cos(t), sy * (d / 2 - r) + r * sin(t)]);
    }
  return o;
};
const circle = (r, n = 48) => Array.from({ length: n }, (_, i) => [r * cos((i * TAU) / n), r * sin((i * TAU) / n)]);
const shape = (s) =>
  s.r ? (o) => circle(s.r + o, s.r > 3 ? 56 : 40) : (o) => box(s.w + 2 * o, s.d + 2 * o, (s.cut ?? 0.5) * 1.1 + o);
// Sutherland and Hodgman: what of the convex outline `p` lies inside the box.
const clip = (p, x0, y0, x1, y1) => {
  for (const [a, b, c] of [
    [1, 0, -x0],
    [-1, 0, x1],
    [0, 1, -y0],
    [0, -1, y1],
  ]) {
    const q = [];
    for (let i = 0; i < p.length; i++) {
      const A = p[i],
        B = p[(i + 1) % p.length],
        u = a * A[0] + b * A[1] + c,
        v = a * B[0] + b * B[1] + c;
      if (u >= 0) q.push(A);
      if (u >= 0 !== v >= 0) {
        const t = u / (u - v);
        q.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]);
      }
    }
    p = q;
    if (p.length < 3) return null;
  }
  return p.filter((a, i) => {
    const b = p[(i + 1) % p.length];
    return hypot(a[0] - b[0], a[1] - b[1]) > 0.02;
  });
};
const area = (p) =>
  abs(
    p.reduce((s, a, i) => {
      const b = p[(i + 1) % p.length];
      return s + a[0] * b[1] - b[0] * a[1];
    }, 0),
  ) / 2;
// A cheap round screw head, looking up.
export const bolt = (K, b, x, y, z, r = 0.09, m = null) => {
  const M = K.at(x, y, z);
  if (m) M.premultiply(m);
  b.turned(
    [
      [r, 0],
      [r, r * 0.3, 1],
      [r * 0.6, r * 0.62, 0.4],
      [0, r * 0.66],
    ],
    10,
    { at: M },
  );
};
export function column(K, x, z, r, y0, y1) {
  const v = new K.Board(),
    g = new K.Board(),
    at = K.at(x, 0, z),
    h = y1 - y0,
    prof = [
      [r, y0],
      [r, y1 - 0.62, 0],
      [r * 1.12, y1 - 0.5, 1],
      [r * 1.42, y1 - 0.12, 0.3],
      [r * 1.42, y1, 1],
    ];
  v.turned(prof, 28, { at });
  for (let y = y1 - 1.7; y > y0 + 0.6; y -= 3.1) {
    v.turned(
      [
        [r, y - 0.34],
        [r + 0.13, y - 0.34, 1],
        [r + 0.17, y - 0.24, 0.3],
        [r + 0.17, y + 0.24, 0.3],
        [r + 0.13, y + 0.34, 1],
        [r, y + 0.34],
      ],
      28,
      { at },
    );
    g.turned(
      [
        [r + 0.165, y - 0.07],
        [r + 0.2, y - 0.05, 1],
        [r + 0.2, y + 0.05, 1],
        [r + 0.165, y + 0.07],
      ],
      28,
      { at },
    );
  }
  // two thin pipes that run down beside it
  if (h > 2)
    for (const a of [0.7, 1.15])
      v.hose(
        [
          [x + (r + 0.16) * sin(a), y1 - 0.4, z + (r + 0.16) * cos(a)],
          [x + (r + 0.16) * sin(a), y0, z + (r + 0.16) * cos(a)],
        ],
        0.07,
        8,
        {},
      );
  return [v.take('violet'), g.take('brass')];
}
export function deck(K, s) {
  const out = shape(s),
    FLAT = K.at(0, 0, 0, -PI / 2, 0, 0),
    v = new K.Board(),
    f = new K.Board(),
    g = new K.Board(),
    d = new K.Board(),
    l = new K.Board(),
    st = new K.Board(),
    parts = [],
    small = (s.r ?? min(s.w, s.d) / 2) < 2.3,
    IN = small ? 0.34 : 0.5,
    D = s.depth,
    seed = s.x * 3.1 + s.z;
  v.plate(out(0.08), -0.32, 0.012, { bevel: 0.07, band: 0.05, at: FLAT }, [out(-IN)]);
  g.plate(out(-IN + 0.03), -0.2, 0.004, { bevel: 0.015, band: 0.01, at: FLAT }, [out(-IN - 0.06)]);
  d.plate(out(-IN), -0.3, -0.1, { bevel: 0.01, at: FLAT });
  const inner = out(-IN - 0.085),
    gap = 0.022;
  if (s.r) {
    // A round deck: a disc in the middle and one or two rings of segments
    const R = s.r - IN - 0.085,
      rings = small
        ? [[R, 0.42 * R, 6]]
        : R > 4.4
          ? [
              [R, R * 0.66, 14],
              [R * 0.66, R * 0.3, 8],
            ]
          : [[R, R * 0.4, 9]],
      core = rings.at(-1)[1];
    rings.forEach(([a, b, n], q) => {
      for (let i = 0; i < n; i++) {
        const t0 = ((i + q * 0.5) * TAU) / n,
          t1 = ((i + 1 + q * 0.5) * TAU) / n,
          o = [],
          ga = gap / a,
          gb = gap / b;
        for (let j = 0; j <= 5; j++) {
          const t = t0 + ga + ((t1 - t0 - 2 * ga) * j) / 5;
          o.push([(a - gap) * cos(t), (a - gap) * sin(t)]);
        }
        for (let j = 4; j >= 0; j--) {
          const t = t0 + gb + ((t1 - t0 - 2 * gb) * j) / 4;
          o.push([(b + gap) * cos(t), (b + gap) * sin(t)]);
        }
        f.plate(o, -0.12, -0.012 * dice(i + q * 9 + seed), { bevel: 0.022, at: FLAT });
      }
    });
    if (s.medal || !small) {
      g.plate(circle(core - gap, 36), -0.1, 0.002, { bevel: 0.03, at: FLAT }, [circle(core * 0.8, 36)]);
      f.plate(circle(core * 0.8 - 0.02, 32), -0.1, -0.006, { bevel: 0.02, at: FLAT });
    } else f.plate(circle(core - gap, 28), -0.1, 0, { bevel: 0.03, at: FLAT });
    const n = small ? 6 : 12;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) * TAU) / n;
      bolt(K, st, (s.r - IN / 2 + 0.02) * sin(a), 0.01, (s.r - IN / 2 + 0.02) * cos(a), small ? 0.07 : 0.1);
    }
  } else {
    const w = s.w - 2 * IN - 0.17,
      h = s.d - 2 * IN - 0.17,
      nx = max(1, round(w / 1.75)),
      ny = max(1, round(h / 1.75)),
      tx = w / nx,
      ty = h / ny;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = -w / 2 + i * tx,
          y = -h / 2 + j * ty,
          p = clip(inner, x + gap, y + gap, x + tx - gap, y + ty - gap);
        if (p && area(p) > 0.05) f.plate(p, -0.12, -0.014 * dice(i * 7 + j * 3 + seed), { bevel: 0.022, at: FLAT });
        if (i && j && !(i % 2) && !(j % 2)) bolt(K, st, x, -0.02, -y, 0.075);
      }
    const X = s.w / 2 - IN / 2 + 0.03,
      Z = s.d / 2 - IN / 2 + 0.03,
      mx = max(1, round(s.w / 2.2)),
      mz = max(1, round(s.d / 2.2));
    for (let i = 0; i <= mx; i++)
      for (const e of [-1, 1]) bolt(K, st, -X + 0.28 + ((2 * X - 0.56) * i) / mx, 0.01, e * Z, 0.085);
    for (let i = 1; i < mz; i++) for (const e of [-1, 1]) bolt(K, st, e * X, 0.01, -Z + (2 * Z * i) / mz, 0.085);
  }
  // The side: a waist with ribs, a lamp now and then, a lip below
  v.plate(out(-0.2), -D + 0.02, -0.3, { bevel: 0.05, at: FLAT });
  if (D > 0.95) v.plate(out(-0.02), -D, -D + 0.24, { bevel: 0.07, at: FLAT });
  if (D > 1.3) g.plate(out(-0.13), -0.5, -0.4, { bevel: 0.025, at: FLAT });
  if (D > 0.95) {
    const line = out(-0.2),
      L = [0];
    line.forEach((p, i) => {
      const q = line[(i + 1) % line.length];
      L.push(L[i] + hypot(q[0] - p[0], q[1] - p[1]));
    });
    const all = L.at(-1),
      n = max(6, round(all / 1.15)),
      at = (t) => {
        let i = 0;
        while (i < line.length - 1 && L[i + 1] < t) i++;
        const p = line[i],
          q = line[(i + 1) % line.length],
          u = (t - L[i]) / (L[i + 1] - L[i] || 1),
          h = hypot(q[0] - p[0], q[1] - p[1]) || 1;
        return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, (q[1] - p[1]) / h, -(q[0] - p[0]) / h];
      };
    for (let i = 0; i < n; i++) {
      const [x, y, nx, ny] = at(((i + 0.5) * all) / n),
        yaw = Math.atan2(nx, -ny),
        lampy = D > 1.3 && i % 3 === 1,
        m = K.at(x, -0.32 - (D - 0.56) / 2, -y, 0, yaw, 0);
      if (lampy) {
        const r = min(0.24, (D - 0.7) * 0.3),
          M = m.clone().multiply(K.at(0, -0.06, 0, PI / 2, 0, 0));
        g.turned(
          [
            [r, 0],
            [r * 1.35, 0.02, 1],
            [r * 1.35, 0.1, 1],
            [r, 0.12],
          ],
          16,
          { at: M },
        );
        l.turned(
          [
            [r, 0.02],
            [r * 0.8, 0.13],
            [r * 0.4, 0.18],
            [0, 0.19],
          ],
          14,
          { at: M },
        );
      } else v.box(0, 0, 0.05, 0.2, D - 0.62, 0.16, { bevel: 0.035, at: m });
    }
  }
  for (const [x, z, r] of s.feet ?? []) parts.push(...column(K, x, z, r, (s.down ?? 25) - s.top, -D + 0.02));
  parts.push(v.take('violet'), f.take('floor'), g.take('brass'), d.take('dark'), st.take('steel'));
  if (l.index.length) parts.push(l.take('amber'));
  return merge(parts);
}
// Smooth line through points.
export function smooth(P, step = 0.5) {
  const o = [],
    q = (i) => P[max(0, min(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)],
      n = max(1, ceil(hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / step));
    for (let j = 0; j < n; j++) {
      const u = j / n;
      o.push(
        [0, 1, 2].map(
          (k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * u +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3),
        ),
      );
    }
  }
  o.push(P.at(-1));
  return o;
}
// Straight runs with round corners.
export function bend(P, r = 0.8, n = 6) {
  const o = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const p = P[i],
      a = P[i - 1],
      b = P[i + 1],
      la = hypot(a[0] - p[0], a[1] - p[1], a[2] - p[2]),
      lb = hypot(b[0] - p[0], b[1] - p[1], b[2] - p[2]),
      k = min(r, la * 0.48, lb * 0.48),
      A = p.map((v, j) => v + ((a[j] - v) * k) / la),
      B = p.map((v, j) => v + ((b[j] - v) * k) / lb);
    for (let j = 0; j <= n; j++) {
      const u = j / n;
      o.push(p.map((v, q) => (1 - u) ** 2 * A[q] + 2 * u * (1 - u) * v + u * u * B[q]));
    }
  }
  o.push(P.at(-1));
  return o;
}
const frame = (K, p, q) => {
  const T = K.T,
    d = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(),
    m = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d));
  return m.setPosition(...p);
};
export const tube = (K, P, r, kind = 'brass', n = 12) => {
  const b = new K.Board();
  b.hose(P, r, n, {});
  return b.take(kind);
};
export function pipe(
  K,
  P,
  r,
  { kind = 'violet', every = 4, glass = false, n = 18, fill = 0.7, trim = 'brass', ends = true, corner } = {},
) {
  const line = bend(P, corner ?? r * 2.4),
    parts = [],
    v = new K.Board(),
    g = new K.Board();
  if (glass) {
    parts.push(
      tube(K, line, r, 'clear', n),
      tube(
        K,
        line.map(([x, y, z]) => [x, y - r * 0.08, z]),
        r * fill,
        'slime',
        12,
      ),
    );
  } else v.hose(line, r, n, {});
  const far = [0];
  for (let i = 1; i < line.length; i++)
    far.push(far[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1], line[i][2] - line[i - 1][2]));
  const all = far.at(-1),
    m = max(1, round(all / every));
  for (let i = ends ? 0 : 1; i <= (ends ? m : m - 1); i++) {
    const s = min(all - 0.02, max(0.02, (i * all) / m));
    let j = 0;
    while (j < line.length - 2 && far[j + 1] < s) j++;
    const u = (s - far[j]) / (far[j + 1] - far[j]),
      a = line[j],
      b = line[j + 1],
      p = a.map((q, k) => q + (b[k] - q) * u),
      M = frame(
        K,
        p,
        p.map((q, k) => q + b[k] - a[k]),
      ),
      R = r * 1.02,
      w = max(0.12, r * 0.42);
    v.turned(
      [
        [R, -w],
        [R + r * 0.26, -w, 1],
        [R + r * 0.32, -w * 0.7, 0.3],
        [R + r * 0.32, w * 0.7, 0.3],
        [R + r * 0.26, w, 1],
        [R, w],
      ],
      n + 6,
      { at: M },
    );
    if (trim)
      g.turned(
        [
          [R + r * 0.3, -w * 0.3],
          [R + r * 0.42, -w * 0.2, 1],
          [R + r * 0.42, w * 0.2, 1],
          [R + r * 0.3, w * 0.3],
        ],
        n + 6,
        { at: M },
      );
  }
  parts.push(v.take('violet'));
  if (trim && g.index.length) parts.push(g.take(trim));
  return parts;
}
export const ring = (K, x, y, z, r, t, kind = 'brass', m = null) => {
  const g = new K.T.TorusGeometry(r, t, 10, 40);
  g.rotateX(PI / 2);
  g.translate(x, y, z);
  if (m) g.applyMatrix4(m);
  return { kind, name: kind, geometry: g };
};
export function rail(K, P, { high = 0.86, every = 1.5 } = {}) {
  const g = new K.Board(),
    v = new K.Board(),
    up = (h) => P.map(([x, y, z]) => [x, y + h, z]);
  g.hose(up(high), 0.055, 10, {});
  g.hose(up(high * 0.52), 0.032, 8, {});
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i],
      b = P[i + 1],
      n = max(1, round(hypot(b[0] - a[0], b[2] - a[2]) / every));
    for (let j = i ? 1 : 0; j <= n; j++) {
      const u = j / n,
        at = K.at(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
      v.turned(
        [
          [0.13, 0],
          [0.13, 0.05, 1],
          [0.075, 0.1],
          [0.055, high - 0.06],
          [0.055, high],
        ],
        12,
        { at },
      );
      g.turned(
        [
          [0.05, high - 0.02],
          [0.1, high + 0.03],
          [0.115, high + 0.1],
          [0.08, high + 0.17],
          [0, high + 0.2],
        ],
        12,
        { at },
      );
    }
  }
  return [g.take('brass'), v.take('violet')];
}
// A lamp on a bent pole, 1 m of light at the top.
export function lantern(K, h = 2.6, reach = 0.55) {
  const g = new K.Board(),
    l = new K.Board(),
    v = new K.Board();
  v.turned(
    [
      [0.26, 0],
      [0.26, 0.1, 1],
      [0.12, 0.22],
      [0.07, 0.4],
    ],
    18,
    {},
  );
  g.hose(
    smooth(
      [
        [0, 0.2, 0],
        [0, h * 0.8, 0],
        [reach * 0.35, h, 0],
        [reach, h - 0.12, 0],
      ],
      0.2,
    ),
    0.05,
    10,
    {},
  );
  v.turned(
    [
      [0.05, h - 0.16],
      [0.3, h - 0.36, 1],
      [0.32, h - 0.42, 1],
      [0.24, h - 0.42],
    ],
    20,
    { at: K.at(reach, 0, 0) },
  );
  l.turned(
    [
      [0, h - 0.74],
      [0.12, h - 0.72],
      [0.2, h - 0.6],
      [0.2, h - 0.48],
      [0.14, h - 0.4],
    ],
    16,
    { at: K.at(reach, 0, 0) },
  );
  return [g.take('brass'), v.take('violet'), l.take('amber')];
}
// What both parts ask for by name: rails (k.decor 'rail', { line }) and decks that hang from the roof ('hung', { w, d }).
export function dressed(ctx, id) {
  const K = ctx.shape;
  for (const d of ctx.L.decor)
    if (d.partId === id) {
      if (d.name === 'rail') ctx.still(id, rail(K, d.line));
      if (d.name === 'hung') {
        const g = new K.Board(),
          v = new K.Board(),
          H = 9;
        for (const x of [-1, 1])
          for (const z of [-1, 1]) {
            const X = (x * d.w) / 2,
              Z = (z * d.d) / 2;
            g.hose(
              [
                [X, 0, Z],
                [X * 0.12, H, Z * 0.12],
              ],
              0.05,
              8,
              {},
            );
            v.turned(
              [
                [0.18, 0],
                [0.18, 0.1, 1],
                [0.09, 0.24],
                [0, 0.26],
              ],
              14,
              { at: K.at(X, 0.01, Z) },
            );
          }
        v.turned(
          [
            [0, H - 0.2],
            [0.5, H - 0.16, 1],
            [0.55, H],
            [0.3, H + 0.3, 1],
            [0.16, H + 0.5],
            [0.16, H + 34],
          ],
          20,
          {},
        );
        for (let h = H + 5; h < H + 34; h += 6)
          g.turned(
            [
              [0.15, h],
              [0.24, h + 0.03, 1],
              [0.24, h + 0.2, 1],
              [0.15, h + 0.23],
            ],
            16,
            {},
          );
        ctx.still(id, [g.take('brass'), v.take('violet')], K.at(d.x, d.y, d.z));
      }
    }
}
