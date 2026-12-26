// Loose things on springs: ears, lamps, hoses, anything that lags behind the pose and swings out.
//   const ear = springOf(18, 0.2, 0.6, 0.5);   run(ear, dt, want, push);   joint.rotation.x = want + ear.x
// Two kinds that look alike and are not: springOf goes with run and settle, free goes with swing.
const { min, max, abs } = Math;
// One loose thing that follows the pose. `lag` = how much of a sudden move it misses, `limit` = how far it gets.
export const springOf = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
// One picture of a following spring: `want` is where the pose is now, `push` an acceleration from outside.
export function run(s, dt, want, push = 0) {
  if (s.was !== null) s.x -= (want - s.was) * s.lag;
  s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (!Number.isFinite(s.x + s.v)) {
    s.x = s.v = 0;
    s.was = null;
  }
  if (abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= 0.4;
  }
}
// The same, and the answer is how far it is off. Here a missing `want` is 0.
export const settle = (s, dt, want = 0, push = 0) => {
  run(s, dt, want, push);
  return s.x;
};
// One loose thing that follows nothing: it only swings when it is pushed.
export const free = (w, damp, limit) => ({ x: 0, v: 0, w, damp, limit });
// One picture of a free spring.
export function swing(s, dt, push = 0) {
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (!Number.isFinite(s.x + s.v)) s.x = s.v = 0;
  if (abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= 0.4;
  }
}
