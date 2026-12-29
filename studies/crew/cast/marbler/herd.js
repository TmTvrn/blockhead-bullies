// Stampede! When which ball leaves the tube, and how it runs.
import { ease, hop } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { a2, bounce, head, inTube } from './balls.js';
import { BALL, PITCH, RB, S0, TOP } from './model.js';
import { ALL, FAN, INTO, SLOT, SPLAY } from './numbers.js';
import { LAND, TOTAL } from './times.js';
const { exp, max } = Math;

export const T_OUT = 0.1, // the lid flies open
  KICK = 0.58; // one after the other; only behind the last one comes the kick
const SHOOT = 26,
  leave = (r) => T_OUT + (ALL - 1 - r) * 0.06;
export const kickAt = (u) => snap(u - KICK, 0.08, 0) * (1 - 0.45 * ease((u - KICK - 0.22) / 0.4));
export const KE = kickAt(TOTAL.strike),
  goneAt = SLOT.map(([k], r) => leave(r) + (TOP + 0.3 - S0 - PITCH * (k + INTO)) / SHOOT);
// Where ball r of the herd is, `u` seconds after the sign.
export function herd(him, r, u, out) {
  const { muzzle } = him;
  const w = u - leave(r),
    S1 = S0 + PITCH * (SLOT[r][0] + INTO),
    tube = (TOP + 0.3 - S1) / SHOOT;
  if (w < tube) return inTube(him, S1 + max(0, w) * SHOOT, SLOT[r][1] * SPLAY, RB, out);
  const a = w - tube,
    k = 1 - exp(-3.6 * a),
    [y] = bounce(a, muzzle.y - BALL, 0.8 * (r % 3));
  out.lerpVectors(muzzle, FAN[r], k);
  out.y = BALL + y;
  if (a < 0.1) {
    inTube(him, TOP + 0.3 + SHOOT * 0.8 * a, SLOT[r][1] * SPLAY, RB, a2);
    out.lerp(a2, 1 - ease(a / 0.1));
  }
  return out;
}
// The gold one hops on his head with the kick and comes down again in its cup.
export function goldUp(him, u, out) {
  const w = u - KICK,
    L = TOTAL.strike + LAND - KICK;
  if (w <= 0) return head(him, out);
  if (w < L) return head(him, out, 3.4 * hop(w / L));
  return head(him, out, bounce(w - L, 0, 7, 0.45)[0]);
}
