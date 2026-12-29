// He helps: a fallen tree lies across the way and the little ones cannot get past it. He heaves it over his head, they walk through under it.
// The smallest one stops right below to smell a flower. His knees shake; he blows it on its way like a feather. Down with the tree, he pants;
// and there they stand on top of it, for climbing over was easy all the time. They want to go through again.
import { beat, max, sin } from '../../../../game/src/actors/kit/curves.js';
import { mix } from '../../../../game/src/core/math.js';
import { until } from '../../kit/cues.js';
import { snap, tween } from '../../kit/fall.js';
import { GRIP } from './model.js';
import { fall, horns, ring } from './pose.js';
import { PLACE } from './props.js';
import { HELPS } from './times.js';

const { lift, stuck, free, up, shake, breathe, blow, drop, land, sees, sighs } = HELPS;
// How he stands with his horns under the tree, and with the tree over his head: tilt of the horns, height, lean.
const LOW = { k: 1.9, y: -1.0, rx: 0.2 },
  HIGH = { k: 0.6, y: 0.34, rx: -0.04 };

// 0 the tree lies, 1 it is over his head.
const raised = (t) =>
  (0.36 * tween(t, lift, stuck) -
    0.05 * tween(t, stuck, free) +
    0.69 * tween(t, free, up) +
    0.07 * ring(t, up, 17, 5) -
    0.13 * tween(t, shake, breathe) +
    0.07 * tween(t, blow, blow + 0.2)) *
  (1 - fall(t, drop, land));

export function helps({ P }, t) {
  const { t: now, F, calm } = P,
    k = raised(t),
    tight = beat(t, stuck - 0.05, stuck + 0.05, free, free + 0.1),
    knees = max(tight, beat(t, shake, breathe - 0.2, blow, blow + 0.15)) * calm,
    air = beat(t, breathe, blow - 0.05, blow, blow + 0.08), // cheeks full
    puff = beat(t, blow, blow + 0.06, blow + 0.22, blow + 0.4),
    pant = tween(t, land + 0.05, land + 0.2) * (1 - tween(t, sees - 0.1, sees + 0.1)),
    sigh = beat(t, sighs, sighs + 0.2, sighs + 0.3, sighs + 0.6);
  P.fork = 1;
  P.away = PLACE.away;
  P.aside = PLACE.aside;
  P.held = tween(t, lift - 0.04, lift + 0.08) * (1 - tween(t, land - 0.05, land));
  P.k = mix(LOW.k, HIGH.k, k) - 0.05 * beat(t, 0.2, 0.45, 0.6, lift);
  P.y = mix(LOW.y, HIGH.y, k) + 0.05 * sin(now * 53) * knees - 0.1 * beat(t, 0.45, 0.62, lift, lift + 0.15);
  P.y += 0.09 * pant * sin((t - land) * 17) - 0.1 * sigh;
  P.rx = mix(LOW.rx, HIGH.rx, k) - 0.07 * air + 0.09 * puff;
  P.x = 0.05 * sin(now * 41) * knees;
  P.rz = (0.05 * beat(t, stuck, stuck + 0.08, free, free + 0.15) + 0.014 * sin(now * 37) * knees) * calm;
  P.roll = 0.05 * sin(now * 31) * knees + 0.1 * ring(t, up, 9, 3);
  horns(P, GRIP);
  // The head follows them: to the tree, to those below it, to the flower, and up to those on top.
  P.hrx = -0.14 * (1 - k) + 0.12 * beat(t, 1.8, 2.1, breathe, blow) - 0.16 * beat(t, sees, sees + 0.12, 5.7, 6);
  P.hrz = -P.rz + 0.1 * snap(t - sees) * (1 - tween(t, sighs + 0.5, sighs + 0.8));
  P.hx = 0.3 * puff - 0.12 * air;
  P.hood = 0.42 * air + 0.16 * pant * max(0, sin((t - land) * 17)) + 0.2 * sigh + 0.08 * knees * sin(now * 29) ** 2;
  P.bob = 0.09 * sin(now * 2.6) + 0.75 * beat(t, blow, blow + 0.08, blow + 0.25, blow + 0.6);
  F.up = -0.6 + 0.5 * beat(t, lift, up, up, 1.9) + 1.1 * beat(t, sees, sees + 0.1, 5.75, 5.95);
  F.look = 0.5 * beat(t, 1.7, 1.9, 2.3, 2.6) - 0.6 * beat(t, sees, sees + 0.1, 5.75, 5.95);
  F.brow = 0.6 * beat(t, stuck, stuck + 0.05, free, free) + 0.8 * beat(t, sees, sees + 0.08, sighs, sighs + 0.1);
  F.mood = until(
    t,
    ...[
      'chuckle',
      0.5,
      'grit',
      stuck,
      'shock',
      free,
      'grit',
      up,
      'haha',
      shake,
      'grit',
      shake + 0.45,
      'chatter',
      breathe,
    ],
    ...[
      'yawn',
      blow,
      'shock',
      blow + 0.32,
      'grit',
      land + 0.05,
      'stun',
      sees,
      'shock',
      sighs,
      'sleepy',
      5.95,
      'chuckle',
    ],
  );
}
