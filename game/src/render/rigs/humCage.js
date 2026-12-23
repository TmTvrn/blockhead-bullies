// What the bullies keep them in. Every cage is a handful of loose pieces, so
// two hands can bend it open and it can come apart.
import * as T from 'three';
import { bake } from './humBake.js';

const { PI, sin, cos } = Math;
const RED = 0xc9212c;
const AMBER = 0xf7b80c;
const IRON = 0x26305c;
const STEEL = 0x44558f;
const INK = 0x14121f;
const BLUE = 0x1d42bd;
const CHALK = 0xfff0d2;

const piece = (x, y, z, fn, more = {}) => {
  const g = bake(fn);
  g.userData.shared = true;
  return { g, x, y, z, ...more };
};

// A cross little face, so everybody knows whose box this is.
const scowl = (b, z, s = 1) => {
  b.box(0, 0, z, 0.42 * s, 0.3 * s, 0.04, AMBER);
  for (const k of [-1, 1]) b.at(k * 0.1 * s, 0.02 * s, z + 0.025, { rz: k * 0.42 }, (q) => q.box(0, 0, 0, 0.13 * s, 0.055 * s, 0.01, INK));
  b.box(0, -0.085 * s, z + 0.025, 0.2 * s, 0.035 * s, 0.01, INK);
};

const bars = (r, top, n, square) => Array.from({ length: n }, (_, i) => {
  const a = (i + 0.5) * 2 * PI / n;
  const k = square ? r / Math.max(Math.abs(sin(a)), Math.abs(cos(a))) : r;
  const x = k * sin(a);
  return piece(x, 0.14 + top / 2, k * cos(a), (b) => b.box(0, 0, 0, 0.085, top, 0.085, i % 2 ? STEEL : IRON), { side: Math.sign(x) || 1, bends: true });
});

const make = {
  box: () => [
    piece(0, 0.08, 0, (b) => {
      b.box(0, 0, 0, 1.36, 0.16, 1.36, IRON);
      b.box(0, 0.09, 0, 1.1, 0.03, 1.1, STEEL);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(x * 0.6, 0, z * 0.6, 0.26, 0.24, 0.26, RED);
    }),
    ...bars(0.56, 1.02, 8, true),
    piece(0, 1.24, 0, (b) => {
      b.box(0, 0, 0, 1.36, 0.18, 1.36, RED);
      b.box(0, 0.1, 0, 0.84, 0.05, 0.84, IRON);
      b.at(0, 0.02, 0.69, { rx: -0.14 }, (q) => scowl(q, 0, 0.9));
      b.tube([[-0.16, 0.1, 0], [-0.16, 0.3, 0], [0.16, 0.3, 0], [0.16, 0.1, 0]], 0.045, INK, { n: 4, seg: 5 });
    }, { lid: true }),
  ],
  // Two of them share it at noon. Somebody is going to be disappointed.
  lunch: () => [
    piece(0, 0.08, 0, (b) => {
      b.box(0, 0, 0, 1.5, 0.12, 1.4, IRON);
      for (const s of [-1, 1]) b.box(s * 0.71, 0.18, 0, 0.09, 0.34, 1.4, RED).box(0, 0.18, s * 0.66, 1.5, 0.34, 0.09, RED);
      b.at(0, 0.18, 0.7, {}, (q) => scowl(q, 0.01, 0.8));
    }),
    piece(0, 0.42, -0.74, (b) => {
      b.box(0, 0.62, 0, 1.5, 1.24, 0.12, RED).box(0, 0.62, 0.07, 1.26, 1, 0.03, IRON);
      b.tube([[-0.2, 1.2, 0], [-0.2, 1.42, 0], [0.2, 1.42, 0], [0.2, 1.2, 0]], 0.05, INK, { n: 4, seg: 5 });
    }, { lid: true }),
    ...[-1, 1].map((s) => piece(s * 0.42, 0.7, 0, (b) => {
      b.box(0, 0, 0.62, 0.1, 0.72, 0.05, INK).box(0, 0.36, 0, 0.1, 0.05, 1.28, INK).box(0, -0.06, 0.65, 0.2, 0.2, 0.05, AMBER);
    }, { side: s, bends: true })),
  ],
  // Very like the others, if you have never seen a bully.
  costume: () => [
    piece(0, 0.1, 0, (b) => {
      for (const s of [-1, 1]) b.box(s * 0.3, 0, 0.08, 0.4, 0.2, 0.62, RED);
    }),
    piece(0, 0.2, 0.5, (b) => {
      b.box(0, 0.36, 0, 1.12, 0.72, 0.08, AMBER);
      for (const s of [-1, 1]) b.at(s * 0.24, 0.5, 0.045, { rz: s * 0.5 - 0.1 }, (q) => q.box(0, 0, 0, 0.28, 0.08, 0.012, INK));
      for (const [x, y, r] of [[-0.24, 0.2, 0.4], [-0.08, 0.25, -0.5], [0.08, 0.19, 0.5], [0.24, 0.26, -0.4]]) b.at(x, y, 0.045, { rz: r }, (q) => q.box(0, 0, 0, 0.2, 0.05, 0.012, INK));
      b.at(0.46, 0.62, 0.046, { rz: 0.5 }, (q) => q.box(0, 0, 0, 0.3, 0.1, 0.012, CHALK));
    }),
    ...[-1, 1].map((s) => piece(s * 0.54, 0.56, 0, (b) => b.box(0, 0, 0, 0.08, 0.72, 0.96, AMBER).box(s * 0.12, 0, 0.1, 0.2, 0.2, 0.2, BLUE), { side: s, bends: true })),
    piece(0, 0.56, -0.5, (b) => b.box(0, 0, 0, 1.12, 0.72, 0.08, AMBER)),
  ],
  jar: () => [
    piece(0, 0.07, 0, (b) => b.lathe([[0, -0.07, IRON], [0.74, -0.07, IRON], [0.74, 0.07, IRON], [0.66, 0.07, IRON], [0, 0.07, STEEL]], 10)),
    piece(0, 0.72, 0, (b) => {
      for (const a of [0.95, 1.2, 3.9]) b.at(0, 0, 0, { ry: a }, (q) => q.box(0, 0.04, 0.665, a === 1.2 ? 0.05 : 0.11, 0.86, 0.015, 0xffffff));
    }, { glass: true }),
    piece(0, 1.42, 0, (b) => {
      b.lathe([[0, -0.1, RED], [0.76, -0.1, IRON], [0.76, 0.02, IRON], [0.76, 0.14, RED], [0.62, 0.22, RED], [0, 0.22, RED]], 10);
      for (const [x, z] of [[-0.3, 0.1], [0.24, 0.26], [0.1, -0.3]]) b.box(x, 0.222, z, 0.13, 0.012, 0.13, INK);
      b.at(0, 0.02, 0.72, {}, (q) => scowl(q, 0.04, 0.8));
    }, { lid: true }),
  ],
  net: () => {
    const cord = (turn) => piece(0, 0, 0, (b) => {
      const at = (j, k) => {
        const u = j / 5;
        const a = k * 2 * PI / 6 + turn * u * 1.6;
        const r = 0.1 + 0.62 * sin(PI * Math.min(1, u * 1.12) ** 0.8) * (u < 0.98 ? 1 : 0.2);
        return [r * sin(a), 0.06 + 1.56 * u, r * cos(a)];
      };
      for (let k = 0; k < 6; k++) b.tube(Array.from({ length: 6 }, (_, j) => at(j, k)), 0.026, CHALK, { n: 3, seg: 6, caps: false });
    }, { bends: true, side: turn });
    return [cord(1), cord(-1), piece(0, 1.62, 0, (b) => {
      b.lathe([[0.1, 0, RED], [0.16, 0.08, RED], [0.1, 0.18, RED], [0.05, 0.2, INK]], 7);
      b.box(0, 3.3, 0, 0.05, 6.2, 0.05, INK);
    }, { lid: true })];
  },
  hook: () => [
    piece(-0.34, 0.62, 0, (b) => b.box(0, 0, 0, 0.72, 0.2, 1.24, AMBER).box(-0.3, 0, 0, 0.16, 0.3, 1.34, IRON), { bends: true, side: -1 }),
    piece(0.34, 0.62, 0, (b) => b.box(0, 0, 0, 0.72, 0.2, 1.24, AMBER).box(0.3, 0, 0, 0.16, 0.3, 1.34, IRON), { bends: true, side: 1 }),
    piece(0, 1.5, 0, (b) => {
      for (const s of [-1, 1]) b.tube([[s * 0.68, -0.8, 0], [s * 0.6, -0.1, 0], [0, 0.34, 0]], 0.05, INK, { n: 4, seg: 4 });
      b.box(0, 0.4, 0, 0.3, 0.26, 0.26, RED);
      b.box(0, 3.6, 0, 0.07, 6.2, 0.07, INK);
    }, { lid: true }),
  ],
};

const made = {};
export const cage = (kind) => (made[kind] ||= (make[kind] || make.box)());

export const glass = () => {
  const g = new T.CylinderGeometry(0.66, 0.66, 1.2, 10, 1, true);
  const paint = new T.Color(0xd9fff4);
  g.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => paint.toArray()).flat(), 3));
  g.translate(0, 0.72, 0);
  return g;
};
