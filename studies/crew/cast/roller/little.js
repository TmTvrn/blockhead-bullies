// The little one of Helps.
// It waits where the bumps are, hops out of his way, skips after him with its eyes shut for joy, falls over a wheel print, gets out of the way once more, and has the smooth path for itself in the end.
// It hops on it so hard that all the bumps come up again, and the last one throws it back to where it began.
import { PI, abs, beat, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop as arc, mix } from '../../../../game/src/core/math.js';
import { blend, hop, walk } from '../../kit/little.js';
import { cue } from './pose.js';
import { POPS, TOTAL } from './times.js';
import { DONE, DRIVE, HEAD, SEE, STOP, TRIP, spot } from './trip.js';

const SIZE = 1.6,
  NEAR = 3.95, // beside the path
  LOOSE = 0.1, // so high the earth of the path lies
  HERE = [4.75, 0.4], // where it waits: along the path, across it
  BACK = HEAD - PI, // towards him
  TOUS = HEAD - 1.35; // towards us
// Seconds.
const ASIDE = DRIVE + 0.05, // out of his way
  PAST = ASIDE + 0.4, // and past him
  ON = STOP - 0.95, // onto the smooth part
  SKIP = ON + 0.34,
  DOWN = TRIP + 0.16,
  SITS = SEE - 0.22, // up on its bottom
  OUT = SEE + 0.12,
  OVER = OUT + 0.4,
  RUN = DONE + 0.1,
  GO = RUN + 0.32,
  THERE = GO + 1.0, // at the big bump that is no more
  TOSS = POPS[3]; // but there it is again
const part = (u, from, to) => clamp01((u - from) / (to - from)),
  at = (s, l, yaw, more) => {
    const [x, z] = spot(s, l);
    return { x, z, yaw, size: SIZE, y: LOOSE, ...more };
  },
  // From one place to another in one jump.
  jump = (k, [s, l], [s1, l1], yaw, yaw1, high = 0.95) =>
    at(mix(s, s1, k), mix(l, l1, k), mix(yaw, yaw1, ease(k * 1.3)), {
      y: high * arc(k) + LOOSE,
      sq: -0.12 * arc(k),
      arms: [0.4 + 1.9 * arc(k), 0.2, 0.4 + 1.9 * arc(k), 0.2],
      step: 0.1,
      amp: 0.16 * arc(k),
      mouth: 0.7,
    }),
  joy = (u) => ({
    mood: 'squeezed',
    mouth: 1,
    arms: [2.5 + 0.3 * sin(u * 21), 0.2, 2.5 - 0.3 * sin(u * 21), 0.2],
  });
// So many steps with a skip in each.
function skips(k, from, to, l, yaw, count) {
  return at(mix(from, to, k), l, yaw, {
    ...walk(k * (to - from), SIZE, 0.17),
    y: LOOSE + 0.3 * abs(sin(k * count * PI)),
    rz: 0.12 * sin(k * count * PI * 2) * (k < 1 ? 1 : 0),
  });
}

// Bumps, nothing but bumps. It looks at them, then at him.
const waits = (u) =>
  at(...HERE, TOUS, {
    look: [mix(-0.35, -0.9, ease((u - 0.2) / 0.1)), mix(-0.7, 0.4, ease((u - 0.2) / 0.1))],
    mouth: mix(-0.9, 0.5, ease((u - 0.3) / 0.12)),
    arms: [0.35, 0.2, 0.35, 0.2],
    sq: 0.05 * sin(u * 9) ** 2,
  });
function passes(u) {
  const k = part(u, PAST, PAST + 1.7),
    turn = ease((u - PAST - 1.7) / 0.2),
    p = skips(k, 4.2, -2.9, NEAR, mix(BACK, 0.4, turn), 7);
  return { ...p, y: p.y - LOOSE, look: [0.2 - 0.9 * turn, 0.4], mouth: 0.8, arms: [1.6, 0.3, 1.6, 0.3] };
}
// It lies there for a moment. Then it sits up and does not know whose print that is.
function falls(u) {
  const d = min(1, (u - TRIP) / 0.16),
    up = part(u, SITS, SITS + 0.26),
    lies = at(mix(-2.0, -1.8, d), 2.0, HEAD, {
      rx: 1.5 * d * d,
      y: LOOSE + 0.12 * beat(u, DOWN, DOWN + 0.05, DOWN + 0.07, DOWN + 0.15),
      sq: 0.12 * beat(u, DOWN - 0.02, DOWN + 0.03, DOWN + 0.05, DOWN + 0.16),
      arms: [0.3 + 0.5 * d, 2.7 * ease(d * 2), 0.3 + 0.5 * d, 2.7 * ease(d * 2)],
      mood: u < DOWN + 0.05 ? 'wide' : 'squeezed',
      mouth: -1,
      step: 0.25,
      amp: 0.15,
    }),
    sits = at(-1.8, 2.0, HEAD - 1.0, {
      sit: 1,
      arms: [0.5, 1.9, 0.5, 1.9],
      mood: 'wide',
      mouth: -1,
      look: [0.5 * sin(u * 9), -0.4],
    }),
    p = blend(lies, sits, ease(up));
  p.y += 0.4 * arc(up);
  return p;
}
// It keeps time for him from the edge.
function watches(u) {
  const clap = abs(sin(u * 7.4));
  return at(-1.3, NEAR, mix(0.1, HEAD + 0.35 - PI * 0.35, ease((u - OVER) / 0.3)), {
    y: 0.12 * abs(sin(u * 3.7)),
    look: [mix(0.8, -0.8, part(u, OVER + 0.4, DONE)), 0.4],
    mouth: 0.6,
    arms: [0.15 + 0.4 * clap, 1.5, 0.15 + 0.4 * clap, 1.5],
    sq: 0.04 * clap,
  });
}
// The big one comes up right under it.
function thrown(u) {
  const k = part(u, TOSS, TOTAL.helps - 0.14),
    land = beat(u, TOTAL.helps - 0.17, TOTAL.helps - 0.12, TOTAL.helps - 0.1, TOTAL.helps),
    p = at(mix(3.5, HERE[0], k), HERE[1], TOUS, {
      y: LOOSE + 0.55 * (1 - k) * ease((u - TOSS) / 0.05) + 1.9 * arc(k),
      rz: 0.5 * sin(k * PI * 2),
      sq: 0.24 * land - 0.12 * arc(k),
      mood: 'wide',
      mouth: 1,
      arms: [2.2, 0.2, 2.2, 0.2],
      step: u * 4,
      amp: 0.18 * (k < 1 ? 1 : 0),
    });
  return blend(p, waits(0), ease((u - TOTAL.helps + 0.13) / 0.12));
}
export function little(P, u) {
  if (u < ASIDE) P.kid = waits(u);
  else if (u < PAST) P.kid = jump(part(u, ASIDE, PAST - 0.05), HERE, [4.2, NEAR], TOUS, BACK);
  else if (u < ON) P.kid = passes(u);
  else if (u < SKIP) P.kid = jump(part(u, ON, SKIP), [-2.9, NEAR], [-2.9, 2.0], 0.4, HEAD);
  else if (u < TRIP) P.kid = { ...skips(part(u, SKIP, TRIP), -2.9, -2.0, 2.0, HEAD, 3), ...joy(u) };
  else if (u < OUT) P.kid = falls(u);
  else if (u < OVER) P.kid = jump(part(u, OUT, OVER), [-1.8, 2.0], [-1.3, NEAR], HEAD - 1.0, 0.1);
  else if (u < RUN) P.kid = watches(u);
  else if (u < GO) P.kid = jump(part(u, RUN, GO), [-1.3, NEAR], [-1.3, 0.4], HEAD + 0.35 - PI * 0.35, HEAD);
  else if (u < THERE) P.kid = { ...skips(part(u, GO, THERE), -1.3, 3.5, 0.4, HEAD, 6), ...joy(u) };
  else if (u < TOSS) {
    const h = hop((u - THERE) / 0.3, 0.75);
    P.kid = at(3.5, 0.4, mix(HEAD, TOUS, ease((u - THERE) / 0.15)), { ...h, ...joy(u), y: h.y + LOOSE });
  } else P.kid = thrown(u);
  cue(P, 'fallen', u > DOWN);
}
