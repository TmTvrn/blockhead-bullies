// Where things go on the title, for a window of this shape. Sizes are design
// units, `u` is how many pixels one of them is. Words and buttons are laid out
// from the edges in, and Pip gets whatever is left between them. The paper and
// the live scene behind it both read it, or he would not stand in the hole.
import { APART, GAP, atLeast, roomOf, shapeOf } from '../core/space.js';
import { columnPlan } from './columnPlan.js';

const { PI, cos, min, tan } = Math;

// The column leans by this much, so its right end hangs higher than its left.
export const TILT = 5;
const LEAN = tan((TILT * PI) / 180);
const UPRIGHT = cos((TILT * PI) / 180);
// The lettering of the name as it is printed, crooked as it is, at size 1.
export const LOGO = { left: 34, right: 795, top: -18, bottom: 403 };
// How far he reaches from the middle of the hole at size 1: his near fist to
// the left and down, his far one to the right, and up to his brow.
export const REACH = { left: -655, right: 600, brow: -120, fist: 717 };
// He breathes, and his fist comes this much lower when he does.
const BREATH = 24;
// What a choice needs beside its word: the picture and the tip of the slab.
const BESIDE = 250;
// The round buttons lie a little crooked too, and that takes room.
const ROUND = 1.1;

// The speaker in the corner of the room and Watch, the larger one, to its left.
function cornerOf({ right, bottom }, u) {
  const button = (size, px, x) => {
    const d = atLeast(size, px, u);
    return { d, x: x - (d * (ROUND + 1)) / 2, y: bottom - (d * (ROUND + 1)) / 2, left: x - d * ROUND, top: bottom - d * ROUND };
  };
  const speaker = button(84, 48, right);
  return { speaker, watch: button(118, 68, speaker.left - atLeast(GAP.snug, APART, u)) };
}

const logoAt = (left, top, size) => [left - LOGO.left * size, top - LOGO.top * size, size];
const HIGH = LOGO.bottom - LOGO.top;

// The name on top, the places at the bottom, and he comes out between them. The
// column leans, so the round buttons fit under its high end.
function upright(w, h, rows, safe) {
  const u = min(w / 1000, h / 1750);
  const [W, H] = [w / u, h / u];
  const room = roomOf(w, h, u, safe);
  const corner = cornerOf(room, u);
  const column = columnPlan(rows, 1.2, u);
  const x = room.left;
  const { watch } = corner;
  const y = min(room.bottom - column.height * UPRIGHT, watch.top - APART / u + (watch.left - x) * LEAN - column.height / UPRIGHT);
  const long = min(600, (room.right - x - column.height * LEAN) / column.size - BESIDE);
  // His fist ends above the first row, wherever that is in focus or not.
  const cx = W * 0.52;
  const low = y - (cx - x) * LEAN - BREATH;
  const size = min(1.06, ((low - room.top) * 0.42) / HIGH);
  const wide = (LOGO.right - LOGO.left) * size;
  const logo = logoAt((W - wide) / 2, room.top, size);
  const under = room.top + HIGH * size;
  const pip = min((low - under) / (REACH.fist - REACH.brow), (W * 0.85) / 1000);
  return { u, W, H, room, tall: true, logo, menu: { ...column, x, y, long }, corner, hole: [cx, low - REACH.fist * pip, min(W * 0.47, 760 * pip), 600 * pip], pip };
}

// The name and the places on the left, he has the right.
function sideways(w, h, rows, safe) {
  const { short } = shapeOf(w, h);
  const u = min(w / 1480, h / (short ? 720 : 1000));
  const [W, H] = [w / u, h / u];
  const room = roomOf(w, h, u, safe);
  const column = columnPlan(rows, short ? 0.74 : 1, u);
  const x = room.left;
  const y = room.bottom - column.height * UPRIGHT;
  const size = min(1, (y - room.top) / HIGH);
  const long = short ? 560 : 500;
  // He may lean out of the window, but his fist stays off the words.
  const pip = min(short ? 0.76 : 0.9, (W - x - (long + BESIDE) * column.size) / 1120);
  return {
    u, W, H, room, short, logo: logoAt(x, room.top, size), menu: { ...column, x, y, long }, corner: cornerOf(room, u), hole: [W - 465 * pip, H * 0.48, 465 * pip, 450 * pip], pip,
  };
}

export function titlePlan(w, h, rows = 5, safe) {
  return shapeOf(w, h).tall ? upright(w, h, rows, safe) : sideways(w, h, rows, safe);
}
