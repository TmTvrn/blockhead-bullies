// No mood of the kit has a mouth turned down: the same mouth, upside down.
// The kit writes the outline only when it changes, so the last one that was read is kept.
import { mix } from '../../../game/src/core/math.js';
const { abs, exp, min, max } = Math,
  LINE = 2; // the mouth among the lines of the face
//   const sad = sadMouth(me);   sad.tick(dt, amount) after me.face.tick, amount 0..1;   sad.reset(amount) = there at once
// `turned(y, low, high)`: where a point goes when the mouth is all the way down, for a mouth that is not simply the mirrored one.
const mirrored = (y, low, high) => low + high - y;
export function sadMouth(me, quick = 30, turned = mirrored) {
  const drawn = [],
    written = [];
  let count = -1,
    frown = 0,
    untouched = true; // the outline is the kit's own
  // Has the kit drawn another mouth since the last picture?
  const isNew = (points, first, n) => {
    if (count !== n) return true;
    for (let i = 0; i < written.length; i++) if (written[i] !== points[first + i].y) return true;
    return false;
  };
  return {
    tick(dt, want) {
      const u = me.face?.uniforms,
        points = u?.uP?.value;
      if (!points) return;
      frown += (want - frown) * (1 - exp(-dt * quick));
      if (abs(want - frown) < 0.01) frown = want;
      const { x: first, y: n } = u.uL.value[LINE],
        fresh = isNew(points, first, n);
      if (!frown && untouched && !fresh && written.length) return;
      if (fresh) {
        drawn.length = 0;
        for (let i = 0; i < n; i++) drawn.push(points[first + i].y);
      }
      let low = 1e9,
        high = -1e9;
      for (const y of drawn) {
        low = min(low, y);
        high = max(high, y);
      }
      count = n;
      written.length = 0;
      for (let i = 0; i < drawn.length; i++)
        written.push((points[first + i].y = mix(drawn[i], turned(drawn[i], low, high), frown)));
      untouched = !frown;
      if (frown) {
        const box = u.uB.value[LINE];
        box.y = low;
        box.w = high;
      }
    },
    // What was written last stays known: only so can the next tick tell whether the kit has drawn the mouth anew or left ours.
    reset(want) {
      frown = want;
    },
  };
}
