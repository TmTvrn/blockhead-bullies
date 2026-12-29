// After the solo: he fetches the stick, whistles and plays the one note that was missing. With one arm he heaves the mallet up.
import { ease } from '../../../../game/src/core/math.js';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { bareCough } from './clips-bare.js';
import { flatOut } from './clips-solo.js';
import { BALL, SKIN } from './model.js';
import { REST, SPLAT } from './numbers.js';
import { feelIt, lame, placeOf, play, put, ringsOf, root, tell, to } from './pose.js';
import { LAND1, STRIKE } from './song.js';
import { CUES, LASTNOTE } from './times.js';
const { max, sin } = Math;

const LAST = [[LASTNOTE, 2, 0.8]];
// The stick as it lies on his skin, in the space of the drum, and his hand when it takes it.
const LIES = { x: -0.42 + 0.05 * sin(6 * 2.3), y: SKIN + BALL, z: 0.3, th: 0.07 },
  ON = [-LIES.x, 0, 0.3, 0.07, 0];
// Nose to the stick. Eyes to the audience. Snatch. Whistle. The last note, and that was all planned.
export function cough(him, u) {
  const { P } = him,
    { F } = P,
    gap = lame(him);
  if (gap === 2) return bareCough(him, u);
  if (gap === 0) return heave(him, u);
  const grab = ease((u - 0.86) / 0.13),
    have = u > 1.0;
  if (!have) P.free[0] = LIES;
  const stare = ease((u - 0.02) / 0.2) * (1 - ease((u - 0.52) / 0.12)),
    you = beat(u, 0.52, 0.64, 0.84, 0.92),
    down = 1 - ease((u - 0.54) / 0.2),
    lunge = beat(u, 0.84, 0.98, 1.02, 1.16),
    aside = beat(u, 1.06, 1.2, 1.5, 1.62);
  put(P, 0, 0.95, 0.75, 0.3, 0.35, 0.1);
  put(P, 1, 0.95, 0.9, 0.2, 0.5, 0.1);
  to(P, 0, [1.35, 1.0, 0.2, 0.6, 0.1], stare);
  to(P, 1, [1.35, 1.0, 0.2, 0.6, 0.1], stare);
  to(P, 0, ON, grab);
  if (have) {
    play(P, LAST, u, { from: 1.12, high: 1.5 });
    if (u < 1.2) {
      const k = ease((u - 1.0) / 0.2),
        right = placeOf(P, 0),
        left = placeOf(P, 1);
      put(P, 0, ...ON);
      to(P, 0, right, k);
      put(P, 1, 0.95, 0.9, 0.2, 0.5, 0.1);
      to(P, 1, left, k);
    }
    to(P, 0, [1.45, 0.75, 0.1, 0.5, 0.2], aside);
    to(P, 1, [1.45, 0.75, 0.1, 0.5, 0.2], aside);
  }
  P.rx = 0.09 + 0.3 * stare - 0.1 * you + 0.2 * lunge - 0.14 * aside;
  P.rz += -0.15 * stare - 0.2 * lunge + 0.12 * aside;
  P.ry = -0.12 * stare + 0.3 * aside;
  P.y += -0.3 * stare - 0.2 * lunge + 0.12 * you + 0.1 * aside;
  P.yaw = 0;
  P.vis = -0.6 * stare - 0.3 * you + 0.5 * lunge;
  P.tl = 0.12 * lunge;
  feelIt(him, LAST, u);
  P.rings = ringsOf(him, LAST, u);
  for (const i of [0, 1]) to(P, i, REST, 1 - ease((u - 0.6) / 0.28));
  flatOut(P, down, u + STRIKE - LAND1);
  F.mood = moodOfCough(u);
  F.look = -0.5 * stare + 1 * aside;
  F.up = 0.9 * stare + 0.9 * aside;
  F.brow = u < 0.86 ? 0.8 : -0.3;
  tell(him, 'cough', u, LAST, CUES.cough);
}
function moodOfCough(u) {
  if (u < 0.52) return 'shock';
  if (u < 0.86) return u > 0.7 && u < 0.76 ? 'blink' : 'stun';
  if (u < 1.06) return 'grit';
  return u < 1.56 ? 'sniff' : 'smug';
}

// Only the left one there: nothing on his right, one mallet on the floor. It does not want to come up; the second heave does it. Whistle, last note with that one, all planned.
function heave(him, u) {
  const { P } = him,
    { F } = P,
    miss = beat(u, 0.06, 0.2, 0.4, 0.52),
    down = 1 - ease((u - 0.54) / 0.24),
    look = beat(u, 0.46, 0.58, 1.02, 1.14),
    first = beat(u, 0.68, 0.79, 0.83, 0.92),
    lift = ease((u - 0.92) / 0.24),
    pull = first + beat(u, 0.9, 1.0, 1.08, 1.24),
    aside = beat(u, 1.16, 1.28, 1.5, 1.62);
  P.rx = 0.09;
  play(P, LAST, u, { from: 1.2, high: 1.5 });
  if (u < 1.3) {
    const left = placeOf(P, 1);
    put(P, 1, 1.45, 0.95, 0.1, 0.6, 0.2);
    to(P, 1, left, ease((u - 1.2) / 0.1));
  }
  to(P, 1, [1.45, 0.75, 0.1, 0.5, 0.2], aside);
  P.yaw = 0;
  feelIt(him, LAST, u);
  P.rings = ringsOf(him, LAST, u);
  flatOut(P, down, u + STRIKE - LAND1);
  root(P, 1, [SPLAT[0], SPLAT[1] + 0.75 * first, ...SPLAT.slice(2)], 1 - lift);
  P.rz += 0.22 * pull - 0.12 * miss + 0.1 * aside;
  P.ry += 0.1 * miss + 0.22 * look * (1 - down) + 0.28 * aside;
  P.y += 0.2 * pull - 0.3 * beat(u, 0.6, 0.68, 0.69, 0.78) - 0.25 * beat(u, 0.84, 0.91, 0.92, 1.0) + 0.1 * aside;
  P.rx -= 0.12 * pull + 0.13 * aside;
  P.vis += 0.35 * pull - 0.2 * miss - 0.2 * aside;
  P.heel = 0;
  P.tr = max(P.tr, 0.1 * pull);
  P.shake = 0.8 * pull;
  F.mood = u < 0.46 ? 'shock' : u < 0.66 ? 'stun' : u < 1.14 ? 'grit' : u < 1.56 ? 'sniff' : 'smug';
  if (F.mood === 'shock') F.k = 0.8;
  F.look = -miss + look + aside;
  F.up = 0.1 * miss - 0.7 * look + 0.9 * aside;
  F.brow = u < 0.66 ? 0.9 : -0.4;
  tell(him, 'cough', u, LAST, CUES.heave);
}
