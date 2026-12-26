// The walker: a yellow head on a neck post, four recoiling barrels in two racks on an axle, and four legs with real joints:
// a turret that yaws under each corner of the hips, a hinge pin at the hip, one through the red knee collar, one at the ankle,
// and a ball under it that sits in a cup on the boot.
import { Board, at, circle } from '../kit/solid.js';
import { screw, bolt, pin, many } from '../kit/hardware.js';
import { ANKLE, BIG, FRONT_Z, HIP, HIPS, LEGS, MOUTH, NECK, POD, RACK, REACH, REST, SHIN, THIGH } from './frame.js';
import { headFace } from './face.js';
import { makeLamps } from './lamps.js';
import { windKey } from './key.js';
import { marks } from './marks.js';
const { PI, abs, cos, sin } = Math,
  both = [-1, 1];
const flip = (s, l) => l.map(([x, y]) => [x * s, y]);
// Corners of a bar with cut edges along y or z: at each end a height, a width, a depth, and how much is cut off.
const bar = (axis, ends) =>
  ends.flatMap(([t, w, h, c]) =>
    both
      .flatMap((i) =>
        both.flatMap((j) => [
          [i * (w / 2 - c), (j * h) / 2],
          [(i * w) / 2, j * (h / 2 - c)],
        ]),
      )
      .map(([a, b]) => (axis === 'y' ? [a, t, b] : [a, b, t])),
  );
// A lug of a hinge: a plate across x, round about (y, z), that runs `len` towards angle `a` (0 = +z, PI/2 = +y).
function lug(b, y, z, r, a, len, x0, x1, o = {}, n = 8) {
  const l = [],
    c = cos(a),
    s = sin(a);
  for (let i = 0; i <= n; i++) {
    const k = a + PI / 2 + (i / n) * PI;
    l.push([-(z + r * cos(k)), y + r * sin(k)]);
  }
  l.push([-(z + c * len + s * r), y + s * len - c * r], [-(z + c * len - s * r), y + s * len + c * r]);
  b.plate(l, x0, x1, { bevel: 0.04, ...o, at: at(0, 0, 0, 0, PI / 2, 0) });
}
const hexPin = (b, y, z, r, x0, x1, turn = 0, bevel = 0.05) =>
  b.plate(circle(r, 6, -z, y, turn), x0, x1, { at: at(0, 0, 0, 0, PI / 2, 0), bevel });
// Cuts an outline (x, z) down to a strip of z, for the bars of the tread.
function strip(l, z0, z1) {
  for (const [z, s] of [
    [z0, 1],
    [z1, -1],
  ]) {
    const out = [];
    l.forEach((p, i) => {
      const q = l[(i + 1) % l.length],
        a = (p[1] - z) * s,
        b = (q[1] - z) * s;
      if (a >= 0) out.push(p);
      if (a * b < 0) {
        const k = a / (a - b);
        out.push([p[0] + (q[0] - p[0]) * k, z]);
      }
    });
    l = out;
  }
  return l;
}

export function makeModel() {
  const b = new Board(),
    nodes = [
      { name: 'hips', at: [0, HIPS, 0] },
      { name: 'head', parent: 'hips', at: [0, NECK, 0], shade: 'head' },
    ],
    parts = [],
    take = (...a) => parts.push(b.take(...a));
  hips(b, parts, take);
  const above = parts.length;
  const face = head(b, nodes, parts, take);
  racks(b, nodes, parts, take);
  // Everything above the neck grows; a finished mesh has its size already.
  for (const p of parts.slice(above))
    if (!p.mesh && p.node !== 'key' && !/^key/.test(p.name)) {
      p.geometry.scale(BIG, BIG, BIG);
      const { covered } = p;
      if (covered) p.covered = (x, y, z) => covered(x / BIG, y / BIG, z / BIG);
    }
  for (const l of LEGS) leg(b, nodes, parts, take, l);
  const lamps = makeLamps();
  for (const mesh of lamps.meshes) parts.push({ node: 'head', mesh, name: mesh.name });
  const mouths = LEGS.map(({ i }) => ({ node: 'barrel' + i, at: [0, 0, MOUTH], dir: [0, 0, 1] }));
  return {
    nodes,
    parts,
    face,
    lamps,
    marks: marks(nodes, parts),
    anchors: {
      mouths,
      feet: LEGS.map(({ i }) => ({ node: 'foot' + i, at: [0, -ANKLE, 0.05] })),
      crown: { node: 'head', at: [0, 4.05 * BIG, 0] },
      chest: { node: 'head', at: [0, 1.7 * BIG, 0] },
      key: { node: 'key', at: [0, 0, 0] },
    },
    sockets: [
      ...mouths.map((m, i) => ({
        fx: 'beam',
        node: m.node,
        live: 'beam',
        i,
        o: { at: [0, 0, MOUTH - 0.05], r: 0.36, wide: 0.16, long: 9 },
      })),
      ...mouths.map((m, i) => ({
        fx: 'steam',
        node: m.node,
        live: 'smoke',
        i,
        o: { at: [0, 0, MOUTH], dir: [0, 0.7, 0.7], r: 0.3 },
      })),
      { fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 4.7, 0], r: 1.9, size: 0.45, n: 4 } },
    ],
  };
}

function hips(b, parts, take) {
  const thin = { bevel: 0.05, wear: 0.62 };
  b.box(0, 0.1, 0, 1.8, 0.86, 2.3, thin);
  // A black arm to every corner, tucked under the shoulders of the plate; the turret of the leg hangs under it.
  for (const { d, f } of LEGS) {
    const l = [
      [0.7, 0.45],
      [1.25, 0.45],
      [1.62, 0.72],
      [1.62, 1.14],
      [1.4, 1.36],
      [0.98, 1.36],
      [0.7, 1.2],
    ];
    b.block(
      [
        ...l.map(([x, z]) => [d * x, 0.25, f * z]),
        ...l.map(([x, z]) => [d * (1.15 + (x - 1.15) * 0.82), 0.54, f * (0.92 + (z - 0.92) * 0.82)]),
      ],
      { bevel: 0.045, wear: 0.5 },
    );
  }
  b.turned(
    [
      [0.72, 0.5],
      [0.72, 0.64, 0.6],
      [0.67, 0.69, 0.6],
      [0.55, 0.69, 0.6],
      [0.52, 0.64],
    ],
    24,
  );
  take('hips', 'black', 'hip block');
  for (const f of both) {
    const side = [
      [1.12, 0.66, 1.46],
      [1.14, 0.58, 1.56],
      [1.1, 0.3, 1.56],
      [0.88, -0.1, 1.56],
      [0.78, -0.44, 1.3],
      [0.78, -0.44, 1.0],
      [1.12, 0.66, 1.2],
    ];
    b.block(
      side.flatMap(([x, y, z]) => both.map((s) => [s * x, y, z * f])),
      { bevel: 0.05, wear: 0.72 },
    );
  }
  for (const d of both)
    b.block(
      [
        [0.85, 0.42, 0.4],
        [1.06, 0.36, 0.34],
        [1.06, -0.16, 0.34],
        [0.85, -0.36, 0.34],
      ].flatMap(([x, y, z]) => both.map((s) => [d * x, y, s * z])),
      { bevel: 0.045, wear: 0.72 },
    );
  take('hips', 'blue', 'hip plates');
  for (const f of both) {
    parts.push(
      ...many(
        [
          [-0.8, 0.33],
          [0.8, 0.33],
        ],
        (p, i) =>
          screw('hips', { at: [...p, f * 1.558], out: [0, 0, f], r: 0.115, spin: i * 1.3 + f, washer: true, n: 14 }),
      ),
    );
    parts.push(
      ...many(
        [
          [-0.56, -0.27],
          [0.56, -0.27],
        ],
        (p, i) =>
          screw('hips', {
            at: [p[0], p[1], f * 1.43],
            out: [0, -0.608, f * 0.794],
            r: 0.08,
            spin: 0.4 + i,
            n: 10,
            gap: false,
          }),
      ),
    );
  }
  for (const d of both) parts.push(...bolt('hips', { at: [d * 1.06, 0.1, 0], out: [d, 0, 0], r: 0.13, washer: true }));
}

function head(b, nodes, parts, take) {
  b.turned(
    [
      [0.48, -0.98],
      [0.48, 0.1],
    ],
    24,
  );
  b.box(0, 1.8, 0.56, 3.16, 3.38, 0.2, { bevel: 0.03 });
  b.box(0, 0.075, 0, 2.3, 0.1, 2.3, { bevel: 0.03 });
  take('head', 'black', 'neck and gasket', { covered: (x, y, z) => z > 0.4 && abs(x) < 1.5 && y > 0.25 && y < 3.4 });
  b.box(0, 1.8, 1.075, 3.32, 3.5, 0.87, { bevel: 0.07 });
  b.box(0, 1.8, -0.58, 3.32, 3.5, 2.1, { bevel: 0.075 });
  b.box(0, 1.8, -1.66, 3.04, 3.2, 0.12, { bevel: 0.04 });
  take('head', 'yellow', 'head', {
    covered: (x, y, z) =>
      (z < 0.75 && z > 0.4) ||
      (y > 3.5 && Math.abs(x) < 1.4 && Math.abs(z) < 1.4) ||
      (Math.abs(z + 1.63) < 0.03 && Math.abs(x) < 1.48 && y > 0.25 && y < 3.35) ||
      (z > 1.5 && Math.abs(x) < 1.55 && y > 0.15 && y < 3.45),
  });
  b.box(0, 3.62, 0, 2.92, 0.16, 2.94, { bevel: 0.04 });
  b.box(0, 3.985, 0, 1.36, 0.15, 1.4, { bevel: 0.04 });
  take('head', 'black', 'hat', {
    covered: (x, y, z) =>
      y < 3.545 || (y > 3.69 && y < 3.72 && Math.abs(x) < 1.12 && Math.abs(z) < 1.14) || (y > 3.8 && y < 3.92),
  });
  b.box(0, 3.8, 0, 2.3, 0.26, 2.34, { bevel: 0.055 });
  take('head', 'red', 'hat band', {
    covered: (x, y, z) => y < 3.69 || (y > 3.92 && Math.abs(x) < 0.66 && Math.abs(z) < 0.68),
  });
  // The axle that carries the racks.
  for (const d of both)
    b.turned(
      [
        [0.62, 0],
        [0.62, 0.02, 1],
        [0.44, 0.03],
        [0.44, 0.06],
      ],
      20,
      { at: at(d * 1.655, RACK[1], 0, 0, 0, (-d * PI) / 2) },
    );
  take('head', 'black', 'axle');
  const k = windKey([0, 2.0 * BIG, -1.72 * BIG]);
  nodes.push(k.node);
  parts.push(...k.parts);
  parts.push(
    ...many(
      [
        [-1.34, 0.4],
        [1.34, 0.4],
        [-1.34, 3.2],
        [1.34, 3.2],
      ],
      (p, i) =>
        screw('head', { at: [...p, -1.72], out: [0, 0, -1], r: 0.125, spin: i * 1.9 + 0.4, washer: true, n: 14 }),
    ),
  );
  return headFace(b, parts, take);
}

const PX = POD[0] / BIG,
  PY = POD[1] / BIG;
function racks(b, nodes, parts, take) {
  const hex = (r) => circle(r, 6);
  both.forEach((d) => {
    const node = d < 0 ? 'rackR' : 'rackL';
    nodes.push({ name: node, parent: 'head', at: [d * RACK[0], RACK[1], 0], shade: 'head' });
    // Outwards the housing is a hexagon, towards the head it is square, with the corners cut.
    const shell = (g) =>
      flip(d, [
        [0.985 - g, 0],
        [0.5 - g * 0.5, 0.825 - g],
        [-0.72 + g, 0.825 - g],
        [-0.86 + g, 0.69 - g],
        [-0.86 + g, -0.69 + g],
        [-0.72 + g, -0.825 + g],
        [0.5 - g * 0.5, -0.825 + g],
      ]);
    for (const s of both) {
      const o = { at: at(d * PX, s * PY, 0), bevel: 0.05 };
      b.plate(shell(0), -1.42, 0.55, { ...o, bevel: 0.016, band: 0.006 }, [hex(0.872)]);
      const slot = (y) => {
        const l = [];
        for (const e of both)
          for (let i = 0; i <= 3; i++) {
            const a = e * (PI / 2) * (1 - (2 * i) / 3);
            l.push(e > 0 ? [0.35 + 0.07 * cos(a), y + 0.07 * sin(a)] : [-0.35 - 0.07 * cos(a), y + 0.07 * sin(a)]);
          }
        return l.map(([x, z]) => [x - d * 0.04, z]);
      };
      b.plate(
        shell(0.045),
        -1.62,
        -1.4,
        { ...o, bevel: 0.025, band: 0.012, bareSides: true },
        [0.255, 0, -0.255].map(slot),
      );
    }
    take(node, 'blue', 'housings');
    for (const s of both) b.box(d * PX, s * PY, -1.36, 1.0, 0.7, 0.03, { bevel: 0.005 });
    take(node, 'dark', 'vents');
    b.box(d * 0.035, 0, -0.2, 0.06, 1.5, 1.7, { bevel: 0.025 });
    b.box(d * 0.85, 0, -0.45, 0.9, 0.12, 1.6, { bevel: 0.02 });
    take(node, 'black', 'spine');
  });
  LEGS.forEach(({ i, d }) => {
    const s = i < 2 ? 1 : -1,
      node = 'barrel' + i;
    nodes.push({ name: node, parent: d < 0 ? 'rackR' : 'rackL', at: [d * POD[0], s * POD[1], 0] });
    b.plate(hex(0.86), 1.0, FRONT_Z, { bevel: 0.05, band: 0.018 }, [circle(0.575, 24)]);
    b.block([...hex(0.855).map(([x, y]) => [x, y, -0.4]), ...hex(0.855).map(([x, y]) => [x, y, 1.0])], { bevel: 0.03 });
    take(node, 'red', 'barrel');
    b.turned(
      [
        [0.6, FRONT_Z - 0.12],
        [0.6, FRONT_Z - 0.05],
        [0.555, FRONT_Z - 0.03, 0.6],
        [0.53, FRONT_Z - 0.06, 0.6],
        [0.53, FRONT_Z - 0.14],
      ].reverse(),
      24,
      { at: at(0, 0, 0, PI / 2, 0, 0) },
    );
    take(node, 'black', 'lamp ring');
  });
}

// The thigh is one bar: cut edges all along, a round end that turns between the cheeks of the knee.
const BEAM = 0.46;
function beam(b) {
  const l = [],
    n = 12;
  for (let i = 0; i <= n; i++) {
    const a = PI / 2 - (i / n) * PI;
    l.push([-(THIGH + BEAM * cos(a)), BEAM * sin(a)]);
  }
  l.push([-0.46, -0.44], [-0.33, -0.33], [-0.33, 0.33], [-0.46, 0.44]);
  b.plate(l, -0.485, 0.485, { bevel: 0.13, band: 0.05, wear: 0.8, bareSides: true, at: at(0, 0, 0, 0, PI / 2, 0) });
}
const RIM = 0.84,
  CHEEK = [0.5, 0.75],
  FORK = [0.53, 0.71];
function leg(b, nodes, parts, take, { i, d, f }) {
  const R = REST[i],
    N = (n) => n + i,
    turned = at(0, 0, 0, 0, PI / 2, 0),
    pair = ([x0, x1]) => [
      [x0, x1],
      [-x1, -x0],
    ];
  nodes.push(
    { name: N('yaw'), parent: 'hips', at: [d * HIP[0], 0, f * HIP[1]], turn: [0, R.yaw, 0] },
    { name: N('thigh'), parent: N('yaw'), at: [0, 0, REACH], turn: [R.thigh, 0, 0] },
    { name: N('shin'), parent: N('thigh'), at: [0, 0, THIGH], turn: [R.shin, 0, 0] },
    { name: N('ankle'), parent: N('shin'), at: [0, -SHIN, 0], turn: [-R.thigh - R.shin, 0, 0] },
    { name: N('foot'), parent: N('ankle'), at: [0, 0, 0], turn: [0, R.foot, 0] },
  );
  // Turret: a drum on the vertical axis, and a small fork for the hip pin.
  b.turned(
    [
      [0.28, -0.32],
      [0.33, -0.27, 0.6],
      [0.33, 0.14, 0.6],
      [0.33, 0.27],
    ],
    14,
  );
  for (const [x0, x1] of pair([0.25, 0.43])) {
    lug(b, 0, REACH, 0.28, PI, 0.45, x0, x1, { wear: 0.55 });
    hexPin(b, 0, REACH, 0.17, x0 > 0 ? x1 - 0.01 : x0 - 0.08, x0 > 0 ? x1 + 0.08 : x0 + 0.01, 0.2, 0.025);
  }
  take(N('yaw'), 'black', 'turret', { covered: (x, y, z) => x * x + z * z < 0.33 ** 2 && y > -0.25 && y < 0.12 });
  lug(b, 0, 0, 0.27, 0, 0.45, -0.235, 0.235);
  beam(b);
  take(N('thigh'), 'blue', 'thigh', { covered: (x, y, z) => z > 0.35 && z < 1 && abs(x) < 0.24 && abs(y) < 0.32 });
  // Knee collar: a six-sided ring round the end of the thigh, open only where the thigh comes in, on a skirt over the shin.
  for (const [x0, x1] of pair(CHEEK)) hexPin(b, 0, 0, RIM, x0, x1, 0, 0.055);
  const cap = (l) =>
    b.block(
      l.flatMap(([z, y]) => [
        [-0.52, y, z],
        [0.52, y, z],
      ]),
      { bevel: 0.045, wear: 0.8 },
    );
  cap([
    [RIM - 0.01, 0],
    [0.42, -0.72],
    [0.27, -0.49],
    [0.54, 0],
  ]);
  cap([
    [RIM - 0.01, 0],
    [0.64, 0.34],
    [0.52, 0.31],
    [0.54, 0],
  ]);
  b.block(
    bar('y', [
      [-0.46, 1.1, 0.74, 0.12],
      [-0.64, 1.54, 1.22, 0.24],
      [-0.86, 1.42, 1.3, 0.26],
    ]),
    { bevel: 0.05, wear: 0.87 },
  );
  take(N('shin'), 'red', 'knee collar', {
    covered: (x, y, z) => (abs(x) < 0.53 && abs(x) > 0.505 && y > -0.45 && y < 0.3 && z > 0.3) || y < -0.855,
  });
  for (const [x0, x1] of pair([0.73, 0.94])) {
    hexPin(b, 0, 0, 0.45, x0, x1, PI / 6, 0.07);
    hexPin(b, 0, 0, 0.25, x0 > 0 ? x1 - 0.01 : x0 - 0.05, x0 > 0 ? x1 + 0.05 : x0 + 0.01, PI / 6, 0.025);
  }
  // Ankle: two wide cheeks hug the knuckle right under the shin.
  const low = -SHIN + 0.27;
  for (const [x0, x1] of pair(FORK)) b.plate(cheek(), x0, x1, { at: turned, bevel: 0.045 });
  b.block(
    bar('y', [
      [low - 0.03, 1.36, 0.8, 0.1],
      [low + 0.08, 1.36, 0.8, 0.1],
    ]),
    { bevel: 0.03, wear: 0.4 },
  );
  take(N('shin'), 'black', 'knee pin and ankle fork', {
    covered: (x, y) => (y > -1 && abs(x) < 0.745) || (y > low + 0.02 && y < -1),
  });
  // Shin: long, eight-sided, wide at the ankle and narrow at the knee.
  b.block(
    bar('y', [
      [-0.8, 1.2, 1.1, 0.25],
      [low + 0.14, 1.56, 1.42, 0.3],
      [low, 1.46, 1.32, 0.27],
    ]),
    { bevel: 0.05, wear: 0.87 },
  );
  take(N('shin'), 'blue', 'shin', { covered: (x, y) => y > -0.805 });
  parts.push(
    ...pin(N('shin'), {
      from: [-FORK[1], -SHIN, 0],
      to: [FORK[1], -SHIN, 0],
      r: 0.09,
      caps: 0.18,
      cross: true,
      bare: true,
      n: 12,
    }),
  );
  // Knuckle: a thick barrel on the ankle pin; the ball that carries the boot is its underside.
  b.turned(
    [
      [0.3, -0.52],
      [0.35, -0.48, 0.6],
      [0.35, 0.48, 0.6],
      [0.3, 0.52],
    ],
    14,
    { at: at(0, 0, 0, 0, 0, PI / 2) },
  );
  const ball = [];
  for (let a = -1.0; a <= -0.36; a += 0.16) ball.push([0.53 * cos(a), 0.53 * sin(a)]);
  b.turned([...ball, [0.4, -0.1]], 18);
  take(N('ankle'), 'black', 'knuckle');
  foot(b, parts, take, N('foot'), f);
}
// Round below, square above, as wide as the shin is deep.
const cheek = () => {
  const l = [];
  for (let i = 0; i <= 8; i++) {
    const a = PI + (i / 8) * PI;
    l.push([0.33 * cos(a), -SHIN + 0.33 * sin(a)]);
  }
  l.push([0.38, -SHIN + 0.31], [-0.38, -SHIN + 0.31]);
  return l;
};

function foot(b, parts, take, node, f) {
  const half = [
      [0.74, 1.52],
      [1.15, 1.02],
      [1.15, -0.92],
      [0.86, -1.26],
    ],
    plan = (g = 0) => {
      const l = half.map(([x, z]) => [x - g, z > 0 ? z - g : z + g]);
      return [...l, ...l.toReversed().map(([x, z]) => [-x, z])];
    };
  const Y = (y) => y - ANKLE,
    slab = (l, y0, y1) => [...l.map(([x, z]) => [x, Y(y0), z]), ...l.map(([x, z]) => [x, Y(y1), z])];
  // Rubber: a thick slab on six bars, so the grooves are open on both sides.
  for (let i = 0, n = 6, z0 = -1.26, w = 2.78 / 6; i < n; i++)
    b.block(slab(strip(plan(0.01), z0 + i * w + 0.035, z0 + (i + 1) * w - 0.035), 0, 0.14), { bevel: 0.02 });
  take(node, 'black', 'sole tread', { covered: (x, y) => y > Y(0.11) });
  b.block(slab(plan(), 0.105, 0.42), { bevel: 0.04 });
  take(node, 'black', 'sole', { covered: (x, y, z) => y > Y(0.41) && abs(x) < 1.05 && abs(z) < 1.2 });
  const top = [
    [0.8, 0.6],
    [0.62, 0.82],
    [0.8, -0.62],
    [0.62, -0.8],
  ].flatMap(([x, z]) => both.map((s) => [s * x, Y(0.74), z]));
  b.block([...slab(plan(0.035), 0.425, 0.58), ...top], { bevel: 0.05, wear: 0.87 });
  take(node, 'blue', 'boot', { covered: (x, y) => y < Y(0.44) });
  b.turned(
    [
      [0.6, Y(0.73)],
      [0.58, Y(0.78), 0.6],
      [0.54, Y(0.8), 0.6],
      [0.43, Y(0.8), 0.6],
      [0.37, Y(0.75)],
    ],
    20,
  );
  take(node, 'black', 'cup');
  if (f > 0) {
    b.block(
      [
        [0.69, 0.47, 1.525],
        [0.69, 0.595, 1.53],
        [0.6, 0.755, 0.97],
        [0.6, 0.62, 0.9],
        [0.69, 0.47, 1.35],
      ].flatMap(([x, y, z]) => both.map((s) => [s * x, Y(y), z])),
      { bevel: 0.035 },
    );
    take(node, 'yellow', 'toe plate', { covered: (x, y, z) => z < 1.3 && y < Y(0.65) });
  }
  for (const s of both)
    parts.push(
      ...many([0.48, -0.46], (z, i) =>
        screw(node, {
          at: [s * 0.965, Y(0.655), z],
          out: [s * 0.42, 0.907, 0],
          r: 0.12,
          spin: i + s,
          n: 10,
          gap: false,
        }),
      ),
    );
}
