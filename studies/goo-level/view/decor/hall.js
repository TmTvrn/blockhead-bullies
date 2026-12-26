// The great hall round the whole level: riveted walls with ribs, warm windows, pipes, tanks, catwalks, a roof with skylights, and a glowing pit full of dark machines.
// Everything stands outside the way: walls run round x -55..121, z -184..32 up to y 112; the machine town fills the empty middle (x 26..104, z -68..-14).
// It is always shown (group 'hall'), cut into ten meshes so that walls behind the camera cost nothing; roof, high pipes and pit are one (they are in every picture). Material and light: hall-kit.js, view/light.js.
import * as T from 'three';
import { KIND, Mass, glowMaterial, hallMaterial, shaftMaterial } from './hall-kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import furnish from './hall-props.js';
const { sin, cos, PI, hypot, floor, max, min, atan2 } = Math;
const VIOLET = '#7a3596',
  PLUM = '#4d2169',
  LILAC = '#a88cc6',
  WALL = '#6a5690',
  SLATE = '#4d4478',
  INK = '#241a36',
  BRASS = '#8a5a26',
  STEEL = '#8d8fa8',
  SLIME = '#8fe012',
  AMBER = '#ffa63c';
const MX = 33,
  MZ = -76,
  HX = 88,
  HZ = 108,
  R = 45,
  TOP = 112;
const rnd = (n) => {
  const v = sin(n * 91.713 + 7.31) * 43758.5453;
  return v - floor(v);
};
// The wall line, s in metres clockwise from the north-west; `in_` metres towards the middle. -> [x, z, nx, nz], n points inwards.
const A = 2 * (HX - R),
  B = 2 * (HZ - R),
  Q = (PI / 2) * R,
  LONG = 2 * (A + B + 2 * Q);
export function wall(s, in_ = 0) {
  s = ((s % LONG) + LONG) % LONG;
  let turn = 0;
  const half = A + B + 2 * Q;
  if (s >= half) {
    s -= half;
    turn = 1;
  }
  let x, z, a;
  if (s < A) {
    x = -HX + R + s;
    z = -HZ;
    a = 0;
  } else if ((s -= A) < Q) {
    a = s / R;
    x = HX - R + R * sin(a);
    z = -HZ + R - R * cos(a);
  } else if ((s -= Q) < B) {
    a = PI / 2;
    x = HX;
    z = -HZ + R + s;
  } else {
    s -= B;
    a = PI / 2 + s / R;
    x = HX - R + R * sin(a);
    z = HZ - R - R * cos(a);
  }
  let nx = -sin(a),
    nz = cos(a);
  if (turn) {
    x = -x;
    z = -z;
    nx = -nx;
    nz = -nz;
  }
  return [MX + x + nx * in_, MZ + z + nz * in_, nx, nz];
}
// The shell leans in under the roof: h 0..1 over the whole height -> [in, y]
const shell = (y) => (y < 86 ? [0, y] : [26 * (1 - Math.sqrt(max(0, 1 - ((y - 86) / 26) ** 2))), y]);

export default function (ctx) {
  const { L } = ctx,
    group = ctx.group('hall'),
    lamps = [],
    halos = [],
    mat = hallMaterial(),
    M = (x, y, z, yaw = 0, rx = 0, rz = 0) =>
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, yaw, rz, 'YXZ')),
        new T.Vector3(1, 1, 1),
      );
  const halo = (x, y, z, r, color, k = 1) => {
      const c = new T.Color(color);
      halos.push([x, y, z, r, c.r * k, c.g * k, c.b * k]);
    },
    lamp = (x, y, z, far, color, k = 1) => {
      const c = new T.Color(color);
      lamps.push([x, y, z, far, c.r * k, c.g * k, c.b * k]);
    };
  const parts = {},
    mass = (id) => (parts[id] ??= new Mass(true));
  const BAY = LONG / 50,
    side = (s) => 'w' + floor(((((s / LONG) * 8) % 8) + 8) % 8);
  const on = (s, y = 0, in_ = 0) => {
    const [x, z, nx, nz] = wall(s, in_);
    return M(x, y, z, atan2(nx, nz));
  }; // z of this frame looks into the hall
  const bolt = (m, r, n, y, k = 0.22) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI;
      m.box(sin(a) * r, y, cos(a) * r, k, k, k);
    }
  };
  const flange = (m, r, y, h = 0.7, ink = VIOLET) => {
    m.ink(ink).drum(
      [
        [r, y - h / 2],
        [r + 0.45, y - h / 2 + 0.1],
        [r + 0.5, y],
        [r + 0.45, y + h / 2 - 0.1],
        [r, y + h / 2],
      ],
      20,
    );
  };
  // ---- a tank: glass with glowing slime, violet feet and cap, bands. h of the glass, fill 0..1
  function tank(m, x, y, z, r, h, fill = 0.7, o = {}) {
    m.at(M(x, y, z));
    const n = r > 6 ? 40 : 24,
      b = r * 0.14,
      dome = o.dome ?? true;
    m.ink(VIOLET).drum(
      [
        [r * 0.86, -r * 0.9],
        [r * 1.16, -r * 0.4],
        [r * 1.16, 0],
        [r * 1.04, b],
        [r * 1.04, b * 2],
      ],
      n,
    );
    m.ink(o.slime ?? SLIME, KIND.slime, 0.8).drum(
      [
        [r, 0],
        [r, h * fill],
      ],
      n,
    );
    m.ink('#d8ff62', KIND.lamp, 0.62).drum(
      [
        [r * 1.004, h * fill - 0.16],
        [r * 1.004, h * fill + 0.1],
      ],
      n,
    );
    m.ink('#5b6a96', 0, 0.28).drum(
      [
        [r, h * fill],
        [r, h],
      ],
      n,
    );
    m.ink(LILAC);
    for (let i = 1; i < (o.bands ?? 3); i++)
      m.drum(
        [
          [r, (h * i) / (o.bands ?? 3) - 0.35],
          [r * 1.05, (h * i) / (o.bands ?? 3) - 0.2],
          [r * 1.05, (h * i) / (o.bands ?? 3) + 0.2],
          [r, (h * i) / (o.bands ?? 3) + 0.35],
        ],
        n,
      );
    m.ink(PLUM);
    for (let i = 0; i < (r > 6 ? 8 : 4); i++) {
      const a = (i / (r > 6 ? 8 : 4)) * 2 * PI + 0.3;
      m.at(M(x + sin(a) * r * 1.03, y + h / 2, z + cos(a) * r * 1.03, a)).box(0, 0, 0, r * 0.09, h, r * 0.09);
    }
    m.at(M(x, y, z));
    m.ink(VIOLET).drum(
      dome
        ? [
            [r, h - b],
            [r * 1.12, h],
            [r * 1.12, h + b],
            [r * 0.98, h + b * 1.6],
            [r * 0.8, h + r * 0.34],
            [r * 0.45, h + r * 0.52],
            [r * 0.24, h + r * 0.56],
            [r * 0.24, h + r * 0.8],
            [r * 0.34, h + r * 0.82],
            [r * 0.34, h + r * 0.92],
            [0, h + r * 0.95],
          ]
        : [
            [r, h - b],
            [r * 1.12, h],
            [r * 1.12, h + b],
            [0, h + b * 1.2],
          ],
      n,
    );
    m.ink(LILAC, 0, 0.1);
    bolt(m, r * 1.12, r > 6 ? 18 : 10, h + b, r * 0.07);
    halo(x, y + h * fill * 0.55, z, max(r * 1.9, h * 0.5), '#7fd010', 0.13);
    lamp(x, y + 2, z, r * 3.2 + 6, '#a4ff20', 0.55);
  }
  // ---- the shell, bay by bay
  const warm = (m, s, y, w, h, in_ = 0.35, seed = 0) => {
    // one arched window with frame and sill
    const X = w / 2;
    m.at(on(s, y, in_));
    m.ink('#ffffff', KIND.window, (seed % 97) / 17);
    const arch = (u) => h - X * 0.75 * (1 - Math.sqrt(1 - min(1, max(0, Math.abs(u) - 0.45) / 0.55) ** 2));
    m.sheet(
      (u, v) => {
        const a = u * 2 - 1;
        return [a * X, v * arch(a), 0, a, (v * arch(a)) / h];
      },
      16,
      1,
    );
    m.ink(LILAC, 0, 0.05)
      .tube(
        [
          [-X - 0.2, 0, 0.1],
          [-X - 0.2, h + 0.2, 0.1],
          [X + 0.2, h + 0.2, 0.1],
          [X + 0.2, 0, 0.1],
        ],
        0.42,
        8,
        X * 1.0,
      )
      .box(0, -0.35, 0.5, w + 1.6, 0.6, 1.3, 0.12);
    const [x, z] = wall(s, 1.6);
    halo(x, y + h * 0.45, z, h * 0.95, '#ff8a2a', 0.42);
    lamp(x, y + h * 0.4, z, h * 2.1, '#ff9a3c', 1.5);
  };
  for (let i = 0; i < 50; i++) {
    const s0 = i * BAY,
      sm = s0 + BAY / 2,
      id = side(sm),
      m = mass(id).at(),
      k = rnd(i + 3);
    // plates in three belts, the roof slope above
    m.ink(i % 2 ? WALL : '#735c9c', KIND.plates);
    for (const [y0, y1, ny] of [
      [0, 44, 8],
      [44, 86, 8],
      [86, 104, 4],
      [104, 111.9, 4],
    ])
      m.sheet(
        (u, v) => {
          const y = y0 + (y1 - y0) * v,
            [in_, h] = shell(y),
            [x, z] = wall(s0 + BAY * u, in_);
          return [x, h, z, s0 + BAY * u, y];
        },
        3,
        ny,
      );
    // rib between two bays, from the pit into the roof, with a lighter shoe and a collar at each catwalk
    m.ink(PLUM);
    const rib = (o, d, w, y0, y1, n) => {
      for (const [a, b, c, e] of [
        [-w, w, d, d],
        [w, w, d, -0.2],
        [-w, -w, -0.2, d],
      ])
        m.sheet(
          (u, v) => {
            const y = y0 + (y1 - y0) * v,
              [in_, h] = shell(y),
              [x, z] = wall(s0 + a + (b - a) * u, in_ + o + c + (e - c) * u);
            return [x, h, z];
          },
          1,
          n,
        );
    };
    rib(0, 2.1, 1.05, 0, 86, 7);
    rib(0, 2.1, 1.05, 86, 111.9, 8);
    m.ink(VIOLET);
    rib(2.1, 0.5, 0.5, 0, 86, 7);
    rib(2.1, 0.5, 0.5, 86, 111.9, 8);
    m.at(on(s0));
    for (const y of [20, 45, 73, 88]) m.ink(y === 88 ? BRASS : LILAC).box(0, y, 1.5, 3.1, 1.5, 3.1, 0.2);
    // belts along the wall
    m.at(on(sm));
    m.ink(VIOLET).box(0, 30, 0.6, BAY, 1.4, 1.2, 0.25).box(0, 59.5, 0.6, BAY, 1.2, 1.1, 0.25);
    m.ink(BRASS).box(0, 86.5, 0.7, BAY, 0.9, 1.3, 0.2);
    // catwalks at 46 and 74 with rail, posts, brackets and little lamps
    for (const y of [46, 74]) {
      m.at(on(sm));
      m.ink(SLATE).box(0, y, 3.1, BAY + 0.2, 0.35, 3, 0.08);
      m.ink(BRASS, 0, 0.05)
        .box(0, y + 1.25, 4.5, BAY + 0.2, 0.13, 0.13)
        .box(0, y + 0.72, 4.5, BAY + 0.2, 0.09, 0.09);
      for (let j = -2; j <= 2; j++) m.box((j * BAY) / 5, y + 0.65, 4.5, 0.12, 1.3, 0.12);
      m.ink(PLUM);
      for (const j of [-1, 1]) m.box(j * 4, y - 1, 1.6, 0.4, 0.4, 3.4);
      if (i % 2 === (y === 46 ? 0 : 1)) {
        m.ink(AMBER, KIND.lamp, 1.5).box(0, y - 0.45, 4.2, 0.6, 0.5, 0.6, 0.1);
        const [x, z] = wall(sm, 4.2);
        halo(x, y - 0.5, z, 2.6, '#ff9430', 0.7);
        lamp(x, y - 1, z, 11, '#ff9430', 1.1);
      }
    }
    // what the bay is for
    const what = ['win', 'pipes', 'win', 'fall', 'win', 'wheel', 'big', 'pipes', 'win', 'tanks'][i % 10];
    if (what === 'win') {
      warm(m, sm, 50, 8.6, 6.8, 0.35, i * 7 + 40);
      if (k > 0.35) warm(m, sm, 33, 8, 7, 0.35, i * 11 + 9);
      if (k < 0.75) for (const x of [-3, 3]) warm(m, sm + x, 77.4, 4, 4.4, 0.35, i * 5 + x + 71);
      m.at(on(sm));
      m.ink(INK).box(0, 10, 0.5, 8, 14, 1, 0.2);
    }
    if (what === 'big') {
      warm(m, sm, 49.5, 9.5, 20, 0.4, i * 13);
      warm(m, sm, 10, 8.6, 12, 0.4, i * 17);
    }
    if (what === 'pipes') {
      m.at(on(sm));
      for (const [x, r, c] of [
        [-4, 1.3, VIOLET],
        [-0.9, 0.9, LILAC],
        [1.7, 1.5, PLUM],
        [4.6, 0.75, BRASS],
      ]) {
        m.ink(c).tube(
          [
            [x, 0, 2.2 + r],
            [x, 40 + 9 * rnd(i + x), 1 + r],
            [x + 0.01, 84, 1 + r],
            [x, 97, 9 + r],
          ],
          r,
          12,
          5,
        );
        for (const y of [12, 38, 66, 80]) {
          const q = m.m;
          m.at(q.clone().multiply(M(x, y, y < 38 ? 2.2 + r - (y / 40) * 1.2 : 1 + r)));
          flange(m, r, 0, 0.9, c === VIOLET ? LILAC : VIOLET);
          m.at(q);
        }
      }
      m.ink(SLIME, KIND.slime, 0.9).tube(
        [
          [-2.5, 24, 1.6],
          [-2.5, 58, 1.6],
        ],
        0.55,
        10,
      );
    }
    if (what === 'fall') {
      const y = 62 + 14 * k;
      m.at(on(sm, y).multiply(M(0, 0, 0, 0, PI / 2)));
      m.ink(VIOLET).drum(
        [
          [4, -1],
          [4, 5],
          [4.6, 5],
          [4.6, 6.4],
          [3.3, 6.4],
          [3.1, 3],
        ],
        28,
      );
      m.ink('#14210a', 0, 0.4).disc(3.2, 3.2, 24);
      m.at(on(sm));
      m.ink('#9cf01a', KIND.fall, 0.85).sheet(
        (u, v) => {
          const a = u * 2 - 1,
            t = v;
          return [
            a * (2.9 - 0.7 * (1 - t) * (1 - a * a * 0.4)),
            y - 1.4 + (t > 0.93 ? (1.0 * (t - 0.93)) / 0.07 : 0) - ((0.93 - min(t, 0.93)) / 0.93) * (y - 2),
            6.6 + 1.6 * Math.sqrt(1 - min(1, t)) + 0.9 * (1 - a * a),
            u,
            v * y,
          ];
        },
        10,
        14,
      );
      const [x, z] = wall(sm, 9);
      halo(x, y - 6, z, 13, '#8fe010', 0.28);
      halo(x, 5, z, 16, '#a8ff20', 0.35);
      lamp(x, y - 8, z, 24, '#a4ff20', 0.9);
      lamp(x, y - 34, z, 24, '#a4ff20', 0.8);
    }
    if (what === 'tanks') {
      for (const [x, r, h] of [
        [-3.6, 2.7, 13],
        [3.4, 2.4, 17],
      ]) {
        const [a, b] = wall(sm + x, 6.4);
        m.at();
        tank(m, a, 50, b, r, h, 0.45 + 0.4 * rnd(i + x), { bands: 3 });
        m.at(M(a, 0, b))
          .ink(PLUM)
          .drum(
            [
              [1.6, 0],
              [1.2, 44],
              [r, 48],
            ],
            12,
          );
        m.at(on(sm))
          .ink(VIOLET)
          .tube(
            [
              [x, 50 + h + 1.2, 6.4],
              [x, 50 + h + 5, 6.4],
              [x, 50 + h + 5, 0],
            ],
            0.7,
            10,
          );
      }
    }
  }
  // ---- wheels on the walls, turning
  const gear = new Mass(true);
  {
    const g = gear;
    g.at(M(0, 0, 0, 0, PI / 2));
    g.ink(BRASS, 0, 0.05).drum(
      [
        [5.2, -0.7],
        [6.6, -0.7],
        [6.6, 0.7],
        [5.2, 0.7],
        [5.2, -0.7],
      ],
      48,
    );
    g.ink(VIOLET).drum(
      [
        [0, -1],
        [1.5, -1],
        [1.7, 1],
        [0.9, 1.6],
        [0, 1.6],
      ],
      24,
    );
    for (let i = 0; i < 8; i++) {
      g.at(M(0, 0, 0, 0, 0, (i / 8) * 2 * PI));
      g.ink(LILAC).box(0, 3.4, 0, 0.8, 4.4, 0.7, 0.15);
    }
    for (let i = 0; i < 20; i++) {
      g.at(M(0, 0, 0, 0, 0, (i / 20) * 2 * PI));
      g.ink(BRASS).box(0, 7, 0, 1.15, 1.4, 1.2, 0.2);
    }
  }
  const wheels = [];
  for (let i = 5; i < 50; i += 10) {
    const s = i * BAY + BAY / 2,
      [x, z, nx, nz] = wall(s, 2.6);
    for (const [y, k, v] of [
      [62, 1, 0.16],
      [35, 0.62, -0.26],
    ])
      wheels.push({ x, y, z, yaw: atan2(nx, nz), k, v });
  }
  // ---- roof: plates, girders, round lamps, skylights
  const roof = mass('core').at();
  roof.ink(SLATE);
  {
    const o = roof.v(MX, 114, MZ, 0, -1, 0),
      n = 60;
    for (let i = 0; i <= n; i++) {
      const [x, z] = wall((i / n) * LONG, 26);
      roof.v(x, 111.8, z, 0, -1, 0);
    }
    for (let i = 0; i < n; i++) roof.I.push(o, o + 1 + i, o + 2 + i);
  }
  for (let z = -160; z <= 14; z += 21.75) {
    roof.at();
    roof.ink(PLUM).box(MX, 107.5, z, 150, 1.1, 2.2, 0.25).box(MX, 101.5, z, 128, 0.9, 1.6, 0.2);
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
        0.1,
      );
  }
  for (const x of [-22, 5.5, 33, 60.5, 88]) roof.ink(SLATE).box(x, 109.5, MZ, 1.8, 2.4, 190, 0.3);
  const round = (x, z, y = 96, r = 2.6) => {
    roof.at(M(x, y, z));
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
    halo(x, y - 0.6, z, r * 3.4, '#9db2ff', 0.62);
    lamp(x, y - 3, z, 30, '#8c9cff', 0.5);
  };
  const holes = [
    [0, -52, 7.5],
    [44, -83, 8],
    [2, -130, 9],
    [56, -141, 8],
    [78, -104, 6.5],
    [-12, 2, 7],
    [64, -42, 10],
  ];
  for (let x = -30; x <= 100; x += 26)
    for (let z = -160; z <= 10; z += 29)
      if (!holes.some(([a, b, r]) => hypot(a - x, b - z) < r + 6)) round(x + (z % 2 ? 6 : 0), z, 97 + 3 * rnd(x + z));
  const cones = [];
  for (const [x, z, r] of holes) {
    roof.at(M(x, 107.5, z));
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
    for (let i = 0; i < 3; i++) roof.at(M(x, 109.6, z, (i * PI) / 3)).box(0, 0, 0, r * 2, 0.5, 0.55);
    halo(x, 106, z, r * 3.2, '#a9bcff', 0.7);
    lamp(x, 100, z, 46, '#9fb0ff', 1.1);
    const c = new T.CylinderGeometry(r * 0.92, r * 2.5, 104, 48, 1, true).toNonIndexed();
    c.translate(x, 56, z);
    cones.push(c);
  }
  // ---- long pipes under the roof and across the room, high above every way
  const high = mass('core').at();
  const line = (pts, r, c, glass) => {
    high.at();
    high.ink(c, glass ? KIND.slime : 0, glass ? 0.95 : 0).tube(pts, r, 14);
    if (glass)
      for (let i = 0; i < pts.length - 1; i++) {
        const a = new T.Vector3(...pts[i]),
          b = new T.Vector3(...pts[i + 1]),
          l = a.distanceTo(b),
          n = max(1, floor(l / 13));
        for (let j = 0; j <= n; j++) {
          const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()),
            u = 0.06 + (0.88 * j) / n;
          high.at(new T.Matrix4().compose(a.clone().lerp(b, u), q, new T.Vector3(1, 1, 1)));
          flange(high, r, 0, 1);
        }
      }
  };
  line(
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
  line(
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
  line(
    [
      [28, 98, -176],
      [28, 98, -60],
      [-50, 98, -60],
    ],
    1.3,
    VIOLET,
  );
  line(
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
  line(
    [
      [-46, 66, 6],
      [-30, 70, 6],
      [-30, 70, 28],
    ],
    1.1,
    LILAC,
  );
  // ---- the machine town in the empty middle: five great tanks, towers, bridges, a slime wheel
  const town = mass('town');
  const T5 = [
    [64, 14, -42, 10, 44, 0.72],
    [40, 12, -56, 6, 30, 0.55],
    [88, 12, -56, 6.5, 40, 0.8],
    [44, 12, -28, 6.5, 26, 0.6],
    [90, 12, -26, 8, 28, 0.5],
    [104, 12, -8, 6, 34, 0.7],
  ];
  for (const [x, y, z, r, h, f] of T5) {
    town.at();
    tank(town, x, y, z, r, h, f, { bands: 4 });
    town
      .at(M(x, 0, z))
      .ink(PLUM)
      .drum(
        [
          [r * 1.3, 0],
          [r * 1.3, 6],
          [r, 8],
          [r * 0.9, y - r * 0.6],
        ],
        24,
      );
    town.ink(SLATE).drum(
      [
        [r * 1.12, y + h * 0.42],
        [r * 1.12 + 2.4, y + h * 0.42],
        [r * 1.12 + 2.4, y + h * 0.42 + 0.3],
        [r * 1.12, y + h * 0.42 + 0.3],
      ],
      32,
    );
    town.ink(BRASS, 0, 0.05).drum(
      [
        [r * 1.12 + 2.3, y + h * 0.42 + 1.4],
        [r * 1.12 + 2.42, y + h * 0.42 + 1.4],
        [r * 1.12 + 2.42, y + h * 0.42 + 1.55],
        [r * 1.12 + 2.3, y + h * 0.42 + 1.55],
      ],
      32,
    );
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 2 * PI;
      town.box(sin(a) * (r * 1.12 + 2.35), y + h * 0.42 + 0.8, cos(a) * (r * 1.12 + 2.35), 0.12, 1.3, 0.12);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + x,
        X = sin(a) * (r * 1.12 + 1.6),
        Z = cos(a) * (r * 1.12 + 1.6);
      town.ink(AMBER, KIND.lamp, 1.5).box(X, y + h * 0.42 - 0.5, Z, 0.6, 0.6, 0.6, 0.1);
      halo(x + X, y + h * 0.42 - 0.6, z + Z, 2.8, '#ff9430', 0.6);
      lamp(x + X, y + h * 0.42 - 2, z + Z, 12, '#ff9430', 1);
    }
  }
  const link = (pts, r, c = VIOLET, glass) => {
    town
      .at()
      .ink(c, glass ? KIND.slime : 0, glass ? 1 : 0)
      .tube(pts, r, 14);
  };
  link(
    [
      [64, 66, -42],
      [64, 74, -42],
      [40, 74, -42],
      [40, 46, -56],
    ],
    1.7,
  );
  link(
    [
      [88, 60, -56],
      [88, 70, -56],
      [70, 70, -46],
      [64, 64, -42],
    ],
    1.3,
    LILAC,
  );
  link(
    [
      [44, 30, -34],
      [44, 30, -50],
    ],
    1.5,
    SLIME,
    true,
  );
  link(
    [
      [54, 24, -42],
      [90, 24, -34],
    ],
    1.6,
    SLIME,
    true,
  );
  link(
    [
      [90, 46, -26],
      [90, 58, -26],
      [104, 58, -8],
      [104, 50, -8],
    ],
    1.3,
  );
  link(
    [
      [40, 8, -56],
      [40, 5, -28],
      [90, 5, -26],
    ],
    2.4,
    PLUM,
  );
  const port = (m, r, seed) => {
    m.ink('#fff', KIND.window, seed);
    const o = m.v(0, 0, 0.1, 0, 0, 1, 0, 0.42),
      n = 24;
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * 2 * PI;
      m.v(sin(a) * r, cos(a) * r, 0.1, 0, 0, 1, sin(a) * 0.98, 0.42 + cos(a) * 0.4);
    }
    for (let j = 0; j < n; j++) m.I.push(o, o + 2 + j, o + 1 + j);
  };
  for (const [x, z, h, w] of [
    [52, -20, 34, 8],
    [76, -22, 48, 9],
    [30, -44, 38, 7],
    [100, -42, 58, 9],
    [74, -62, 42, 7],
    [34, -20, 22, 7],
  ]) {
    const r = w * 0.62;
    town.at(M(x, 0, z));
    town.ink(SLATE).drum(
      [
        [r, 0],
        [r, h],
      ],
      28,
    );
    town.ink(VIOLET);
    for (let y = 6; y < h - 2; y += 8.4)
      town.drum(
        [
          [r, y - 0.6],
          [r + 0.5, y - 0.35],
          [r + 0.5, y + 0.35],
          [r, y + 0.6],
        ],
        28,
      );
    town.drum(
      [
        [r, h - 1],
        [r + 0.9, h - 0.6],
        [r + 0.9, h + 0.5],
        [r * 0.9, h + 1.2],
        [r * 0.5, h + 2.6],
        [r * 0.32, h + 2.8],
        [r * 0.32, h + 6],
        [r * 0.46, h + 6.3],
        [r * 0.46, h + 7.4],
        [0, h + 7.6],
      ],
      28,
    );
    town.ink(LILAC, 0, 0.1);
    bolt(town, r + 0.9, 14, h, 0.4);
    for (let f = 0; f < 5; f++) {
      const a = (f / 5) * 2 * PI + x;
      for (let j = 0; j < floor(h / 8.4) - 1; j++) {
        if (rnd(x + f * 7 + j * 3) < 0.5) continue;
        const y = 10.2 + j * 8.4;
        town.at(M(x + sin(a) * (r - 0.05), y, z + cos(a) * (r - 0.05), a));
        town
          .ink(LILAC)
          .at(town.m.clone().multiply(M(0, 0, 0, 0, PI / 2)))
          .drum(
            [
              [1.3, -0.3],
              [1.95, -0.3],
              [1.95, 0.45],
              [1.5, 0.6],
              [1.3, 0.3],
            ],
            24,
          );
        town.at(M(x + sin(a) * (r - 0.05), y, z + cos(a) * (r - 0.05), a));
        port(town, 1.4, rnd(x + j + f) * 5.6);
        halo(x + sin(a) * (r + 1), y, z + cos(a) * (r + 1), 3.8, '#ff8a2a', 0.42);
      }
    }
    lamp(x, h * 0.5, z, 14, '#ff9a3c', 0.5);
  }
  for (const [a, b] of [
    [
      [52, 34, -24],
      [44, 34, -30],
    ],
    [
      [60, 33.5, -20],
      [72, 33.5, -22],
    ],
    [
      [76, 47, -26],
      [100, 47, -40],
    ],
  ]) {
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      l = hypot(dx, dz);
    town.at(M((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2, atan2(dx, dz)));
    town.ink(SLATE).box(0, 0, 0, 2.6, 0.4, l + 4);
    town.ink(BRASS, 0, 0.05);
    for (const s of [-1, 1]) {
      town.box(s * 1.2, 1.3, 0, 0.13, 0.13, l + 4);
      for (let j = 0; j <= l; j += 3) town.box(s * 1.2, 0.7, j - l / 2, 0.12, 1.2, 0.12);
    }
  }
  wheels.push(
    { x: 64, y: 34, z: -30.6, yaw: 0, k: 1.35, v: 0.1 },
    { x: 76, y: 38, z: -17.2, yaw: 0, k: 0.5, v: -0.3 },
    { x: 95.3, y: 40, z: -42, yaw: -PI / 2, k: 0.6, v: 0.22 },
  );
  // ---- the pit: glowing deep, dark machines, and a leg under every deck that stands free
  const pit = mass('core').at();
  pit.ink('#3f7a08', KIND.lake).sheet((u, v) => [-60 + 186 * u, 0.4, 36 - 224 * v], 8, 8);
  const way = L.solids.filter((s) => !s.move && s.skin !== 'hidden'),
    busy = (x, z, r) =>
      way.some((s) => hypot(s.x - x, s.z - z) < s.reach + r) ||
      T5.some(([a, , b, q]) => hypot(a - x, b - z) < q + r + 1);
  for (let i = 0; i < 150; i++) {
    const x = -48 + 162 * rnd(i * 3.1),
      z = 26 - 204 * rnd(i * 5.7 + 2),
      w = 3 + 6 * rnd(i + 0.5),
      h = 3 + 13 * rnd(i * 2.3) ** 2;
    if (busy(x, z, w * 0.6)) continue;
    pit.at(M(x, 0, z, floor(rnd(i) * 4) * 0.4));
    pit.ink([INK, PLUM, SLATE][i % 3]);
    if (i % 3) pit.box(0, h / 2, 0, w, h, w * (0.5 + rnd(i + 9)), 0.4).box(0, h, 0, w * 0.6, 1.2, w * 0.4, 0.2);
    else
      pit.drum(
        [
          [w / 2, 0],
          [w / 2, h],
          [w * 0.56, h + 0.2],
          [w * 0.56, h + 1],
          [w * 0.3, h + 2],
          [0, h + 2.2],
        ],
        18,
      );
    if (i % 4 === 1) {
      pit.ink(AMBER, KIND.lamp, 1.2).box(0, h + 0.9, w * 0.2, 0.5, 0.5, 0.5);
      halo(x, h + 1.5, z, 2.4, '#ff9430', 0.6);
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = -46 + 150 * rnd(i * 7.7),
      z = 20 - 190 * rnd(i * 4.1),
      y = 3 + 7 * rnd(i);
    pit
      .at()
      .ink(i % 2 ? PLUM : VIOLET)
      .tube(
        [
          [x, 0, z],
          [x, y, z],
          [x + 26 * (rnd(i) - 0.5), y, z + 30 * (rnd(i + 4) - 0.5)],
          [x + 26 * (rnd(i) - 0.5), 0, z + 32 * (rnd(i + 4) - 0.5)],
        ],
        0.8 + rnd(i * 9),
        10,
      );
  }
  const near = (x, y, z) =>
    (L.chute?.line ?? []).some((p) => p[1] < y + 1 && hypot(p[0] - x, p[2] - z) < 4.6) ||
    way.some((s) => s.top < y - 3 && s.top - s.depth > 0 && hypot(s.x - x, s.z - z) < s.reach + 1.2);
  const legs = {}; // they come and go with their part
  for (const s of way) {
    if (
      !['deck', 'round', 'stone', 'grate'].includes(s.skin) ||
      s.reach < 2.6 ||
      s.top - s.depth < 6 ||
      s.leg === false
    )
      continue;
    const y = s.top - s.depth - 2.4;
    if (near(s.x, y, s.z)) continue;
    const r = min(2.1, s.reach * 0.32),
      pit = (legs[s.partId] ??= new Mass(true));
    pit.at(M(s.x, 0, s.z));
    pit.ink(PLUM).drum(
      [
        [r * 2.1, 0],
        [r * 1.7, 5],
        [r * 1.05, 9],
        [r * 0.95, y],
      ],
      18,
    );
    pit.ink(VIOLET);
    for (let j = 12; j < y - 2; j += 9.5)
      pit.drum(
        [
          [r * 0.98, j - 0.6],
          [r * 1.25, j - 0.35],
          [r * 1.25, j + 0.35],
          [r * 0.98, j + 0.6],
        ],
        18,
      );
    pit.ink(PLUM).drum(
      [
        [r * 0.95, y],
        [r * 1.5, y + 2.4],
      ],
      18,
    );
  }
  // ---- everything becomes meshes
  for (const [id, m] of Object.entries(parts)) {
    const o = new T.Mesh(m.take(lamps), mat);
    o.name = 'hall-' + id;
    o.matrixAutoUpdate = false;
    group.add(o);
  }
  for (const [id, m] of Object.entries(legs)) {
    const o = new T.Mesh(m.take(lamps), mat);
    o.name = 'legs';
    o.matrixAutoUpdate = false;
    ctx.group(id).add(o);
  }
  const Wh = new T.InstancedMesh(gear.take(), mat, wheels.length);
  Wh.frustumCulled = false;
  group.add(Wh);
  const quad = new T.InstancedBufferGeometry(),
    q = new T.PlaneGeometry(1, 1);
  quad.index = q.index;
  quad.setAttribute('position', q.attributes.position);
  quad.instanceCount = halos.length;
  quad.setAttribute('spot', new T.InstancedBufferAttribute(new Float32Array(halos.flatMap((h) => h.slice(0, 4))), 4));
  quad.setAttribute(
    'tint',
    new T.InstancedBufferAttribute(new Float32Array(halos.flatMap((h) => [h[4], h[5], h[6], 1])), 4),
  );
  const glow = new T.Mesh(quad, glowMaterial(mat.uniforms));
  glow.frustumCulled = false;
  glow.renderOrder = 3;
  group.add(glow);
  const sm = shaftMaterial(mat.uniforms),
    shafts = new T.Mesh(mergeGeometries(cones), sm);
  shafts.renderOrder = 4;
  group.add(shafts); // all daylight in one draw: it only adds, so order does not matter
  furnish(ctx);
  // The big tank shines through the haze from the very first step; close by the shine is gone.
  const shine = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { k: { value: 0 } },
      vertexShader:
        'varying vec2 q;void main(){q=position.xy;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*vec2(26.,44.);gl_Position=projectionMatrix*v;}',
      fragmentShader:
        'varying vec2 q;uniform float k;void main(){float d=max(0.,1.-length(q));gl_FragColor=vec4(vec3(.50,.86,.10)*d*d*k,1.);}',
    }),
  );
  shine.position.set(0, 62, -114);
  shine.renderOrder = 5;
  shine.frustumCulled = false;
  group.add(shine);
  // ---- the crane: carries a bale of sponge from here to there under the roof, for ever
  const crane = new T.Group(),
    cm = new Mass();
  cm.ink(BRASS).box(0, 0, 0, 150, 1.6, 2.4, 0.3);
  cm.ink(VIOLET).box(34, -1.4, 0, 9, 2.2, 5, 0.4);
  const lm = cm,
    hang = new T.Matrix4().makeTranslation(34, -24, 0);
  lm.at(hang);
  lm.ink(INK).box(-2.6, 11, 0, 0.16, 22, 0.16).box(2.6, 11, 0, 0.16, 22, 0.16);
  lm.ink(BRASS).box(0, 0.4, 0, 6.4, 0.8, 1.4, 0.2);
  lm.ink('#b8551a', 0, 0.12).box(0, -3, 0, 6, 5.4, 4.6, 1.1);
  lm.ink(VIOLET).box(-1.6, -3, 0, 0.5, 5.7, 4.9, 0.1).box(1.6, -3, 0, 0.5, 5.7, 4.9, 0.1);
  crane.add(new T.Mesh(cm.take(), mat));
  crane.position.set(MX, 100, -40);
  group.add(crane);
  const o = new T.Object3D(),
    calm = ctx.calm ? 0.25 : 1;
  ctx.hall = {
    uniforms: mat.uniforms,
    lamps,
    shafts,
    count: () => Object.values(parts).reduce((n, m) => n + m.I.length / 3, 0),
  };
  let first = true;
  return {
    tick(dt, t) {
      mat.uniforms.uTime.value = t;
      {
        const e = ctx.camera.position,
          d = hypot(e.x - shine.position.x, e.z - shine.position.z),
          k = max(0, min(1, (d - 40) / 60)) * (L.flags.drained ? 0 : 1);
        shine.visible = k > 0.01;
        shine.material.uniforms.k.value = 0.5 * k * (0.92 + 0.08 * sin(t * 0.7));
      }
      if (first) {
        first = false;
      }
      for (let i = 0; i < wheels.length; i++) {
        const w = wheels[i];
        o.position.set(w.x, w.y, w.z);
        o.rotation.set(0, w.yaw, 0);
        o.rotateZ(t * w.v * calm);
        o.scale.setScalar(w.k);
        o.updateMatrix();
        Wh.setMatrixAt(i, o.matrix);
      }
      Wh.instanceMatrix.needsUpdate = true;
      crane.position.z = -40 + 22 * sin(t * 0.035);
    },
  };
}
