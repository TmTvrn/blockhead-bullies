// Small things that turn up around the Hums: what they own, and what the
// bullies brought along to tease them with.
import { bake } from './humBake.js';

const { PI, sin, cos } = Math;
const WHITE = 0xffffff;
const RED = 0xc9212c;
const AMBER = 0xf7b80c;
const IRON = 0x26305c;
const INK = 0x14121f;
const CREAM = 0xfff0d2;
const TERRA = 0xe26a42;
const BUTTER = 0xffe08f;
const LEAF = 0x2fa37a;

const BLUE = 0x1d42bd;
const STEEL = 0x44558f;
const WOOD = 0xb8734a;
const PLUM = 0x7d3145;
const PALE = 0x9adf86;
const AQUA = 0xa6e4da;
const PINK = 0xff2f9a;
// The Queen has a spare one.
const MANE = 0xc9212c;
const DEEP = 0x8d1420;

// Pip, by somebody who has only heard of him.
function portrait(b, n) {
  b.box(0, 0, 0, 1.1, 1.1, 0.06, CREAM);
  const disc = (x, y, r, c, z = 0.035, w = 1) => {
    for (let i = 0; i < 10; i++) {
      const [p, q] = [i, i + 1].map((k) => k * PI / 5);
      b.tri([x, y, z], [x + r * w * cos(p), y + r * sin(p), z], [x + r * w * cos(q), y + r * sin(q), z], c);
    }
  };
  const low = n === 2 ? -0.14 : 0;
  disc(0, 0.12 + low, 0.23, INK);
  b.tri([-0.05, 0.3 + low, 0.045], [0.12, 0.22 + low, 0.045], [n === 3 ? 0.42 : 0.2, 0.52 + low * 0.6, 0.045], PINK);
  disc(0, 0.08 + low, 0.14, WHITE, 0.042, 1.2);
  disc(0, -0.2 + low, 0.13, WHITE, 0.04);
  for (const s of [-1, 1]) {
    disc(s * 0.07, 0.09 + low, 0.035, INK, 0.05);
    // His hands are the best part, so they are the biggest.
    const x = s * (n === 1 ? 0.38 : 0.34);
    const y = n === 1 && s > 0 ? 0.36 : -0.14 + low * 0.4;
    disc(x, y, 0.13, INK, 0.043);
    disc(x, y, 0.09, PINK, 0.05);
    if (n !== 2) continue;
    disc(s * 0.06, 0.4, 0.075, PINK);
    b.tri([s * 0.13, 0.38, 0.036], [0, 0.22, 0.036], [0, 0.4, 0.036], PINK);
  }
  if (n === 3) for (let i = 0; i < 3; i++) b.box(-0.4, 0.3 - i * 0.12, 0.036, 0.2, 0.03, 0.01, TERRA);
}
const framed = (b, n) => {
  portrait(b, n);
  const wood = n === 2 ? AMBER : WOOD;
  for (const s of [-1, 1]) b.box(s * 0.58, 0, 0.01, 0.1, 1.26, 0.13, wood).box(0, s * 0.58, 0.01, 1.26, 0.1, 0.13, wood);
};
const slice = (b) => b.lathe([[0, 0, 0xd98a4a], [0.54, 0, 0xd98a4a], [0.58, 0.09, 0xd98a4a], [0.52, 0.17, 0xffe6bd], [0, 0.19, 0xffe6bd]], 4, { turn: PI / 4 });

const make = {
  // A flower somebody wears upside down. It is a very good hat.
  hat: (b) => {
    b.lathe([[0.36, 0, TERRA, 0.12, 0.05], [0.2, 0.08, BUTTER, 0.08], [0.19, 0.24, BUTTER], [0.12, 0.33, TERRA], [0, 0.34, TERRA]], 18, { waves: 6 });
    b.lathe([[0.2, 0.09, LEAF], [0.215, 0.12, LEAF], [0.2, 0.15, LEAF]], 10);
    b.tube([[0, 0.33, 0], [0.02, 0.44, 0], [0.1, 0.5, 0]], 0.025, LEAF, { n: 4, seg: 3 });
  },
  cup: (b) => {
    b.lathe([[0, 0, RED], [0.2, 0, RED], [0.25, 0.36, RED], [0.21, 0.36, CREAM], [0.2, 0.28, 0x7d3145], [0, 0.28, 0x7d3145]], 8);
    b.lathe([[0, 0.005, IRON], [0.36, 0.005, IRON], [0.38, 0.04, IRON], [0.2, 0.03, IRON]], 8);
    b.box(0.32, 0.2, 0, 0.14, 0.06, 0.06, INK).box(0.38, 0.14, 0, 0.05, 0.16, 0.06, INK);
  },
  // Five metres of it, and he never looks behind him.
  girder: (b) => {
    b.box(0, 0.2, 0, 5.2, 0.1, 0.44, AMBER).box(0, -0.2, 0, 5.2, 0.1, 0.44, AMBER).box(0, 0, 0, 5.1, 0.36, 0.1, IRON);
    for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) b.box(x, 0, 0, 0.12, 0.34, 0.36, AMBER);
    for (const s of [-1, 1]) b.box(s * 2.62, 0, 0, 0.1, 0.56, 0.5, RED);
  },
  pulley: (b) => {
    b.box(0, 0.16, 0, 0.34, 0.36, 0.3, RED).box(0, 0, 0, 0.46, 0.1, 0.36, IRON);
    b.box(0, 3.4, 0, 0.09, 6.2, 0.09, INK);
  },
  link: (b) => b.box(0, 0, 0, 0.07, 0.07, 0.24, INK),

  // ---- What they got up to while nobody was looking -----------------------------

  // He has been counting for a very long time.
  tally: (b) => {
    b.box(0, 0.42, 0, 0.12, 0.84, 0.12, WOOD).box(0, 1.12, 0, 1.5, 0.96, 0.12, WOOD).box(0, 1.12, 0.045, 1.34, 0.8, 0.06, 0x174f5c);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
      const x = -0.5 + col * 0.31;
      const y = 1.36 - row * 0.24;
      const n = row === 2 && col === 3 ? 2 : 4;
      for (let i = 0; i < n; i++) b.box(x + i * 0.05, y, 0.08, 0.02, 0.15, 0.012, CREAM);
      if (n === 4) b.at(x + 0.075, y, 0.086, { rz: -0.95 }, (q) => q.box(0, 0, 0, 0.02, 0.24, 0.012, CREAM));
    }
  },
  easel: (b) => {
    for (const s of [-1, 1]) b.at(s * 0.34, 0.75, 0, { rz: s * 0.16, rx: -0.12 }, (q) => q.box(0, 0, 0, 0.07, 1.6, 0.07, WOOD));
    b.at(0, 0.7, -0.3, { rx: 0.34 }, (q) => q.box(0, 0, 0, 0.07, 1.5, 0.07, WOOD));
    b.box(0, 0.52, 0.1, 0.96, 0.07, 0.16, WOOD);
    b.at(0, 1.0, 0.06, { rx: -0.12, s: 0.82 }, (q) => portrait(q, 0));
    for (const [x, z, c] of [[0.8, 0.3, PINK], [1.12, 0.16, INK]]) b.at(x, 0, z, {}, (q) => q.lathe([[0, 0, TERRA], [0.13, 0, TERRA], [0.15, 0.22, TERRA], [0.12, 0.22, c], [0, 0.2, c]], 8));
  },
  paintingA: (b) => framed(b, 1),
  paintingB: (b) => framed(b, 2),
  paintingC: (b) => framed(b, 3),
  beret: (b) => {
    b.at(0.05, 0, 0, { rz: -0.22 }, (q) => q.lathe([[0.27, 0, PLUM], [0.28, 0.06, PLUM], [0.42, 0.1, TERRA], [0.36, 0.2, TERRA], [0, 0.24, TERRA]], 12).tube([[0, 0.22, 0], [0.03, 0.31, 0]], 0.03, PLUM, { n: 4, seg: 1 }));
  },
  brush: (b) => {
    b.box(0, 0.2, 0, 0.04, 0.5, 0.04, WOOD).box(0, 0.47, 0, 0.06, 0.08, 0.06, IRON);
    b.lathe([[0.03, 0.5, PINK], [0.055, 0.58, PINK], [0, 0.7, PINK]], 6);
  },
  // Cheese, lettuce, somebody.
  breadLow: (b) => {
    slice(b);
    b.lathe([[0.4, 0.17, LEAF], [0.66, 0.2, PALE, 0.08, 0.03], [0.3, 0.23, PALE]], 20, { waves: 7 }).at(0, 0.23, 0, { ry: 0.3 }, (q) => q.box(0, 0, 0, 0.84, 0.05, 0.84, 0xffd35c));
  },
  bread: (b) => slice(b).lathe([[0.3, -0.02, RED], [0.56, -0.03, RED], [0.3, 0.01, RED]], 10),
  deckchair: (b) => {
    for (const s of [-1, 1]) {
      b.at(s * 0.52, 0.52, 0, { rx: 0.72 }, (q) => q.box(0, 0, 0, 0.09, 1.7, 0.09, BLUE));
      b.at(s * 0.52, 0.42, 0.06, { rx: -0.86 }, (q) => q.box(0, 0, 0, 0.09, 1.2, 0.09, IRON));
    }
    for (let i = 0; i < 6; i++) {
      const [a, c] = [i / 6, (i + 1) / 6].map((u) => [0.16 + 0.9 * u * u + 0.1 * (1 - u), 0.62 - 1.24 * u]);
      b.quad([-0.47, a[0], a[1]], [0.47, a[0], a[1]], [0.47, c[0], c[1]], [-0.47, c[0], c[1]], i % 2 ? AMBER : RED);
    }
    b.at(0, 1.06, -0.55, { rx: 0.4 }, (q) => q.box(0, 0, 0, 0.7, 0.2, 0.16, CREAM));
  },
  parasol: (b) => {
    const cloth = [RED, RED, AMBER, AMBER];
    b.box(0, 1.4, 0, 0.08, 2.8, 0.08, CREAM);
    b.at(0, 2.5, 0, { rz: 0.16 }, (q) => q.lathe([[0, 0.1, IRON], [1.35, -0.2, IRON], [1.4, -0.26, IRON], [1.3, -0.14, cloth], [0.8, 0.22, cloth], [0, 0.5, cloth], [0, 0.55, RED]], 16));
  },
  drink: (b) => {
    b.box(0, 0.24, 0, 0.46, 0.06, 0.46, IRON).box(0, 0.12, 0, 0.12, 0.24, 0.12, IRON);
    b.lathe([[0, 0.28, AMBER], [0.09, 0.28, AMBER], [0.13, 0.56, AMBER], [0, 0.55, 0xffbe86]], 7);
    b.at(0.05, 0.6, 0, { rz: -0.35 }, (q) => q.box(0, 0, 0, 0.03, 0.3, 0.03, RED));
  },
  fan: (b) => {
    b.box(0, 0.12, 0, 0.045, 0.34, 0.045, WOOD);
    b.at(0, 0.28, 0, { rx: -1.57 }, (q) => q.petal([[0, 0, 0.07, LEAF], [0.18, 0, 0.28, LEAF], [0.42, 0, 0.27, PALE], [0.62, 0, 0.05, PALE]], { thick: 0.03, rim: CREAM, cup: 0.1 }));
  },
  bow: (b) => {
    for (const s of [-1, 1]) b.at(s * 0.02, 0, 0, { ry: s * 1.57 }, (q) => q.petal([[0, 0, 0.03, INK], [0.17, 0, 0.12, INK], [0.19, 0, 0.11, INK]], { thick: 0.05 }));
    b.box(0, -0.02, 0.02, 0.07, 0.09, 0.08, RED);
  },
  // Whatever hangs from this ought to be a lot heavier than he is.
  shackle: (b) => {
    b.box(0, 0.18, 0, 0.74, 0.36, 0.5, AMBER).box(0, 0.42, 0, 0.5, 0.16, 0.34, IRON);
    for (const s of [-1, 1]) {
      b.box(s * 0.32, -0.12, 0, 0.1, 0.4, 0.3, IRON);
      b.at(s * 0.2, 0.18, 0.256, { rz: 0.6 }, (q) => q.box(0, 0, 0, 0.09, 0.4, 0.01, INK));
    }
  },
  bigLink: (b) => b.box(0, 0, 0, 0.2, 0.09, 0.42, IRON),
  desk: (b) => {
    b.box(0, 0.25, 0, 0.07, 0.5, 0.07, WOOD).box(0, 0.03, 0, 0.5, 0.06, 0.4, WOOD);
    b.at(0, 0.5, 0, { rx: -0.62 }, (q) => {
      q.box(0, 0, 0, 0.92, 0.05, 0.62, WOOD);
      for (const s of [-1, 1]) {
        q.box(s * 0.22, 0.03, 0, 0.42, 0.02, 0.54, CREAM);
        for (let i = 0; i < 4; i++) q.box(s * 0.22, 0.045, -0.18 + i * 0.12, 0.34, 0.01, 0.014, INK);
      }
      for (const [x, z] of [[-0.3, -0.1], [-0.16, 0.06], [0.14, -0.04], [0.3, 0.1]]) q.box(x, 0.05, z, 0.05, 0.012, 0.05, INK);
    });
  },
  baton: (b) => b.box(0, 0.26, 0, 0.035, 0.6, 0.035, CREAM).box(0, 0, 0, 0.08, 0.1, 0.08, TERRA),
  curls: (b) => {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.at(s * (0.4 + 0.03 * i), -0.02 - i * 0.16, 0.02, { rz: 1.57 }, (q) => q.lathe([[0, -0.1, CREAM], [0.1, -0.1, CREAM], [0.1, 0.1, CREAM], [0, 0.1, 0xffe0b0]], 7));
    b.lathe([[0.42, -0.1, CREAM], [0.43, 0.08, CREAM], [0.3, 0.2, 0xffe0b0], [0, 0.25, CREAM]], 10);
  },
  scarf: (b) => {
    b.lathe([[0.48, -0.1, TERRA], [0.62, -0.05, TERRA], [0.63, 0.04, BUTTER], [0.48, 0.1, TERRA]], 14);
    for (let i = 0; i < 5; i++) b.box(0.3, -0.06 - i * 0.11, 0.56 + 0.03 * i, 0.22, 0.11, 0.06, i % 2 ? BUTTER : TERRA);
  },
  // A metre of it, for something that is cold and does not know it.
  sleeve: (b) => {
    const band = [TERRA, CREAM, AQUA, CREAM, BUTTER, TERRA];
    b.at(0, 0, 0, { rx: 1.5708 }, (q) => band.forEach((c, i) => q.lathe([[0.13, i / 6, c], [0.19, i / 6 + 0.02, c], [0.19, i / 6 + 0.14, c], [0.13, i / 6 + 0.166, c]], 7)));
  },
  basket: (b) => {
    b.lathe([[0, 0, WOOD], [0.34, 0, WOOD], [0.42, 0.3, 0xd9a066], [0.44, 0.34, CREAM], [0.36, 0.34, WOOD], [0.3, 0.2, WOOD]], 10);
    b.ball(-0.1, 0.36, 0.06, 0.19, TERRA, 1).ball(0.16, 0.34, -0.06, 0.16, BUTTER, 1).ball(0.08, 0.33, 0.2, 0.13, AQUA, 1);
    for (const s of [-1, 1]) b.at(0.02 + s * 0.05, 0.56, 0, { rz: s * 0.5 }, (q) => q.box(0, 0, 0, 0.03, 0.62, 0.03, WOOD).ball(0, 0.32, 0, 0.045, CREAM, 0));
  },
  // Taller than he is, and it itches.
  wig: (b) => {
    b.lathe([[0.42, -0.12, MANE], [0.5, 0.08, MANE], [0.46, 0.3, DEEP], [0.38, 0.52, MANE], [0.36, 0.78, DEEP], [0.24, 0.98, MANE], [0, 1.06, DEEP]], 9);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.at(s * (0.49 - 0.02 * i), 0.02 - i * 0.2, 0.1, { rz: 1.57 }, (q) => q.lathe([[0, -0.14, DEEP], [0.13, -0.12, DEEP], [0.13, 0.12, MANE], [0, 0.14, DEEP]], 7));
    b.box(0, 0.62, 0.36, 0.16, 0.16, 0.06, AMBER);
  },
  stand: (b) => b.lathe([[0, 0, IRON], [0.62, 0, IRON], [0.62, 0.1, IRON], [0.2, 0.16, STEEL], [0.12, 0.2, STEEL], [0, 0.2, STEEL]], 10),
  rail: (b) => {
    for (const s of [-1, 1]) b.box(s * 1.5, 0.95, 0, 0.09, 1.9, 0.09, IRON).box(s * 1.5, 0.04, 0, 0.2, 0.08, 0.9, IRON);
    b.box(0, 1.86, 0, 3.1, 0.08, 0.08, AMBER);
    [[-1, RED], [-0.35, BLUE], [0.3, AMBER], [0.95, RED]].forEach(([x, c], i) => b.at(x, 0.44, 0, { ry: 0.5 }, (q) => q.lathe([
      [0, 0.08, INK], [0.37, 0, INK, 0.12], [0.36, 0.1, i % 2 ? AMBER : CREAM, 0.12], [0.13, 0.86, c], [0.16, 1.28, c], [0.05, 1.38, INK],
    ], 10, { waves: 5 })));
  },
  ring: (b) => b.lathe([[0.56, -0.05, AMBER], [0.62, -0.05, AMBER], [0.62, 0.05, IRON], [0.56, 0.05, IRON]], 12),
};

const made = {};
export const prop = (kind) => {
  if (!made[kind]) {
    made[kind] = bake(make[kind]);
    made[kind].userData.shared = true;
  }
  return made[kind];
};
