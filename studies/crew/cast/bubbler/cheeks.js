// His cheeks: length and girth from the air in them; a hand that presses makes them short and wide.
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { CHEEK } from './model.js';
import { air, long } from './numbers.js';
import { inOf, loose } from './places.js';
import { HALF } from './pose.js';
const { PI, max, min } = Math;

// `slack`: off its seat, an empty cheek is a floppy bag. One that a blow has torn off (kit/burst.js) keeps the shape it had.
export function shapeCheek({ me, J, at }, i, c, press, slack) {
  const { cheek, cap } = HALF[i],
    full = air(c),
    open = clamp01(full * 3),
    out = long(c, press),
    l = mix(out, max(0.2, out), slack),
    wide = 0.7 + 0.4 * full,
    fold = 0.13 + 0.08 * full;
  if (!J[cheek].userData.off) {
    me.bellows['RL'[i]].set(
      l,
      mix(mix(0.47, wide, open) * (1 + 0.2 * press), wide, slack),
      mix(fold * open * (1 + 0.3 * press), fold, slack),
    );
    J[cap].position.set(0, l, 0);
  }
  inOf(at[cap], at[cheek], 0, l, 0);
}
export function putCheeks(him) {
  const { P, at } = him,
    slack = P.burst < 0 ? 0 : tween(P.burst, 0, 0.5);
  for (let i = 0; i < 2; i++) {
    const { cheek, c, q, g } = HALF[i],
      s = sides[i],
      full = max(-1, min(1.6, P[c] + loose(him, c) * clamp01(P[c] * 2.5))),
      sag = (P[g] + loose(him, g) * 0.5) * clamp01(air(full) * 2);
    inOf(at[cheek], at.hood, s * CHEEK[0], CHEEK[1], CHEEK[2], 0, 0, s * (-PI / 2 - sag));
    shapeCheek(him, i, full, P[q], slack);
  }
}
