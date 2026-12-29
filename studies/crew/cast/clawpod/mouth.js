// What no mood of the kit has: a small sad mouth (the open one of 'shock' upside down and pressed flat, P.sad) and eyes squeezed together behind the fingers (P.tight).
import { mix } from '../../../../game/src/core/math.js';
const { abs, exp, max, min } = Math;

// The kit writes an outline only when it changes, so the last one that was read is kept.
export const makeMouth = () => ({
  sad: 0,
  tight: 0,
  lines: [
    [0, 'x'],
    [34, 'x'],
    [68, 'y'],
  ].map(([first, axis]) => ({ first, axis, drawn: [], written: [], count: -1 })), // eyes and mouth
});

const EYES = 2; // the first two lines
// After me.face.tick.
export function drawMouth({ me, P, mouth }, dt) {
  const uniforms = me.face?.uniforms,
    points = uniforms?.uP?.value;
  if (!points) return;
  mouth.sad = follow(mouth.sad, P.sad, dt);
  mouth.tight = follow(mouth.tight, P.tight, dt);
  mouth.lines.forEach((line, k) => {
    const count = uniforms.uL.value[k].y,
      box = uniforms.uB.value[k],
      isEye = k < EYES;
    readAgain(line, points, count);
    press(line, points, isEye, isEye ? mouth.tight : mouth.sad, box);
  });
}
function follow(is, want, dt) {
  if (!Number.isFinite(is + want)) return 0;
  const next = is + (want - is) * (1 - exp(-dt * 25));
  return abs(want - next) < 0.01 ? want : next;
}
// Has the kit drawn another outline since the last picture?
function readAgain(line, points, count) {
  const { first, axis, drawn, written } = line;
  let same = line.count === count;
  for (let i = 0; same && i < written.length; i++) same = written[i] === points[first + i][axis];
  if (same) return;
  drawn.length = 0;
  for (let i = 0; i < count; i++) drawn.push(points[first + i][axis]);
  line.count = count;
}
function press({ first, axis, drawn, written, count }, points, isEye, amount, box) {
  const low = min(...drawn),
    high = max(...drawn),
    middle = (low + high) / 2;
  written.length = 0;
  for (let i = 0; i < drawn.length; i++) {
    const was = drawn[i],
      pressed = isEye ? was * 0.66 : middle - 0.5 * (was - middle);
    written.push((points[first + i][axis] = mix(was, pressed, amount)));
  }
  if (!count || !amount) return;
  if (isEye) {
    box.x = min(...written);
    box.z = max(...written);
  } else {
    box.y = low;
    box.w = high;
  }
}
