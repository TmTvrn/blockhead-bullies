// What the little sponge fellows are made of: five bodies and the golden bead, hats, eyes, mouth, boots and arms.
import * as T from 'three';
import { Mass } from '../../parts/hall/kit.js';

const { sin, cos, PI, hypot, abs, round } = Math;

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// The outline of a ball for drum().
const ballLine = (y, r) => range(7, (i) => [r * sin((i / 6) * PI), y - r * cos((i / 6) * PI)]);

// Soft normals: points that share a place and nearly a direction share a normal.
function smooth(m, limit = 0.45) {
  const by = new Map(),
    { P, N } = m,
    out = N.slice();
  for (let i = 0; i < P.length; i += 3) {
    const k = `${round(P[i] * 2000)},${round(P[i + 1] * 2000)},${round(P[i + 2] * 2000)}`;
    by.has(k) ? by.get(k).push(i) : by.set(k, [i]);
  }
  for (const l of by.values())
    for (const i of l) {
      let x = 0,
        y = 0,
        z = 0;
      for (const j of l)
        if (N[i] * N[j] + N[i + 1] * N[j + 1] + N[i + 2] * N[j + 2] > limit) {
          x += N[j];
          y += N[j + 1];
          z += N[j + 2];
        }
      const d = hypot(x, y, z) || 1;
      out[i] = x / d;
      out[i + 1] = y / d;
      out[i + 2] = z / d;
    }
  m.N = out;
  return m;
}

const geometryOf = (m) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(m.P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(m.N, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(m.C, 3));
  g.setIndex(m.I);
  return g;
};

// ---- bodies
// form: distance to the surface; ex: half width of the face; ey: height of the eyes, eye: their size; ez: how far in front they sit;
// top: top of the head; mouth: how far the mouth stands out from the eyes; arm: how far out the arms hang
const sponges = (K) => {
  const pores = (x, y, z) => 0.035 * (K.noise(x * 5, y * 5, z * 5) - 0.5) * 2;
  return {
    loaf: {
      form: (x, y, z) => K.brick(x, y, z, 0, 0.46, 0, 0.86 + 0.06 * sin(y * 7), 0.72, 0.58, 0.2) + pores(x, y, z),
      ex: 0.19,
      ey: 0.54,
      eye: 0.135,
      ez: 0.27,
      top: 0.82,
      mouth: 0.078,
      arm: 0.44,
    },
    ball: {
      form: (x, y, z) => hypot(x, (y - 0.46) * 1.08, z * 1.08) - 0.44 + pores(x, y, z) * 1.5,
      ex: 0.17,
      ey: 0.55,
      eye: 0.155,
      ez: 0.36,
      top: 0.86,
      mouth: 0.045,
      arm: 0.4,
      round: true,
    },
    pear: {
      form: (x, y, z) =>
        K.melt(K.ball(x, y, z, 0, 0.36, 0, 0.37), K.ball(x, y, z, 0, 0.82, 0, 0.27), 0.3) + pores(x, y, z),
      ex: 0.13,
      ey: 0.84,
      eye: 0.175,
      ez: 0.21,
      top: 1.1,
      mouth: 0.095,
      arm: 0.3,
      narrow: true,
    },
    tall: {
      form: (x, y, z) => K.brick(x, y, z, 0, 0.6, 0, 0.5, 1.0, 0.46, 0.18) + pores(x, y, z),
      ex: 0.135,
      ey: 0.8,
      eye: 0.135,
      ez: 0.21,
      top: 1.1,
      mouth: 0.082,
      arm: 0.25,
      narrow: true,
    },
    bun: {
      form: (x, y, z) =>
        K.melt(K.brick(x, y, z, 0, 0.36, 0, 1.0, 0.46, 0.56, 0.21), K.ball(x, y, z, 0.1, 0.55, 0, 0.24), 0.25) +
        pores(x, y, z),
      ex: 0.2,
      ey: 0.42,
      eye: 0.155,
      ez: 0.27,
      top: 0.78,
      mouth: 0.075,
      arm: 0.44,
    },
  };
};
const sponge = (K, form) => {
  const box = [
      [-0.62, -0.1, -0.5],
      [0.62, 1.25, 0.5],
    ],
    g = K.soft('foam', 'fellow', form, box, 0.045).geometry;
  g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  return g;
};
// The golden one: a bead with a pale swirl.
const bead = () => {
  const g = new T.SphereGeometry(0.44, 36, 24),
    P = g.attributes.position,
    c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const swirl = abs(P.getX(i) * 0.8 + P.getY(i) * 0.45 + 0.16 * sin(P.getZ(i) * 7)) < 0.05 ? 1 : 0;
    c.set([1, 0.5 + 0.42 * swirl, 0.03 + 0.66 * swirl], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  return g.translate(0, 0.44, 0);
};
// By number, as looks(i).body says: 0 to 4 are sponges, GOLDEN is the bead.
export const GOLDEN = 5;
export const makeBodies = (K) => [
  ...Object.values(sponges(K)).map((b) => ({ ...b, geometry: sponge(K, b.form) })),
  { geometry: bead(), ex: 0.17, ey: 0.54, eye: 0.175, ez: 0.38, top: 0.88, mouth: 0.055, arm: 0.25 },
];

// ---- hats, drawn around the top of the head. By number, as looks(i).hat says; a number too many means a bare head.
const HATS = {
  jelly(m) {
    m.ink('#2fb9a8')
      .drum(
        [
          [0.35, -0.1],
          [0.37, -0.02],
          [0.33, 0.12],
          [0.2, 0.22],
          [0, 0.25],
        ],
        20,
      )
      .ink('#7fe3d2')
      .drum(
        [
          [0.35, -0.13],
          [0.4, -0.09],
          [0.4, -0.03],
          [0.36, 0],
        ],
        20,
      );
    for (const [x, y, r] of [
      [-0.12, 0.36, 0.05],
      [0.1, 0.42, 0.065],
    ]) {
      m.ink('#2fb9a8').tube(
        [
          [x * 0.6, 0.2, 0],
          [x, y, 0],
        ],
        0.015,
        5,
      );
      m.ink('#9bf0e0').drum(ballLine(y, r), 10);
    }
  },
  nut(m) {
    m.ink('#a9a8b8').drum(
      [
        [0.14, 0.0],
        [0.3, 0.0],
        [0.33, 0.04],
        [0.33, 0.16],
        [0.3, 0.2],
        [0.14, 0.2],
        [0.14, 0.0],
      ],
      6,
    );
  },
  cone(m) {
    m.ink('#f0357e')
      .drum(
        [
          [0.24, -0.04],
          [0.13, 0.24],
        ],
        18,
      )
      .ink('#fff3d8')
      .drum(
        [
          [0.13, 0.24],
          [0.085, 0.34],
        ],
        18,
      )
      .ink('#f0357e')
      .drum(
        [
          [0.085, 0.34],
          [0.01, 0.52],
        ],
        18,
      )
      .ink('#ffc021')
      .drum(ballLine(0.54, 0.07), 10);
  },
  cap(m) {
    m.ink('#c22018')
      .drum(
        [
          [0.29, -0.06],
          [0.3, 0.02],
          [0.24, 0.13],
          [0.1, 0.18],
          [0, 0.19],
        ],
        20,
      )
      .ink('#fff3d8')
      .box(0, -0.03, 0.34, 0.34, 0.035, 0.26, 0.015);
  },
  hard(m) {
    m.ink('#ffc021')
      .drum(
        [
          [0.4, -0.05],
          [0.4, -0.02],
          [0.31, 0.0],
          [0.29, 0.12],
          [0.18, 0.22],
          [0, 0.25],
        ],
        20,
      )
      .box(0, 0.12, 0, 0.09, 0.3, 0.5, 0.03)
      .ink('#fff6d8')
      .box(0, 0.08, 0.3, 0.14, 0.12, 0.05, 0.02);
  },
  bow(m) {
    m.ink('#2d62c9').box(0, 0.04, 0.05, 0.11, 0.11, 0.1, 0.03);
    for (const s of [-1, 1])
      m.sheet(
        (u, v) => {
          const a = v * 2 * PI,
            r = 0.03 + 0.11 * u;
          return [s * (0.05 + 0.24 * u), 0.05 + sin(a) * r * (s > 0 ? 1 : -1), 0.05 + cos(a) * 0.055 * (0.4 + u)];
        },
        3,
        12,
      );
  },
};
const NAMES = Object.keys(HATS);
export const CONE = NAMES.indexOf('cone');
export const BOW = NAMES.indexOf('bow');
export const makeHats = () =>
  Object.values(HATS).map((draw) => {
    const m = new Mass();
    draw(m);
    return geometryOf(smooth(m, 0.6));
  });

// ---- faces and limbs
// Eye: white ball, pink-brown ring, pupil, spark; looks to +z.
const eye = (K) => {
  const m = new Mass().at(K.at(0, 0, 0, -PI / 2, 0, 0)),
    cap = (a0, a1, r, color, n) =>
      m.ink(color).drum(
        range(n + 1, (i) => {
          const a = a0 + ((a1 - a0) * i) / n;
          return [r * sin(a), -r * cos(a)];
        }),
        22,
      );
  cap(0, 0.46, 1.012, '#0d0710', 3);
  cap(0.46, 0.8, 1.006, '#a8461a', 2);
  cap(0.78, 0.84, 1.004, '#3a160c', 1);
  cap(0.84, PI * 0.8, 1, '#fffaf2', 6);
  return m
    .at(K.at(-0.22, 0.28, 0.955, -0.27, -0.22, 0))
    .ink('#ffffff')
    .drum(
      [
        [0.17, 0],
        [0.12, 0.05],
        [0, 0.07],
      ],
      10,
    );
};
const lid = () =>
  new Mass()
    .ink('#a8480f')
    .drum(
      [
        [1.0, -0.05],
        [1.055, -0.05],
        [1.06, 0.03],
        [1.045, 0.05],
      ],
      22,
    )
    .ink('#ff9238')
    .drum(
      range(8, (i) => [1.05 * cos(((i / 7) * PI) / 2), 1.05 * sin(((i / 7) * PI) / 2)]),
      22,
    );
// A flat fan of n triangles round its first point.
const fan = (m, z, n, rim) => {
  const o = m.v(0, 0, z, 0, 0, 1);
  for (let i = 0; i <= n; i++) m.v(...rim(i / n), 0, 0, 0, 1);
  for (let i = 0; i < n; i++) m.I.push(o, o + 1 + i, o + 2 + i);
};
const mouth = (K) => {
  const m = new Mass().ink('#3a0d22');
  fan(m, 0.02, 14, (u) => [cos(PI + u * PI), sin(PI + u * PI) * 0.95]);
  m.ink('#ff5a86').at(K.at(0, -0.62, 0.035));
  fan(m, 0, 12, (u) => [cos(u * 2 * PI) * 0.45, sin(u * 2 * PI) * 0.24]);
  return m;
};
// Shut eyes: one fat dark line that smiles, with a lash at its outer end. Upside down it is a laugh.
const shutEye = (K) => {
  const m = new Mass().ink('#3a1208').tube(
    range(9, (i) => {
      const a = PI + (i / 8) * PI;
      return [cos(a), sin(a) * 0.62 + 0.18, 0];
    }),
    0.17,
    7,
    0.1,
  );
  for (const d of [-1, 1]) m.at(K.at(d, 0.18, 0)).drum(ballLine(0, 0.17), 8);
  m.at(null);
  for (const d of [-1, 1])
    m.tube(
      [
        [d, 0.12, 0],
        [d * 1.36, 0.02, -0.05],
      ],
      0.11,
      6,
    );
  return m;
};
const boot = () => {
  const m = new Mass()
    .ink('#23418f')
    .drum(
      [
        [0.0, 0],
        [0.13, 0],
        [0.155, 0.03],
        [0.14, 0.11],
        [0.08, 0.17],
        [0, 0.18],
      ],
      14,
    )
    .ink('#fff3d8')
    .drum(
      [
        [0.15, 0.0],
        [0.165, 0.012],
        [0.165, 0.035],
        [0.15, 0.05],
      ],
      14,
    );
  // longer in front
  for (let i = 2; i < m.P.length; i += 3) if (m.P[i] > 0) m.P[i] *= 1.45;
  return m;
};
const arm = () =>
  new Mass().ink('#f07a22').drum(
    [
      [0, -0.36],
      [0.075, -0.33],
      [0.1, -0.26],
      [0.075, -0.17],
      [0.05, -0.08],
      [0.055, 0],
      [0, 0.04],
    ],
    10,
  );
export const makeParts = (K) => ({
  eye: geometryOf(smooth(eye(K))),
  lid: geometryOf(smooth(lid())),
  mouth: geometryOf(mouth(K)),
  shutEye: geometryOf(smooth(shutEye(K))),
  boot: geometryOf(smooth(boot(), 0.2)),
  arm: geometryOf(smooth(arm())),
});
