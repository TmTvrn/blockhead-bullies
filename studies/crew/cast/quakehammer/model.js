// Quakehammer: one big red head-block with a steel slab under its chin, hung from a thick bent blue arm that grows out of a hip block on two wide boots.
// In profile a figure 7 with a brick at its tip: his whole head is the hammer.
//
// All joints hang on `all`; each is drawn in its OWN space and acting puts it where it belongs:
//   body (hip block; origin = the arm's axle), mast (fork for the axle, turns on the hip block), arm1 (axle to elbow, drawn hanging down -y), arm2 (elbow to wrist),
//   neck (bracket behind the head: pitches on the wrist's x axle), head (turns about z on the bracket's bearing; origin = wrist axle, the block stands in front of it),
//   slab (steel, under the chin, origin its own middle), wedgeL/R (brass, lock the slab on both sides: the mounts), thigh, shin, foot, ghostA/B (afterimages),
//   and for `Helps`: tile0/1 (finished path), loose0..2 (loose ground), kid (a small one).
import * as T from 'three';
import { Board, at, circle, cog } from '../../../bullies-v2/kit/solid.js';
import { screw, bolt } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { marks, rub } from './marks.js';
const { PI, abs } = Math;
export const BODY = [0, 2.1, -0.9],
  L1 = 2.4,
  L2 = 2.0,
  WRIST = [0, 4.7, 0.0]; // the axle in the hip block; the two links; the wrist at rest
export const HIPX = 1.02,
  HIPY = -0.72,
  HIPZ = 0.3,
  FOOTX = 1.9,
  FOOTZ = -0.45,
  ANKLE = 0.86,
  THIGH = 0.78,
  SHIN = 0.74,
  SOLE = [0.75, -1.0, 0.75, 1.8];
export const HEAD = [1.7, 1.3, 0.75, 3.55],
  MID = 2.15; // half width, half height, back and front of the block, measured from the wrist axle
export const SLAB = [2.1, 0.45, 1.5],
  SLABAT = [0, -1.75, MID],
  CHIN = 1.3,
  BOTTOM = 2.2,
  WEDGE = [1.72, 0.66, 0]; // half sizes; its middle from the wrist; wedge in the slab's space
export const CELL = 4.0,
  PATHZ = 3.85,
  PAVED = 0.2,
  HEAP = 0.62;
const flat = at(0, 0, 0, -PI / 2, 0, 0),
  side = at(0, 0, 0, 0, -PI / 2, 0); // drawn in [x, -z] lying down; drawn in [z, y] with depth = -x

export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board();
  const node = (name, p, parent = 'all') => nodes.push({ name, parent, at: p, shade: name });
  const add = (name, kind, label = kind, o = {}) => {
    const p = b.take(name, kind, label, o);
    parts.push(p);
    return p;
  };
  const own = (name, mesh, label) => {
    mesh.name = label;
    parts.push({ node: name, mesh, name: label });
    return mesh;
  };
  const fix = (make, name, p, o) => parts.push(...make(name, { at: p, ...o }));
  // Machined flat steel: brushed one way, bright only at the corners.
  const ground = (part, dir) => {
    const g = part.geometry,
      E = g.attributes.edge,
      n = E.count,
      a = new Float32Array(n * 3),
      d = new T.Vector3(...dir).normalize();
    for (let i = 0; i < n; i++) {
      d.toArray(a, i * 3);
      E.setX(i, 0.42);
    }
    g.setAttribute('axisdir', new T.BufferAttribute(a, 3));
    return part;
  };
  const X = [
      [0, 0, 0],
      [1, 0, 0],
    ],
    eight = (w, d, c, y, z = 0, x = 0) =>
      [
        [-w + c, -d],
        [w - c, -d],
        [w, -d + c],
        [w, d - c],
        [w - c, d],
        [-w + c, d],
        [-w, d - c],
        [-w, -d + c],
      ].map(([p, q]) => [x + p, y, z + q]);
  const cross = (r, x, y, z, s) => at(x, y, z, 0, 0, (-s * PI) / 2),
    drum = (y) => at(0, y, 0, 0, 0, PI / 2); // lathe standing out sideways; lathe lying along x
  const round = (r, y, n = 9) => circle(r, 2 * n, 0, y, PI / (2 * n));
  nodes.push({ name: 'all', at: [0, 0, 0], shade: 'all' });
  node('body', BODY);
  node('mast', BODY);
  node('arm1', [0, 4.3, -1.6]);
  node('arm2', [0, 4.7, 0]);
  node('neck', WRIST);
  node('head', WRIST);
  node(
    'slab',
    WRIST.map((v, i) => v + SLABAT[i]),
  );

  // ---- hip block: one blue casting, wide and short, its lower corners cut away for the legs
  b.block([...eight(1.3, 0.7, 0.2, -0.5), ...eight(1.3, 0.7, 0.2, -0.78), ...eight(0.92, 0.56, 0.16, -1.08)], {
    bevel: 0.055,
    band: 0.1,
  });
  add('body', 'blue', 'hip block');
  b.turned(
    [
      [0.62, -0.52],
      [0.62, -0.44, 1],
      [0.56, -0.4, 1],
      [0.3, -0.4],
    ],
    24,
  );
  add('body', 'black', 'turntable seat');
  for (const s of [-1, 1]) fix(bolt, 'body', [s * 0.62, -0.68, 0.7], { out: [0, 0, 1], r: 0.12, gap: false });

  // ---- axle fork
  b.block([...eight(1.02, 0.6, 0.2, -0.42), ...eight(1.02, 0.6, 0.2, -0.3), ...eight(0.94, 0.54, 0.18, -0.24)], {
    bevel: 0.035,
  });
  for (const s of [-1, 1])
    b.plate(
      [
        [-0.56, -0.36],
        [0.56, -0.36],
        ...circle(0.5, 14)
          .filter(([, y]) => y > -0.1)
          .sort((p, q) => Math.atan2(p[1] + 0.1, p[0]) - Math.atan2(q[1] + 0.1, q[0])),
      ],
      s * 0.78 - 0.17,
      s * 0.78 + 0.17,
      { at: side, bevel: 0.045, band: 0.08 },
    );
  add('mast', 'blue', 'axle fork');
  const cap = (r) => [
    [r * 0.8, 0],
    [r, 0.02, 1],
    [r, 0.1, 1],
    [r * 0.82, 0.16, 1],
    [r * 0.5, 0.17],
    [r * 0.45, 0.12],
    [0, 0.12],
  ];
  for (const s of [-1, 1]) b.turned(cap(0.34), 18, { at: cross(0, s * 0.94, 0, 0, s) });
  add('mast', 'brass', 'axle caps', { axis: X });

  // ---- the arm: two thick blue links, a red elbow
  b.turned(
    [
      [0.4, -0.58],
      [0.46, -0.54, 1],
      [0.46, 0.54, 1],
      [0.4, 0.58],
    ],
    20,
    { at: drum(0) },
  );
  b.block(
    [
      ...eight(0.48, 0.42, 0.12, -0.1),
      ...eight(0.55, 0.52, 0.14, -0.5),
      ...eight(0.55, 0.55, 0.14, -1.45),
      ...eight(0.66, 0.5, 0.14, -1.72),
    ],
    { bevel: 0.055, band: 0.1 },
  );
  for (const s of [-1, 1])
    b.plate(
      [
        ...circle(0.58, 18, 0, -L1)
          .filter(([, y]) => y < -L1 + 0.2)
          .sort((p, q) => Math.atan2(p[0], -(p[1] + L1)) - Math.atan2(q[0], -(q[1] + L1))),
        [0.5, -1.6],
        [-0.5, -1.6],
      ],
      s * 0.53 - 0.13,
      s * 0.53 + 0.13,
      { at: side, bevel: 0.04, band: 0.08 },
    );
  add('arm1', 'blue', 'lower arm');
  for (const s of [-1, 1])
    b.turned(
      [
        [0.6, 0],
        [0.7, 0.03, 1],
        [0.7, 0.15, 1],
        [0.6, 0.23, 1],
        [0.34, 0.24],
        [0.33, 0.2],
      ],
      8,
      { at: cross(0, s * 0.65, -L1, 0, s).multiply(at(0, 0, 0, 0, PI / 8, 0)) },
    );
  add('arm1', 'red', 'elbow caps');
  for (const s of [-1, 1])
    b.turned(
      [
        [0.32, 0.18],
        [0.32, 0.27, 1],
        [0.24, 0.33, 1],
        [0, 0.34],
      ],
      18,
      { at: cross(0, s * 0.65, -L1, 0, s) },
    );
  add('arm1', 'brass', 'elbow pin', {
    axis: [
      [0, -L1, 0],
      [1, 0, 0],
    ],
  });
  b.turned(
    [
      [0.44, -0.38],
      [0.5, -0.35, 1],
      [0.5, 0.35, 1],
      [0.44, 0.38],
    ],
    20,
    { at: drum(0) },
  );
  b.block(
    [
      ...eight(0.37, 0.46, 0.1, -0.15),
      ...eight(0.37, 0.46, 0.1, -0.52),
      ...eight(0.5, 0.5, 0.14, -0.76),
      ...eight(0.5, 0.48, 0.14, -1.24),
      ...eight(0.33, 0.36, 0.1, -1.52),
      ...eight(0.33, 0.33, 0.1, -1.8),
    ],
    { bevel: 0.05, band: 0.09 },
  );
  b.turned(
    [
      [0.36, -0.34],
      [0.41, -0.31, 1],
      [0.41, 0.31, 1],
      [0.36, 0.34],
    ],
    20,
    { at: drum(-L2) },
  );
  add('arm2', 'blue', 'upper arm');

  // ---- bracket: two ears on the wrist axle, a ratchet wheel, the bearing in the middle of the head's back
  for (const s of [-1, 1])
    b.plate(
      [
        [0.5, -0.5],
        [0.5, 0.5],
        ...circle(0.44, 16)
          .filter(([z]) => z < 0.12)
          .sort((p, q) => Math.atan2(p[1], -p[0]) - Math.atan2(q[1], -q[0]))
          .reverse(),
      ],
      s * 0.52 - 0.14,
      s * 0.52 + 0.14,
      { at: side, bevel: 0.035, band: 0.07 },
    );
  b.turned(
    [
      [0.5, 0.4],
      [0.84, 0.42, 1],
      [0.84, 0.52, 1],
      [0.5, 0.52],
    ],
    24,
    { at: at(0, 0, 0, PI / 2) },
  );
  add('neck', 'blue', 'wrist ears');
  b.plate(cog(16, 0.84, 0.95), 0.5, 0.64, { bevel: 0.025 });
  for (const s of [-1, 1]) b.turned(cap(0.27), 16, { at: cross(0, s * 0.65, 0, 0, s) });
  add('neck', 'brass', 'ratchet wheel');
  b.turned(
    [
      [0.7, 0.6],
      [0.7, 0.78],
    ],
    24,
    { at: at(0, 0, 0, PI / 2) },
  );
  add('neck', 'black', 'bearing');

  // ---- the head: one cast block
  const [W, H, B, F0] = HEAD;
  b.block(
    [
      ...eight(W - 0.1, 1.3, 0.24, -H, MID),
      ...eight(W, 1.4, 0.26, -H + 0.16, MID),
      ...eight(W, 1.4, 0.26, H - 0.24, MID),
      ...eight(W - 0.2, 1.2, 0.22, H, MID),
    ],
    { bevel: 0.06, band: 0.11 },
  );
  // cast lid on the crown and ribs on the back corners: thick, few
  b.block([...eight(1.12, 0.78, 0.2, H - 0.04, MID - 0.05), ...eight(1.04, 0.7, 0.18, H + 0.1, MID - 0.05)], {
    bevel: 0.04,
    band: 0.08,
  });
  b.turned(
    [
      [0.8, 0],
      [1.12, 0.0, 1],
      [1.06, 0.1, 1],
      [0.8, 0.1],
    ],
    8,
    { at: at(0, 0, B + 0.01, -PI / 2).multiply(at(0, 0, 0, 0, PI / 8, 0)) },
  );
  add('head', 'red', 'head block');
  for (const [x, z] of [
    [-0.86, -0.55],
    [0.86, -0.55],
    [-0.86, 0.45],
    [0.86, 0.45],
  ])
    fix(bolt, 'head', [x, H + 0.1, MID + z], { out: [0, 1, 0], r: 0.1, gap: false });
  b.block([...eight(1.24, 0.92, 0.2, -H - 0.02, MID), ...eight(1.24, 0.92, 0.2, -H + 0.1, MID)], { bevel: 0.02 });
  for (const s of [-1, 1]) b.box(s * 1.69, -1.0, MID, 0.05, 0.36, 0.52, { bevel: 0.01 });
  add('head', 'black', 'groove');
  const S = 1.14,
    c = 0.25,
    plate = (s) => [
      [-s + c, -s],
      [s - c, -s],
      [s, -s + c],
      [s, s - c],
      [s - c, s],
      [-s + c, s],
      [-s, s - c],
      [-s, -s + c],
    ],
    F = at(0, -0.02, F0);
  b.plate(plate(S * 0.96), -0.1, 0.03, { at: F, bevel: 0.03 });
  add('head', 'black', 'mount');
  b.plate(plate(S), 0.02, 0.19, { at: F, bevel: 0.06, band: 0.09 });
  add('head', 'yellow', 'face plate');
  [
    [-0.9, 0.9],
    [0.9, 0.9],
    [-0.9, -0.9],
    [0.9, -0.9],
  ].forEach(([x, y], i) =>
    fix(screw, 'head', [x, y - 0.02, F0 + 0.19], { out: [0, 0, 1], r: 0.1, spin: 0.4 + i * 1.3, n: 14 }),
  );
  nodes.push({ name: 'face', parent: 'head', at: [0, 0, F0 + 0.19], shade: 'head' });
  const face = makeFace('saw', { node: 'head', size: 2.2, z: F0 + 0.19 }); // on the head itself: burst.js throws one piece per joint, and eyes and mouth must stay in their plate
  parts.push(...face.parts);

  // ---- the hammer: a forged steel slab with blunt corners, a lug on each side that stands up beside the head
  const [w, h, d] = SLAB;
  b.block(
    [
      ...eight(w - 0.16, d - 0.14, 0.4, -h),
      ...eight(w, d, 0.46, -h + 0.17),
      ...eight(w, d, 0.46, h - 0.1),
      ...eight(w - 0.08, d - 0.07, 0.42, h),
    ],
    { bevel: 0.055, band: 0.09 },
  );
  for (const s of [-1, 1])
    for (const z of [-0.42, 0.42]) b.box(s * 1.885, h + 0.2, z, 0.29, 0.5, 0.26, { bevel: 0.03 });
  for (const s of [-1, 1]) b.box(s * 1.885, h + 0.51, 0, 0.29, 0.2, 1.1, { bevel: 0.04 });
  {
    // sides brushed level like the toe caps; the striking face below has no grain of its own (axis 0): ground iron with a honed, chewed rim and the round prints of marks.js
    const g = add('slab', 'steel', 'steel slab').geometry,
      N = g.attributes.normal,
      A = new Float32Array(N.count * 3);
    for (let i = 0; i < N.count; i++) {
      const x = N.getX(i),
        y = N.getY(i),
        z = N.getZ(i),
        l = Math.hypot(x, z);
      if (y < -0.75) continue;
      g.attributes.edge.setX(i, g.attributes.edge.getX(i) * 0.45);
      A[i * 3] = l > 0.6 ? z / l : 1;
      A[i * 3 + 2] = l > 0.6 ? -x / l : 0;
    }
    g.setAttribute('axisdir', new T.BufferAttribute(A, 3));
  }
  // the wedges: thick outside, thin where they bite into the head. Drawn for the left (+x), origin where they enter
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    node('wedge' + n, [s * WEDGE[0], WRIST[1] + SLABAT[1] + WEDGE[1], WRIST[2] + MID]);
    b.block(
      [
        [-0.12, 0.12, 0.17],
        [0.5, 0.17, 0.26],
      ].flatMap(([x, y, z]) => [-1, 1].flatMap((i) => [-1, 1].map((j) => [s * x, i * y, j * z]))),
      { bevel: 0.03, band: 0.06 },
    );
    b.box(s * 0.56, 0, 0, 0.26, 0.52, 0.7, { bevel: 0.05, band: 0.08 });
    add('wedge' + n, 'brass', 'wedge');
  }

  // ---- legs: two thick blue columns going outwards, knees out like a sumo, long cast boots
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const A = 'thigh' + n,
      K = 'shin' + n,
      C = 'foot' + n;
    node(A, [s * HIPX, 1.4, -0.5]);
    node(K, [s * 1.6, 1.2, 0]);
    node(C, [s * FOOTX, 0, FOOTZ]);
    b.turned(
      [
        [0.32, -0.36],
        [0.38, -0.33, 1],
        [0.38, 0.33, 1],
        [0.32, 0.36],
      ],
      18,
      { at: drum(0) },
    );
    b.block([...eight(0.34, 0.34, 0.09, -0.02), ...eight(0.38, 0.4, 0.1, -0.34), ...eight(0.34, 0.34, 0.09, -0.62)], {
      bevel: 0.05,
      band: 0.08,
    });
    b.turned(
      [
        [0.32, -0.38],
        [0.38, -0.35, 1],
        [0.38, 0.35, 1],
        [0.32, 0.38],
      ],
      18,
      { at: drum(-THIGH) },
    );
    add(A, 'blue', 'thigh');
    b.turned(
      [
        [0, -0.46],
        [0.14, -0.46, 1],
        [0.19, -0.42, 1],
        [0.19, 0.42, 1],
        [0.14, 0.46, 1],
        [0, 0.46],
      ],
      14,
      { at: drum(-THIGH) },
    );
    add(A, 'steel', 'knee pin', { axis: X });
    b.block([...eight(0.3, 0.3, 0.08, -0.14), ...eight(0.37, 0.38, 0.1, -0.3), ...eight(0.33, 0.34, 0.09, -0.58)], {
      bevel: 0.05,
      band: 0.08,
    });
    add(K, 'blue', 'shin');
    b.turned(
      [
        [0, -SHIN - 0.24],
        [0.15, -SHIN - 0.2],
        [0.25, -SHIN - 0.04],
        [0.23, -SHIN + 0.1],
        [0.23, -0.52],
      ],
      16,
    );
    add(K, 'black', 'ankle');
    const [w, heel, mid, toe] = SOLE,
      foot = (g, y, nose = 0.8, h = 0) => [
        [-w + g, y, heel + g],
        [w - g, y, heel + g],
        [w - g, y, mid],
        [(w - g) * nose, y, toe - g - h],
        [-(w - g) * nose, y, toe - g - h],
        [-w + g, y, mid],
      ];
    b.plate(
      foot(0, 0).map(([a, , z]) => [a, -z]),
      0.045,
      0.16,
      { at: flat, bevel: 0.025 },
    );
    for (let i = 0; i < 4; i++) b.box(0, 0.035, -0.7 + i * 0.6, w * 1.5, 0.07, 0.34, { bevel: 0.015 });
    add(C, 'black', 'sole');
    b.block(
      [
        ...foot(0.02, 0.15),
        ...[
          [-1, 0.62],
          [1, 0.62],
          [1, -0.86],
          [-1, -0.86],
        ].map(([i, z]) => [i * (w - 0.13), 0.66, z]),
      ],
      { bevel: 0.06, band: 0.1 },
    );
    b.block([...eight(0.52, 0.56, 0.13, 0.62, -0.08), ...eight(0.54, 0.58, 0.13, 0.86, -0.08)], {
      bevel: 0.05,
      band: 0.08,
    });
    add(C, 'blue', 'boot');
    b.block(
      [
        [-1, 0.92],
        [1, 0.92],
      ].flatMap(([i, z]) => [
        [i * (w + 0.0), 0.16, z],
        [i * (w - 0.07), 0.55, z - 0.04],
        [i * (w + 0.02) * 0.8, 0.16, toe + 0.02],
        [i * (w - 0.07) * 0.8, 0.4, toe - 0.09],
      ]),
      { bevel: 0.06 },
    );
    ground(add(C, 'steel', 'toe cap'), [1, 0, 0]);
    b.turned(
      [
        [0.4, 0.85],
        [0.4, 0.89, 1],
        [0.35, 0.92, 1],
        [0.2, 0.91],
      ],
      18,
      { at: at(0, 0, -0.08) },
    );
    add(C, 'black', 'cuff');
  }

  // ---- afterimages of the ringing hammer
  const paint = (hex, name = 'steel') => {
    const g = b.take('all', name).geometry,
      k = new T.Color(hex),
      C = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < C.length; i += 3) k.toArray(C, i);
    g.setAttribute('color', new T.BufferAttribute(C, 3));
    return g;
  };
  const join = (list) => {
    const P = [],
      N = [],
      C = [];
    for (const g0 of list) {
      const g = g0.toNonIndexed();
      P.push(...g.attributes.position.array);
      N.push(...g.attributes.normal.array);
      C.push(...g.attributes.color.array);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    return g;
  };
  const thin = new T.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    roughness: 0.6,
  });
  for (const n of ['ghostA', 'ghostB']) {
    node(n, WRIST);
    const l = [];
    b.block(
      [
        ...eight(W - 0.02, 1.38, 0.26, -H, MID),
        ...eight(W - 0.02, 1.38, 0.26, H - 0.2, MID),
        ...eight(W - 0.2, 1.2, 0.22, H, MID),
      ],
      { bevel: 0.03 },
    );
    l.push(paint('#c4161c'));
    b.block([...eight(w - 0.02, d - 0.02, 0.45, -BOTTOM, MID), ...eight(w - 0.02, d - 0.02, 0.45, -CHIN, MID)], {
      bevel: 0.03,
    });
    l.push(paint('#b9bec6'));
    b.plate(plate(S), 0.02, 0.18, { at: F, bevel: 0.03 });
    l.push(paint('#f2b31c'));
    const m = new T.Mesh(join(l), thin);
    m.castShadow = false;
    m.renderOrder = 5;
    own(n, m, 'afterimage');
  }

  // ---- a new path for later: paved stones, heaps of loose ground, and a small one who tries out every stone
  const stone = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }),
    stuff = (n, list, label = 'path') => {
      const m = new T.Mesh(join(list), stone);
      m.castShadow = m.receiveShadow = true;
      own(n, m, label);
    };
  let seed = 77;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const i of [0, 1]) {
    node('tile' + i, [0, 0, PATHZ]);
    const l = [];
    for (const [x, z, a, e] of [
      [-1.3, -0.76, 1.28, 1.46],
      [0.02, -0.92, 1.28, 1.14],
      [1.33, -0.7, 1.28, 1.56],
      [-1.3, 0.78, 1.28, 1.54],
      [0.02, 0.64, 1.28, 1.86],
      [1.33, 0.86, 1.28, 1.46],
    ]) {
      b.box(x, PAVED / 2, z, a - 0.07, PAVED, e - 0.07, { bevel: 0.04 });
      l.push(paint(['#d9bf94', '#cdb084', '#e0c9a2'][floor3(x + z)]));
    }
    b.box(0, 0.05, 0, CELL, 0.1, 3.2, { bevel: 0.02 });
    l.push(paint('#8a6a45'));
    stuff('tile' + i, l);
  }
  for (const i of [0, 1, 2]) {
    node('loose' + i, [0, 0, PATHZ]);
    const l = [];
    seed = 77;
    /* all heaps alike: when `Helps` begins again each takes the place of the one before */ for (
      let k = 0;
      k < 19;
      k++
    ) {
      const x = -1.6 + (k % 5) * 0.8 + 0.3 * (rnd() - 0.5),
        z = -1.2 + Math.floor(k / 5) * 0.8 + 0.3 * (rnd() - 0.5),
        r = 0.36 + 0.2 * rnd(),
        y = 0.2 + 0.24 * rnd(),
        o = at(x, y, z, 1.1 * (rnd() - 0.5), 3 * rnd(), 1.1 * (rnd() - 0.5));
      b.block(
        [
          [1, 0.8, -0.55],
          [0.72, 0.62, 0.5],
        ].flatMap(([p, q, h]) =>
          [
            [-1, -0.7],
            [0.75, -1],
            [1, 0.6],
            [-0.6, 1],
          ].map(([i, j]) => [i * p * r, h * r, j * q * r]),
        ),
        { bevel: 0.045, at: o },
      );
      l.push(paint(['#9a7448', '#b58c5a', '#87643d'][k % 3]));
    }
    for (const g of l) {
      const P = g.attributes.position;
      for (let k = 0; k < P.count; k++) P.setY(k, Math.max(P.getY(k), 0.01));
    }
    stuff('loose' + i, l);
  }
  node('kid', [0, 0, PATHZ]);
  {
    const l = [];
    b.block([...eight(0.46, 0.4, 0.08, 0.28), ...eight(0.5, 0.44, 0.09, 1.1)], { bevel: 0.045 });
    l.push(paint('#cf2a26'));
    b.plate(
      plate(0.38 / 1)
        .map(([x, y]) => [Math.sign(x) * Math.min(abs(x), 0.36), Math.sign(y) * Math.min(abs(y), 0.36)])
        .filter((p, i, q) => q.findIndex((r) => r[0] === p[0] && r[1] === p[1]) === i),
      0,
      0.09,
      { at: at(0, 0.7, 0.42), bevel: 0.03 },
    );
    l.push(paint('#f2b31c'));
    for (const s of [-1, 1]) {
      b.plate(
        [
          [-0.08, -0.09],
          [0.08, -0.09],
          [0.08, 0.05],
          [0, 0.11],
          [-0.08, 0.05],
        ],
        0,
        0.02,
        { at: at(s * 0.16, 0.8, 0.51), bevel: 0.005 },
      );
      b.box(s * 0.25, 0.15, 0.06, 0.36, 0.3, 0.6, { bevel: 0.05 });
    }
    const mix = b.take('all', 'x').geometry;
    const P = mix.attributes.position,
      C = new Float32Array(P.count * 3),
      k1 = new T.Color('#14100f'),
      k2 = new T.Color('#2456b8');
    for (let i = 0; i < P.count; i++) (P.getY(i) > 0.5 ? k1 : k2).toArray(C, i * 3);
    mix.setAttribute('color', new T.BufferAttribute(C, 3));
    l.push(mix);
    b.plate(
      [
        [-0.2, 0.05],
        [0, -0.1],
        [0.2, 0.05],
        [0.1, 0.02],
        [0, -0.03],
        [-0.1, 0.02],
      ].reverse(),
      0,
      0.02,
      { at: at(0, 0.56, 0.51), bevel: 0.004 },
    );
    l.push(paint('#14100f'));
    stuff('kid', l, 'small one');
  }

  const worn = marks(nodes, parts);
  rub(parts);
  for (const p of parts) if (['afterimage', 'path'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  return {
    nodes,
    parts,
    face,
    thin,
    marks: worn,
    mounts: ['L', 'R'].map((n, i) => ({ node: 'wedge' + n, at: [i ? -0.45 : 0.45, 0, 0], r: 0.45 })),
    core: { node: 'face', at: [0, 0, 0], r: 1.2 },
    sockets: [{ fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 1.9, MID], r: 1.7, size: 0.36 } }],
  };
}
const floor3 = (v) => ((Math.round(v * 1.7) % 3) + 3) % 3;
