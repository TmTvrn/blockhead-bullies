// The magnet: a kleptomaniac horseshoe that walks on its two poles. The face block hangs in the arch in a yoke, like the clapper of a bell.
// Drawn standing at rest in his own space (soles on y = 0, facing +z), then moved into the space of each joint by `add`.
//
// Every moving part hangs on `all`; acting.js works out where it goes from the joints, so an arm can really come off:
//   hub (middle of the cross drum on top) > lever; collarL/R turn on the drum (axis x) and hold a pin (axis z);
//   upperL/R swing on that pin, lowerL/R on the elbow pin, footL/R stand on the ball at the end; yoke hangs on a ball in the hub, block turns in the yoke.
//   pin = the one that holds his left arm (mount); spare = the bolt that replaces it later; screw = the one that wanders; p0..p7 = things he steals.
import * as T from 'three';
import { Board, at, circle, cog } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin as pinOf, bolt, seat, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { marks, rub } from './marks.js';
import * as broke from '../../kit/broken.js';
const { sin, cos, PI, hypot, atan2 } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z),
  DEG = PI / 180;
// Heights: hub, middle of the arch, ankle. Arm in its own plane: shoulder, elbow (30 degrees up the arch), ankle.
export const HUB = 5.15,
  ARCH = 2.3,
  RAD = 2.85,
  HALF = 0.52,
  DEEP = 0.55,
  ANKLE = 0.6,
  SHOULDER = 0.85,
  ELBOW = [RAD * cos(30 * DEG), ARCH + RAD * sin(30 * DEG)];
export const UPPER = [ELBOW[0] - SHOULDER, ELBOW[1] - HUB],
  LOWER = [RAD - ELBOW[0], ANKLE - ELBOW[1]],
  BALL = -0.3,
  BLOCK = 2.68,
  SIT = 3.91; // SIT = how high the hub is when the block stands on the floor
export const SHOE = [0.76, 0.8]; // half width and half depth of a pole shoe
export const LOOSE = [0.96, BLOCK + 0.97, 1.0]; // where his wandering screw belongs
// What he collects: r = how wide it lies.
export const THINGS = ['nut', 'gear', 'bolt', 'ball', 'nut', 'washer', 'gear', 'spring'],
  WIDE = [0.62, 0.92, 0.24, 0.34, 0.33, 0.5, 0.8, 0.42];

const arc = (r, a0, a1, n, cx = 0, cy = ARCH) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (a0 + ((a1 - a0) * i) / n) * DEG;
    return [cx + r * cos(a), cy + r * sin(a)];
  });
// Walks a line of points until it comes nearer than `r` to `c`, and stops exactly there.
const until = (line, c, r) => {
  const out = [];
  for (const p of line) {
    const d = hypot(p[0] - c[0], p[1] - c[1]);
    if (d < r) {
      const q = out.at(-1),
        e = hypot(q[0] - c[0], q[1] - c[1]),
        k = (e - r) / (e - d);
      out.push([q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k]);
      break;
    }
    out.push(p);
  }
  return out;
};
// A round bite between two points, round c.
const bite = (p, q, c, r, n = 5) => {
  const a = atan2(p[1] - c[1], p[0] - c[0]);
  let b = atan2(q[1] - c[1], q[0] - c[0]);
  if (b - a > PI) b -= 2 * PI;
  if (a - b > PI) b += 2 * PI;
  return Array.from({ length: n }, (_, i) => {
    const w = a + ((b - a) * (i + 1)) / (n + 1);
    return [c[0] + r * cos(w), c[1] + r * sin(w)];
  });
};
// Machined steel: the grinding belt ran along `dir`; only the corners are worn, not every edge (`corner(x, y, z)` in the drawing's space).
const ground = (part, dir, corner) => {
  const g = part.geometry,
    P = g.attributes.position,
    E = g.attributes.edge,
    a = new Float32Array(P.count * 3),
    d = V(...dir).normalize();
  for (let i = 0; i < P.count; i++) {
    d.toArray(a, i * 3);
    if (corner && !corner(P.getX(i), P.getY(i), P.getZ(i))) E.setX(i, 0.42);
  }
  g.setAttribute('axisdir', new T.BufferAttribute(a, 3));
  return part;
};
const flip = (l, s) => l.map(([x, y]) => [s * x, y]);

export function makeModel() {
  const W = {
      all: [0, 0, 0],
      hub: [0, HUB, 0],
      lever: [0, HUB + 0.74, 0],
      yoke: [0, HUB + BALL, 0],
      block: [0, BLOCK, 0],
      pin: [SHOULDER, HUB, 0],
      spare: [SHOULDER, HUB, 0],
      screw: LOOSE,
      crate: [0, 0, 0],
    },
    nodes = [],
    parts = [],
    b = new Board();
  const node = (name, parent, shade = name) => {
    const w = W[name],
      p = W[parent] ?? [0, 0, 0];
    nodes.push({ name, parent, at: w.map((v, i) => v - p[i]), shade });
  };
  const add = (name, kind, label, o) => {
    const p = b.take(name, kind, label, o);
    p.geometry.translate(...W[name].map((v) => -v));
    parts.push(p);
    return p;
  };
  const local = (name, p) => p.map((v, i) => v - W[name][i]);
  node('all', undefined);
  node('hub', 'all');
  node('lever', 'hub', 'hub');
  node('yoke', 'all');
  node('block', 'all');
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    W['collar' + n] = [s * SHOULDER, HUB, 0];
    W['upper' + n] = [s * SHOULDER, HUB, 0];
    W['lower' + n] = [s * ELBOW[0], ELBOW[1], 0];
    W['foot' + n] = [s * RAD, 0, 0];
    for (const k of ['collar', 'upper', 'lower', 'foot']) node(k + n, 'all');
  }
  node('pin', 'all');
  node('spare', 'all');
  node('screw', 'all');
  node('crate', 'all');
  THINGS.forEach((_, i) => {
    W['p' + i] = [0, 0, 0];
    node('p' + i, 'all');
  });

  // ---- the hub: an eight-sided blue housing across the top, brass flanges where the arms turn, a cup below for the ball of the yoke
  const across = at(0, HUB, 0, 0, PI / 2, 0),
    oct = (r, y0, y1, c) => [
      [-r + c, y0],
      [r - c, y0],
      [r, y0 + c],
      [r, y1 - c],
      [r - c, y1],
      [-r + c, y1],
      [-r, y1 - c],
      [-r, y0 + c],
    ];
  b.plate(oct(0.66, -0.4, 0.56, 0.26), -0.4, 0.4, { at: across, bevel: 0.05 });
  add('hub', 'blue', 'housing');
  b.plate(oct(0.72, 0.02, 0.62, 0.2), -0.21, 0.21, { at: across, bevel: 0.035 });
  add('hub', 'red', 'saddle');
  for (const s of [-1, 1])
    b.turned(
      [
        [0.5, 0.36],
        [0.5, 0.43, 1],
        [0.46, 0.46, 1],
        [0.2, 0.46],
      ],
      20,
      { at: at(0, HUB, 0, 0, 0, (-s * PI) / 2) },
    );
  add('hub', 'brass', 'flange', {
    axis: [
      [0, HUB, 0],
      [1, 0, 0],
    ],
  });
  b.turned(
    [
      [0.18, -0.44],
      [0.3, -0.47, 1],
      [0.38, -0.44, 1],
      [0.4, -0.34],
    ],
    24,
    { at: at(0, HUB, 0) },
  );
  add('hub', 'brass', 'cup', {
    axis: [
      [0, HUB, 0],
      [0, 1, 0],
    ],
  });
  for (const x of [-0.3, 0.3])
    parts.push(
      ...screw('hub', { at: [x, 0.02, 0.66], r: 0.07, spin: x * 4, n: 12, gap: false }),
      ...rivet('hub', { at: [x, 0.02, -0.66], out: [0, 0, -1], r: 0.06, n: 8, gap: false }),
    );
  // The flip lever: it says which way he pulls. Two brass cheeks, a bent arm, a red grip across.
  for (const s of [-1, 1])
    b.plate(
      [
        [-0.3, 0.6],
        [0.3, 0.6],
        [0.2, 0.84],
        [0.08, 0.92],
        [-0.08, 0.92],
        [-0.2, 0.84],
      ],
      -0.045,
      0.045,
      { at: at(s * 0.17, HUB, 0, 0, PI / 2, 0), bevel: 0.016 },
    );
  add('hub', 'brass', 'cheeks');
  b.plate(
    [
      [-0.13, -0.08],
      [0.13, -0.08],
      [0.1, 0.7],
      [-0.1, 0.7],
    ],
    -0.09,
    0.09,
    { at: at(0, HUB + 0.74, 0, 0, PI / 2, 0), bevel: 0.025 },
  );
  add('lever', 'steel', 'arm');
  b.turned(
    [
      [0, -0.46],
      [0.12, -0.46, 1],
      [0.17, -0.41, 1],
      [0.17, -0.31],
      [0.17, 0.31],
      [0.17, 0.41, 1],
      [0.12, 0.46, 1],
      [0, 0.46],
    ],
    18,
    { at: at(0, HUB + 1.5, 0, 0, 0, PI / 2) },
  );
  add('lever', 'red', 'grip');
  parts.push(...pinOf('lever', { from: [-0.21, 0, 0], to: [0.21, 0, 0], r: 0.07, caps: 0.11, bare: true, n: 14 }));

  // ---- the arms
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const C = 'collar' + n,
      U = 'upper' + n,
      L = 'lower' + n,
      F = 'foot' + n,
      S = [SHOULDER, HUB],
      E = ELBOW,
      R0 = RAD - HALF,
      R1 = RAD + HALF;
    // Collar: a brass-bound steel knuckle that turns on the drum and carries the pin.
    b.turned(
      [
        [0.47, 0.0],
        [0.47, 0.06, 1],
        [0.42, 0.1, 1],
        [0.3, 0.1],
      ],
      20,
      { at: at(s * 0.46, HUB, 0, 0, 0, (-s * PI) / 2) },
    );
    add(C, 'brass', 'ring', {
      axis: [
        [0, HUB, 0],
        [1, 0, 0],
      ],
    });
    b.plate(flip([[0.5, HUB - 0.38], ...arc(0.4, -80, 80, 8, ...S), [0.5, HUB + 0.38]], s), -0.27, 0.27, {
      bevel: 0.035,
    });
    ground(add(C, 'steel', 'knuckle'), [s * -0.4, 1, 0.25]);
    // Upper arm: one cast segment, bitten out round at both ends, with cheeks that hold the knuckles.
    const o = until(arc(R1, 45, 80, 10), S, 0.68),
      i = until(arc(R0, 45, 80, 10), S, 0.68),
      o2 = until(arc(R1, 45, 25, 6), E, 0.7),
      i2 = until(arc(R0, 45, 25, 6), E, 0.7); // the tips are cut off blunt
    b.plate(
      flip(
        [
          ...[...o2].reverse(),
          ...o.slice(1),
          ...bite(o.at(-1), i.at(-1), S, 0.5),
          ...[...i].reverse(),
          ...i2.slice(1),
          ...bite(i2.at(-1), o2.at(-1), E, 0.52),
        ],
        s,
      ),
      -DEEP,
      DEEP,
      { bevel: 0.055 },
    );
    add(U, 'red', 'segment');
    const mid = (a) => [RAD * cos(a * DEG), ARCH + RAD * sin(a * DEG)],
      strap = (c, r, m, w) => {
        const q = atan2(m[1] - c[1], m[0] - c[0]) / DEG,
          n = [-sin(q * DEG) * w, cos(q * DEG) * w];
        return flip([...arc(r, q + 50, q + 310, 9, ...c), [m[0] - n[0], m[1] - n[1]], [m[0] + n[0], m[1] + n[1]]], s);
      };
    for (const z of [-1, 1]) {
      const z0 = Math.min(z * 0.3, z * 0.62),
        z1 = Math.max(z * 0.3, z * 0.62);
      b.plate(strap(S, 0.46, mid(56), 0.23), z0, z1, { bevel: 0.035, wear: 0.4 });
      b.plate(strap(E, 0.5, mid(47.5), 0.29), z0, z1, { bevel: 0.035, wear: 0.4 });
    }
    add(U, 'red', 'cheeks');
    // The rib along the back.
    const rib = (a0, a1, k, h = 0.15) =>
      b.plate(flip([...arc(R1 - 0.05, a0, a1, 6), ...arc(R1 + h, a1 - 2.2, a0 + 2.2, 6)], s), -k, k, { bevel: 0.035 });
    rib(41, 62, 0.2);
    add(U, 'red', 'rib');
    parts.push(
      ...pinOf(U, {
        from: local(U, [s * E[0], E[1], -0.6]),
        to: local(U, [s * E[0], E[1], 0.6]),
        r: 0.17,
        caps: 0.27,
        kind: 'brass',
        bare: true,
        n: 14,
      }),
    );
    for (const z of [-1, 1])
      parts.push(
        ...(z > 0
          ? bolt(U, { at: local(U, [s * E[0], E[1], 0.7]), r: 0.13, h: 0.45, spin: 0.2, gap: false })
          : rivet(U, { at: local(U, [s * E[0], E[1], -0.7]), out: [0, 0, -1], r: 0.12, n: 9, gap: false })),
      );
    // The pin of the right shoulder stays; the left one is a joint of its own (below).
    if (s < 0)
      for (const z of [-1, 1])
        parts.push(
          ...pinOf(U, {
            from: [0, 0, 0],
            to: [0, 0, z * 0.6],
            r: 0.14,
            caps: 0.23,
            kind: 'steel',
            bare: true,
            n: 14,
          }).slice(1),
        );
    // Forearm: a tongue on the elbow pin, a red segment, the blue sleeve, a brass collar, a chrome shank with a ball.
    b.plate(
      flip([...arc(0.46, 20, 220, 14, ...E), [R0 + 0.12, ARCH + 0.75], [R1 - 0.12, ARCH + 0.75]], s),
      -0.27,
      0.27,
      { bevel: 0.03 },
    );
    ground(add(L, 'steel', 'tongue'), [s * 0.4, 1, 0.25]);
    const lo = until(arc(R1, 0, 40, 10), E, 0.74),
      li = until(arc(R0, 0, 40, 10), E, 0.74);
    b.plate(flip([...lo, ...bite(lo.at(-1), li.at(-1), E, 0.56), ...[...li].reverse()], s), -DEEP, DEEP, {
      bevel: 0.055,
    });
    add(L, 'red', 'segment');
    rib(2, 17, 0.2);
    add(L, 'red', 'rib');
    const x = s * RAD,
      ring8 = (hx, hz, c, y) =>
        [
          [-hx + c, -hz],
          [hx - c, -hz],
          [hx, -hz + c],
          [hx, hz - c],
          [hx - c, hz],
          [-hx + c, hz],
          [-hx, hz - c],
          [-hx, -hz + c],
        ].map(([X, Z]) => [x + X, y, Z]);
    b.block([...ring8(0.61, 0.65, 0.1, 2.5), ...ring8(0.61, 0.65, 0.1, 1.5)], { bevel: 0.05, band: 0.08 });
    add(L, 'blue', 'sleeve');
    b.block([...ring8(0.67, 0.71, 0.12, 1.56), ...ring8(0.67, 0.71, 0.12, 1.36)], { bevel: 0.035 });
    add(L, 'brass', 'collar');
    b.block([...ring8(0.52, 0.54, 0.12, 1.4), ...ring8(0.42, 0.44, 0.12, 1.2)], { bevel: 0.03 });
    add(L, 'black', 'ankle guard');
    b.turned(
      [
        [0, 0.3],
        [0.16, 0.34],
        [0.27, 0.46],
        [0.3, 0.6],
        [0.27, 0.74],
        [0.25, 0.8],
        [0.25, 1.28],
      ],
      14,
      { at: at(x, 0, 0) },
    );
    add(L, 'chrome', 'shank', {
      axis: [
        [x, 0, 0],
        [0, 1, 0],
      ],
    });
    for (const d of [-0.3, 0.3])
      parts.push(
        ...screw(L, { at: local(L, [x + d, 2.0, 0.65]), r: 0.105, spin: d * 5 + s, n: 12, gap: false }),
        ...rivet(L, { at: local(L, [x + d, 2.0, -0.65]), out: [0, 0, -1], r: 0.09, n: 9, gap: false }),
      );
    // Pole shoe: thick steel laminations side by side, as in a real pole, standing in a black rubber rim; a brass lip round the ball.
    const slab = (hz, y0, y1, c, d) => [
      [-hz + 0.08, y0],
      [hz - 0.08, y0],
      [hz, y0 + 0.08],
      [hz, y1 - c],
      [hz - d, y1],
      [-hz + d, y1],
      [-hz, y1 - c],
      [-hz, y0 + 0.08],
    ];
    for (const [x0, x1, k] of [
      [-SHOE[0], -0.27, 0],
      [-0.25, 0.25, 0.05],
      [0.27, SHOE[0], 0],
    ])
      b.plate(slab(SHOE[1] - k, k ? 0.03 : 0, 0.78 - k * 0.6, 0.2, 0.24), x0, x1, {
        at: at(x, 0, 0, 0, PI / 2, 0),
        bevel: 0.05,
        band: 0.07,
      });
    ground(
      add(F, 'steel', 'shoe'),
      [1, 0, 1],
      (X, Y, Z) => Math.abs(X) > SHOE[0] - 0.12 && Math.abs(Z) > SHOE[1] - 0.3 && Y > 0.5,
    );
    b.block(
      [...ring8(SHOE[0] + 0.04, SHOE[1] + 0.04, 0.06, 0.05), ...ring8(SHOE[0] + 0.04, SHOE[1] + 0.04, 0.06, 0.23)],
      { bevel: 0.03 },
    );
    add(F, 'black', 'sole rim');
    b.turned(
      [
        [0.44, 0.7],
        [0.44, 0.8, 1],
        [0.4, 0.84, 1],
        [0.33, 0.84, 1],
        [0.27, 0.76],
        [0.2, 0.7],
      ],
      18,
      { at: at(x, 0, 0) },
    );
    add(F, 'brass', 'lip', {
      axis: [
        [x, 0, 0],
        [0, 1, 0],
      ],
    });
  }
  // The pin that holds his left arm: a long brass bolt with a big round head, the only one of its kind on him.
  b.turned(
    [
      [0.13, -0.86, 1],
      [0.13, 0.6],
      [0.31, 0.62],
      [0.33, 0.66, 1],
      [0.33, 0.76, 1],
      [0.27, 0.82, 1],
      [0.14, 0.83],
      [0.12, 0.98, 1],
      [0.07, 1.02, 1],
      [0, 1.02],
    ],
    18,
    { at: at(SHOULDER, HUB, 0, PI / 2, 0, 0) },
  );
  b.turned(
    [
      [0, -0.9],
      [0.1, -0.9, 1],
      [0.14, -0.86, 1],
    ],
    14,
    { at: at(SHOULDER, HUB, 0, PI / 2, 0, 0) },
  );
  b.turned(
    [
      [0.14, -0.72],
      [0.22, -0.72, 1],
      [0.22, -0.62, 1],
      [0.14, -0.62],
    ],
    14,
    { at: at(SHOULDER, HUB, 0, PI / 2, 0, 0) },
  );
  add('pin', 'brass', 'hub pin', {
    axis: [
      [SHOULDER, HUB, 0],
      [0, 0, 1],
    ],
  });
  b.turned(
    [
      [0.12, -0.78],
      [0.12, 0.6],
    ],
    14,
    { at: at(SHOULDER, HUB, 0, PI / 2, 0, 0) },
  );
  for (const [z0, z1, r] of [
    [0.61, 0.83, 0.3],
    [-0.83, -0.63, 0.26],
  ])
    b.plate(circle(r, 6, SHOULDER, HUB, 0.3), z0, z1, { bevel: 0.03 });
  add('spare', 'steel', 'spare bolt');

  // ---- the yoke: a blue bow with a stem and a ball on top, steel bosses at the sides
  b.plate(
    [
      ...arc(1.94, 0, 180, 16, 0, BLOCK).map(([x, y]) => [x, BLOCK + (y - BLOCK) * 0.95]),
      [-1.94, BLOCK - 0.08],
      [-1.63, BLOCK - 0.08],
      ...arc(1.63, 180, 0, 16, 0, BLOCK),
      [1.63, BLOCK - 0.08],
      [1.94, BLOCK - 0.08],
    ],
    -0.38,
    0.38,
    { bevel: 0.055 },
  );
  add('yoke', 'blue', 'bow');
  b.turned(
    [
      [0.3, BLOCK + 1.8],
      [0.27, BLOCK + 1.9, 1],
      [0.17, BLOCK + 1.92],
      [0.17, HUB - 0.4],
      [0.2, HUB - 0.3],
      [0, HUB - 0.1],
    ],
    18,
  );
  add('yoke', 'steel', 'stem', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  for (const s of [-1, 1]) {
    b.turned(
      [
        [0.2, 1.2],
        [0.2, 1.52],
        [0.39, 1.52, 1],
        [0.42, 1.55, 1],
        [0.42, 1.94, 1],
        [0.37, 1.99, 1],
        [0, 2.0],
      ],
      18,
      { at: at(0, BLOCK, 0, 0, 0, (-s * PI) / 2) },
    );
  }
  add('yoke', 'steel', 'trunnions', {
    axis: [
      [0, BLOCK, 0],
      [1, 0, 0],
    ],
  });

  // ---- the block with the face
  const cut = (hx, hy, c) =>
    [
      [-hx + c, -hy],
      [hx - c, -hy],
      [hx, -hy + c],
      [hx, hy - c],
      [hx - c, hy],
      [-hx + c, hy],
      [-hx, hy - c],
      [-hx, -hy + c],
    ].map(([x, y]) => [x, y + BLOCK]);
  b.plate(cut(1.3, 1.3, 0.28), -0.12, 0.72, { bevel: 0.06, band: 0.1 });
  b.plate(cut(1.3, 1.3, 0.28), -0.82, -0.15, { bevel: 0.06, band: 0.1 });
  add('block', 'red', 'casting');
  b.plate(cut(1.23, 1.23, 0.28), -0.3, 0.0, { bevel: 0.01 });
  b.plate(cut(1.16, 1.16, 0.3), 0.66, 0.84, { bevel: 0.03 });
  add('block', 'black', 'gasket');
  for (const s of [-1, 1])
    b.turned(
      [
        [0.5, 1.26],
        [0.5, 1.35, 1],
        [0.46, 1.39, 1],
        [0.22, 1.39],
      ],
      24,
      { at: at(0, BLOCK, 0, 0, 0, (-s * PI) / 2) },
    );
  add('block', 'brass', 'bushing', {
    axis: [
      [0, BLOCK, 0],
      [1, 0, 0],
    ],
  });
  b.plate(cut(1.24, 1.24, 0.27), 0.8, 1.0, { bevel: 0.06, band: 0.1 });
  add('block', 'yellow', 'face plate');
  [
    [-0.96, 0.97],
    [-0.97, -0.96],
    [0.97, -0.97],
  ].forEach(([x, y], i) =>
    parts.push(...screw('block', { at: local('block', [x, y + BLOCK, 1.0]), r: 0.1, spin: 0.5 + i * 1.3 })),
  );
  b.turned(
    [
      [0.085, 0],
      [0, 0.001],
    ],
    14,
    { at: seat([LOOSE[0], LOOSE[1], 1.002]) },
  );
  add('block', 'dark', 'empty hole');
  // The wandering screw brings its thread along: it is seen when he has lost it.
  parts.push(...screw('screw', { at: [0, 0, 0], r: 0.115, spin: 0.9, gap: false }));
  {
    const line = [
      [0, -0.42],
      [0.04, -0.4],
    ];
    for (let i = 0; i < 6; i++) line.push([0.05, -0.38 + i * 0.06], [0.072, -0.35 + i * 0.06, 1]);
    line.push([0.06, 0]);
    const f = b.turned(line, 12, { at: seat() }).take('screw', 'steel', 'thread');
    parts.push(f);
  }
  // Rubber feet to sit on, the family's wind-up key in the back, rivets.
  for (const s of [-1, 1]) b.box(s * 0.62, BLOCK - 1.33, 0, 0.5, 0.12, 1.1, { bevel: 0.03 });
  add('block', 'black', 'rubber feet');
  b.turned(
    [
      [0.62, 0],
      [0.62, 0.06, 1],
      [0.57, 0.1, 1],
      [0, 0.1],
    ],
    24,
    { at: seat([0, BLOCK, -0.8], [0, 0, -1]) },
  );
  add('block', 'red', 'key plate');
  const k = key('saw', { parent: 'block', at: local('block', [0, BLOCK, -0.9]), out: [0, 0, -1], size: 1.35, n: 14 });
  k.node.shade = 'block';
  nodes.push(k.node);
  parts.push(...k.parts);
  for (const [x, y] of [
    [-0.96, 0.96],
    [0.96, 0.96],
    [-0.96, -0.96],
    [0.96, -0.96],
  ])
    parts.push(
      ...rivet('block', { at: local('block', [x, y + BLOCK, -0.82]), out: [0, 0, -1], r: 0.1, n: 10, gap: false }),
    );
  const face = makeFace('saw', { node: 'block', size: 2.34, x: 0, y: 0.02, z: 1.0 });
  parts.push(...face.parts);

  // ---- things worth stealing: each lies on y = 0 and grows up from there
  THINGS.forEach((kind, i) => {
    const n = 'p' + i,
      r = WIDE[i],
      up = at(0, 0, 0, -PI / 2, 0, 0),
      lathe = {
        axis: [
          [0, 0, 0],
          [0, 1, 0],
        ],
      };
    if (kind === 'nut') {
      b.plate(circle(r, 6), 0, r * 0.8, { at: up, bevel: r * 0.09, band: 0.012 }, [circle(r * 0.5, 14)]);
      add(n, 'steel', 'nut', lathe);
    } else if (kind === 'gear') {
      b.plate(cog(7, r * 0.76, r, 0.62, 0.4), 0, r * 0.42, { at: up, bevel: 0.03 }, [circle(r * 0.3, 12)]);
      b.turned(
        [
          [r * 0.5, r * 0.4],
          [r * 0.5, r * 0.56, 1],
          [r * 0.44, r * 0.6, 1],
          [r * 0.3, r * 0.6, 1],
          [r * 0.3, r * 0.3],
        ],
        18,
      );
      add(n, 'steel', 'gear', lathe);
    } else if (kind === 'ball') {
      b.turned(
        [0, 0.3, 0.62, 0.96, 1.3, 1.6, 1.9, 2.2, 2.52, 2.84, PI].map((a) => [r * sin(a), r - r * cos(a)]),
        14,
      );
      add(n, 'chrome', 'ball');
    } else if (kind === 'washer') {
      b.turned(
        [
          [r * 0.5, 0],
          [r * 0.96, 0, 1],
          [r, 0.03, 1],
          [r, 0.13, 1],
          [r * 0.95, 0.16, 1],
          [r * 0.55, 0.16, 1],
          [r * 0.5, 0.12, 1],
          [r * 0.5, 0],
        ],
        18,
      );
      add(n, 'steel', 'washer', lathe);
    } else if (kind === 'spring') {
      const m = 5,
        l = [];
      for (let k = 0; k <= m * 7; k++) {
        const a = (k / 7) * 2 * PI;
        l.push([r * cos(a), r + r * sin(a), -0.6 + (1.2 * k) / (m * 7)]);
      }
      b.hose(l, 0.085, 5, { steps: 36 });
      add(n, 'steel', 'spring');
    } else {
      const L = r * 5,
        O = { at: at(-L / 2, r * 0.95, 0, 0, 0, -PI / 2) },
        line = [[0, 0]];
      b.block(
        [...circle(r, 6), ...circle(r, 6)].map(([x, z], k) => [x, k < 6 ? -r * 0.35 : r * 0.55, z]),
        { ...O, bevel: r * 0.12 },
      );
      for (let k = 0; k < 7; k++)
        line.push([r * 0.46, r * 0.55 + k * r * 0.55, 0], [r * 0.56, r * 0.82 + k * r * 0.55, 1]);
      line.push([r * 0.4, L, 1], [0, L]);
      b.turned(line, 9, O);
      add(n, 'steel', 'bolt');
    }
  });

  // ---- for the kind hours: an open toy crate and a patch of grass
  for (const [x, z, w, d] of [
    [0, 0.72, 1.6, 0.16],
    [0, -0.72, 1.6, 0.16],
    [0.72, 0, 0.16, 1.3],
    [-0.72, 0, 0.16, 1.3],
  ])
    b.box(x, 0.5, z, w, 0.72, d, { bevel: 0.03 });
  b.box(0, 0.1, 0, 1.5, 0.12, 1.5, { bevel: 0.03 });
  add('crate', 'blue', 'crate');
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * 0.74, 0.5, z * 0.74, 0.26, 0.98, 0.26, { bevel: 0.03 });
  add('crate', 'steel', 'posts');
  const grass = tufts();
  grass.name = 'grass';
  parts.push({ node: 'all', mesh: grass, name: 'grass' });
  // The pull of his poles: rings of cold light that run up to them.
  const hum = new T.InstancedMesh(
    new T.TorusGeometry(1, 0.05, 3, 20),
    new T.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, blending: T.AdditiveBlending, depthWrite: false }),
    6,
  );
  hum.frustumCulled = false;
  hum.name = 'hum';
  hum.castShadow = false;
  hum.setColorAt(0, new T.Color(1, 1, 1));
  parts.push({ node: 'all', mesh: hum, name: 'hum' });
  // The light that breaks out of his seams before he bursts: [joint, middle, turn, half width, half height, thickness], in the order they open.
  const c8 = [
      [-0.78, -1],
      [0.78, -1],
      [1, -0.78],
      [1, 0.78],
      [0.78, 1],
      [-0.78, 1],
      [-1, 0.78],
      [-1, -0.78],
    ],
    slab8 = new T.ExtrudeGeometry(new T.Shape(c8.map(([x, y]) => new T.Vector2(x, y))), {
      depth: 1,
      bevelEnabled: false,
    }).translate(0, 0, -0.5),
    SEAMS = [
      ...[1, -1].map((s) => ['lower' + (s > 0 ? 'L' : 'R'), [s * RAD, 2.52, 0], [PI / 2, 0, 0], 0.67, 0.71, 0.07]),
      ...[1, -1].map((s) => ['hub', [s * 0.47, HUB, 0], [0, PI / 2, 0], 0.56, 0.56, 0.06]),
      ...[1, -1].map((s) => ['lower' + (s > 0 ? 'L' : 'R'), [s * RAD, 1.34, 0], [PI / 2, 0, 0], 0.72, 0.76, 0.07]),
      ['block', [0, BLOCK, -0.135], [0, 0, 0], 1.37, 1.37, 0.07],
      ['block', [0, BLOCK, 0.76], [0, 0, 0], 1.37, 1.37, 0.09],
    ];
  const cracks = new T.InstancedMesh(
    slab8,
    new T.MeshBasicMaterial({ color: '#ffc34d', transparent: true, blending: T.AdditiveBlending, depthWrite: false }),
    SEAMS.length,
  );
  cracks.frustumCulled = false;
  cracks.name = 'cracks';
  cracks.castShadow = false;
  cracks.visible = false;
  cracks.setColorAt(0, new T.Color(1, 1, 1));
  parts.push({ node: 'all', mesh: cracks, name: 'cracks' });
  cracks.userData.seams = SEAMS.map(([n, p, r, x, y, z]) => [
    n,
    new T.Matrix4().compose(V(...local(n, p)), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(x, y, z)),
  ]);
  for (const p of parts) if (['grass', 'hum', 'cracks'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  const scars = marks(nodes, parts, local);
  rub(parts);
  // The hub pin is out: the clip is bent aside, one screw lets go.
  broke.stump(
    { nodes, parts },
    { after: 'pin', parent: 'hub', at: [0.85, 0, 0.72], turn: broke.facing([0.1, 0, 1]) },
    (b, take) => {
      broke.strap(
        b,
        [
          [-0.05, 0.05],
          [0.4, 0.02],
          [0.7, -0.32],
        ],
        0.4,
        0.1,
        { tear: 0.12 },
      );
      take('steel', 'bent clip');
      broke.loose(b, at(0.32, 0.02, 0.1, 0.4, 0, -0.3), 0.12);
      take('brass', 'loose screw');
    },
  );
  return {
    nodes,
    parts,
    face,
    hum,
    cracks,
    grass,
    marks: scars,
    mounts: [{ node: 'pin', at: [0, 0, 0.7], r: 0.55 }],
    core: { node: 'block', at: [0, 0, 0.9], r: 1.25 },
    sockets: [{ fx: 'stars', node: 'hub', live: 'dizzy', o: { at: [0, 1.1, 0], r: 1.3, size: 0.36 } }],
  };
}
// Blades of toy grass in four clumps: thick, bent, three flat sides.
function tufts() {
  const p = [],
    c = [],
    a = new T.Color('#2f8a2a'),
    z = new T.Color('#8ecb3c'),
    put = (v, u) => {
      p.push(...v);
      const q = a.clone().lerp(z, u);
      c.push(q.r, q.g, q.b);
    };
  for (let i = 0; i < 40; i++) {
    const g = i % 5,
      r = 0.42 * ((i * 0.618) % 1) ** 0.6,
      w = i * 2.4,
      X = [-0.9, 0.1, 0.95, -0.3, 0.6][g] + cos(w) * r,
      Z = [0.2, 0.75, 0.1, -0.7, -0.55][g] + sin(w) * r,
      h = 0.42 + 0.4 * ((i * 0.37) % 1),
      lean = 0.12 + 0.3 * ((i * 0.71) % 1),
      t = 0.075,
      ring = [0, 1, 2].map((k) => [X + t * cos(w + k * 2.1), 0, Z + t * sin(w + k * 2.1)]),
      mid = ring.map(([x, , y]) => [x + cos(w) * lean * 0.3, h * 0.6, y + sin(w) * lean * 0.3]),
      tip = [X + cos(w) * lean, h, Z + sin(w) * lean];
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3;
      for (const [v, u] of [
        [ring[k], 0],
        [mid[k], 0.6],
        [ring[j], 0],
        [ring[j], 0],
        [mid[k], 0.6],
        [mid[j], 0.6],
        [mid[k], 0.6],
        [tip, 1],
        [mid[j], 0.6],
      ])
        put(v, u);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  const m = new T.Mesh(
    g,
    new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.3, side: T.DoubleSide }),
  );
  m.castShadow = m.receiveShadow = true;
  return m;
}
