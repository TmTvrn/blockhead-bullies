// Where the staff wall hangs its things. The button and the levels come up from
// the bottom, the faces stand on them, the name stands on the faces, and the
// bully himself gets whatever is left.
import { APART, GAP, PRESS, atLeast, roomOf, shapeOf } from '../../core/space.js';
import { slipHeight } from '../../print/type.js';

const { ceil, max, min } = Math;

// How far one end of the name rises, as a share of how wide it is.
const SLOPE = 0.035;
// Wider than this and the bully drifts away from his name.
const WIDEST = 1700;
// Faces smaller than this, in pixels, are no longer somebody.
const FACE = 64;

// `n` faces in straight rows. The last row stands in the middle of its place.
function gridOf(n, cols, size, gap) {
  const rows = ceil(n / cols);
  const step = size + gap;
  const at = (i) => {
    const row = Math.floor(i / cols);
    const short = cols - min(cols, n - row * cols);
    return [(i % cols + short / 2) * step, row * step];
  };
  return { cols, rows, size, at, w: cols * step - gap, h: rows * step - gap };
}

export function pickerPlan(w, h, safe, n) {
  const { tall } = shapeOf(w, h);
  const u = tall ? min(w / 1000, h / 1750) : min(w / 1480, h / 860);
  const [W, H] = [w / u, h / u];
  const room = roomOf(w, h, u, safe);
  const k = tall ? 1.3 : 1;
  const left = max(room.left, (W - WIDEST) / 2);
  const gap = atLeast(GAP.snug, APART, u);

  const go = { w: 340 * k, h: 112 * k };
  const tier = atLeast(84 * k, PRESS, u);
  const foot = room.bottom - go.h;

  // Upright they fill the width: seven in a row if each is still somebody.
  const wide = (cols) => (room.right - left + gap) / cols - gap;
  const cols = tall && wide(7) * u < FACE ? 5 : 7;
  const grid = gridOf(n, cols, tall ? wide(cols) : atLeast(112, 52, u), gap);
  grid.x = left;
  grid.y = foot - (tall ? GAP.block : GAP.group) - grid.h;
  const right = left + grid.w;

  const back = { x: room.left, y: room.top, w: atLeast(84 * k, PRESS, u), h: atLeast(72 * k, PRESS, u) };
  const tip = { x: left, h: slipHeight(tall ? 70 : 54, u) };
  tip.y = grid.y - GAP.group - tip.h;
  // The first of two lines stands beside the way back, not on it.
  const name = { x: left, w: min(tall ? 860 : 700, grid.w), bottom: tip.y - GAP.tight };
  name.indent = tall ? 0 : max(0, back.x + back.w + GAP.snug - left);
  name.top = tall ? back.y + back.h : room.top;

  const hero = tall
    ? { x: 0, w: W, y: room.top, h: name.bottom - 150 - room.top }
    : { x: right + GAP.block, w: min(W + 60, right + 760) - right - GAP.block, y: H * 0.02, h: H * 0.92 };
  const put = (x) => ({ x, y: foot + go.h - tier, size: tier, step: tier + gap });
  return { u, W, H, tall, k, room, go: { ...go, x: (tall ? room.right : right) - go.w, y: foot }, tiers: put(left), grid, back, tip, name, hero };
}

// The lines of a name, from the paper under it upwards. One word may be as high
// as two are together, as long as it keeps clear of the way back.
export function nameLines(words, { name: { x, w, bottom, top, indent }, tall, back }) {
  const one = words.length === 1;
  const roof = one ? back.y + back.h : top;
  const most = one ? 190 : 130;
  const free = (bottom - roof) / words.length;
  const lines = [];
  for (let i = words.length - 1, y = bottom; i >= 0; i--) {
    const inset = i ? 34 : one ? 0 : indent;
    const fit = (high) => min(w - inset, words[i].length * high * 0.82 + 30);
    const slack = fit(most) * SLOPE;
    const h = min(most, free - slack - (one ? 0 : GAP.tight));
    y -= h + slack / (tall ? 1 : 2);
    lines.unshift({ text: words[i], x: x + inset, y, w: fit(h), h });
    y -= GAP.tight;
  }
  return lines;
}
