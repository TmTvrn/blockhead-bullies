// Mantis: a fencing master with perfect manners. A tall, narrow, upright block with a big face, on two strong legs in fencing stance, one
// long sickle blade raised beside him, and the other arm politely behind his back. The second blade is back there. It has no manners at all.
// Joints: all > hip (turns side-on under him) ; all > body (waist) > uarm0/1, farm0/1, blade0/1 ; all > thigh0/1, shin0/1, foot0/1. 0 is his right (-x), 1 his left.
// How to disarm him: the brass wrist pin at the root of each blade (`mounts`). While he bows, it stands still beside him.
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, bolt, pin, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { glass } from '../../kit/stuff.js';
import { marks, rub } from './marks.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cable, facing, strands, stump, torn } from '../../kit/broken.js';
const { sin, cos, max, min, sqrt, PI } = Math,
  both = [-1, 1],
  ZX = -PI / 2;
// Bottom of the block when he stands; its height; shoulders in the block's frame; arm bones; hips; leg bones; ankle; tip of a blade.
export const MID = 2.75,
  HIGH = 3.6,
  ARM = [1.9, 2.0, 0.1],
  UP = 1.5,
  FORE = 1.55,
  HIP = [0.72, -0.42],
  THIGH = 1.25,
  SHIN = 1.25,
  ANKLE = 0.5,
  TIP = [0, 2.72, 1.62];
const oct = (w, d, c, y, x = 0, z = 0) =>
  both.flatMap((e) =>
    both.flatMap((f) => [
      [x + e * (w - c), y, z + f * d],
      [x + e * w, y, z + f * (d - c)],
    ]),
  );

export function makeModel() {
  const nodes = [
      { name: 'all', at: [0, 0, 0] },
      { name: 'hip', parent: 'all', at: [0, MID, 0], turn: [0, -0.6, 0] },
      { name: 'body', parent: 'all', at: [0, MID, 0] },
    ],
    parts = [],
    b = new Board(),
    take = (...a) => parts.push(b.take(...a));
  body(b, nodes, parts, take);
  both.forEach((s, i) => {
    arm(b, nodes, parts, take, s, i);
    leg(b, nodes, parts, take, s, i);
  });
  const face = makeFace('bomb', { node: 'body', size: 1.98, y: 2.28, z: 1.2 });
  parts.push(...face.parts);
  melon(nodes, parts);
  const scars = marks(nodes, parts);
  rub(parts);
  // The wrist without its blade: a torn cuff and the cable that used to pull.
  for (const [i, s] of [
    [0, 1],
    [1, -1],
  ])
    stump(
      { nodes, parts },
      { after: 'blade' + i, parent: 'farm' + i, at: [0, -1.5, 0], turn: facing([0.1 * s, -1, 0.1], [0, 0, 1]) },
      (b, take) => {
        b.turned(
          [
            [0.2, -0.2],
            [0.3, -0.18, 1],
            [0.3, 0, 1],
            [0.2, 0.02],
          ],
          14,
        );
        torn(b, 0.28, { y: -0.03, high: 0.34, n: 7, wide: 0.8, thick: 0.05, seed: i + 4 });
        take('brass', 'torn cuff');
        const l = [
          [0, -0.05, 0],
          [0.02, 0.34, 0.02],
          [s * 0.12, 0.6, 0.1],
          [s * 0.36, 0.74, 0.16],
        ];
        cable(b, l, 0.07);
        take('blue', 'cable');
        strands(b, l, 0.07);
        take('steel', 'strands');
      },
    );
  return {
    nodes,
    parts,
    face,
    marks: scars,
    core: { node: 'body', at: [0, 2.28, 1.2], r: 1.05 },
    mounts: [0, 1].map((i) => ({ node: 'blade' + i, at: [0, 0, 0], r: 0.45 })),
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 4.3, 0], r: 1.5, size: 0.4 } }],
  };
}

function body(b, nodes, parts, take) {
  // Two halves, pressed together along a dead straight seam, like a coat buttoned up to the chin.
  for (const s of both) {
    const w = 1.32,
      d = 1.02,
      c = 0.2,
      half = (y, k) => [
        [s * 0.025, y, -d + k],
        [s * 0.025, y, d - k],
        [s * (w - c - k), y, d - k],
        [s * (w - k), y, d - c - k],
        [s * (w - k), y, -d + c + k],
        [s * (w - c - k), y, -d + k],
      ];
    b.block([...half(0, 0.16), ...half(0.3, 0), ...half(HIGH - 0.16, 0), ...half(HIGH, 0.14)], { bevel: 0.06 });
  }
  take('body', 'red', 'coat');
  b.box(0, HIGH / 2, 0, 0.3, HIGH - 0.2, 1.9, { bevel: 0.02 });
  b.turned(
    [
      [0.5, -0.25],
      [0.86, -0.22, 1],
      [0.86, 0.04],
    ],
    24,
  );
  take('body', 'black', 'seam and waist');
  const cut = (w, h, k) => [
    [-w + k, -h],
    [w - k, -h],
    [w, -h + k],
    [w, h - k],
    [w - k, h],
    [-w + k, h],
    [-w, h - k],
    [-w, -h + k],
  ];
  b.plate(
    cut(1.07, 1.06, 0.12).map(([x, y]) => [x, y + 2.28]),
    0.98,
    1.2,
    { bevel: 0.05, band: 0.05 },
  );
  take('body', 'yellow', 'face plate');
  [
    [-0.93, 1.36],
    [0.93, 1.36],
    [-0.93, 3.2],
    [0.93, 3.2],
  ].forEach(([x, y], i) => parts.push(...screw('body', { at: [x, y, 1.2], r: 0.09, spin: i * 1.2 + 0.2, n: 12 })));
  for (const y of [0.42, 0.86])
    parts.push(...bolt('body', { at: [0.32, y, 1.02], out: [0, 0, 1], r: 0.12, gap: false })); // the buttons of the coat
  for (const s of both)
    b.turned(
      [
        [0.5, -0.2],
        [0.5, 0.06, 1],
        [0.44, 0.12, 1],
        [0.33, 0.14],
        [0.33, 0.5],
        [0, 0.5],
      ],
      18,
      { at: at(s * 1.3, ARM[1], ARM[2], 0, 0, (-s * PI) / 2) },
    );
  take('body', 'black', 'shoulder cups');
  const k = key('bomb', { parent: 'body', at: [0, 0.75, -1.02], out: [0, 0, -1], size: 1.3 });
  nodes.push(k.node);
  parts.push(...k.parts);
  b.block([...oct(0.98, 0.72, 0.2, -0.24), ...oct(1.02, 0.76, 0.2, -0.5), ...oct(0.7, 0.55, 0.2, -0.78)], {
    bevel: 0.06,
  });
  take('hip', 'blue', 'hips');
  b.turned(
    [
      [0, -0.3],
      [0.74, -0.3],
      [0.74, -0.1, 1],
      [0.6, -0.04, 1],
      [0, -0.04],
    ],
    24,
  );
  take('hip', 'black', 'waist ring');
}

function arm(b, nodes, parts, take, s, i) {
  const n = (x) => x + i,
    turned = { at: at(0, 0, 0, 0, PI / 2, 0) };
  nodes.push(
    { name: n('uarm'), parent: 'body', at: [s * ARM[0], ARM[1], ARM[2]], shade: n('u') },
    { name: n('farm'), parent: 'body', at: [s * ARM[0], ARM[1] - UP, ARM[2]], shade: n('w') },
    { name: n('blade'), parent: 'body', at: [s * ARM[0], ARM[1] - UP, ARM[2] + FORE], shade: n('b') },
  );
  b.turned(
    [
      [0, -0.44],
      [0.24, -0.38],
      [0.42, -0.14],
      [0.44, 0],
      [0.38, 0.24],
      [0.2, 0.4],
      [0, 0.44],
    ],
    18,
  );
  b.block(
    [
      ...oct(0.27, 0.27, 0.1, -0.3),
      ...oct(0.36, 0.36, 0.12, -0.6),
      ...oct(0.36, 0.36, 0.12, -UP + 0.42),
      ...oct(0.28, 0.28, 0.1, -UP + 0.24),
    ],
    { bevel: 0.045 },
  );
  b.plate(circle(0.3, 14, 0, -UP), -0.17, 0.17, { ...turned, bevel: 0.03 });
  b.box(0, -UP + 0.22, 0, 0.32, 0.3, 0.44, { bevel: 0.02 });
  take(n('uarm'), 'blue', 'upper arm');
  for (const e of both) {
    b.plate(circle(0.34, 14), e > 0 ? 0.19 : -0.37, e > 0 ? 0.37 : -0.19, { ...turned, bevel: 0.03 });
  }
  b.block(
    [
      ...oct(0.36, 0.33, 0.1, -0.22),
      ...oct(0.41, 0.4, 0.14, -0.56),
      ...oct(0.41, 0.4, 0.14, -FORE + 0.5),
      ...oct(0.3, 0.3, 0.1, -FORE + 0.32),
    ],
    { bevel: 0.05 },
  );
  take(n('farm'), 'red', 'forearm');
  b.turned(
    [
      [0, -FORE - 0.02],
      [0.2, -FORE - 0.02, 1],
      [0.22, -FORE + 0.12],
      [0.22, -FORE + 0.4],
    ],
    14,
  );
  take(n('farm'), 'black', 'wrist');
  parts.push(...pin(n('farm'), { from: [-0.38, 0, 0], to: [0.38, 0, 0], caps: 0.16, r: 0.1, bare: true, n: 10 }));
  // The blade: steel spine, clear green resin, ground steel edge. It grows up from the wrist and bends forward; the edge is on the inside.
  const N = 13,
    R = 2.75,
    arc = (k, w) => {
      const a = -0.06 + k * 1.3;
      return [R - 0.36 - (R - w) * cos(a), (R - w) * sin(a) + 0.12];
    },
    wide = (k) => 1.57 * (0.72 + 0.28 * sin(min(1, k * 2.2) * PI * 0.5)) * (1 - k ** 3),
    strip = (from, to, k0 = 0.1, k1 = 1) => {
      const K = Array.from({ length: N + 1 }, (_, j) => k0 + ((k1 - k0) * j) / N);
      return [...K.map((k) => arc(k, from(k))), ...K.reverse().map((k) => arc(k, to(k)))];
    },
    side = { at: at(0, 0, 0, 0, -PI / 2, 0) };
  const back = (k) => 0.3 * (1 - 0.35 * k) * sqrt(max(0.012, 1 - k ** 5)),
    edge = (k) => max(back(k) + 0.02, wide(k) - 0.24 * (1 - k * 0.5));
  b.plate(
    strip(() => 0, back),
    -0.2,
    0.2,
    { ...side, bevel: 0.05 },
  );
  b.plate(
    strip(edge, (k) => max(wide(k), back(k) + 0.05), 0.12, 0.93),
    -0.07,
    0.07,
    { ...side, bevel: 0.03 },
  );
  take(n('blade'), 'steel', 'spine and edge');
  const g = new T.ExtrudeGeometry(
      new T.Shape(
        strip(
          (k) => back(k) - 0.08,
          (k) => edge(k) + 0.07,
          0.12,
          0.84,
        ).map((p) => new T.Vector2(...p)),
      ),
      {
        depth: 0.2,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.02,
        bevelSegments: 2,
        curveSegments: 1,
        steps: 1,
      },
    )
      .translate(0, 0, -0.1)
      .rotateY(-PI / 2),
    resin = glass(g, { tint: '#35c914', strength: 1.2 });
  resin.name = 'resin';
  parts.push({ node: n('blade'), name: 'resin', mesh: resin });
  b.block(
    [
      [-0.2, 0.62],
      [0.52, 0.56],
      [0.42, 0.12],
      [-0.3, 0.12],
      [-0.34, 0.3],
    ].flatMap(([z, y]) => both.map((e) => [e * 0.24, y, z])),
    { bevel: 0.05 },
  );
  take(n('blade'), 'black', 'blade foot');
  b.turned(
    [
      [0, -0.44],
      [0.28, -0.44, 1],
      [0.34, -0.38, 1],
      [0.34, -0.22, 1],
      [0.3, -0.2],
      [0.3, 0.2],
      [0.34, 0.22, 1],
      [0.34, 0.38, 1],
      [0.28, 0.44, 1],
      [0, 0.44],
    ],
    18,
    { at: at(0, 0, 0, 0, 0, PI / 2) },
  );
  take(n('blade'), 'brass', 'wrist pin', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });
}

function leg(b, nodes, parts, take, s, i) {
  const n = (x) => x + i,
    turned = { at: at(0, 0, 0, 0, PI / 2, 0) };
  nodes.push(
    { name: n('thigh'), parent: 'all', at: [s * HIP[0], MID + HIP[1], 0], shade: n('t') },
    { name: n('shin'), parent: 'all', at: [s * HIP[0], ANKLE + SHIN, 0.3], shade: n('s') },
    { name: n('foot'), parent: 'all', at: [s * 0.8, ANKLE, 0], shade: n('f') },
  );
  b.turned(
    [
      [0, -0.44],
      [0.3, -0.34],
      [0.45, -0.08],
      [0.43, 0.14],
      [0.2, 0.38],
      [0, 0.42],
    ],
    16,
  );
  b.block([...oct(0.43, 0.42, 0.15, -0.2), ...oct(0.54, 0.52, 0.18, -0.5), ...oct(0.43, 0.43, 0.14, -THIGH + 0.24)], {
    bevel: 0.05,
  });
  b.plate(circle(0.33, 14, 0, -THIGH), -0.2, 0.2, { ...turned, bevel: 0.03 });
  take(n('thigh'), 'blue', 'thigh');
  for (const e of both)
    b.plate(circle(0.37, 14), e > 0 ? 0.22 : -0.41, e > 0 ? 0.41 : -0.22, { ...turned, bevel: 0.03 });
  b.block([...oct(0.47, 0.42, 0.14, -0.2), ...oct(0.56, 0.52, 0.18, -0.56), ...oct(0.42, 0.42, 0.14, -SHIN + 0.24)], {
    bevel: 0.05,
  });
  take(n('shin'), 'blue', 'shin');
  b.block(
    [
      [0.3, 0.38, 0.9],
      [-0.42, 0.42, 1],
      [0.2, 0.58, 0.7],
      [-0.32, 0.62, 0.8],
    ].flatMap(([y, z, x]) => both.map((e) => [e * x * 0.46, y, z])),
    { bevel: 0.045 },
  );
  take(n('shin'), 'red', 'knee cap');
  b.turned(
    [
      [0, -SHIN],
      [0.24, -SHIN],
      [0.24, -SHIN + 0.34],
    ],
    12,
  );
  take(n('shin'), 'black', 'ankle');
  const Y = (y) => y - ANKLE,
    plan = (w, back, mid, tip, y, nose = 0.7) =>
      both.flatMap((e) => [
        [e * w, Y(y), back],
        [e * w, Y(y), mid],
        [e * w * nose, Y(y), tip],
      ]);
  b.plate(
    [
      [-0.62, -0.72],
      [0.62, -0.72],
      [0.62, 0.74],
      [0.44, 1.18],
      [-0.44, 1.18],
      [-0.62, 0.74],
    ].map(([x, z]) => [x, -z]),
    Y(0),
    Y(0.14),
    { at: at(0, 0, 0, ZX, 0, 0), bevel: 0.03 },
  );
  take(n('foot'), 'black', 'sole');
  b.block(
    [
      ...plan(0.59, -0.69, 0.7, 1.12, 0.12),
      ...plan(0.57, -0.66, 0.66, 1.05, 0.36),
      ...plan(0.42, -0.48, 0.24, 0.42, 0.66, 0.85),
    ],
    { bevel: 0.055 },
  );
  take(n('foot'), 'blue', 'boot');
  b.block(
    both.flatMap((e) => [
      [e * 0.44, Y(0.13), 1.18],
      [e * 0.44, Y(0.42), 1.13],
      [e * 0.38, Y(0.55), 0.78],
      [e * 0.55, Y(0.13), 0.94],
    ]),
    { bevel: 0.04 },
  );
  take(n('foot'), 'blue', 'toe cap');
}

// Only while he helps: a melon on a stump, in three pieces that fit together, and a plate for the guest. Cut faces look along x.
function melon(nodes, parts) {
  const R = 0.92,
    GREEN = '#2c9a1c',
    DARK = '#12601a',
    PALE = '#d9efb0',
    RED = '#f0402f',
    SEED = '#1a1210',
    col = new T.Color(),
    own = (name, l) => {
      nodes.push({ name, parent: 'all', at: [0, 0, 0] });
      const m = new T.Mesh(mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g))), skin);
      m.name = name;
      m.castShadow = m.receiveShadow = true;
      m.userData.stays = true;
      parts.push({ node: name, name, mesh: m });
    };
  const skin = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.3 }),
    tint = (g, f) => {
      g.deleteAttribute('uv');
      const P = g.attributes.position,
        a = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) col.set(f(P.getX(i), P.getY(i), P.getZ(i))).toArray(a, i * 3);
      g.setAttribute('color', new T.BufferAttribute(a, 3));
      return g;
    };
  const rad = (x) => R * sqrt(max(0, 1 - (x / 1.12) ** 2)),
    piece = (x0, x1) => {
      const l = [],
        n = 8,
        out = [];
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n;
        l.push(new T.Vector2(max(0.0001, rad(x)), -x));
      }
      const turn = (g) => g.rotateZ(PI / 2); // lathe about y, then y goes to -x
      out.push(
        tint(turn(new T.LatheGeometry(l.reverse(), 32)).toNonIndexed(), (x, y, z) =>
          Math.floor(((Math.atan2(z, y) / PI + 1) * 16 + 0.01) / 1) % 4 === 0 ? DARK : GREEN,
        ),
      );
      for (const [x, e] of [
        [x0, -1],
        [x1, 1],
      ]) {
        const r = rad(x);
        if (r < 0.05) continue;
        const face = (r0, r1, c) =>
          out.push(tint(new T.RingGeometry(r0, r1, 32, 1).rotateY((e * PI) / 2).translate(x, 0, 0), () => c));
        face(0, r * 0.84, RED);
        face(r * 0.84, r, PALE);
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9 + 0.3;
          out.push(
            tint(
              new T.OctahedronGeometry(0.06)
                .scale(0.4, 1, 0.6)
                .rotateX(a)
                .translate(x, r * 0.52 * cos(a), r * 0.52 * sin(a)),
              () => SEED,
            ),
          );
        }
      }
      return out;
    };
  own('rest', piece(-1.11, -0.17));
  own('slice', piece(-0.16, 0.16));
  own('cap', piece(0.17, 1.11));
  own('stump', [
    tint(new T.CylinderGeometry(0.72, 0.8, 1.2, 14).translate(0, 0.6, 0), () => '#8a5a2c'),
    tint(new T.CylinderGeometry(0.62, 0.62, 0.03, 14).translate(0, 1.21, 0), () => '#e0b878'),
  ]);
  own('plate', [tint(new T.CylinderGeometry(1.1, 0.75, 0.1, 24).translate(0, 0.06, 0), () => '#f3e6c4')]);
}
