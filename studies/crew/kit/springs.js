// Loose things on springs: ears, lamps, hoses, anything that lags behind the pose and swings out.
//   const ear = springOf(18, 0.2, 0.6, 0.5);   run(ear, dt, want, push);   joint.rotation.x = want + ear.x
// Two kinds that look alike and are not: springOf goes with run and settle, free goes with swing.
const { min, max, abs } = Math;
// One loose thing that follows the pose. `lag` = how much of a sudden move it misses, `limit` = how far it gets.
export const springOf = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
// Every spring of everybody runs through here: plain numbers inside the loop, written back once.
function advance(s, dt, push) {
  const stiff = s.w * s.w,
    drag = 2 * s.damp * s.w;
  let { x, v } = s;
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    v += (push - stiff * x - drag * v) * h;
    x += v * h;
  }
  s.x = x;
  s.v = v;
}
function stopAt(s, limit) {
  if (abs(s.x) <= limit) return;
  s.x = max(-limit, min(limit, s.x));
  s.v *= 0.4;
}
// One picture of a following spring: `want` is where the pose is now, `push` an acceleration from outside.
export function run(s, dt, want, push = 0) {
  if (s.was !== null) s.x -= (want - s.was) * s.lag;
  s.was = want;
  advance(s, dt, push);
  if (!Number.isFinite(s.x + s.v)) {
    s.x = s.v = 0;
    s.was = null;
  }
  stopAt(s, s.limit);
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
  advance(s, dt, push);
  if (!Number.isFinite(s.x + s.v)) s.x = s.v = 0;
  stopAt(s, s.limit);
}
