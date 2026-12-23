// The shapes of a move over time. `p` runs 0..1 through a phase and comes from
// the combat clock, so a pose holds its breath whenever the game does.
import { ease } from '../../core/math.js';

export const { PI, sin, cos, max, min, abs } = Math,
  half = PI / 2,
  sides = [-1, 1];

// Up and down again: `a` is where it has arrived, `b` where it leaves.
export const pulse = (p, a = 0.25, b = 0.6) => ease(p / a) * (1 - ease((p - b) / (1 - b)));
export const beat = (p, start, peak, hold, end) => ease((p - start) / (peak - start)) * (1 - ease((p - hold) / (end - hold)));
// Rings out like a struck spring.
export const recoil = (p, hits = 2) => sin(2 * PI * hits * p) * (1 - p) ** 2;
// A bump that repeats with a loop, so p=1 is p=0 again.
export const knock = (p, at, wide) => 1 - ease(abs(((p - at + 1.5) % 1) - 0.5) / wide);
// Rises and falls inside a loop: a and b are where it is halfway.
export const span = (p, a, b, soft = 0.06) => ease((p - a) / soft + 0.5) * (1 - ease((p - b) / soft + 0.5));
// Once every `every` seconds, something that takes `lasts` seconds: 0..1, else -1.
export const now = (t, every, lasts, from = 0) => {
  const u = (((t - from) % every) + every) % every;
  return u < lasts ? u / lasts : -1;
};
// Most of a quarter turn on the first few frames.
export const uncoil = (p) => 0.68 * ease(p / 0.043) + 0.32 * ease(p / 0.18);

// Seconds since the phase changed. A pose that did not follow on from another
// has always been in its phase.
export function clock() {
  let was = '',
    last = -9,
    from = -9;
  return (t, k) => {
    if (k !== was || t < last) {
      from = t - last >= 0 && t - last < 0.1 ? t : -9;
      was = k;
    }
    last = t;
    return t - from;
  };
}
