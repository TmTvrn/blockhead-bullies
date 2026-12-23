// The other animals. None of them is good for anything, and all of them have
// an opinion about you.
import { valley as V } from '../../core/valley.js';
import { bake } from './humBake.js';

const { PI, sin, max, sqrt } = Math;
const INK = 0x14121f;
const WHITE = 0xffffff;

const PIECES = {
  // Floats up out of the deep and has no plans.
  bell: (b) => {
    const [A, B] = [0xa6e4da, V.cream];
    b.lathe([[0, 0.02, V.terra], [0.5, -0.1, V.terra], [0.72, -0.14, V.cream, 0.07, 0.03], [0.73, -0.04, V.coral, 0.07, 0.03], [0.64, 0.14, [A, B]], [0.48, 0.42, [A, B]], [0.24, 0.6, [A, B]], [0, 0.65, A]], 14, { waves: 7 });
    b.ball(0, 0.7, 0, 0.13, V.coral, 0);
  },
  arms: (b) => {
    for (let i = 0; i < 4; i++) b.spin(1, (s) => s.tube([[0.32, 0, 0], [0.44, -0.5, 0.08], [0.24, -1, -0.05], [0.4, -1.5, 0.1]], (u) => 0.055 - 0.035 * u, (u) => (Math.floor(u * 6) % 2 ? V.cream : 0x6ccfc4), { n: 3, seg: 6, caps: false }), i * PI / 2 + 0.4);
  },
  // A sea slug the size of a sheep, with a sheep's worries.
  loll: (b) => {
    const [N, M] = [8, 8];
    const at = (i, j) => {
      const u = i / N;
      const a = j * 2 * PI / M;
      const r = 0.46 * sqrt(max(0.02, 1 - (2 * u - 1) ** 4));
      return [r * 1.05 * Math.cos(a), 0.46 + max(-0.4, r * 0.95 * sin(a) + 0.16 * sin(u * PI) - max(0, u - 0.8)), (u - 0.5) * 1.9];
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) b.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), V.butter);
    b.at(0, 0, 0, { s: [0.52, 1, 1.02] }, (q) => q.lathe([[1.28, 0.05, V.cream, 0.06, 0.04], [1.18, 0.12, V.terra, 0.06, 0.04], [0.7, 0.36, V.coral]], 18, { waves: 9 }));
    for (let r = -1; r < 2; r++) for (let i = 0; i < 5; i++) {
      const u = i / 4;
      b.at(r * 0.25, 0.87 - 0.14 * Math.abs(r) + 0.05 * sin(u * PI), -0.62 + u * 0.95, { rx: -0.5, rz: -r * 0.35 }, (q) => q.lathe([[0.09, 0, V.coral], [0.1, 0.17, V.coral], [0.07, 0.29, V.apricot], [0, 0.38, V.cream]], 5));
    }
    for (const s of [-1, 1]) {
      b.tube([[s * 0.15, 0.72, 0.72], [s * 0.24, 1.02, 0.86], [s * 0.36, 1.16, 1.02]], (u) => 0.07 - 0.02 * u, (u) => (Math.floor(u * 4) % 2 ? V.cream : V.coral), { n: 4, seg: 4, caps: false });
      b.ball(s * 0.37, 1.18, 1.04, 0.09, V.terra, 0);
      b.ball(s * 0.2, 0.52, 0.93, [0.065, 0.095, 0.03], INK, 0).ball(s * 0.2 + 0.015, 0.55, 0.96, 0.022, WHITE, 0);
    }
    b.box(0, 0.37, 0.965, 0.12, 0.025, 0.02, INK);
  },
  // Round, quick, sorry.
  eek: (b) => {
    b.ball(0, 0.27, 0, [0.24, 0.23, 0.24], V.apricot, 1);
    for (const s of [-1, 1]) {
      b.ball(s * 0.1, 0.04, 0.03, [0.07, 0.05, 0.11], V.terra, 0);
      b.ball(s * 0.09, 0.32, 0.215, [0.05, 0.075, 0.02], INK, 0).ball(s * 0.09 + 0.013, 0.35, 0.235, 0.018, WHITE, 0);
      b.at(0, 0.46, 0, { ry: s * 1.57 }, (q) => q.petal([[0, 0, 0.05, V.leafDeep], [0.15, 0.13, 0.12, V.leaf], [0.34, 0.1, 0.02, V.leafPale]], { thick: 0.02 }));
    }
    b.ball(0, 0.22, 0.235, [0.028, 0.034, 0.015], INK, 0);
  },
  flit: (b) => {
    b.tri([0, 0.03, 0.36], [0.07, 0.03, -0.12], [-0.07, 0.03, -0.12], V.terra).tri([0.04, 0, -0.12], [-0.04, 0, -0.12], [0, 0.03, -0.62], V.coral);
  },
  wing: (b) => {
    b.tri([0, 0, 0.3], [0.56, 0.02, -0.02], [0, 0, -0.16], V.cream).tri([0.56, 0.02, -0.02], [0.32, 0, -0.36], [0, 0, -0.16], V.apricot);
  },
};

const made = {};
export const beast = (kind) => {
  if (!made[kind]) {
    made[kind] = bake(PIECES[kind], ['bell', 'loll', 'eek'].includes(kind));
    made[kind].userData.shared = true;
  }
  return made[kind];
};
