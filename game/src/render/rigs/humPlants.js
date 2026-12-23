// The plants of the valley, in pieces. A piece is one instanced mesh: what
// stands still, and what opens. Round and ringed, dark at the foot, cream at
// the rim, warm in the middle, and drawn from above first.
import { valley as V } from '../../core/valley.js';
import { bake } from './humBake.js';

const { PI, sin, cos } = Math;
const WHITE = 0xffffff;
const PALE = 0xe9dcc8;
const DARK = V.leafDeep;
const INK = 0x1c3b3a;
const IRON = 0x34406e;

const PIECES = {
  // Lip plants. Three curled blades, or two buttons.
  tuft: (b) => {
    for (const [a, h, s] of [[0.2, 0.5, 1], [2.2, 0.36, 0.8], [4.3, 0.42, 0.9]]) b.at(0, 0, 0, { ry: a }, (q) => {
      q.tri([-0.07 * s, 0, 0], [0.07 * s, 0, 0], [0.04 * s, h * 0.7, 0.13], V.leaf).tri([-0.07 * s, 0, 0], [0.04 * s, h * 0.7, 0.13], [-0.04 * s, h * 0.7, 0.13], V.leaf);
      q.tri([-0.05 * s, h * 0.7, 0.13], [0.05 * s, h * 0.7, 0.13], [0, h, 0.36], V.lime);
    });
  },
  button: (b) => {
    for (const [x, z, s] of [[0, 0, 1], [0.24, 0.12, 0.66]]) b.at(x, 0, z, { s }, (q) => q.lathe([[0.055, 0, DARK], [0.05, 0.2, V.cream], [0.19, 0.2, DARK], [0.17, 0.29, V.coral], [0.08, 0.35, V.cream], [0, 0.36, V.coral]], 8));
  },
  // It has made peace with concrete. It leans out over the edge.
  moss: (b) => {
    for (const [x, z, r, h, c] of [[0, 0, 0.34, 0.13, V.leaf], [0.36, 0.06, 0.24, 0.1, 0x7bd08a], [-0.32, 0.1, 0.22, 0.16, 0x46b184]]) b.at(x, 0, z, {}, (q) => q.lathe([[r, 0, DARK], [r * 1.02, h * 0.4, DARK], [r * 0.7, h * 0.9, c], [0, h, c]], 7));
    b.quad([-0.2, 0.06, 0.32], [0.16, 0.06, 0.32], [0.1, -0.34, 0.4], [-0.1, -0.42, 0.4], V.leaf);
    b.quad([0.2, 0.05, 0.28], [0.46, 0.05, 0.28], [0.4, -0.2, 0.38], [0.28, -0.24, 0.38], 0x7bd08a);
  },
  tyre: (b) => b.lathe([[0.36, 0, IRON], [0.62, 0, IRON], [0.7, 0.1, IRON], [0.7, 0.26, INK], [0.6, 0.36, IRON], [0.4, 0.36, V.cream], [0.34, 0.24, IRON], [0, 0.27, V.core]], 12),
  // What springs up when a Hum is free. Painted white, coloured one by one.
  bloom: (b) => {
    b.lathe([[0.035, 0, DARK], [0.03, 0.26, V.leaf]], 3);
    b.at(0, 0.26, 0, {}, (q) => {
      q.spin(6, (s) => s.tri([0, 0.02, 0.04], [0.13, 0.05, 0.2], [0, 0.03, 0.34], WHITE).tri([0, 0.02, 0.04], [0, 0.03, 0.34], [-0.13, 0.05, 0.2], PALE));
      q.lathe([[0.1, 0.04, V.terra], [0.07, 0.1, V.butter], [0, 0.12, V.butter]], 6);
    });
  },
  // A big one: shut like a lantern, open like a plate.
  bowl: (b) => {
    b.lathe([[0.56, 0, DARK, 0.1], [0.5, 0.12, V.leaf, 0.1], [0.24, 0.26, DARK]], 12, { waves: 6 });
    b.lathe([[0.24, 0.2, DARK], [0.42, 0.42, V.leaf], [0.36, 0.56, V.cream], [0.2, 0.6, V.terra], [0, 0.58, V.terra]], 9);
    b.spin(5, (s) => s.at(0, 0.56, 0.18, { rx: 0.4 }, (t) => t.lathe([[0.03, 0, V.butter], [0.025, 0.2, V.butter], [0.06, 0.25, V.cream], [0, 0.32, V.cream]], 4)));
    b.ball(0, 0.72, 0, 0.17, V.butter, 1);
  },
  petal: (b) => b.petal([[0, 0, 0.18, V.leaf], [0.34, 0.03, 0.36, V.cream], [0.8, 0.1, 0.43, WHITE], [1.2, 0.3, 0.27, WHITE], [1.42, 0.52, 0.03, V.terra]], { thick: 0.05, rim: V.cream, cup: 0.14, under: PALE }),
  // Watches Pip. The eye is painted on.
  stalk: (b) => {
    b.lathe([[0.36, 0, DARK, 0.2], [0.09, 0.14, V.leaf]], 10, { waves: 5 });
    b.tube([[0, 0, 0], [-0.1, 0.55, -0.04], [0.05, 1.05, -0.06], [0, 1.4, 0]], (u) => 0.08 - 0.02 * u, (u) => (Math.floor(u * 8) % 3 === 1 ? V.leafPale : DARK), { n: 5, seg: 8, caps: false });
    for (const s of [-1, 1]) b.at(0, 0.5, 0, { ry: s * 1.3 }, (t) => t.petal([[0.02, 0, 0.04, DARK], [0.3, 0.16, 0.15, V.leaf], [0.56, 0.08, 0.02, V.leaf]], { thick: 0.03, rim: V.leafPale }));
  },
  eye: (b) => b.at(0, 0, 0, { rx: PI / 2 }, (t) => {
    t.lathe([[0, -0.16, DARK], [0.24, -0.12, DARK], [0.34, 0.02, V.terra], [0.34, 0.08, V.cream], [0.3, 0.2, V.cream], [0.2, 0.3, V.leaf], [0.13, 0.33, INK], [0, 0.35, INK]], 11);
    t.lathe([[0.05, 0.35, WHITE], [0, 0.352, WHITE]], 6).at(0.07, 0, -0.08, {}, (q) => q.lathe([[0.055, 0.345, WHITE], [0, 0.37, WHITE]], 6));
  }),
  ray: (b) => b.petal([[0, 0, 0.11, V.terra], [0.32, 0.02, 0.17, WHITE], [0.54, -0.04, 0.02, V.cream]], { thick: 0.03, rim: V.cream, cup: 0.14, under: PALE }),
  // Shy. Pops back into his pipe.
  pipe: (b) => b.lathe([[0.24, 0, DARK, 0.2], [0.18, 0.1, DARK], [0.19, 0.24, V.leaf], [0.2, 0.38, DARK], [0.21, 0.52, V.leaf], [0.27, 0.56, V.cream], [0.27, 0.63, V.cream], [0.16, 0.6, V.terra], [0, 0.5, V.terra]], 10, { waves: 5 }),
  fan: (b) => b.spin(8, (s) => s.petal([[0.02, 0, 0.03, V.terra], [0.18, 0.3, 0.08, WHITE], [0.56, 0.47, 0.16, WHITE], [0.82, 0.38, 0.02, V.cream]], { thick: 0.03, under: PALE })),
  // Bells on a crook.
  crook: (b) => {
    b.lathe([[0.4, 0, DARK, 0.2], [0.13, 0.2, V.leaf], [0.11, 0.4, DARK]], 10, { waves: 5 });
    b.tube([[0, 0.3, 0], [0.04, 1.2, 0], [0, 2.1, 0], [0.32, 2.65, 0], [0.82, 2.55, 0], [1.02, 1.95, 0], [0.84, 1.62, 0]], (u) => 0.12 - 0.07 * u, (u) => (Math.floor(u * 13) % 4 === 2 ? V.lime : DARK), { n: 5, seg: 13 });
  },
  bell: (b) => {
    b.lathe([[0.03, 0, DARK], [0.15, -0.06, V.leaf], [0.24, -0.26, WHITE], [0.27, -0.44, WHITE], [0.42, -0.6, WHITE, 0.12], [0.38, -0.66, V.cream, 0.12], [0.2, -0.46, V.terra], [0, -0.3, V.terra]].reverse().map((r, i, all) => [r[0], r[1], all[Math.max(0, i - 1)][2], r[3]]), 10, { waves: 5 });
    b.ball(0, -0.66, 0, 0.09, V.butter, 0);
  },
  // A tree is a stack of plates on a ringed pole.
  trunk: (b) => {
    b.lathe([[0.72, 0, V.trunk, 0.25], [0.34, 0.24, V.trunk, 0.12], [0.24, 0.7, V.terra], [0.22, 0.82, V.cream], [0.2, 1.5, V.trunk], [0.19, 1.62, V.cream], [0.15, 2.5, V.trunk], [0.1, 4, V.trunk]], 10, { waves: 5 });
  },
  plate: (b) => {
    b.lathe([[0, -0.1, DARK], [0.5, -0.16, DARK], [0.98, -0.12, DARK, 0.07], [1.04, 0.02, DARK, 0.07], [0.99, 0.09, V.lime, 0.07], [0.72, 0.2, WHITE], [0.64, 0.21, V.leafPale], [0.36, 0.3, WHITE], [0.3, 0.3, V.leafPale], [0, 0.34, WHITE]], 18, { waves: 9 });
  },
  // A lamp of seeds, brighter the calmer it is.
  puff: (b) => {
    b.lathe([[0.26, 0, DARK, 0.25], [0.07, 0.14, V.leaf], [0.05, 1.3, DARK], [0.12, 1.36, V.terra], [0.1, 1.48, V.terra], [0, 1.5, V.terra]], 8, { waves: 4 });
    for (let i = 0; i < 22; i++) {
      const y = 1 - 2 * (i + 0.5) / 22;
      const a = i * 2.39996;
      b.at(0, 1.42, 0, { ry: a, rx: Math.acos(y) }, (t) => {
        t.tri([-0.02, 0.1, 0], [0.02, 0.1, 0], [0, 0.46, 0], V.leafPale);
        t.at(0, 0.48, 0, { s: 0.08 }, (u) => u.lathe([[0, -1, V.cream], [1, 0, i % 4 ? V.cream : V.coral], [0, 1, i % 4 ? WHITE : V.apricot]], 4));
      });
    }
  },
};

const made = {};
export const piece = (kind) => {
  if (!made[kind]) {
    made[kind] = bake(PIECES[kind]);
    made[kind].userData.shared = true;
  }
  return made[kind];
};

// A plant is a list of its pieces: which, how many, where they sit and how
// they move between shut (0) and open (1, a little more while it overshoots).
// `set(o, i, open, t, look)` fills x y z, rx ry rz, s or sx sy sz.
const { max, min } = Math;
const ring = (o, i, n, r, y) => {
  o.ry = i * 2 * PI / n;
  o.x = sin(o.ry) * r;
  o.z = cos(o.ry) * r;
  o.y = y;
};
const TINTS = { warm: [0xffb27a, 0xffd98a, 0xff9a68, 0xfff0d2], leaf: [0x46b184, 0x5cc48c, 0x7bd08a], sun: [0xffe08f, 0xffbe86, 0xa9e6dc, 0xfff6e2] };
export const tintOf = (family, k) => TINTS[family][k % TINTS[family].length];

export const PLANTS = {
  tuft: { size: 0.5, see: 34, parts: [{ kind: 'tuft', n: 1, set: (o, i, open) => { o.sy = 0.5 + 0.5 * open; } }] },
  button: { size: 0.4, see: 34, parts: [{ kind: 'button', n: 1, set: (o, i, open) => { o.sy = 0.55 + 0.45 * open; } }] },
  moss: { size: 0.5, see: 40, parts: [{ kind: 'moss', n: 1, set: (o, i, open) => { o.sy = 0.6 + 0.4 * open; } }] },
  tyre: { size: 0.8, see: 60, parts: [{ kind: 'tyre', n: 1, set: () => {} }] },
  bloom: { size: 0.4, see: 46, parts: [{ kind: 'bloom', n: 1, tint: 'warm', set: (o, i, open) => {
    o.sx = o.sz = max(0.001, open);
    o.sy = max(0.001, min(1.15, open * 1.6));
  } }] },
  bowl: { size: 1.6, see: 70, parts: [
    { kind: 'bowl', n: 1, set: () => {} },
    { kind: 'petal', n: 6, tint: 'warm', set: (o, i, open) => {
      ring(o, i, 6, 0.26, 0.46);
      o.rx = -1.42 + 1.36 * open;
      o.sx = 0.86 + 0.14 * open;
    } },
  ] },
  gawp: { size: 1.7, see: 60, parts: [
    { kind: 'stalk', n: 1, set: (o, i, open) => { o.sy = 0.72 + 0.28 * min(1.1, open); } },
    { kind: 'eye', n: 1, look: true, set: (o, i, open) => {
      o.y = 1.4 * (0.72 + 0.28 * min(1.1, open));
      o.s = 0.72 + 0.28 * open;
    } },
    { kind: 'ray', n: 9, tint: 'warm', look: true, face: true, set: (o, i, open) => {
      o.y = 1.4 * (0.72 + 0.28 * min(1.1, open));
      o.turn = i * 2 * PI / 9;
      o.fold = -1.7 + 1.5 * open;
    } },
  ] },
  shyfan: { size: 1, see: 48, parts: [
    { kind: 'pipe', n: 1, set: (o, i, open) => { o.sy = 0.75 + 0.25 * min(1, open); } },
    { kind: 'fan', n: 1, tint: 'sun', set: (o, i, open) => {
      o.y = 0.4 + 0.16 * min(1, open);
      o.sx = o.sz = max(0.12, open);
      o.sy = max(0.12, min(1.2, 0.3 + 0.7 * open));
    } },
  ] },
  dingle: { size: 2.7, see: 80, parts: [
    { kind: 'crook', n: 1, set: () => {} },
    { kind: 'bell', n: 3, tint: 'warm', set: (o, i, open, t) => {
      [o.x, o.y] = [[0.27, 2.52], [0.62, 2.62], [1, 2.02]][i];
      o.s = [0.62, 0.86, 1.1][i] * (0.6 + 0.4 * open);
      o.rz = 0.09 * sin(t * 2.1 + i * 1.9) * open;
    } },
  ] },
  puff: { size: 1.9, see: 60, parts: [{ kind: 'puff', n: 1, set: (o, i, open) => { o.s = 0.7 + 0.3 * open; } }] },
  tree: { size: 5, see: 130, parts: [
    { kind: 'trunk', n: 1, set: () => {} },
    { kind: 'plate', n: 3, tint: 'leaf', set: (o, i, open, t) => {
      const u = 0.82 + 0.18 * open;
      o.y = [2.3, 3.2, 4][i] - 0.35 * (1 - open) * i;
      o.sx = o.sz = [2.15, 1.6, 0.95][i] * u;
      o.sy = [1.5, 1.4, 1.3][i];
      o.ry = i * 0.7;
      o.rx = 0.03 * sin(t * 0.9 + i);
      o.rz = 0.03 * cos(t * 0.8 + i * 1.3);
    } },
  ] },
};
