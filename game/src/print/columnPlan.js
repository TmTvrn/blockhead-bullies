// How high a column of choices is. The title leaves room for it, the pages hang
// it above what lies at the bottom, and ui/kit/column.js prints it.
import { APART, GAP, PRESS, atLeast } from '../core/space.js';

// The torn slab under the choice in focus, and the row of one that is not. Its
// letters are 58 high, and the rest is the air between two of them.
const SLAB = 165;
const ROW = 74;

// `rows` choices printed `size` times as large as drawn, where a unit is `u`
// pixels. No row is ever too low for a thumb, and the slab never reaches the
// words below it.
export function columnPlan(rows, size, u) {
  const pitch = atLeast(ROW * size, PRESS, u);
  const hot = Math.max(SLAB * size + GAP.tight, pitch + APART);
  return { size, pitch, hot, height: hot + pitch * (rows - 1) };
}
