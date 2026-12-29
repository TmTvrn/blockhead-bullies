// Moves that follow from the time alone, so that a clip can be asked for any moment.
import { ease } from '../../../game/src/core/math.js';
const { max, sin, exp, sqrt } = Math;
// 0 before `from`, 1 after `to`, soft in between.
export const tween = (t, from, to) => ease((t - from) / (to - from));
// Something that snaps into place and rings a little. s = seconds since; `beats` how quickly it rings, `fade` how soon that is over.
export const snap = (s, quick = 0.07, ring = 0.25, beats = 42, fade = 13) =>
  s <= 0 ? 0 : ease(s / quick) + (s > quick ? ring * sin((s - quick) * beats) * exp(-(s - quick) * fade) : 0);
// A thing thrown up with `up` from height `h`: [height, how far along 0..1, number of landings].
// `first`, `next` = how much of its speed the first bounce and the later ones leave it.
export function thrown(t, h, up, g = 62, first = 0.36, next = 0.38) {
  const t1 = (up + sqrt(up * up + 2 * g * h)) / g;
  if (t <= 0) return [h, 0, 0];
  if (t < t1) return [max(0, h + up * t - (g * t * t) / 2), (0.86 * t) / t1, 0];
  let v = (g * t1 - up) * first,
    s = t - t1,
    n = 1;
  const far = 0.86 + 0.14 * (1 - exp(-s * 5));
  while (n < 4) {
    const d = (2 * v) / g;
    if (s < d) return [max(0, v * s - (g * s * s) / 2), far, n];
    s -= d;
    v *= next;
    n++;
  }
  return [0, far, n];
}
