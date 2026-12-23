// Where things go on the results. What he can do next comes up from the bottom,
// the word and the figures belong together, and Pip gets what is left: the right
// half of a window on its side, the top of one that stands.
import { GAP } from '../../core/space.js';
import { columnPlan } from '../../print/columnPlan.js';
import { slipHeight } from '../../print/type.js';

const { ceil, max, min } = Math;

// Further apart than this and the figures lose the hero they belong to.
const WIDEST = 1800;
// The menu and the verdict climb by this share of their width.
const SLOPE = 0.052;
// How large the figures may be, and how wide a friend is in pixels. The first
// pair that fits is taken.
const SIZES = [1.2, 1.1, 1, 0.9, 0.8, 0.7].flatMap((k) => [28, 20].map((px) => [k, px]));

// As few even rows as it takes for everybody to be `px` wide.
function rowsOf(n, width, k, px, u) {
  let rows = 1;
  const wide = () => width / ceil(n / rows) / 1.12;
  while (wide() * u < px && rows < n) rows++;
  const per = ceil(n / rows);
  const size = min(80 * k, wide());
  return { per, rows, size, h: rows * size * 1.16 };
}

// The word, the figures, the friends and what is said about them, from 0 down.
function stackOf(k, px, { u, tall }, width, hums, said) {
  const slip = slipHeight(46, u);
  const rise = (width * SLOPE) / 2;
  const verdict = { y: rise, h: (tall ? 130 : 124) * min(1, k) };
  const figures = { y: verdict.y + verdict.h * 1.5 + rise + GAP.snug, h: 104 * k, slip };
  let h = figures.y + figures.h + GAP.tight + slip;
  let friends = null;
  let left = null;
  if (hums) {
    friends = { y: h + GAP.group, ...rowsOf(hums, width, k, px, u) };
    h = friends.y + friends.h;
  }
  if (said) {
    left = { y: h + GAP.tight, h: slip };
    h = left.y + slip;
  }
  return { verdict, figures, friends, left, h };
}

// `rows` choices, `hums` friends, and `said` if there is a word about the rest.
export function resultsPlan(S, { rows, hums = 0, said = false }) {
  const { u, W, H, tall, short, room } = S;
  const x = max(room.left, (W - WIDEST) / 2);
  const right = min(room.right, (W + WIDEST) / 2);
  const width = tall ? right - x : 740;

  const menu = columnPlan(rows, tall ? 1.25 : short && rows > 2 ? 0.8 : 1, u);
  menu.x = x - 40 * menu.size;
  menu.y = room.bottom - menu.height;
  // The picture behind the word ends where the figures end.
  menu.long = width / menu.size - 200;
  const floor = menu.y - GAP.group - width * SLOPE;

  // Upright he needs a third of the page above the word. On a window too low
  // for everything the cages alone say who is missing.
  const free = floor - room.top - (tall ? H * 0.32 : 0);
  const all = [said, false].flatMap((more) => SIZES.map(([k, px]) => stackOf(k, px, S, width, hums, more)));
  const stack = all.find((s) => s.h <= free) || all.at(-1);
  const top = tall ? floor - stack.h : room.top;
  for (const part of [stack.verdict, stack.figures, stack.friends, stack.left]) if (part) part.y += top;

  const high = top - room.top;
  const pip = tall
    ? { size: min(W * 0.95, high * 1.1), y: room.top + high / 2 }
    : { size: min(920, (right - x - width - GAP.group) / 0.97), y: H * 0.55 };
  pip.x = tall ? max(pip.size * 0.475, W * 0.42) : right - pip.size * 0.495;
  // The letter comes up to his chin and no further. He is proud of it.
  const grade = { right, bottom: tall ? top - GAP.snug : room.bottom, h: tall ? min(400, high * 0.44) : pip.size * 0.37 };
  return { ...stack, x, width, menu, pip, grade };
}
