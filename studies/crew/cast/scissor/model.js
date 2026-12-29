// Scissor: a tailor's shear that stands on its own two points. One big square head hangs before the rivet; behind it two long blue legs
// cross, their upper ends are two bent levers, and one steam piston across the top opens and shuts him. Open he does the splits, shut he is
// an exclamation mark.
// Joints: all > head > visor ; all > leg0/1 (turn on the rivet) > bar0/1 ; all > foot0/1, rivet, cyl, rod. 0 stands on his right (-x), 1 on his left.
// How to disarm him: a steel cutting bar is clamped to each leg by one brass latch (`mounts`), which looks out to the side.
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { marks, rub } from './marks.js';
const { sin, cos, PI } = Math,
  both = [-1, 1],
  ZX = -PI / 2;
// Rivet to ankle; ankle to floor; half opening at rest; lever length and bend; how far behind the head each leg lies; where the latch sits; middle of a sole; the visor pushed up.
export const LEN = 4.15,
  ANKLE = 0.42,
  REST = 0.4,
  LEVER = 2.75,
  BEND = 0.62,
  LAYER = [-0.98, -1.56],
  LATCH = 2.35,
  MIDZ = -0.9,
  UPV = -1.1,
  CYL = 2.6,
  ROD = 3.6;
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

export function makeModel() {
  const y = ANKLE + LEN * cos(REST),
    nodes = [
      { name: 'all', at: [0, 0, 0] },
      { name: 'head', parent: 'all', at: [0, y, 0] },
      { name: 'visor', parent: 'head', at: [0, 0.1, 0], turn: [UPV, 0, 0], shade: 'visor' },
      { name: 'rivet', parent: 'all', at: [0, y, LAYER[1] - 0.25], shade: 'rivet' },
    ],
    parts = [],
    b = new Board(),
    take = (...a) => parts.push(b.take(...a));
  head(b, nodes, parts, take);
  both.forEach((s, i) => {
    leg(b, nodes, parts, take, s, i, y);
    foot(b, nodes, take, s, i);
  });
  piston(b, nodes, take, y);
  const face = makeFace('walker', { node: 'head', size: 2.06, y: -0.02, z: 1.2 });
  parts.push(...face.parts);
  const scars = marks(nodes, parts);
  rub(parts);
  return {
    nodes,
    parts,
    face,
    marks: scars,
    core: { node: 'head', at: [0, 0, 1.2], r: 1.1 },
    mounts: both.map((s, i) => ({ node: 'bar' + i, at: [s * 0.3, 0, 0], r: 0.45 })),
    sockets: [{ fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 2.3, 0.3], r: 1.5, size: 0.4 } }],
  };
}

function head(b, nodes, parts, take) {
  const w = 1.5,
    h = 1.3,
    c = 0.24,
    ring = (z, k) => cut(w - k, h - k, c).map(([x, y]) => [x, y, z]);
  b.block([...ring(-0.56, 0.12), ...ring(-0.4, 0), ...ring(0.86, 0), ...ring(1.0, 0.12)], { bevel: 0.06 });
  take('head', 'red', 'head');
  b.plate(cut(1.15, 1.1, 0.14), 0.98, 1.2, { bevel: 0.05, band: 0.05 });
  take('head', 'yellow', 'face plate');
  [
    [-1.0, -0.95],
    [1.0, -0.95],
    [-1.0, 0.95],
    [1.0, 0.95],
  ].forEach(([x, y], i) => parts.push(...screw('head', { at: [x, y, 1.2], r: 0.1, spin: i * 1.1 + 0.5, n: 12 })));
  b.turned(
    [
      [0.62, 0],
      [0.62, 0.3],
      [0.5, 0.36],
      [0, 0.36],
    ],
    20,
    { at: at(0, 0, -0.5, ZX, 0, 0) },
  );
  take('head', 'black', 'neck');
  // The visor: a red shield on two arms that turn on his temples. Pushed up it is the peak of a cap.
  b.block(
    [
      [1.42, 1.28],
      [1.42, 0.12],
      [1.2, -0.1],
    ].flatMap(([x, y]) =>
      both.flatMap((e) => [
        [e * x, y, 1.33],
        [e * x, y, 1.53],
      ]),
    ),
    { bevel: 0.05 },
  );
  for (const e of both) {
    b.plate(
      [
        [-0.3, -0.3],
        [0.3, -0.3],
        [1.44, 0.3],
        [1.44, 1.2],
        [1.1, 1.2],
        [-0.3, 0.3],
      ],
      e * 1.62 - 0.08,
      e * 1.62 + 0.08,
      { at: at(0, 0, 0, 0, -PI / 2, 0), bevel: 0.035 },
    );
    b.box(e * 1.5, 0.76, 1.4, 0.32, 0.88, 0.2, { bevel: 0.03 });
  }
  take('visor', 'red', 'visor');
  for (const e of both)
    b.turned(
      [
        [0.24, 0],
        [0.24, 0.08, 1],
        [0.18, 0.14, 1],
        [0, 0.14],
      ],
      16,
      { at: at(e * 1.68, 0, 0, 0, 0, (-e * PI) / 2) },
    );
  take('visor', 'steel', 'visor pins');
}

function leg(b, nodes, parts, take, s, i, y) {
  const n = 'leg' + i,
    z = LAYER[i];
  nodes.push(
    { name: n, parent: 'all', at: [0, y, 0], turn: [0, 0, s * REST], shade: n },
    { name: 'bar' + i, parent: n, at: [s * 0.62, -LATCH, z], shade: 'bar' + i },
  );
  // From the foot past the rivet to the lever: one piece of steel, painted blue. In at the inside, straight at the outside.
  const L = LEVER,
    bx = -s * sin(BEND),
    by = cos(BEND),
    blade = [
      [-0.42, -LEN + 0.1],
      [0.42, -LEN + 0.1],
      [0.66, -1.0],
      [0.68, 0.3],
      [0.3, 0.72],
      [-0.3, 0.72],
      [-0.68, 0.3],
      [-0.66, -1.0],
    ];
  b.plate(blade, z - 0.25, z + 0.25, { bevel: 0.07 });
  const lever = [
    [-0.4, 0],
    [-0.36, L - 0.1],
    [-0.2, L + 0.22],
    [0.2, L + 0.22],
    [0.36, L - 0.1],
    [0.4, 0],
  ]
    .reverse()
    .map(([u, v]) => [u * by + bx * v, u * -bx + by * v]);
  b.plate(lever, z - 0.23, z + 0.23, { bevel: 0.07 });
  take(n, 'blue', 'leg');
  b.turned(
    [
      [0, -0.3],
      [0.32, -0.3, 1],
      [0.32, 0.3, 1],
      [0, 0.3],
    ],
    16,
    { at: at(0, -LEN, z, PI / 2, 0, 0) },
  );
  take(n, 'black', 'ankle');
  // Cutting bar on the inner edge, a strap round the leg, and the latch on the outer edge.
  const X = (x) => s * (x - 0.62);
  b.block(
    [
      [-0.98, 1.45],
      [-0.36, 1.5],
      [-0.28, -1.3],
      [-0.72, -1.5],
    ]
      .flatMap(([x, v]) => [
        [X(x), v, -0.26],
        [X(x), v, 0.26],
      ])
      .concat([
        [X(-1.18), 1.2, 0],
        [X(-0.98), -1.36, 0],
      ]),
    { bevel: 0.03 },
  );
  for (const e of both) b.box(X(0.02), 0, e * 0.31, 1.3, 0.42, 0.1, { bevel: 0.03 });
  parts.push(b.take('bar' + i, 'steel', 'cutting bar', { bright: true })); // polished every evening
  b.box(X(0.74), 0, 0, 0.3, 0.62, 0.78, { bevel: 0.06 });
  b.turned(
    [
      [0.26, 0],
      [0.26, 0.2, 1],
      [0.2, 0.26, 1],
      [0, 0.26],
    ],
    6,
    { at: at(X(0.86), 0, 0, 0, 0, (-s * PI) / 2) },
  );
  take('bar' + i, 'brass', 'latch', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });
  b.turned(
    [
      [0, -0.3],
      [0.15, -0.3, 1],
      [0.15, 0.3, 1],
      [0, 0.3],
    ],
    14,
    { at: at(bx * L, by * L, z, PI / 2, 0, 0) },
  );
  take(n, 'black', 'lever pin');
  if (i) {
    b.turned(
      [
        [0.62, 0],
        [0.62, 0.08, 1],
        [0.56, 0.14, 1],
        [0, 0.14],
      ],
      26,
      { at: at(0, 0, 0, ZX, 0, 0) },
    );
    take('rivet', 'brass', 'washer', {
      axis: [
        [0, 0, 0],
        [0, 0, 1],
      ],
    });
    const k = key('walker', { parent: 'rivet', at: [0, 0, -0.27], out: [0, 0, -1], size: 1.4 });
    nodes.push(k.node);
    parts.push(...k.parts);
    b.turned(
      [
        [0.48, -0.04],
        [0.48, 0.14, 1],
        [0.4, 0.24, 1],
        [0.18, 0.28],
        [0, 0.28],
      ],
      24,
      { at: at(0, 0, 0, ZX, 0, 0) },
    );
    take('rivet', 'steel', 'rivet', {
      axis: [
        [0, 0, 0],
        [0, 0, 1],
      ],
    });
  }
}

function foot(b, nodes, take, s, i) {
  const n = 'foot' + i,
    Y = (y) => y - ANKLE;
  nodes.push({ name: n, parent: 'all', at: [s * LEN * sin(REST), ANKLE, 0], shade: n });
  const pad = (w, z0, z1, k) => [
    [-w + k, -z1],
    [w - k, -z1],
    [w, -z1 + k],
    [w, -z0 - k],
    [w - k, -z0],
    [-w + k, -z0],
    [-w, -z0 - k],
    [-w, -z1 + k],
  ];
  b.plate(pad(0.5, -1.85, 0.05, 0.14), Y(0), Y(0.13), { at: at(0, 0, 0, ZX, 0, 0), bevel: 0.03 });
  take(n, 'black', 'sole');
  b.plate(pad(0.49, -1.84, 0.04, 0.14), Y(0.12), Y(0.4), { at: at(0, 0, 0, ZX, 0, 0), bevel: 0.05 });
  take(n, 'blue', 'foot block');
  b.block(
    both.flatMap((e) => [
      [e * 0.36, Y(0.13), 0.1],
      [e * 0.36, Y(0.36), 0.08],
      [e * 0.3, Y(0.5), -0.3],
      [e * 0.46, Y(0.13), -0.2],
      [e * 0.4, Y(0.42), -0.42],
    ]),
    { bevel: 0.04 },
  );
  take(n, 'blue', 'toe cap');
}

// Between the two lever pins: a red cylinder, and a steel rod that slides out of it. x runs along it.
function piston(b, nodes, take, y) {
  const z = (LAYER[0] + LAYER[1]) / 2;
  nodes.push(
    { name: 'cyl', parent: 'all', at: [-2.4, y + 1.5, z], shade: 'cyl' },
    { name: 'rod', parent: 'all', at: [2.4, y + 1.5, z], shade: 'rod' },
  );
  const lay = at(0, 0, 0, 0, 0, ZX);
  b.turned(
    [
      [0, 0.24],
      [0.36, 0.24, 1],
      [0.42, 0.3, 1],
      [0.42, CYL - 0.3, 1],
      [0.48, CYL - 0.26, 1],
      [0.48, CYL - 0.06, 1],
      [0.42, CYL, 1],
      [0.24, CYL],
    ],
    22,
    { at: lay },
  );
  take('cyl', 'red', 'cylinder', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });
  for (const e of both) b.plate([...circle(0.25, 14)], e * 0.46 - 0.09, e * 0.46 + 0.09, { bevel: 0.03 });
  b.box(0.2, 0, 0, 0.3, 0.4, 0.9, { bevel: 0.04 });
  take('cyl', 'black', 'yoke');
  b.turned(
    [
      [0, 0.1],
      [0.2, 0.1],
      [0.2, ROD],
      [0, ROD],
    ],
    16,
    { at: at(0, 0, 0, 0, 0, PI / 2) },
  );
  take('rod', 'steel', 'rod', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });
  for (const e of both) b.plate([...circle(0.25, 14)], e * 0.46 - 0.09, e * 0.46 + 0.09, { bevel: 0.03 });
  b.box(-0.2, 0, 0, 0.3, 0.4, 0.9, { bevel: 0.04 });
  take('rod', 'black', 'yoke');
}
