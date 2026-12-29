// The bubbler: a stout cast boiler that is all head. He holds his breath for a living and blows slime bubbles out of the brass ring on top.
// All joints hang straight on `all` (acting.js carries every part itself, so any part can come off). Soles on y = 0, facing +z, his left is +x.
//   body   tub with hips and shoulders, and the sleeve on which the hood slides up      hood   head with the face, flanges for the cheeks
//   crown  slides up out of the hood; carries the threaded spigot                       nozzle brass ring, screwed on the spigot: the mount
//   cheekL/R red bellows in a flat brass seat, capL/R their end plates (hang on them, so they come off together); arm, fore, rod (slides out of fore), hand, fingers A and B; thigh, shin, foot
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, bolt as hex, seat } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { bathThings } from './bath-things.js';
import { film, slimeSkin, Skin, Bellows } from './film.js';
import { marks, rub } from './marks.js';
import * as broke from '../../kit/broken.js';
const { PI, sin, cos } = Math;
export const BODY = 2.2,
  HOOD = 0.66,
  CROWN = 1.92,
  NOZZLE = 0.56,
  MOUTH = 0.84; // heights: body over the floor, each next over the one before
export const HIP = [0.8, -0.38, 0],
  ANKLE = 0.6,
  THIGH = 0.76,
  SHIN = 0.72,
  SHOULDER = [1.88, 0.36, 0.22],
  UPPER = 1.02,
  FORE = 0.86,
  ROD = 1.0,
  PALM = 0.34,
  CHEEK = [1.6, 1.0, -0.02];
export const POST = [3.25, 5.0, -0.7]; // the shelf: x, height, z
const EMPTY = 2;
export const SOLE = [0.58, -0.62, 0.72, 1.02];
const oct = (w, d, c, y) => [
  [w - c, y, d],
  [w, y, d - c],
  [w, y, c - d],
  [w - c, y, -d],
  [c - w, y, -d],
  [-w, y, c - d],
  [-w, y, d - c],
  [c - w, y, d],
];
// The hex heads of the kit without their turned face: this many small ones do not need it.
const bolt = (n, o) => hex(n, o).slice(0, 1);
// A prism between two outlines, no bevels: only for light.
function prism(low, high) {
  const n = low.length,
    P = [...low, ...high].flat(),
    I = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    I.push(i, i + n, j, j, i + n, j + n);
  }
  return { P, I };
}
export function makeModel() {
  const W = {
      all: [0, 0, 0],
      body: [0, BODY, 0],
      hood: [0, BODY + HOOD, 0],
      crown: [0, BODY + HOOD + CROWN, 0],
      nozzle: [0, BODY + HOOD + CROWN + NOZZLE, 0],
    },
    nodes = [{ name: 'all', at: [0, 0, 0] }],
    parts = [],
    b = new Board();
  const node = (name, p, turn) => nodes.push({ name, parent: 'all', at: (W[name] = p), ...(turn ? { turn } : {}) }),
    add = (n, kind, name, o) => parts.push(b.take(n, kind, name, o)),
    own = (n, mesh, name) => {
      mesh.name = name;
      parts.push({ node: n, mesh, name });
      return mesh;
    };
  // Empty joints: the paint takes its pattern from a joint's number, and with these the big red faces stay calm.
  for (let i = 0; i < EMPTY; i++) nodes.push({ name: 'spare' + i, parent: 'all', at: [0, 0, 0] });
  for (const n of ['body', 'hood', 'crown', 'nozzle']) node(n, W[n]);

  // ---- tub: a bowl, a dark groove, the belt that carries the arms
  b.block([...oct(1.12, 0.8, 0.34, -0.48), ...oct(1.54, 1.15, 0.42, 0.1)], { bevel: 0.05 });
  add('body', 'red', 'bowl');
  b.block([...oct(1.48, 1.09, 0.4, 0.06), ...oct(1.48, 1.09, 0.4, 0.2)], { bevel: 0.01 });
  add('body', 'black', 'gasket');
  b.block([...oct(1.64, 1.25, 0.44, 0.15), ...oct(1.64, 1.25, 0.44, 0.6)], { bevel: 0.05 });
  add('body', 'red', 'belt');
  b.block([...oct(1.42, 1.03, 0.38, 0.55), ...oct(1.42, 1.03, 0.38, 1.5)], { bevel: 0.03 });
  add('body', 'black', 'sleeve');
  for (const y of [0.78, 1.04, 1.3])
    b.block([...oct(1.455, 1.065, 0.39, y - 0.035), ...oct(1.455, 1.065, 0.39, y + 0.035)], { bevel: 0.012 });
  add('body', 'steel', 'slide rings');
  for (const x of [-1.0, -0.36, 0.36, 1.0]) parts.push(...rivet('body', { at: [x, 0.375, 1.25], r: 0.085, n: 8 }));
  for (const s of [-1, 1]) {
    // Hips: an arch of black iron under the bowl, with the ball in it.
    b.box(s * HIP[0], -0.36, 0, 0.74, 0.34, 1.0, { bevel: 0.05 });
    add('body', 'black', 'hip block');
    b.turned(
      [
        [0, -0.3],
        [0.14, -0.27],
        [0.25, -0.17],
        [0.3, 0],
        [0.26, 0.15],
      ],
      10,
      { at: at(s * HIP[0], HIP[1] - 0.08, 0) },
    );
    add('body', 'steel', 'hip ball', {
      axis: [
        [s * HIP[0], 0, 0],
        [0, 1, 0],
      ],
    });
    // Shoulders: flange on the belt, neck, ball.
    const S = seat([s * 1.63, SHOULDER[1], SHOULDER[2]], [s, 0, 0]);
    b.turned(
      [
        [0.36, -0.02],
        [0.36, 0.07, 1],
        [0.31, 0.12, 1],
        [0.2, 0.13],
      ],
      14,
      { at: S },
    );
    add('body', 'black', 'shoulder flange');
    b.turned(
      [
        [0.17, 0.1],
        [0.17, 0.14],
        [0.26, 0.18],
        [0.28, 0.27],
        [0.24, 0.38],
        [0.13, 0.47],
        [0, 0.49],
      ],
      12,
      { at: S },
    );
    add('body', 'steel', 'shoulder ball', {
      axis: [
        [s * 1.63, SHOULDER[1], SHOULDER[2]],
        [1, 0, 0],
      ],
    });
  }

  // ---- hood: two lips, a waisted middle, riveted plates on the corners
  b.block([...oct(1.66, 1.27, 0.45, 0), ...oct(1.66, 1.27, 0.45, 0.24)], { bevel: 0.05 });
  b.block([...oct(1.56, 1.17, 0.42, 0.18), ...oct(1.56, 1.17, 0.42, 1.74)], { bevel: 0.03 });
  b.block([...oct(1.66, 1.27, 0.45, 1.68), ...oct(1.66, 1.27, 0.45, 1.92)], { bevel: 0.05 });
  add('hood', 'red', 'hood');
  for (const [sx, sz] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    const o = [sx, 0, sz],
      M = seat([sx * 1.36, 0.96, sz * 0.97], o).multiply(at(0, 0, 0)); // y points out of the corner
    const q = Math.atan2(sx, sz);
    b.box(0, 0, 0, 0.4, 1.2, 0.09, { at: at(sx * 1.37, 0.96, sz * 0.98, 0, q, 0), bevel: 0.03 });
    void M;
    for (const y of [0.52, 1.4])
      parts.push(
        ...rivet('hood', { at: [sx * (1.37 + 0.032), y, sz * (0.98 + 0.032)], out: o, r: 0.075, n: 8, gap: false }),
      );
  }
  add('hood', 'red', 'corner plates');
  // The neck is so narrow that the collar of the crown hides its end, however low the crown sits.
  b.block([...oct(0.86, 0.72, 0.3, 1.88), ...oct(0.86, 0.72, 0.3, 2.41)], { bevel: 0.02 });
  add('hood', 'black', 'neck sleeve');
  b.block([...oct(0.895, 0.755, 0.31, 2.06), ...oct(0.895, 0.755, 0.31, 2.13)], { bevel: 0.012 });
  add('hood', 'steel', 'neck rings');
  // The face: a yellow plate from edge to edge. It hangs before belt and crown, so it also covers the seams there.
  const FY = 0.99,
    fx = 1.3,
    fy = 1.15,
    fc = 0.25,
    Z = 1.52;
  b.box(0, 0.96, 1.2, 2.3, 1.66, 0.34, { bevel: 0.03 });
  add('hood', 'black', 'face mount');
  b.plate(
    [
      [-fx + fc, -fy],
      [fx - fc, -fy],
      [fx, -fy + fc],
      [fx, fy - fc],
      [fx - fc, fy],
      [-fx + fc, fy],
      [-fx, fy - fc],
      [-fx, -fy + fc],
    ].map(([x, y]) => [x, y + FY]),
    1.33,
    Z,
    { bevel: 0.055, band: 0.08 },
  );
  add('hood', 'yellow', 'face plate');
  [
    [-1.06, 0.91],
    [1.06, 0.91],
    [-1.06, -0.91],
    [1.06, -0.91],
  ].forEach(([x, y], i) => parts.push(...screw('hood', { at: [x, y + FY, Z], r: 0.1, spin: 0.4 + i * 1.3, n: 14 })));
  const face = makeFace('walker', { node: 'hood', size: 2.36, x: 0, y: FY + 0.02, z: Z });
  parts.push(...face.parts);
  for (const s of [-1, 1]) {
    const F = seat([s * 1.55, CHEEK[1], CHEEK[2]], [s, 0, 0]);
    b.turned(
      [
        [0.7, 0],
        [0.7, 0.09, 1],
        [0.66, 0.135, 1],
        [0.6, 0.135, 1],
        [0.565, 0.1, 1],
        [0.565, 0.02],
      ],
      20,
      { at: F },
    );
    add('hood', 'brass', 'cheek seat', {
      axis: [
        [0, CHEEK[1], CHEEK[2]],
        [1, 0, 0],
      ],
    });
    b.turned(
      [
        [0.6, 0.025],
        [0, 0.025],
      ],
      16,
      { at: F },
    );
    add('hood', 'dark', 'hole behind the cheek');
  }
  // Behind: one heavy hatch, bolted on. Nothing else.
  const ho = (r) => circle(r, 8, 0, 0.96, PI / 8);
  b.plate(ho(0.8), -1.27, -1.14, { bevel: 0.02 });
  add('hood', 'black', 'hatch seat');
  b.plate(ho(0.74), -1.4, -1.24, { bevel: 0.045, band: 0.08 });
  b.plate(ho(0.4), -1.47, -1.38, { bevel: 0.035 });
  add('hood', 'red', 'hatch');
  for (let i = 0; i < 4; i++) {
    const q = (i / 4) * 2 * PI + PI / 4;
    parts.push(...rivet('hood', { at: [sin(q) * 0.56, 0.96 + cos(q) * 0.56, -1.4], out: [0, 0, -1], r: 0.08, n: 10 }));
  }

  // ---- crown and its threaded spigot
  b.block([...oct(1.52, 1.13, 0.42, 0), ...oct(1.52, 1.13, 0.42, 0.13), ...oct(1.05, 0.9, 0.38, 0.45)], {
    bevel: 0.05,
  });
  add('crown', 'red', 'crown');
  b.turned(
    [
      [0.98, 0.4],
      [0.98, 0.5, 1],
      [0.92, 0.55, 1],
      [0.6, 0.555],
    ],
    22,
  );
  add('crown', 'black', 'collar');
  {
    const l = [[0.6, 0.5]];
    for (let i = 0; i < 3; i++) {
      const y = 0.62 + i * 0.12;
      l.push([0.575, y - 0.02], [0.635, y + 0.02, 1], [0.635, y + 0.045, 1]);
    }
    l.push([0.575, 0.96], [0.57, 1.02, 1], [0.49, 1.02, 1], [0.46, 0.96], [0.46, 0.6]);
    b.turned(l, 18);
    add('crown', 'steel', 'spigot', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
  }
  b.turned(
    [
      [0.47, 0.62],
      [0, 0.62],
    ],
    20,
  );
  add('crown', 'dark', 'throat');
  for (const [x, z] of [
    [1.16, 0.3],
    [-1.16, 0.3],
    [1.16, -0.4],
    [-1.16, -0.4],
  ]) {
    const n = [Math.sign(x) * 0.32, 0.47, 0];
    parts.push(...bolt('crown', { at: [x * 1.105, 0.293, z], out: n, r: 0.085, kind: 'black', gap: false }));
  }

  // ---- the nozzle: grips to turn it by, a waist, a rolled lip
  b.turned(
    [
      [0.65, 0.02],
      [0.84, 0.0, 1],
      [0.89, 0.05, 1],
      [0.89, 0.24, 1],
      [0.84, 0.29, 1],
      [0.76, 0.31],
      [0.72, 0.4],
      [0.73, 0.52],
      [0.81, 0.62],
      [0.9, 0.66, 1],
      [0.94, 0.72, 1],
      [0.94, 0.8, 1],
      [0.89, 0.86, 1],
      [0.8, 0.87, 1],
      [0.73, 0.82],
      [0.66, 0.66],
      [0.65, 0.04],
    ],
    26,
  );
  add('nozzle', 'brass', 'nozzle', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  for (let i = 0; i < 6; i++) {
    const q = (i / 6) * 2 * PI;
    b.box(0, 0.145, 0.9, 0.24, 0.2, 0.16, { at: at(0, 0, 0, 0, q, 0), bevel: 0.03 });
  }
  add('nozzle', 'brass', 'grips');

  // ---- cheeks
  const bellows = {};
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const p = [s * CHEEK[0], W.hood[1] + CHEEK[1], CHEEK[2]];
    node('cheek' + n, p, [0, 0, (-s * PI) / 2]);
    nodes.push({ name: 'cap' + n, parent: 'cheek' + n, at: [0, 0.2, 0] });
    bellows[n] = new Bellows();
    own('cheek' + n, bellows[n].mesh, 'bellows');
    {
      const flat = at(0, 0, 0, -PI / 2, 0, 0);
      b.plate(circle(0.56, 8, 0, 0, PI / 8), -0.06, 0.08, { at: flat, bevel: 0.05, band: 0.05 });
      add('cap' + n, 'red', 'cheek cap');
    }
  }

  // ---- arms and legs. Every bone hangs down (-y) from its joint; the hinge at its lower end runs along x.
  const hinge = (n, y, w, r = 0.2) => {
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
  };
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
    const sx = s * SHOULDER[0],
      sy = BODY + SHOULDER[1],
      sz = SHOULDER[2];
    node('arm' + n, [sx, sy, sz]);
    node('fore' + n, [sx, sy - UPPER, sz]);
    node('rod' + n, [sx, sy - UPPER - FORE, sz]);
    node('hand' + n, [sx, sy - UPPER - FORE, sz], [PI, 0, 0]);
    // Upper arm: a cup over the ball, a square beam, a fork.
    b.turned(
      [
        [0.21, -0.36],
        [0.33, -0.28, 1],
        [0.36, -0.12, 1],
        [0.35, 0.06, 1],
        [0.3, 0.09, 1],
        [0.26, 0.05],
      ],
      14,
    );
    add('arm' + n, 'black', 'cup');
    slab(-0.8, 0.25, 0.23, -0.26, 0.21, 0.2);
    for (const d of [-1, 1]) slab(-UPPER - 0.17, 0.065, 0.17, -0.74, 0.065, 0.21, d * 0.2);
    add('arm' + n, 'blue', 'upper arm');
    hinge('arm', -UPPER, 0.3, 0.1);
    add('arm' + n, 'black', 'elbow pin');
    // Forearm: knuckle and a wide sleeve. The hand sits on a rod that slides out of it when he reaches far.
    hinge('fore', 0, 0.125, 0.18);
    slab(-0.78, 0.3, 0.27, -0.1, 0.125, 0.18);
    add('fore' + n, 'blue', 'forearm');
    slab(-0.86, 0.26, 0.23, -0.76, 0.27, 0.24);
    add('fore' + n, 'black', 'sleeve lip');
    b.turned(
      [
        [0, 0.0],
        [0.15, 0.0],
        [0.15, 0.56, 1],
        [0.105, 0.6, 1],
        [0.105, ROD, 1],
        [0, ROD],
      ],
      12,
    );
    add('rod' + n, 'chrome', 'rod', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    // Hand: +y to the fingertips, the palm looks to +z, the thumb is on his inner side. Drawn for the left, mirrored for the right.
    b.turned(
      [
        [0.12, -0.17],
        [0.25, -0.16, 1],
        [0.31, -0.08, 1],
        [0.31, 0.03, 1],
        [0.26, 0.08],
      ],
      12,
    );
    add('hand' + n, 'black', 'cuff');
    b.block(
      [
        [0.02, 0.27, 0.19],
        [0.16, 0.36, 0.23],
        [0.56, 0.38, 0.22],
        [0.62, 0.35, 0.18],
      ].flatMap(([y, w, d]) => [-1, 1].flatMap((i) => [-1, 1].map((k) => [i * w, y, k * d]))),
      { bevel: 0.05, band: 0.07 },
    );
    b.block(
      [-1, 1].flatMap((i) =>
        [-1, 1].flatMap((k) => [
          [i * 0.15, 0, k * 0.15],
          [i * 0.12, 0.46, k * 0.13],
        ]),
      ),
      { at: at(-s * 0.32, 0.18, 0.12, 0.35, 0, s * 0.72), bevel: 0.045 },
    );
    add('hand' + n, 'blue', 'palm');
    b.box(0, 0.41, -0.225, 0.56, 0.27, 0.12, { bevel: 0.035, band: 0.05 });
    add('hand' + n, 'steel', 'knuckle plate');
    for (const [f, d] of [
      ['A', -s],
      ['B', s],
    ]) {
      node('f' + f + n, [sx + d * 0.18, sy - UPPER - FORE - 0.58, sz], [PI, 0, 0]);
      hinge('f', 0.02, 0.15, 0.17);
      b.block(
        [-1, 1].flatMap((i) =>
          [-1, 1].flatMap((k) => [
            [i * 0.165, 0.04, k * 0.175],
            [i * 0.17, 0.3, k * 0.17 + 0.02],
            [i * 0.13, 0.42, k * 0.15 + 0.07],
          ]),
        ),
        { bevel: 0.045 },
      );
      add('f' + f + n, 'blue', 'finger');
    }
    // Legs.
    const hx = s * HIP[0],
      hy = BODY + HIP[1];
    node('thigh' + n, [hx, hy, 0]);
    node('shin' + n, [hx, hy - THIGH, 0]);
    node('foot' + n, [s * 0.92, 0, 0]);
    b.turned(
      [
        [0.2, -0.38],
        [0.34, -0.3, 1],
        [0.37, -0.14, 1],
        [0.33, -0.02, 1],
        [0.29, -0.02],
      ],
      12,
    );
    add('thigh' + n, 'black', 'hip cup');
    slab(-0.56, 0.31, 0.29, -0.22, 0.29, 0.27);
    for (const d of [-1, 1]) slab(-THIGH - 0.19, 0.08, 0.2, -0.5, 0.08, 0.28, d * 0.23);
    add('thigh' + n, 'blue', 'thigh');
    hinge('t', -THIGH, 0.35, 0.14);
    add('thigh' + n, 'black', 'knee pin');
    hinge('s', 0, 0.13, 0.2);
    slab(-0.62, 0.29, 0.28, -0.16, 0.135, 0.24);
    add('shin' + n, 'blue', 'shin');
    b.turned(
      [
        [0.12, -SHIN - 0.12],
        [0.18, -SHIN - 0.02],
        [0.2, -0.56],
      ],
      12,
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
      0.03,
      0.17,
      { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.025 },
    );
    for (let i = 0; i < 3; i++) b.box(0, 0.022, -0.36 + i * 0.5, 0.9, 0.044, 0.2, { bevel: 0.012 });
    add(F, 'black', 'sole');
    b.block(
      [
        ...foot(0.55, -0.59, 0.7, 0.98, 0.15),
        ...foot(0.565, -0.6, 0.7, 0.96, 0.4),
        ...foot(0.45, -0.52, 0.26, 0.4, 0.68, 0.86),
      ],
      { bevel: 0.05, band: 0.08 },
    );
    b.block(
      [
        [1, 0.66],
        [0, 0.9],
      ].flatMap(([u, y]) =>
        [-1, 1].flatMap((d) => [
          [d * (0.38 + 0.04 * u), y, -0.42 - 0.04 * u],
          [d * (0.38 + 0.04 * u), y, 0.33 + 0.05 * u],
        ]),
      ),
      { bevel: 0.05, band: 0.07 },
    );
    add(F, 'blue', 'boot');
    b.turned(
      [
        [0.3, 0.86],
        [0.31, 0.92, 1],
        [0.27, 0.96, 1],
        [0.2, 0.95],
      ],
      14,
    );
    add(F, 'black', 'cuff');
    for (const d of [s])
      parts.push(...bolt(F, { at: [d * 0.41, 0.78, -0.05], out: [d, 0.16, 0], r: 0.075, kind: 'black', gap: false }));
  }

  // ---- slime: the big bubble, the small ones, drops, and the skin that stands in the nozzle
  node('slime', W.nozzle);
  node('box', [0, 0, 3]);
  node('post', [POST[0], 0, POST[2]]);
  const skin = new Skin();
  own('all', skin.mesh, 'bubble');
  const many = (g, m, n, name) => {
    const x = new T.InstancedMesh(g, m, n);
    x.frustumCulled = false;
    x.count = 0;
    own('all', x, name);
    return x;
  };
  const small = many(new T.SphereGeometry(1, 10, 7), film({ tiny: true }), 24, 'small bubbles'),
    drops = many(new T.SphereGeometry(1, 7, 5), slimeSkin(0.16), 46, 'drops');
  small.renderOrder = 5;
  drops.castShadow = true;
  const dome = new T.SphereGeometry(1, 18, 6, 0, 2 * PI, 0, PI / 2);
  const slime = own('slime', new T.Mesh(dome, slimeSkin(0.2)), 'slime in the throat');
  slime.receiveShadow = true;
  const bath = bathThings();
  own('all', bath.kids, 'little ones');
  own('all', bath.mud, 'mud');
  own('all', bath.clear.mesh, 'clear bubble');
  own('all', bath.suds, 'suds');
  // Light behind the gaps when he bursts.
  const glow = (n, l) => {
      const P = [],
        I = [];
      for (const q of l) {
        const o = P.length / 3;
        P.push(...q.P);
        I.push(...q.I.map((i) => i + o));
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      const m = own(n, new T.Mesh(g, new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide })), 'light in the gaps');
      m.visible = false;
      return m;
    },
    O = (w, d, c, y0, y1) => prism(oct(w, d, c, y0), oct(w, d, c, y1));
  // Bright strips in the grooves: round the sleeves, under the belt, beside the corner plates.
  const slots = [1, -1].flatMap((sx) =>
    [1, -1].flatMap((sz) =>
      [-1, 1].map((e) => {
        const L = (k, y) => [sx * 1.352 + sx * e * k * 0.7071, y, sz * 0.962 - sz * e * k * 0.7071];
        return prism([L(0.2, 0.36), L(0.235, 0.36)], [L(0.2, 1.56), L(0.235, 1.56)]);
      }),
    ),
  );
  const lights = [
    glow('body', [O(1.437, 1.047, 0.385, 0.56, 1.48), O(1.5, 1.11, 0.41, 0.09, 0.17)]),
    glow('hood', [O(1.18, 0.82, 0.346, 1.9, 2.41), ...slots]),
  ];
  // What he sends up when he is kind: a steel box with a brass edge and a fat little plant, and the high shelf on a post where they get sun.
  b.plate(
    [
      [-0.36, -0.36],
      [0.36, -0.36],
      [0.36, 0.36],
      [-0.36, 0.36],
    ],
    0,
    0.5,
    { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.025, band: 0.02 },
    [
      [
        [-0.26, -0.26],
        [0.26, -0.26],
        [0.26, 0.26],
        [-0.26, 0.26],
      ],
    ],
  );
  b.box(0, 0.1, 0, 0.62, 0.1, 0.62, { bevel: 0.02 });
  add('box', 'steel', 'seed box');
  for (const [x, z, w, d] of [
    [0, 0.33, 0.8, 0.14],
    [0, -0.33, 0.8, 0.14],
    [0.33, 0, 0.14, 0.54],
    [-0.33, 0, 0.14, 0.54],
  ])
    b.box(x, 0.47, z, w, 0.14, d, { bevel: 0.03 });
  add('box', 'brass', 'edge of the box');
  b.box(0, 0.4, 0, 0.54, 0.1, 0.54, { bevel: 0.02 });
  add('box', 'black', 'soil');
  {
    b.turned(
      [
        [0.09, 0.4],
        [0.075, 1.1],
        [0.0, 1.2],
      ],
      7,
    );
    for (const [q, y, l, up] of [
      [0.9, 0.74, 0.8, -0.55],
      [3.9, 0.86, 0.85, -0.6],
      [2.4, 1.08, 0.7, -1.0],
    ])
      b.block(
        [
          [0, -0.05, 0],
          [0, 0.07, 0.03],
          [-0.29, 0.06, l * 0.55],
          [0.29, 0.06, l * 0.55],
          [0, 0.13, l],
          [0, -0.06, l * 0.5],
        ],
        { at: at(0, y, 0, up, q, 0), bevel: 0.02 },
      );
    const g = b.take('box', 'steel').geometry,
      m = own(
        'box',
        new T.Mesh(g, new T.MeshPhysicalMaterial({ color: '#3fae1c', roughness: 0.35, clearcoat: 0.6 })),
        'seedling',
      );
    m.castShadow = true;
  }
  b.box(0, 0.12, 0, 1.5, 0.24, 1.3, { bevel: 0.06 });
  b.box(0, POST[1] / 2, 0, 0.42, POST[1] - 0.5, 0.42, { bevel: 0.05 });
  b.box(0, POST[1] - 0.42, 0, 0.62, 0.34, 0.62, { bevel: 0.05 });
  add('post', 'blue', 'post');
  b.box(0, POST[1] - 0.12, 0, 1.36, 0.24, 1.2, { bevel: 0.05 });
  add('post', 'steel', 'shelf');
  b.box(0, 0.36, 0, 0.62, 0.26, 0.62, { bevel: 0.05 });
  add('post', 'brass', 'shoe of the post');
  // Marks find the corners by their edges; only after that each part is told how bare its edges are.
  const scars = marks(nodes, parts);
  rub(parts);
  for (const p of parts)
    if (['slime in the throat', 'light in the gaps', 'bubble', 'small bubbles', 'drops'].includes(p.name))
      p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // The ring is gone: its two brackets stay, one bent out, one bent in. Where the bellows sat a strap waves.
  broke.stump(
    { nodes, parts },
    { after: 'nozzle', parent: 'crown', at: [0, 0, 0], turn: [0, Math.PI / 2, 0] },
    (b, take) => {
      broke.strap(
        b,
        [
          [-0.5, 0.62],
          [-0.38, 1.05],
          [0.04, 1.38],
        ],
        0.44,
        0.1,
        { tear: 0.14 },
      );
      broke.strap(
        b,
        [
          [-0.5, -0.62],
          [-0.6, -1.3],
        ],
        0.44,
        0.1,
        { tear: 0.14 },
      );
      take('steel', 'bent brackets');
    },
  );
  broke.stump(
    { nodes, parts },
    { after: 'cheekR', parent: 'hood', at: [0, 0, 0], turn: broke.facing([-1, 0, 0]) },
    (b, take) => {
      broke.strap(
        b,
        [
          [-0.1, -0.1],
          [0.45, -0.08],
          [0.72, 0.36],
        ],
        0.42,
        0.1,
        { tear: 0.14 },
      );
      take('steel', 'bent strap');
    },
  );
  for (const p of parts) {
    if (p.node === 'stump nozzle') p.geometry.translate(0, 0.8, 0);
    if (p.node === 'stump cheekR') p.geometry.translate(-1.45, 1.0, 0);
  } // his pose() puts joints it does not know on their parent
  return {
    nodes,
    parts,
    face,
    bellows,
    skin,
    bath,
    small,
    drops,
    slime,
    lights,
    marks: scars,
    mounts: [
      { node: 'crown', at: [0, 0.75, 0], r: 1.0, tool: 'nozzle' },
      { node: 'cheekR', at: [0, 0.3, 0], r: 0.8 },
    ],
    core: { node: 'hood', at: [0, 0.99, 1.5], r: 1.2 },
    sockets: [
      { fx: 'stars', node: 'crown', live: 'dizzy', o: { at: [0, 2.0, 0], r: 1.75, size: 0.32 } },
      { fx: 'steam', node: 'crown', live: 'steam', o: { at: [0, 1.5, 0], r: 0.24 } },
      { fx: 'steam', node: 'hood', live: 'leak', o: { at: [-1.9, 1.0, 0], dir: [-1, 0.2, 0], r: 0.18 } },
    ],
  };
}
