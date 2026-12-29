// Small curves the acting is written with, and which side is which.
const { PI, min, max, floor, tanh } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x)),
  // Up and down again: at `peak` it has arrived, at `hold` it leaves.
  beat = (t, start, peak, hold, end) => ease((t - start) / (peak - start)) * (1 - ease((t - hold) / (end - hold))),
  wrap = (a) => a - 2 * PI * floor((a + PI) / (2 * PI)),
  soft = (x, lo, hi) => (x < 0 ? lo * tanh(x / lo) : hi * tanh(x / hi));
export const SCALE = 0.43;
export const SIDE = [-1, 1]; // hands and boots: 0 is his right (-x), 1 his left (+x)
