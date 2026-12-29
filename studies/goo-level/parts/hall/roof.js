// The roof: plates, girders, round lamps, skylights, and the long pipes under it.
import * as T from 'three';
import { KIND } from './kit.js';
import { VIOLET, PLUM, LILAC, SLATE, INK, SLIME } from './colors.js';
import { matrix, flange, rnd, wall, LONG, MIDDLE } from './places.js';

const { PI, hypot, floor, max } = Math;

// Openings for daylight: x, z, radius.
const HOLES = [
  [0, -52, 7.5],
  [44, -83, 8],
  [2, -130, 9],
  [56, -141, 8],
  [78, -104, 6.5],
  [-12, 2, 7],
  [64, -42, 10],
];

// => the cones of daylight that fall through the skylights
export function roofOver(hall) {
  const roof = hall.all.at();
  ceiling(roof);
  girders(roof);
  for (let x = -30; x <= 100; x += 26)
    for (let z = -160; z <= 10; z += 29)
      if (!HOLES.some(([a, b, r]) => hypot(a - x, b - z) < r + 6))
        roundLamp(hall, roof, x + (z % 2 ? 6 : 0), z, 97 + 3 * rnd(x + z));
  const cones = HOLES.map(([x, z, r]) => skylight(hall, roof, x, z, r));
  highPipes(roof);
  return cones;
}

function ceiling(roof) {
  roof.ink(SLATE);
  const o = roof.v(MIDDLE.x, 114, MIDDLE.z, 0, -1, 0);
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const [x, z] = wall((i / n) * LONG, 26);
    roof.v(x, 111.8, z, 0, -1, 0);
  }
  for (let i = 0; i < n; i++) roof.I.push(o, o + 1 + i, o + 2 + i);
}

function girders(roof) {
  for (let z = -160; z <= 14; z += 21.75) {
    roof.at();
    roof.ink(PLUM).box(MIDDLE.x, 107.5, z, 150, 1.1, 2.2, 0.25).box(MIDDLE.x, 101.5, z, 128, 0.9, 1.6, 0.2);
    roof.ink(VIOLET);
    for (let x = -28; x <= 94; x += 8.7)
      roof.tube(
        [
          [x, 101.7, z],
          [x + 4.35, 107.2, z],
          [x + 8.7, 101.7, z],
        ],
        0.32,
        5,
        0, // its corners are inside the girders
      );
  }
  for (const x of [-22, 5.5, 33, 60.5, 88]) roof.ink(SLATE).box(x, 109.5, MIDDLE.z, 1.8, 2.4, 190, 0.3);
}

function roundLamp(hall, roof, x, z, y) {
  const r = 2.6;
  roof.at(matrix(x, y, z));
  roof.ink(VIOLET).drum(
    [
      [r * 0.72, 0.5],
      [r * 1.12, -0.4],
      [r * 1.2, -0.1],
      [r * 0.95, 1.2],
      [r * 0.5, 1.8],
      [r * 0.3, 2.8],
      [0, 2.9],
    ],
    28,
  );
  roof.ink('#e9efff', KIND.lamp, 1.7).disc(r * 0.9, 0.05, 28, -1);
  roof.ink(INK).box(0, 8, 0, 0.18, 11, 0.18);
  hall.halo(x, y - 0.6, z, r * 3.4, '#9db2ff', 0.62);
  hall.lamp(x, y - 3, z, 30, '#8c9cff', 0.5);
}

function skylight(hall, roof, x, z, r) {
  roof.at(matrix(x, 107.5, z));
  roof.ink(LILAC).drum(
    [
      [r, 3.8],
      [r, 0],
      [r + 1.2, -0.6],
      [r + 2, 0],
      [r + 2, 4],
    ],
    40,
  );
  roof.ink('#dfe8ff', KIND.lamp, 1.55).disc(r, 2.6, 40, -1);
  roof.ink(PLUM);
  for (let i = 0; i < 3; i++) roof.at(matrix(x, 109.6, z, (i * PI) / 3)).box(0, 0, 0, r * 2, 0.5, 0.55);
  hall.halo(x, 106, z, r * 3.2, '#a9bcff', 0.7);
  hall.lamp(x, 100, z, 46, '#9fb0ff', 1.1);
  const c = new T.CylinderGeometry(r * 0.92, r * 2.5, 104, 48, 1, true).toNonIndexed();
  c.translate(x, 56, z);
  return c;
}

// Long pipes under the roof and across the room, high above every way.
function highPipes(m) {
  highPipe(
    m,
    [
      [-50, 90, -40],
      [-36, 90, -40],
      [-36, 90, -100],
      [-36, 84, -160],
      [-36, 40, -171],
    ],
    1.5,
    SLIME,
    true,
  );
  highPipe(
    m,
    [
      [118, 88, -60],
      [92, 88, -60],
      [92, 94, -20],
      [30, 94, -20],
      [30, 94, 26],
    ],
    1.9,
    SLIME,
    true,
  );
  highPipe(
    m,
    [
      [28, 98, -176],
      [28, 98, -60],
      [-50, 98, -60],
    ],
    1.3,
    VIOLET,
  );
  highPipe(
    m,
    [
      [116, 80, -150],
      [96, 80, -150],
      [96, 92, -80],
      [50, 92, -60],
      [50, 60, -44],
    ],
    1.4,
    SLIME,
    true,
  );
  highPipe(
    m,
    [
      [-46, 66, 6],
      [-30, 70, 6],
      [-30, 70, 28],
    ],
    1.1,
    LILAC,
  );
}

function highPipe(high, pts, r, c, glass) {
  high.at();
  high.ink(c, glass ? KIND.slime : 0, glass ? 0.95 : 0).tube(pts, r, 14);
  if (glass)
    for (let i = 0; i < pts.length - 1; i++) {
      const a = new T.Vector3(...pts[i]);
      const b = new T.Vector3(...pts[i + 1]);
      const l = a.distanceTo(b);
      const n = max(1, floor(l / 13));
      for (let j = 0; j <= n; j++) {
        const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        const u = 0.06 + (0.88 * j) / n;
        high.at(new T.Matrix4().compose(a.clone().lerp(b, u), q, new T.Vector3(1, 1, 1)));
        flange(high, r, 0, 1);
      }
    }
}
