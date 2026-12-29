// The thunder loop: a thick red cast hoop on ten steel pads that rolls round a blockhead who stays upright. The block bulges out of it front and back
// and carries the hoop on three wheels in a groove round its waist: a steel pinion under the chin that really meshes with the teeth inside the hoop
// (40 : 8, five turns for one) and two blue rubber wheels on spring arms. He stands astride: left boot before the hoop, right boot behind it.
// Hoop in x/y (he rolls sideways), soles and pads on y = 0, facing +z, his left is +x. Turned half round about y his legs are the same.
// All joints hang straight on `all`; acting.js carries every part itself, so any part can come off:
//   hub (block, chin, face)   cap (the brass cap: punch here)   pin (pinion)   ring0..2 (two bolted segments each, drawn round the hoop's middle)
//   thigh, shin, foot L/R     arm, fork, wheel L/R              star (empty)   mud (prop)
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board, at, circle, cog } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, seat } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { rubber } from '../../kit/stuff.js';
import { marks, rub } from './marks.js';
import * as broke from '../../kit/broken.js';
const { PI, sin, cos, hypot, max } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z),
  RAD = PI / 180,
  TAU = 2 * PI;
export const R = 3.0,
  MID = 3.0,
  WIDE = 0.42,
  NR = 40,
  NP = 8,
  PIN = 1.84,
  BEAD = 2.65; // radius over the pads, height of the middle, half width of a pad, teeth of hoop and pinion, place of the pinion, middle of the red
export const PADS = 10,
  PAD0 = 18 * RAD,
  PADH = 8.6 * RAD; // the pads: how many, where the first is, half a pad
export const HIP = [1.15, -1.3, 0.85],
  ANKLE = 0.55,
  THIGH = 0.95,
  SHIN = 0.92,
  SOLE = [0.5, -0.55, 0.68, 0.95]; // seen from each leg's own side: x outwards, z away from the hoop
export const ARM = [1.6, 0.8, 0.95],
  AL = 1.05,
  BL = 0.55,
  WHEEL = 0.4,
  REST = [1.54, 0.89, 0]; // spring arm: its pivot, two bones, its wheel and where that runs; seen from his left, mirrored on his right
export const BACK = 1.26,
  KEYS = { w: 0.6, z: 1.2, h: 0.33, th: 0.09, tilt: 0.14, top: 0.29 }; // how far his back reaches; the springy boards of Helps: half width, where they tip, how high, half as thick, how far; how high the hoop rides on one that is down
const oct = (w, c, z) =>
  [
    [w - c, w],
    [w, w - c],
    [w, c - w],
    [w - c, -w],
    [c - w, -w],
    [-w, c - w],
    [-w, w - c],
    [c - w, w],
  ].map(([x, y]) => [x, y, z]);

// A quad wound the way its normals look.
function quad(b, P, N, e, o = {}) {
  const n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])),
    v = P.map((p, i) => b.put(p, N[i], o, e[i]));
  if (n.dot(N[0]) >= 0) {
    b.tri(v[0], v[1], v[2]);
    b.tri(v[0], v[2], v[3]);
  } else {
    b.tri(v[0], v[2], v[1]);
    b.tri(v[0], v[3], v[2]);
  }
}
// A cast block bent round the axle: outline in [r, z], counterclockwise with r to the right and z up, from angle a0 to a1. Wide faces get a clean middle; both ends are beveled.
// skip = numbers of outline edges nobody sees.
function bend(b, line, a0, a1, n, { cut = 0.045, band = 0.07, skip = [], worn = 1, ends = true } = {}) {
  const m = line.length,
    c = line.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m], [0, 0]),
    da = cut / c[0],
    db = band / c[0],
    P = (r, z, a) => V(cos(a) * r, sin(a) * r, z),
    small = line.map(([r, z]) => {
      const l = hypot(r - c[0], z - c[1]);
      return [r - ((r - c[0]) / l) * cut, z - ((z - c[1]) / l) * cut];
    });
  const A = ends
    ? [
        [a0 + da, worn],
        [a0 + da + db, 0],
        ...Array.from({ length: n - 1 }, (_, i) => [a0 + ((a1 - a0) * (i + 1)) / n, 0]),
        [a1 - da - db, 0],
        [a1 - da, worn],
      ]
    : Array.from({ length: n + 1 }, (_, i) => [a0 + ((a1 - a0) * i) / n, 0]);
  for (let i = 0; i < m; i++) {
    if (skip.includes(i)) continue;
    const [r0, z0] = line[i],
      [r1, z1] = line[(i + 1) % m],
      l = hypot(r1 - r0, z1 - z0),
      nr = (z1 - z0) / l,
      nz = (r0 - r1) / l,
      N = (a) => V(cos(a) * nr, sin(a) * nr, nz),
      S =
        l > band * 3
          ? [
              [0, worn],
              [band / l, 0],
              [1 - band / l, 0],
              [1, worn],
            ]
          : [
              [0, worn],
              [1, worn],
            ];
    for (let s = 1; s < S.length; s++)
      for (let k = 1; k < A.length; k++) {
        const g = [
          [S[s - 1], A[k - 1]],
          [S[s], A[k - 1]],
          [S[s], A[k]],
          [S[s - 1], A[k]],
        ];
        quad(
          b,
          g.map(([[u], [a]]) => P(r0 + (r1 - r0) * u, z0 + (z1 - z0) * u, a)),
          g.map(([, [a]]) => N(a)),
          g.map(([[, e], [, f]]) => max(e, f)),
        );
      }
    if (ends) {
      const j = (i + 1) % m;
      for (const [a, d, s] of [
        [a0, da, -1],
        [a1, -da, 1],
      ]) {
        const g = V(-sin(a) * s, cos(a) * s, 0),
          q = N(a + d)
            .add(g)
            .normalize();
        quad(
          b,
          [P(r0, z0, a + d), P(r1, z1, a + d), P(...small[j], a), P(...small[i], a)],
          [q, q, q, q],
          [worn, worn, worn, worn],
        );
      }
    }
  }
  if (ends)
    for (const [a, s] of [
      [a0, -1],
      [a1, 1],
    ]) {
      const g = V(-sin(a) * s, cos(a) * s, 0);
      for (let i = 1; i < m - 1; i++) {
        const p = [small[0], small[i], small[i + 1]].map((q) => P(...q, a));
        quad(b, [p[0], p[1], p[2], p[2]], [g, g, g, g], [0, 0, 0, 0]);
      }
    }
}
// Small props in one mesh: [geometry, color] pairs.
function painted(list) {
  const g = mergeGeometries(
    list.map(([p, c]) => {
      let q = p.index ? p.toNonIndexed() : p;
      for (const k of Object.keys(q.attributes)) if (!['position', 'normal'].includes(k)) q.deleteAttribute(k);
      const k = new T.Color(c),
        n = q.attributes.position.count;
      q.setAttribute(
        'color',
        new T.BufferAttribute(
          Float32Array.from({ length: n * 3 }, (_, i) => [k.r, k.g, k.b][i % 3]),
          3,
        ),
      );
      return q;
    }),
  );
  return [
    g,
    new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
  ];
}

export function makeModel() {
  const nodes = [{ name: 'all', at: [0, 0, 0] }],
    parts = [],
    b = new Board(),
    node = (name, p, shade) => nodes.push({ name, parent: 'all', at: p, ...(shade ? { shade } : {}) }),
    add = (n, kind, name, o) => {
      const p = b.take(n, kind, name, o);
      parts.push(p);
      return p;
    },
    own = (n, mesh, name) => {
      mesh.name = name;
      parts.push({ node: n, mesh, name });
      return mesh;
    };
  const C = [0, MID, 0],
    polar = (r, a) => [cos(a) * r, sin(a) * r];
  node('hub', C);
  node('cap', [0, MID - PIN, 1.02]);
  node('pin', [0, MID - PIN, 0], 'pins');
  for (let i = 0; i < 3; i++) node('ring' + i, C, 'ring');

  // ---- the hoop: six red cast segments, black core in the seams, steel teeth inside, ten steel pads outside with red between them.
  const line = [
      [2.42, -0.47],
      [2.5, -0.55],
      [2.81, -0.55],
      [2.9, -0.46],
      [2.9, 0.46],
      [2.81, 0.55],
      [2.5, 0.55],
      [2.42, 0.47],
    ],
    cuts = [0, 13, 27, 40];
  for (let i = 0; i < 3; i++) {
    const n = 'ring' + i,
      q0 = 120 * i * RAD,
      half = 60 * RAD;
    for (const k of [0, 1]) bend(b, line, q0 + k * half + 0.012, q0 + (k + 1) * half - 0.012, 8, { band: 0.06 });
    add(n, 'red', 'hoop');
    bend(
      b,
      [
        [2.45, -0.49],
        [2.85, -0.49],
        [2.85, 0.49],
        [2.45, 0.49],
      ],
      q0,
      q0 + 2 * half,
      8,
      { ends: false, worn: 0 },
    );
    add(n, 'black', 'core');
    // Teeth: their gaps lie on every ninth degree, so a tooth of the pinion always finds one.
    const tooth = 9 * RAD,
      t0 = cuts[i] * tooth,
      t1 = cuts[i + 1] * tooth,
      N = cuts[i + 1] - cuts[i],
      out = Array.from({ length: 11 }, (_, k) => polar(2.5, t0 + (k / 10) * (t1 - t0))),
      teeth = [];
    for (let k = N - 1; k >= 0; k--) {
      const a = t0 + (k + 0.5) * tooth;
      for (const [d, r] of [
        [0.38, 2.42],
        [0.18, 2.18],
        [-0.18, 2.18],
        [-0.38, 2.42],
      ])
        teeth.push(polar(r, a + d * tooth));
    }
    b.plate([...out, polar(2.42, t1), ...teeth, polar(2.42, t0)], -0.27, 0.27, { bevel: 0.018, band: 0.02 });
    add(n, 'steel', 'teeth');
    // Two bolts on each side of a seam, front and back.
    for (const k of [0, 1])
      for (const d of [0, 1]) {
        const a = q0 + (k + d) * half + (d ? -1 : 1) * 0.085,
          [x, y] = polar(BEAD, a);
        for (const s of [1, -1])
          parts.push(...rivet(n, { at: [x, y, s * 0.55], out: [0, 0, s], r: 0.105, h: 0.45, n: 6, gap: false }));
      }
    for (let k = 0; k < PADS; k++) {
      const a = PAD0 + (k * TAU) / PADS;
      if (Math.floor(a / (120 * RAD)) !== i) continue;
      bend(
        b,
        [
          [2.8, -WIDE - 0.03],
          [2.95, -WIDE - 0.03],
          [R, -WIDE],
          [R, WIDE],
          [2.95, WIDE + 0.03],
          [2.8, WIDE + 0.03],
        ],
        a - 9.5 * RAD,
        a + 9.5 * RAD,
        2,
        { cut: 0.045, band: 0.05, skip: [5] },
      );
    }
    add(n, 'steel', 'pads');
  }

  // ---- the block: a front half and a back half with a groove between them for the hoop
  b.block([...oct(1.39, 0.38, 0.32), ...oct(1.45, 0.4, 0.38), ...oct(1.45, 0.4, 1.12), ...oct(1.38, 0.37, 1.2)], {
    bevel: 0.045,
    band: 0.07,
  });
  add('hub', 'red', 'front half');
  b.block([...oct(1.39, 0.38, -0.32), ...oct(1.45, 0.4, -0.38), ...oct(1.45, 0.4, -1.0), ...oct(1.36, 0.37, -1.08)], {
    bevel: 0.045,
    band: 0.07,
  });
  add('hub', 'red', 'back half');
  b.block([...oct(1.02, 0.3, -0.34), ...oct(1.02, 0.3, 0.34)], { bevel: 0.03, wear: 0 });
  add('hub', 'black', 'waist');
  // Chin: holds the shaft of the pinion before and behind.
  const chin = (w, y1, r) => [
    [-w, -1.3],
    [-w, -1.62],
    ...Array.from({ length: 6 }, (_, k) => {
      const a = PI + (k / 5) * PI;
      return [cos(a) * r, y1 + sin(a) * r];
    }),
    [w, -1.62],
    [w, -1.3],
  ];
  b.plate(chin(0.56, -PIN, 0.4), 0.33, 1.02, { bevel: 0.05, band: 0.06 });
  b.plate(chin(0.56, -PIN, 0.36), -0.72, -0.33, { bevel: 0.05, band: 0.06 });
  add('hub', 'red', 'chin');
  b.turned(
    [
      [0.17, 0],
      [0.17, 0.12, 1],
      [0.13, 0.16, 1],
      [0, 0.16],
    ],
    8,
    { at: seat([0, -PIN, 1.02], [0, 0, 1]) },
  );
  b.turned(
    [
      [0.22, 0],
      [0.22, 0.06, 1],
      [0.17, 0.1, 1],
      [0, 0.1],
    ],
    6,
    { at: seat([0, -PIN, -0.72], [0, 0, -1]) },
  );
  add('hub', 'steel', 'shaft');
  // The one big brass thing on him.
  b.turned(
    [
      [0.22, 0],
      [0.47, 0],
      [0.47, 0.15, 1],
      [0.41, 0.21, 1],
      [0.22, 0.21],
    ],
    12,
    { at: seat([0, 0, 0], [0, 0, 1], 0.26) },
  );
  b.turned(
    [
      [0.3, 0.17],
      [0.3, 0.3, 1],
      [0.25, 0.35, 1],
      [0, 0.35],
    ],
    6,
    { at: seat([0, 0, 0], [0, 0, 1], 0.5) },
  );
  add('cap', 'brass', 'cap', {
    axis: [
      [0, 0, 0],
      [0, 0, 1],
    ],
  });
  b.plate(cog(NP, 0.335, 0.572, 0.78, 0.34), -0.25, 0.25, { bevel: 0.025, band: 0.025 });
  b.turned(
    [
      [0.24, -0.31],
      [0.24, 0.31],
    ],
    10,
    { at: at(0, 0, 0, PI / 2, 0, 0) },
  );
  add('pin', 'steel', 'pinion', {
    axis: [
      [0, 0, 0],
      [0, 0, 1],
    ],
  });
  // Face: a black step and the plate, with the red frame all round.
  const F = 1.07,
    fc = 0.24,
    Z = 1.37;
  b.box(0, 0, 1.2, 1.98, 1.98, 0.08, { bevel: 0.02 });
  add('hub', 'black', 'face mount');
  b.plate(
    [
      [-F + fc, -F],
      [F - fc, -F],
      [F, -F + fc],
      [F, F - fc],
      [F - fc, F],
      [-F + fc, F],
      [-F, F - fc],
      [-F, -F + fc],
    ],
    1.21,
    Z,
    { bevel: 0.05, band: 0.07 },
  );
  add('hub', 'yellow', 'face plate');
  [
    [-0.86, 0.82],
    [0.86, 0.82],
    [-0.86, -0.82],
    [0.86, -0.82],
  ].forEach(([x, y], i) => parts.push(...screw('hub', { at: [x, y, Z], r: 0.09, spin: 0.4 + i * 1.3, n: 12 })));
  const face = makeFace('saw', { node: 'hub', size: 2.03, x: 0, y: 0.02, z: Z });
  parts.push(...face.parts);
  // Behind: a bolted cover with a bar across it.
  b.plate(circle(1.08, 8, 0, 0, PI / 8), -1.2, -1.04, { bevel: 0.045, band: 0.07 });
  b.box(0, 0, -1.22, 1.1, 0.34, 0.08, { bevel: 0.03 });
  add('hub', 'red', 'cover');
  for (let i = 0; i < 4; i++) {
    const q = (i * PI) / 2 + PI / 4;
    parts.push(
      ...rivet('hub', { at: [cos(q) * 0.8, sin(q) * 0.8, -1.195], out: [0, 0, -1], r: 0.1, h: 0.4, n: 6, gap: false }),
    );
  }
  // Collars for the legs in two slanted corners, brackets for the spring arms in the other two.
  for (const s of [-1, 1]) {
    b.turned(
      [
        [0.32, -0.42],
        [0.34, -0.36, 1],
        [0.34, -0.18, 1],
        [0.28, -0.12],
      ],
      10,
      { at: seat([s * (HIP[0] + 0.06), HIP[1] - 0.06, s * HIP[2]], [s, -1, 0]) },
    );
    add('hub', 'black', 'hip collar');
    b.box(s * 1.5, ARM[1], ARM[2], 0.16, 0.5, 0.42, { bevel: 0.035 });
    add('hub', 'blue', 'bracket');
  }

  // ---- spring arms, hanging down (-y) from their pivots: a bar in a steel spring, a fork, a rubber wheel (its axle along z)
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const S = [s * ARM[0], MID + ARM[1], ARM[2]];
    node('arm' + n, S);
    node('fork' + n, [s * 1.8, MID + 0.4, 0]);
    node('wheel' + n, [s * REST[0], MID + REST[1], 0]);
    b.block(
      [
        [-0.13, 0.12, -0.13],
        [0.13, 0.12, -0.13],
        [-0.13, 0.12, 0.13],
        [0.13, 0.12, 0.13],
        [-0.13, -0.3, -0.13],
        [0.13, -0.3, -0.13],
        [-0.13, -0.3, 0.13],
        [0.13, -0.3, 0.13],
      ],
      { bevel: 0.03 },
    );
    b.block(
      [
        [-0.13, -0.78, -0.13],
        [0.13, -0.78, -0.13],
        [-0.13, -0.78, 0.13],
        [0.13, -0.78, 0.13],
        [-0.13, -AL - 0.1, -0.13],
        [0.13, -AL - 0.1, -0.13],
        [-0.13, -AL - 0.1, 0.13],
        [0.13, -AL - 0.1, 0.13],
      ],
      { bevel: 0.03 },
    );
    add('arm' + n, 'blue', 'arm');
    b.turned(
      Array.from({ length: 9 }, (_, k) => [k % 2 ? 0.155 : 0.095, -0.79 + (k * 0.5) / 8, k % 2 ? 0.3 : 0]),
      10,
    );
    add('arm' + n, 'steel', 'spring');
    b.box(0, 0.0, 0, 0.62, 0.17, 0.26, { bevel: 0.035 });
    for (const d of [-1, 1])
      b.plate(
        [
          [-0.13, 0.06],
          [-0.13, -BL - 0.04],
          [-0.07, -BL - 0.13],
          [0.07, -BL - 0.13],
          [0.13, -BL - 0.04],
          [0.13, 0.06],
        ],
        d * 0.25 - 0.055,
        d * 0.25 + 0.055,
        { at: at(0, 0, 0, 0, PI / 2, 0), bevel: 0.025 },
      );
    add('fork' + n, 'blue', 'fork');
    b.turned(
      [
        [0, -0.345],
        [0.08, -0.345],
        [0.1, -0.31, 1],
        [0.1, 0.31, 1],
        [0.08, 0.345],
        [0, 0.345],
      ],
      8,
      { at: at(0, -BL, 0, 0, 0, PI / 2) },
    );
    add('fork' + n, 'steel', 'axle');
    b.plate(cog(10, 0.345, WHEEL, 0.8, 0.6), -0.17, 0.17, { bevel: 0.03 });
    const g = b.take('wheel' + n, 'blue').geometry;
    g.deleteAttribute('edge');
    own('wheel' + n, rubber(g, { color: '#1746b4' }), 'wheel');
  }

  // ---- legs, thick as his. Every bone hangs down (-y) from its joint; the hinge at its lower end runs along x, the toe along +z.
  const hinge = (y, w, r) =>
    b.turned(
      [
        [r * 0.5, -w],
        [r, -w, 1],
        [r + 0.02, -w + 0.03, 1],
        [r + 0.02, w - 0.03, 1],
        [r, w, 1],
        [r * 0.5, w],
      ],
      10,
      { at: at(0, y, 0, 0, 0, -PI / 2) },
    );
  const slab = (y0, w0, d0, y1, w1, d1, x = 0) =>
    b.block(
      [
        [y0, w0, d0],
        [y1, w1, d1],
      ].flatMap(([y, w, d]) => [-1, 1].flatMap((i) => [-1, 1].map((k) => [x + i * w, y, k * d]))),
      { bevel: 0.045, band: 0.07 },
    );
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const hx = s * HIP[0],
      hy = MID + HIP[1];
    node('thigh' + n, [hx, hy, s * HIP[2]]);
    node('shin' + n, [hx + s * 0.6, hy - 0.4, s * HIP[2]]);
    node('foot' + n, [s * 1.9, 0, s * 1.1]);
    b.turned(
      [
        [0, -0.32],
        [0.2, -0.28],
        [0.31, -0.12],
        [0.31, 0.08],
        [0.2, 0.24],
        [0, 0.28],
      ],
      10,
    );
    add('thigh' + n, 'steel', 'hip ball', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    slab(-0.72, 0.32, 0.32, -0.16, 0.27, 0.27);
    for (const d of [-1, 1]) slab(-THIGH - 0.2, 0.08, 0.21, -0.62, 0.08, 0.31, d * 0.24);
    add('thigh' + n, 'blue', 'thigh');
    hinge(-THIGH, 0.35, 0.13);
    add('thigh' + n, 'brass', 'knee pin', {
      axis: [
        [0, -THIGH, 0],
        [1, 0, 0],
      ],
    });
    hinge(0, 0.14, 0.22);
    slab(-0.78, 0.33, 0.32, -0.18, 0.15, 0.26);
    add('shin' + n, 'blue', 'shin');
    b.turned(
      [
        [0.14, -SHIN - 0.12],
        [0.21, -SHIN - 0.02],
        [0.23, -0.74],
      ],
      10,
    );
    add('shin' + n, 'black', 'ankle');
    const foot = (w, back, mid, tip, y, nose = 0.8) => [
        [-w, y, back],
        [w, y, back],
        [w, y, mid],
        [w * nose, y, tip],
        [-w * nose, y, tip],
        [-w, y, mid],
      ],
      F = 'foot' + n;
    b.plate(
      foot(...SOLE, 0).map(([X, , z]) => [X, -z]),
      0.0,
      0.15,
      { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.025 },
    );
    add(F, 'black', 'sole');
    b.block(
      [
        ...foot(0.47, -0.52, 0.66, 0.92, 0.13),
        ...foot(0.485, -0.53, 0.64, 0.88, 0.36),
        ...foot(0.4, -0.46, 0.24, 0.38, 0.6, 0.86),
      ],
      { bevel: 0.05, band: 0.08 },
    );
    b.block(
      [
        [1, 0.5],
        [0, 0.72],
      ].flatMap(([u, y]) =>
        [-1, 1].flatMap((d) => [
          [d * (0.35 + 0.04 * u), y, -0.38 - 0.04 * u],
          [d * (0.35 + 0.04 * u), y, 0.28 + 0.05 * u],
        ]),
      ),
      { bevel: 0.045, band: 0.06 },
    );
    add(F, 'blue', 'boot');
    b.block(
      [
        ...foot(0.505, 0.5, 0.68, 0.945, 0.15),
        ...foot(0.515, 0.47, 0.66, 0.91, 0.37),
        ...foot(0.44, 0.36, 0.44, 0.6, 0.52, 0.84),
      ],
      { bevel: 0.035, band: 0.05 },
    );
    add(F, 'steel', 'toe');
    b.turned(
      [
        [0.27, 0.69],
        [0.28, 0.74, 1],
        [0.24, 0.78, 1],
        [0.18, 0.77],
      ],
      10,
    );
    add(F, 'black', 'cuff');
  }
  node('star', [0, 7, 0]);

  // ---- props. A splash of mud on one pad (fidget).
  node('mud', [0, 0, 0]);
  {
    const g = mergeGeometries(
        [
          [0, 0, 0.3, 0.3],
          [0.22, 0.17, 0.17, 0.2],
          [-0.24, 0.12, 0.15, 0.2],
          [0.06, -0.27, 0.19, 0.22],
          [-0.16, -0.2, 0.12, 0.18],
          [0.34, -0.1, 0.1, 0.16],
        ].map(([x, y, r, h]) => new T.IcosahedronGeometry(r, 1).scale(1, 1, h).translate(x, y, 0)),
      ),
      m = own('mud', new T.Mesh(g, new T.MeshStandardMaterial({ color: '#4a2f16', roughness: 0.55 })), 'mud');
    m.castShadow = true;
  }
  // For "Helps": four wooden boards that tip over a log, a slice of a tree to sit on, and four little ones. Both are one mesh each.
  const geo = () => b.take('all', 'blue').geometry,
    many = (g, m, n, name) => {
      const x = new T.InstancedMesh(g, m, n);
      x.castShadow = x.receiveShadow = true;
      x.frustumCulled = false;
      own('all', x, name);
      return x;
    };
  const keys = (() => {
    const { w, th, h } = KEYS;
    // Three planks side by side, each a little longer or shorter than its neighbour.
    const wide = (2 * w) / 3,
      planks = [
        ['#b27a40', 1.7, 1.66],
        ['#a06a34', 1.64, 1.72],
        ['#b98549', 1.67, 1.69],
      ].map(([color, back, front], i) => {
        const x = (i - 1) * wide,
          half = wide / 2 - 0.008;
        b.block(
          [
            [x - half, -th],
            [x + half, -th],
            [x + half, th - 0.05],
            [x - half, th - 0.05],
          ].flatMap(([px, y]) => [-back, front].map((z) => [px, y, z])),
          { bevel: 0.03 },
        );
        return [geo(), color];
      });
    b.box(0, th - 0.045, -1.18, 2 * w - 0.12, 0.09, 0.86, { bevel: 0.03 });
    const plate = geo();
    b.turned(
      [
        [0, -w - 0.12],
        [h - 0.17, -w - 0.12],
        [h - 0.12, -w - 0.07, 1],
        [h - 0.12, w + 0.07, 1],
        [h - 0.17, w + 0.12],
        [0, w + 0.12],
      ],
      10,
      { at: at(0, -0.12, 0, 0, 0, PI / 2) },
    );
    const bar = geo();
    b.turned(
      [
        [0.34, 0],
        [0.42, 0],
        [0.42, 0.05, 1],
        [0.36, 0.09, 1],
        [0, 0.09],
      ],
      10,
      { at: at(0, th - 0.05, 1.3) },
    );
    return many(...painted([...planks, [plate, '#8d9096'], [bar, '#5b3b1f'], [geo(), '#e8d2a2']]), 4, 'boards');
  })();
  const kid = (() => {
    const e = (x, y, z, r, sx = 1, sy = 1, sz = 1, d = 1) =>
      new T.IcosahedronGeometry(r, d).scale(sx, sy, sz).translate(x, y, z);
    const list = [
      [e(0, 0.3, 0, 0.3, 0.95, 1.1, 0.88, 1), '#efe3c4'],
      [e(0, 0.7, 0, 0.06, 1, 2, 1, 0), '#58a82a'],
    ];
    for (const s of [-1, 1])
      list.push(
        [e(s * 0.115, 0.38, 0.235, 0.055, 1, 1.35, 0.6), '#141014'],
        [e(s * 0.3, 0.22, 0.09, 0.09, 1, 1, 1), '#efe3c4'],
        [e(s * 0.1, 0.8, 0, 0.13, 1, 0.45, 0.6, 0), '#58a82a'],
      );
    const [g, m] = painted(list);
    return many(g.translate(0, 0.045, 0), m, 4, 'little ones');
  })();

  const scars = marks(nodes, parts);
  rub(parts);
  for (const p of parts) if (['mud', 'boards', 'little ones'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // The cap over his pin is gone: a torn rim, and the spring out for a look.
  broke.stump(
    { nodes, parts },
    { after: 'cap', parent: 'hub', at: [0, -PIN, 1.0], turn: broke.facing([0, 0, 1]) },
    (b, take) => {
      broke.torn(b, 0.38, { high: 0.42, n: 8, wide: 0.9, thick: 0.08, seed: 3 });
      take('brass', 'torn cap');
      broke.spring(b, { r: 0.16, high: 0.85, turns: 5, wire: 0.045, lean: 0.9 });
      take('steel', 'spring');
    },
  );
  return {
    nodes,
    parts,
    face,
    keys,
    kid,
    marks: scars,
    mounts: [{ node: 'hub', at: [0, -PIN, 1.3], r: 0.5, tool: 'cap' }],
    core: { node: 'hub', at: [0, 0, Z], r: 1.1 },
    sockets: [{ fx: 'stars', node: 'star', live: 'dizzy', o: { at: [0, 0, 0], r: 1.35, size: 0.32 } }],
  };
}
