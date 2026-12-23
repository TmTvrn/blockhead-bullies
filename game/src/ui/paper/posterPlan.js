// Where things go on the two whole-screen pages, for a window of this shape.
// Paper and faces run past the edge, words stay in the room.
import { GAP } from '../../core/space.js';

const { max, min } = Math;
// The outline of the large name lies outside its letters, its side does too.
const RIM = 21;
const SIDE = 13;
// The villain's sleeve or fan may lie behind the last letter, his face not.
const REACH = 300;
// The line of small type is tucked under the name, and leans with it.
const LINE = 55;

const leftOf = ({ room }) => max(room.left + RIM, GAP.part + RIM);

// -> { mid, high, hero: { x, y, size }, name: { x, y, w, h }, first, line }
// `mid` and `high` are the red paper. x is where a word begins, y its middle.
// `first` and `line` say how far above and below the name the others are.
function upright({ W, H, room }) {
  const mid = H * 0.47;
  const high = min(1000, H * 0.53);
  const h = high * 0.31;
  const name = { x: room.left + RIM, y: mid + high * 0.5, w: room.right - room.left - RIM * 2 - SIDE, h };
  return { mid, high, hero: { x: W * 0.56, y: mid - high * 0.06, size: high * 1.18 }, name, first: h / 2 + 59, line: h / 2 + LINE };
}

function sideways(S, letters) {
  const { W, H, room } = S;
  const mid = H * 0.47;
  const h = 250;
  const line = h / 2 + LINE;
  const x = leftOf(S);
  const most = min(940, W * 0.5);
  return {
    mid, high: 660, hero: { x: max(W * 0.66, x + most + REACH), y: mid + 10, size: 1180 },
    name: { x, y: min(mid + 272, room.bottom - line - LINE), w: min(most, letters * 150 + 20), h }, first: h / 2 + 59, line,
  };
}

export const villainPlan = (S, letters) => (S.tall ? upright(S) : sideways(S, letters));

// One word a row. -> { cx, cy, hero: { x, y, size }, rows: [{ x, y, w, h }] },
// x being the middle of a word here.
export function placePlan(S, words) {
  const { W, H, tall, room } = S;
  const [cx, cy] = [tall ? W * 0.5 : W * 0.6, H * 0.5];
  const h = tall ? 190 : 230;
  const pitch = tall ? 205 : 225;
  const left = leftOf(S);
  const most = tall ? room.right - room.left - RIM * 2 : W * 0.5;
  const rows = words.map((t, i) => {
    const w = min(most, t.length * (tall ? 128 : 158) + 60);
    return { w, h, x: tall ? W / 2 : left + w / 2 + i * GAP.part, y: H * (tall ? 0.7 : 0.62) + (i - (words.length - 1) / 2) * pitch };
  });
  return { cx, cy, hero: { x: tall ? cx : cx + W * 0.17, y: tall ? cy - H * 0.12 : cy, size: tall ? 760 : 900 }, rows };
}
