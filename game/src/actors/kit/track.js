// A move written down as rows: the time first, then one number per channel.
import { ease, mix } from '../../core/math.js';

// Eases from row to row and leaves the channels in `out`. Hands back the row
// that is nearer, for whatever cannot be eased.
export function track(rows, p, out) {
  let i = 1;
  while (i < rows.length - 1 && p > rows[i][0]) i++;
  const a = rows[i - 1],
    b = rows[i],
    u = ease((p - a[0]) / (b[0] - a[0]));
  for (let j = 0; j < out.length; j++) out[j] = mix(a[j + 1], b[j + 1], u);
  return u < 0.5 ? a : b;
}
