// He helps a little one out of its rope. How the rope lies is in rope.js, what the little one does in caught.js.
import { PI, beat, max, min, sides, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, hop } from '../../../../game/src/core/math.js';
import { ROPE, STEP } from './model.js';
import { KA, Q, TAU, V } from './numbers.js';
import { air, cue, kick, lean, tuck } from './pose.js';
import { AGAIN, CAUGHT, LEAP, SHAKE, UPSY, WOUND } from './times.js';
const { exp } = Math;

// Only for the length of one call.
const qa = Q(),
  X = V(),
  BOW = [4.72, 4.95, 5.12, 5.4],
  SEE = [6.62, 6.76, 7.15, 7.45]; // he looks at what has become of it

// He turns slowly on his point, and the tangle runs onto his bladeless skirt, turn beside turn, until the little one is spun out of the last of it. He lays the rope down, a perfect ring, and bows.
// The little one is so glad that it jumps right into it. It is a tangle again. Well then.
const smooth = (u, a, b, e) => {
  const l = b - a,
    x = max(0, min(l, u - a)),
    top = 1 / (l - e);
  return (x < e ? (x * x) / (2 * e) : x > l - e ? l - e - (l - x) ** 2 / (2 * e) : x - e / 2) * top;
};
export function helps({ P }, u) {
  const { calm } = P,
    give = beat(u, SHAKE - 0.32, SHAKE - 0.05, SHAKE + 0.2, SHAKE + 0.5),
    jig = give * sin((u - SHAKE + 0.2) * 24) * calm,
    bow = beat(u, ...BOW),
    duck = beat(u, UPSY - 0.17, UPSY - 0.03, UPSY, UPSY + 0.05),
    jump = clamp01((u - UPSY) / 0.62),
    down = u - UPSY - 0.62,
    squash = beat(down, -0.005, 0.06, 0.09, 0.26),
    ring = down > 0 ? exp(-down * 6) * sin(down * 17) : 0,
    see = beat(u, ...SEE),
    work = span(u, WOUND[0], WOUND[1], 0.3);
  P.rope = 1;
  P.off = 0;
  P.ext = 1 - 0.24 * duck - 0.27 * squash;
  P.tip = 1;
  tuck(P, 1);
  P.hu = u;
  P.w = 0;
  P.laid = ROPE * smooth(u, WOUND[0], WOUND[1], 0.5);
  P.spin = P.laid * STEP + (3 * TAU - ROPE * STEP) * smooth(u, UPSY - 0.05, UPSY + 0.95, 0.4);
  P.keyTurn = -P.spin;
  // Working, his axis goes round a little; he leans away from what pulls at him, and over what he looks at.
  lean(P, 0.06 * work, KA + 2.2 * u);
  lean(P, -0.05 * work + 0.2 * see + 0.2 * give, KA);
  lean(P, 0.24 * bow, 0.25);
  lean(P, 0.1 * jig, KA + PI / 2);
  lean(P, 0.13 * ring, KA + 0.4);
  P.y = 1.5 * hop(jump);
  P.tx = 0.05 * jig;
  P.drop = 0.1 * beat(down, 0.02, 0.1, 0.12, 0.3);
  P.key = 1.1 * ring + 0.5 * jig;
  P.dy = 0;
  // His face stays with us, the eyes go to the little one.
  P.hy = 0.12 - 0.3 * see - 0.16 * work + 0.05 * sin(u * 4) * work + 0.1 * bow + 0.3 * jig;
  P.nod = 0.05 * see + 0.1 * bow + 0.035 * beat(down, 0.02, 0.1, 0.12, 0.3);
  legs(P, jump, down);
  cue(P, 'snag', u > WOUND[0]);
  cue(P, 'ring', u > SHAKE + 0.14);
  cue(P, 'heap', u > AGAIN);
  cue(P, 'clack', down > 0);
  cue(P, 'patter0', u > CAUGHT);
  face(P, u);
}
// The boots fly up in the hop, and give way when he lands.
function legs(P, jump, down) {
  for (const i of [0, 1])
    if (jump > 0 && jump < 1) kick(P, i, sin(PI * jump) ** 0.7, 1.4, 1.0 * sin(PI * jump ** 1.25), 1.45, 0.7);
    else if (down > 0 && down < 0.5)
      air(
        P,
        i,
        1,
        sides[i] * (0.98 + 0.12 * beat(down, 0, 0.05, 0.08, 0.3)),
        1.79 - 0.32 * beat(down, 0, 0.09, 0.12, 0.34),
        -0.08,
        qa.setFromAxisAngle(X.set(1, 0, 0), 0.3 * beat(down, 0, 0.1, 0.14, 0.4)),
      );
}
const MOODS = [
  [0, 'chuckle'],
  [WOUND[1] + 0.05, 'smug'],
  [SHAKE - 0.2, 'grit'],
  [SHAKE + 0.2, 'smug'],
  [BOW[0] + 0.1, 'blink'],
  [BOW[2] + 0.1, 'smug'],
  [LEAP + 0.12, 'shock'],
  [UPSY + 0.1, 'haha'],
  [SEE[0], 'shock'],
  [7.12, 'blink'],
  [7.28, 'chuckle'],
];
function face(P, u) {
  const { F } = P,
    away = span(u, SHAKE, LEAP - 0.2, 0.15);
  for (const [from, mood] of MOODS) if (u >= from) F.mood = mood;
  F.look = -0.8 * (1 - away);
  F.up = -0.5 * (1 - away);
  F.brow = u > SEE[0] && u < SEE[2] ? 1 : 0.6;
}
