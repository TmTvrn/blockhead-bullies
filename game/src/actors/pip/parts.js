// The hard parts of Pip: ball, body, boots, fists, knots. Two sharp features
// on round shapes, three colours in big blocks, no texture anywhere.
import * as T from 'three';
import { clamp01, ease, mix } from '../../core/math.js';

const { PI, sin, cos, abs, max, sqrt, sign } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);

// Colours may go past 1: a lit white should burn, and the slash of his eyes is
// white in any light.
const linear = (hex, k = 1) => {
  const c = new T.Color(hex);
  return [c.r * k, c.g * k, c.b * k];
};
export const tones = {
  black: linear(0x17142a),
  white: linear(0xf7f6ff, 1.1),
  pink: linear(0xff2f9a, 1.08),
  deep: linear(0xc4126f, 1.05),
  glow: [4, 4, 4],
};

// Proportions live here, so he can be re-cut without touching the acting.
export const look = {
  head: 0.47,
  headY: 1.06,
  ball: 0.3,
  ballY: 0.48,
  hipX: 0.13,
  hipY: 0.36,
  stance: 0.045,
  mitt: 1.12,
  reach: 0.76,
  knot: [0, -0.045, -0.515],
};

function grid(rows, cols, at, closed = true, flip = false) {
  const xyz = [],
    idx = [],
    v = V(),
    n = closed ? cols : cols + 1;
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < n; j++) {
      at(i / rows, j / cols, v);
      xyz.push(v.x, v.y, v.z);
    }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = i * n + j,
        b = i * n + (closed ? (j + 1) % n : j + 1),
        c = a + n,
        d = b + n;
      if (flip) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A tube along points. `size(u)` is [half width, half height, power]: power 2
// is round, 1.2 is a lens with two sharp edges.
function sweep(points, size, rows, cols, side = V(1, 0, 0)) {
  const curve = new T.CatmullRomCurve3(
      points.map((p) => V(...p)),
      false,
      'centripetal',
    ),
    P = V(),
    N = V(),
    B = V(),
    S = V();
  return grid(rows, cols, (u, j, o) => {
    curve.getPointAt(u, P);
    curve.getTangentAt(u, N);
    B.crossVectors(N, side).normalize();
    S.crossVectors(B, N).normalize();
    const [w, h, q = 2] = size(u),
      a = j * 2 * PI,
      p = 2 / q;
    o.copy(P)
      .addScaledVector(S, w * sign(cos(a)) * abs(cos(a)) ** p)
      .addScaledVector(B, h * sign(sin(a)) * abs(sin(a)) ** p);
  });
}

function bake(parts) {
  const xyz = [],
    nor = [],
    rgb = [],
    idx = [];
  for (const [g, tone] of parts) {
    const p = g.attributes.position,
      n = g.attributes.normal,
      o = xyz.length / 3;
    for (let i = 0; i < p.count; i++) {
      xyz.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      rgb.push(...tone);
    }
    for (let i = 0; i < g.index.count; i++) idx.push(o + g.index.getX(i));
    g.dispose();
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  out.setIndex(idx);
  return out;
}
const ball = (r, a, b) => new T.SphereGeometry(r, a, b);
const warp = (g, fn) => {
  const p = g.attributes.position,
    v = V();
  for (let i = 0; i < p.count; i++) {
    fn(v.fromBufferAttribute(p, i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};

// The crown is a touch lighter, or he drowns on anything dark.
const headShape = () => {
  const g = bake([[ball(look.head, 24, 15), tones.black]]),
    p = g.attributes.position,
    c = g.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + 1.3 * ease(p.getY(i) / look.head);
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return g;
};
const bodyShape = () => {
  const g = ball(look.ball, 18, 11);
  g.scale(1, 1.04, 0.94);
  g.translate(0, look.ballY, 0);
  return bake([[g, tones.white]]);
};
const knotShape = () => {
  const g = ball(0.13, 10, 7);
  g.scale(1.15, 1, 0.85);
  return bake([[g, tones.deep]]);
};
// One metre long, hanging down from the hip. The rig scales it to reach.
const legShape = () => {
  const g = new T.CylinderGeometry(0.105, 0.085, 1, 8, 1, true);
  g.translate(0, -0.5, 0);
  return bake([[g, tones.black]]);
};

function bootShape() {
  const upper = warp(ball(1, 14, 9), (v) => {
    const t = clamp01(v.z * 0.5 + 0.5);
    v.set(v.x * (0.125 + 0.05 * t), max(-0.05, v.y * (0.17 - 0.02 * t)) + 0.075, v.z * 0.23 + 0.05);
  });
  const sole = new T.CylinderGeometry(1, 0.97, 0.052, 16, 1).toNonIndexed(),
    p = sole.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      t = clamp01(z * 0.5 + 0.5);
    p.setXYZ(i, x * (0.13 + 0.053 * t), p.getY(i) + 0.026, z * 0.238 + 0.05);
  }
  sole.computeVertexNormals();
  sole.setIndex([...Array(p.count).keys()]);
  return bake([
    [upper, tones.black],
    [sole, tones.white],
  ]);
}

// One fist, five hands. All shapes share a topology, so a fist opens by
// morphing instead of swapping. +z is where the fingers go, -y the palm.
const HANDS = {
  open: {
    curl: 1.25,
    len: 0.4,
    spread: 0.16,
    thumb: [
      [-0.16, -0.02, -0.04],
      [-0.28, -0.04, 0.06],
      [-0.31, -0.09, 0.19],
    ],
  },
  fist: {
    curl: 3.5,
    len: 0.46,
    spread: 0,
    thumb: [
      [-0.2, -0.03, -0.03],
      [-0.24, -0.09, 0.12],
      [-0.13, -0.15, 0.25],
      [0.06, -0.15, 0.27],
    ],
  },
  grip: {
    curl: 2.5,
    len: 0.52,
    spread: 0.02,
    thumb: [
      [-0.17, -0.04, 0],
      [-0.22, -0.16, 0.1],
      [-0.16, -0.27, 0.16],
    ],
  },
  flat: {
    curl: -0.1,
    len: 0.42,
    spread: 0.2,
    thumb: [
      [-0.16, -0.02, -0.04],
      [-0.3, -0.02, 0.04],
      [-0.37, 0, 0.17],
    ],
  },
  up: {
    curl: 3.5,
    len: 0.46,
    spread: 0,
    thumb: [
      [-0.17, 0, 0.02],
      [-0.33, 0, 0.05],
      [-0.47, 0, 0.03],
    ],
  },
};
const cap = (u, a, b) => (u < a ? sqrt(1 - ((a - u) / a) ** 2) : u > b ? sqrt(max(0, 1 - ((u - b) / (1 - b)) ** 2)) : 1);
function handParts(h, side) {
  const soft = (t) => sign(t) * abs(t) ** 0.78;
  const palm = warp(ball(1, 14, 8), (v) => v.set(soft(v.x) * 0.225 * (v.z < 0 ? 1 + 0.18 * v.z : 1), soft(v.y) * 0.145, soft(v.z) * 0.19));
  const parts = [palm];
  for (let i = -1; i <= 1; i++) {
    const pts = [],
      n = 8;
    let y = 0.055,
      z = 0.1 - 0.02 * abs(i);
    for (let j = 0; j <= n; j++) {
      pts.push([i * (0.152 + ((h.spread * 0.5 * j) / n) * h.len), y, z]);
      const b = -0.12 + (h.curl * (j + 0.5)) / n,
        ds = (h.len * (i ? 0.93 : 1)) / n;
      y -= sin(b) * ds;
      z += cos(b) * ds;
    }
    parts.push(
      sweep(
        pts,
        (u) => {
          const r = 0.092 * cap(u, 0.12, 0.86) + 0.0005;
          return [r * 0.94, r, 2.3];
        },
        9,
        7,
      ),
    );
  }
  parts.push(
    sweep(
      h.thumb.map(([x, y, z]) => [x * side, y, z]),
      (u) => {
        const r = 0.098 * cap(u, 0.15, 0.75) + 0.0005;
        return [r, r, 2.2];
      },
      7,
      7,
      V(0, 1, 0),
    ),
  );
  return parts;
}
export const SHAPES = ['fist', 'grip', 'flat', 'up'];
function mittShape(side) {
  const skin = (h) => handParts(h, side).map((g) => [g, tones.white]);
  const cuff = new T.TorusGeometry(0.15, 0.045, 6, 14);
  cuff.scale(1.05, 0.82, 1.1);
  cuff.translate(0, 0, -0.2);
  const band = new T.TorusGeometry(0.17, 0.052, 5, 14);
  band.scale(1.08, 0.86, 1.3);
  band.translate(0, 0, -0.13);
  const plug = ball(0.13, 10, 5);
  plug.scale(1, 0.8, 0.35);
  plug.translate(0, 0, -0.19);
  const base = bake([...skin(HANDS.open), [cuff, tones.black], [plug, tones.white], [band, tones.pink]]);
  base.morphTargetsRelative = true;
  base.morphAttributes.position = [];
  base.morphAttributes.normal = [];
  for (const id of SHAPES) {
    const g = bake(skin(HANDS[id]));
    for (const key of ['position', 'normal']) {
      const from = base.attributes[key].array,
        to = g.attributes[key].array,
        d = new Float32Array(from.length);
      for (let i = 0; i < to.length; i++) d[i] = to[i] - from[i];
      base.morphAttributes[key].push(new T.BufferAttribute(d, 3));
    }
    g.dispose();
  }
  return base;
}
// The loose end on each wrist. Pinned at the origin, blowing along -z.
const tieShape = (side) =>
  bake([
    [
      sweep(
        [
          [0, 0, 0],
          [side * 0.04, 0.07, -0.18],
          [side * 0.02, 0.03, -0.52],
        ],
        (u) => {
          const k = u < 0.42 ? mix(0.3, 1, ease(u / 0.42)) : max(0, 1 - (u - 0.42) / 0.58) ** 0.8;
          return [0.1 * k + 0.001, 0.05 * k + 0.003, 1.3];
        },
        6,
        6,
        V(0.2, 1, 0.4),
      ),
      tones.pink,
    ],
  ]);

// Every Pip is cut from the same cloth: baked once, and shared.
let cut = null;
export function shapes() {
  cut ??= {
    head: headShape(),
    body: bodyShape(),
    knot: knotShape(),
    leg: legShape(),
    boot: bootShape(),
    mitts: [mittShape(-1), mittShape(1)],
    ties: [tieShape(-1), tieShape(1)],
  };
  for (const g of Object.values(cut).flat()) g.userData.shared = true;
  return cut;
}
