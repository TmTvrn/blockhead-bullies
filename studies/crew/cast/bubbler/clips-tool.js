// A blow unscrews the ring on his head, and then he loses a cheek as well.
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { until } from '../../kit/cues.js';
import { CHEEK, HOOD } from './model.js';
import { dot, splash } from './drops.js';
import { TAU, TOP } from './numbers.js';
import { both, cheeks, grip, hand, step } from './pose.js';
import { GO, LAND, PFFT, RINGOFF, SLIP } from './times.js';
const { PI, max, min, sin } = Math;

const RIGHT_BOOT = [
    [0.05, 0.25, -0.25, -0.2],
    [1.95, 2.17, -0.15, -0.1],
  ],
  LEFT_BOOT = [[2.05, 2.28, 0.2, 0.25]];
// Pfft. Three sad ones that do not even fly.
function sadOnes(P, u) {
  for (let i = 0; i < 4; i++) {
    const k = (u - i * 0.13) / 0.85;
    if (k > 0 && k < 1)
      dot(
        P,
        (i - 1.4) * 0.35 * k * 2 + 0.05 * sin(k * 20),
        1.15 + 0.7 * sin(PI * min(1, k * 1.5)) * (1 - 0.1 * i) - 2.3 * max(0, k - 0.45) ** 1.3 * 2,
        0.4 + 1.9 * ease(k * 1.4),
        (0.13 + 0.05 * (i % 2)) * ease(k * 6),
        'crown',
      );
  }
}
// The cheek flies off: his eyes, head and shoulders go up with it and down again, a hand grabs for it, late, and gets air.
function looksAfterIt(P, u, see, fallen, sad) {
  const grab = beat(u, SLIP + 0.62, SLIP + 0.8, SLIP + 0.88, SLIP + GO + LAND + 0.1),
    snap = tween(u, SLIP + 0.78, SLIP + 0.84);
  P.rx += see * (mix(-0.26, 0.2, fallen) * (1 - sad));
  P.rz += see * (0.16 * fallen + 0.12 * grab) * (1 - 0.7 * sad);
  P.ry -= see * (0.12 + 0.34 * fallen) * (1 - 0.6 * sad);
  P.x -= 0.22 * grab;
  P.y -= see * 0.16 * fallen * (1 - sad) - 0.2 * see * (1 - fallen);
  hand(
    P,
    0,
    grab,
    [2.75, 0.85 - 0.5 * snap, 1.35],
    [0.75, 0.1 - 0.4 * snap, 0.6],
    [-0.2, -0.9, 0.2],
    1.35 * snap,
    0.35 * (1 - snap),
  );
}
const MOODS = [
  ...['stun', 0.5, 'shock', 1.95, 'angry', PFFT, 'bellow', PFFT + 0.45],
  ...['dazed', 3.65, 'angry', 4, 'bellow', SLIP, 'shock'],
];
export function disarmed({ P }, u) {
  const { F } = P,
    hit = beat(u, 0, 0.06, 0.1, 0.4),
    turn = tween(u, 0.02, RINGOFF);
  P.ringOff = u - RINGOFF;
  P.cheekOff = u - SLIP;
  P.spin = -3 * TAU * turn;
  P.rise = 0.36 * turn;
  P.tip = 0.12 * turn * sin(u * 30);
  const feel = tween(u, 0.92, 1.18) * (1 - tween(u, 1.9, 2.12)),
    pat = beat(u, 1.18, 1.24, 1.25, 1.36) + beat(u, 1.4, 1.46, 1.47, 1.58),
    brave = tween(u, 1.98, 2.4),
    first = brave * (1 - tween(u, PFFT, PFFT + 0.35)),
    look = span(u, 3.15, 3.65, 0.16),
    more = tween(u, 3.7, 4.1) * (1 - tween(u, SLIP, SLIP + 0.15)),
    sad = tween(u, SLIP + GO + LAND, 5.95);
  const see = tween(u, SLIP + 0.06, SLIP + 0.3) * (1 - 0.35 * sad),
    fallen = tween(u, SLIP + 0.44, SLIP + GO + LAND);
  P.rz = 0.24 * hit + (0.2 - 0.04 * pat) * -feel;
  P.x = 0.25 * hit;
  P.rx =
    0.12 * feel -
    0.14 * tween(u, 0.2, 0.6) * (1 - brave) +
    0.34 * beat(u, PFFT, PFFT + 0.14, PFFT + 0.4, PFFT + 0.8) -
    0.12 * first +
    0.22 * more +
    0.13 * sad;
  P.s1 = 0.42 * first + 0.5 * more;
  P.s2 = 0.2 * first + 0.28 * more;
  P.y = -0.1 + 0.12 * first - 0.3 * more - 0.34 * sad - 0.12 * beat(u, PFFT, PFFT + 0.1, PFFT + 0.5, PFFT + 0.9);
  P.shake = 0.8 * more + 0.25 * first;
  cheeks(P, 0.95 * first + 1.25 * more - 0.3 * look - 0.5 * sad - 0.3 * tween(u, PFFT + 0.2, PFFT + 0.5) * (1 - more));
  P.c1 -= 0.95 * feel;
  // Pats the place where it was. Not there. Fists: who needs a ring?
  hand(
    P,
    1,
    tween(u, 0.1, 0.25) * (1 - tween(u, 0.7, 0.95)),
    [2.4, 0.9, 1.1],
    [0.4, 0.8, 0.3],
    [-0.3, 0.1, 0.9],
    0,
    0.35,
  );
  hand(
    P,
    1,
    feel,
    [1.25 + 0.14 * pat, 3.16, 0.69],
    [-0.88 + 0.36 * pat, 0.34 + 0.6 * pat, -0.34],
    [-0.3, -1, -0.1],
    0.1,
    0.2,
  );
  both(P, brave * (1 - tween(u, 5.6, 5.9)), [1.75, 0.45, 1.75], [-0.35, 0.75, 0.4], [-0.75, 0, -0.6], 1.45);
  P.dome = u < 0.06 ? 1 : 0;
  splash(P, u - 0.06, 0, TOP + 0.5, 0, 0.95, 14, 1.3);
  hand(P, 1, look, [0.9, 0.3, 2.0], [-0.75, 0.6, 0.1], [-0.2, 0, -1], 0.4, 0.1);
  both(P, more, [grip(P, 0) - 0.25, CHEEK[1] + HOOD + P.s1, 0.1], [0, 0.85, 0.5], [-1, 0, 0], 0.15, 0.2);
  const chase = tween(u, SLIP + 0.05, SLIP + 0.2) * (1 - tween(u, 5.5, 5.8));
  both(P, chase, [2.45 - 0.35 * fallen, 1.5 - 0.95 * fallen, 1.2], [0.4, 0.8, 0.3], [-0.3, 0.1, 0.9], 0, 0.4);
  both(P, sad, [1.05, -0.55, 1.45], [-0.75, -0.35, 0.4], [-0.1, 0.2, -1], 0.5, 0.05);
  step(P, 0, u, 0, 0, RIGHT_BOOT);
  step(P, 1, u, 0, 0, LEFT_BOOT);
  P.ry = 0.25 * look - 0.45 * chase * 0.7 - 0.38 * sad;
  sadOnes(P, u - PFFT);
  looksAfterIt(P, u, see, fallen, sad);
  P.goo = 0.1 + 0.42 * more;
  P.leak = u > SLIP && u < SLIP + 0.9 ? 0.8 : 0;
  F.mood = until(u, ...MOODS);
  F.k = u > 5.8 ? 0.55 : 1;
  F.up = u > 0.15 && u < 1.9 ? 1 : u > SLIP ? mix(0.8 * see, -0.9, fallen) : 0;
  F.look = look ? 0.9 * sin(u * 7) : u > SLIP ? -0.9 * see : u > RINGOFF && u < 1 ? 0.8 : feel > 0.5 ? 0.6 : 0;
  F.brow = u > SLIP ? 1 : 0;
}
