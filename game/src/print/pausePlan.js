// Where things go on the pause, for a board of this shape. It is laid out from
// the edges in: the moves lie at the bottom, the word at the top of his half,
// and the column gets what is left between them.
import { GAP, atLeast } from '../core/space.js';
import { columnPlan } from './columnPlan.js';
import { slipHeight } from './type.js';

const { ceil, max, min, sin, PI } = Math;
const TILT = 5;
// How far a tilted thing of this width comes up on its right side.
const rise = (w, deg) => w * sin((deg * PI) / 180);

// A move is a picture and a key. The picture's middle, and where the key stands.
export const MOVE = { w: 150, pic: 158, mid: 76, key: 160, h: 230 };
const SIZES = [1.3, 1.2, 1.12, 1, 0.9, 0.8];
// The longest name on its slab, printed at 1.
const LONG = 760;

// The largest column that fits into `space`, tilt and all.
function fit(rows, space, u, sizes) {
  const plans = sizes.map((size) => ({ ...columnPlan(rows, size, u), top: rise(LONG * size, TILT) }));
  return plans.find((p) => p.top + p.height + GAP.snug <= space) ?? plans.at(-1);
}

// Who is still out, at the foot of his half: a line that says how many, and
// under it the places, two to a row, or three where the page is wide and low.
// Without room for the places, `rows` is 0 and the count stands alone.
function noteOf(places, { x, right, top, bottom, u }) {
  const slip = slipHeight(46, u);
  const step = slip + GAP.tight;
  const fits = (rows) => bottom - top >= step * (rows + 1) - GAP.tight;
  const cols = [2, 3].find((n) => fits(ceil(places / n))) ?? 2;
  const rows = fits(ceil(places / cols)) ? ceil(places / cols) : 0;
  const h = step * (rows + 1) - GAP.tight;
  return { x, y: bottom - h, w: right - x, h, slip, step, rows, cols };
}

// `rows` choices, and `places` where somebody is still missing.
export function pausePlan({ u, W, H, tall, room }, rows, places = null) {
  // His half: pink paper that is torn along its slanting edge.
  const slant = 90;
  const half = tall ? { x: -30, y: -30, w: W + 60, h: H * 0.42, slant } : { x: W * 0.44 + 30, y: -30, w: W * 0.56, h: H + 60, slant };
  // From here on nothing of the tear reaches into his half, or out of it.
  const inner = half.x + slant + GAP.block;
  const outer = tall ? half.y + half.h : half.x - GAP.group;

  const d = atLeast(100, 54, u);
  const speaker = { d, x: room.right - d, y: room.bottom - d };
  const end = tall ? speaker.x - GAP.group : outer;
  const s = min(MOVE.w, (end - room.left) / 5);
  const moves = { x: room.left, y: room.bottom - MOVE.h, s };

  const top = tall ? outer : room.top;
  const space = moves.y - GAP.group - top;
  const column = fit(rows, space, u, tall ? SIZES : SIZES.slice(2));
  const spare = space - column.top - column.height - GAP.snug;
  // Paper runs in from the edge, the words start inside the room.
  const menu = { ...column, x: max(0, room.left - 40 * column.size), y: top + column.top + spare * 0.4, tilt: -TILT, long: 560 };

  const left = tall ? room.left : inner;
  const w = room.right - left;
  // Upright, the word and he make themselves smaller when somebody is missing:
  // the places go under him and must not cross his face.
  const crowd = tall && places !== null;
  const word = { x: left, y: room.top + rise(w, 4) / 2 + GAP.group, w, h: tall ? (crowd ? 190 : 250) : 300 };
  // Upright his half ends above the column. On its side the speaker has the corner.
  const note = places === null ? null : noteOf(places, {
    x: tall ? left : inner - GAP.group, right: tall ? room.right : speaker.x - GAP.snug, top: word.y + word.h + GAP.tight, bottom: tall ? outer - GAP.snug : room.bottom, u,
  });
  const him = tall ? { x: W * 0.56, y: H * 0.29, h: 720 } : { x: W * 0.715, y: H * 0.65, h: 920 };
  if (crowd) Object.assign(him, { y: note.y - 90, h: 540 });
  return { half, speaker, moves, menu, word, him, note };
}
