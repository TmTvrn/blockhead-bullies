// Everybody steps back for a moment when something big happens.
import { clamp01 } from '../../core/math.js';

const LONG = 0.6; // seconds. A story beat, not a blow.

export function makeDuck(ctx, lower) {
  const tired = new Map();
  let deepest = 1, until = 0;

  // A blow a long way off, or the same one again and again, asks for less, or
  // the band would pump along with it.
  function felt(depth, type, dist, t) {
    const [seen, times] = tired.get(type) ?? [-9, 0];
    const again = t - seen < 3 ? times + 1 : 0;
    tired.set(type, [t, again]);
    return 1 - (1 - depth) * clamp01(1.2 - dist / 20) * 0.6 ** again;
  }

  // Down to `depth` of the level for `hold` seconds, because of a `type` that far off.
  return (depth, hold, type, dist) => {
    const t = ctx.currentTime;
    if (hold < LONG) {
      depth = felt(depth, type, dist, t);
      if (depth > 0.9) return;
    }
    // A quick one never cuts a long one short.
    if (t < until) {
      depth = Math.min(depth, deepest);
      hold = Math.max(hold, until - t);
    }
    deepest = depth;
    until = t + hold;
    lower(depth, hold);
  };
}
