// Where names and prompts go, so that no card lies on a button, on a corner or
// on another card. It reckons in units of the board, a test can check it.
import { GAP, atLeast } from '../../core/space.js';
import { spotsOf, takenOf } from '../hud/taken.js';

const { max, min } = Math;

// The hint's sheet, before it is scaled, how far down its words begin, where
// they end, and how far words or keys may stick out to the right.
export const HINT = { w: 270, h: 236, words: 262, all: 310, out: 64 };
// Upright the hint is never narrower than this, in pixels.
const TEACH = 150;

// How high letters have to be, in pixels, before a line is broken in two or
// goes somewhere else.
export const LEAST = { act: 24, title: 28, place: 40 };

// Under Pip's health, where a thumb is no reason to look away. A large screen
// without thumbs has room for it in the corner below. -> { x, y, s }
export function hintSpot(S, touch, kind, need) {
  const { tall, short, room, u } = S;
  // On its side the streak hangs next to it.
  const s = tall ? atLeast(1.14, TEACH / HINT.w, u) : (spotsOf(S, touch).streak.x - room.left) / HINT.w;
  const under = tall || short || touch;
  return { x: room.left, y: under ? takenOf(S, touch, kind, need).top + GAP.tight : room.bottom - HINT.all * s, s };
}

// A name that finds no room between the corners hangs under them, beside the
// hint. `y` is where the streak ends upright.
export function lowLane(S, { y, kind, need }) {
  const { friend, cages } = spotsOf(S, true, kind, need);
  const hint = hintSpot(S, true, kind, need);
  const from = hint.x + HINT.w * hint.s + GAP.snug;
  if (S.tall) return { y, from: from + HINT.out * hint.s, to: S.room.right };
  return { y: hint.y, from, to: (kind === 'rescue' ? min(friend.x, cages.x) : friend.x) - GAP.snug };
}

// The name of a place, as a run begins: large and low, but clear of the thumbs,
// whether there are any or not. `floor` is where it has to end.
export function placeSpot(S) {
  const { tall, H, room } = S;
  const { thumbs } = spotsOf(S, true);
  if (tall) return { h: 140, x: room.left, y: H * 0.5, to: room.right, floor: thumbs.clap.y - GAP.group };
  return { h: 170, x: max(room.left, GAP.part), y: H * 0.58, to: thumbs.hand.x - GAP.group, floor: room.bottom };
}
