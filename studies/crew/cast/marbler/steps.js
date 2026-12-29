// His treads give way to the side: when his chin comes low, or when a clip wants him to stand broad (P.stance). They never slide there, they step: one after the other, a short lift and a stamp.
// The pose says what a tread wants (0 narrow, 1 broad); here it is remembered where it stands, because a step once begun is finished.
import { clamp01, ease } from '../../../../game/src/core/math.js';
const { PI, sin } = Math;

const LONG = 0.17, // seconds one step takes
  APART = 0.55, // so far one step must have come before the other tread may leave the floor
  GO = 0.22, // wants more than that: out he steps
  HOME = 0.08; // wants less: in again

/** What two treads remember: where each stands, where it steps to, how far it has come (1 = it stands), what it wants. */
export const makeSteps = () => [0, 1].map(() => ({ from: 0, to: 0, k: 1, wants: 0 }));
/** The film was cut: they stand where they want to be. */
export const cutSteps = (steps) => {
  for (const s of steps) {
    s.from = s.to = s.wants > GO ? 1 : 0;
    s.k = 1;
  }
};
/** Where tread s stands: 0 narrow .. 1 broad. And how high it is lifted: 0 .. 1. */
export const broad = ({ from, to, k }) => from + (to - from) * ease(k);
export const lifted = ({ k }) => (k < 1 ? sin(PI * k) : 0);
/** Time passes. landed(i): tread i has just come down. */
export function step(steps, dt, landed) {
  for (let i = 0; i < 2; i++) {
    const s = steps[i];
    if (s.k < 1) {
      s.k = clamp01(s.k + dt / LONG);
      if (s.k === 1) landed(i);
      continue;
    }
    const to = s.to ? +(s.wants > HOME) : +(s.wants > GO);
    if (to === s.to || steps[1 - i].k < APART) continue;
    s.from = s.to;
    s.to = to;
    s.k = 0;
  }
}
