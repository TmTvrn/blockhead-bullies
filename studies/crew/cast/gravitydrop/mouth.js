// The kit has no mouth turned down and no small frightened face: the same outlines, upside down or drawn together round their middle, or moved down behind his wheels.
import { mix } from '../../../../game/src/core/math.js';
const { abs, exp, max, min, sign } = Math;

const MOUTH = 2; // of the lines of the face: two eyes, then the mouth
// The outline as the kit drew it (x, y, x, y ...), and as it was written here last.
const outline = (line) => ({ line, first: 34 * line, drawn: [], written: [], moved: false });

function redrawn({ first, written }, points, n) {
  if (written.length !== 2 * n) return true;
  for (let i = 0; i < n; i++)
    if (written[2 * i] !== points[first + i].x || written[2 * i + 1] !== points[first + i].y) return true;
  return false;
}
function shape(o, { uP, uL, uB }, { eye, low, tiny, sad }) {
  const points = uP.value,
    n = uL.value[o.line].y,
    { first, drawn, written } = o,
    mouth = o.line === MOUTH;
  if (redrawn(o, points, n)) {
    drawn.length = written.length = 0;
    for (let i = 0; i < n; i++) drawn.push(points[first + i].x, points[first + i].y);
  }
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  for (let i = 0; i < 2 * n; i += 2) {
    x0 = min(x0, drawn[i]);
    x1 = max(x1, drawn[i]);
    y0 = min(y0, drawn[i + 1]);
    y1 = max(y1, drawn[i + 1]);
  }
  const away = mouth ? 0 : 1 - eye,
    dx = -away * 0.05 * sign(x0 + x1),
    dy = mouth ? 0.16 * low : away * (x0 + x1 < 0 ? -0.015 : -0.05) - 0.05 * low,
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2,
    wide = mouth ? 1 - 0.45 * tiny : eye,
    high = mouth ? 1 - 0.8 * tiny : eye,
    down = mouth ? sad : 0;
  for (let i = 0; i < n; i++) {
    const p = points[first + i],
      y = drawn[2 * i + 1];
    p.x = written[2 * i] = dx + cx + (drawn[2 * i] - cx) * wide;
    p.y = written[2 * i + 1] = dy + cy + (mix(y, y0 + y1 - y, down) - cy) * high;
  }
  if (down || dy || o.moved) {
    const box = uB.value[o.line];
    box.x = x0 + min(dx, 0);
    box.z = x1 + max(dx, 0);
    box.y = y0 + min(dy, 0);
    box.w = y1 + max(dy, 0);
  }
  o.moved = dy !== 0;
}
//   const mouth = makeMouth(me);   mouth(dt, P) after me.face.tick
export function makeMouth(me) {
  const now = { sad: 0, eye: 1, tiny: 0, low: 0 },
    outlines = [0, 1, MOUTH].map(outline);
  return (dt, want) => {
    const uniforms = me.face?.uniforms;
    if (!uniforms?.uP?.value) return;
    for (const n in now) {
      now[n] += (want[n] - now[n]) * (1 - exp(-dt * 30));
      if (abs(want[n] - now[n]) < 0.01) now[n] = want[n];
    }
    for (const o of outlines) shape(o, uniforms, now);
  };
}
