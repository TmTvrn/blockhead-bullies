// No mood of the kit has a mouth turned down: the same mouth, upside down.
// The kit writes the outline only when it changes, so the last one that was read is kept.
import { mix } from '../../../game/src/core/math.js';
const { abs, exp, min, max } = Math,
  LINE = 2; // the mouth among the lines of the face
//   const sad = sadMouth(me);   sad.tick(dt, amount) after me.face.tick, amount 0..1;   sad.reset(amount) = there at once
export function sadMouth(me, quick = 30) {
  const drawn = [],
    written = [];
  let count = -1,
    frown = 0;
  return {
    tick(dt, want) {
      const u = me.face?.uniforms,
        points = u?.uP?.value;
      if (!points) return;
      frown += (want - frown) * (1 - exp(-dt * quick));
      if (abs(want - frown) < 0.01) frown = want;
      const { x: first, y: n } = u.uL.value[LINE];
      if (count !== n || written.some((y, i) => y !== points[first + i].y)) {
        drawn.length = 0;
        for (let i = 0; i < n; i++) drawn.push(points[first + i].y);
      }
      const low = min(1e9, ...drawn),
        high = max(-1e9, ...drawn);
      count = n;
      written.length = 0;
      drawn.forEach((y, i) => written.push((points[first + i].y = mix(y, low + high - y, frown))));
      if (frown) {
        const box = u.uB.value[LINE];
        box.y = low;
        box.w = high;
      }
    },
    reset(want) {
      frown = want;
      written.length = 0;
    },
  };
}
