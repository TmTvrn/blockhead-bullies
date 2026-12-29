// He helps a little one with its rope. How the rope lies is in rope.js.
import { PI, beat, max, min, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { ROPE, STEP } from './model.js';
import { KA, Q, TAU, V } from './numbers.js';
import { air, cue, kick, lean, tuck } from './pose.js';
import { TOTAL, TUG, UPSY } from './times.js';
const { exp } = Math;

// Only for the length of one call.
const qa = Q(),
  X = V();

// He turns slowly on his point and lays the little one's tangled rope round his bladeless skirt, turn beside turn. Once it catches, and it is the little one that comes along.
// When it is all on he hands it over, a perfect ring. The little one pulls it home. It is a heap again. Well then.
const smooth = (u, a, b, e) => {
  const l = b - a,
    x = max(0, min(l, u - a)),
    top = 1 / (l - e);
  return (x < e ? (x * x) / (2 * e) : x > l - e ? l - e - (l - x) ** 2 / (2 * e) : x - e / 2) * top;
};
export function helps({ P }, u) {
  const { F, calm } = P,
    lift = beat(u, 2.72, 2.92, 3.55, 3.98),
    stop = beat(u, 2.8, 2.95, 4.1, 4.5),
    bend = beat(u, 3.12, 3.42, 3.85, 4.25),
    free = beat(u, 3.5, 3.58, 3.6, 3.7) - beat(u, 3.62, 3.7, 3.74, 3.86),
    give = beat(u, 7.55, 7.78, 8.06, 8.3),
    jig = give * sin((u - 7.72) * 24) * (u > 7.72 ? 1 : 0) * calm,
    duck = beat(u, UPSY - 0.17, UPSY - 0.03, UPSY, UPSY + 0.05),
    jump = clamp01((u - UPSY) / 0.62),
    down = u - UPSY - 0.62,
    squash = beat(down, -0.005, 0.06, 0.09, 0.26),
    ring = down > 0 ? exp(-down * 6) * sin(down * 17) : 0,
    see = beat(u, 9.42, 9.6, 9.95, 10.25),
    work = 1 - stop - ease((u - 7.1) / 0.3) + ease((u - 10.1) / 0.4);
  P.rope = 1;
  P.off = 0;
  P.ext = 1 - 0.24 * duck - 0.27 * squash;
  P.tip = 1;
  tuck(P, 1);
  P.hu = u;
  P.w = 0;
  P.key = 0;
  P.laid = ROPE * (0.5 * smooth(u, 0.15, 2.78, 0.35) + 0.5 * smooth(u, 4.25, 7.25, 0.5));
  P.spin = P.laid * STEP - 0.12 * bend - 0.1 * free + (3 * TAU - ROPE * STEP) * ease((u - UPSY + 0.05) / 0.95);
  P.keyTurn = -P.spin;
  lean(P, 0.055 * work, KA + 0.9 * sin((u / TOTAL.helps) * TAU * 3));
  lean(P, -0.12 * beat(u, 2.75, 2.85, 2.95, 3.15) + 0.3 * bend + 0.05 * free + 0.27 * see + 0.33 * give, KA);
  lean(P, 0.1 * jig, KA + PI / 2);
  lean(P, 0.13 * ring + 0.03 * jig, KA + 0.4);
  P.y = 1.5 * hop(jump);
  P.tx = 0.05 * jig;
  P.drop = 0.1 * beat(down, 0.02, 0.1, 0.12, 0.3);
  P.key = 1.1 * ring + 0.5 * jig;
  P.dy = 0;
  P.hy = mix(KA * 0.55, 0.2, 0.8 * beat(u, 7.2, 7.4, 7.5, 7.7)) + 0.08 * sin((u / TOTAL.helps) * TAU * 4) * work;
  P.hy += 0.3 * jig;
  P.nod = 0.035 * (bend + see + beat(down, 0.02, 0.1, 0.12, 0.3));
  P.shake = 0.5 * lift * (1 - bend) * calm;
  // Knees knock while he looks, boots fly up in the hop.
  if (bend > 0.02)
    for (const i of [0, 1])
      air(
        P,
        i,
        1,
        sides[i] * 0.98,
        1.79 - 0.3 * bend,
        -0.08 - 0.25 * bend,
        qa.setFromAxisAngle(X.set(1, 0, 0), 0.5 * bend),
      );
  if (jump > 0 && jump < 1)
    for (const i of [0, 1]) kick(P, i, sin(PI * jump) ** 0.7, 1.4, 1.0 * sin(PI * jump ** 1.25), 1.45, 0.7);
  if (down > 0 && down < 0.5)
    for (const i of [0, 1])
      air(
        P,
        i,
        1,
        sides[i] * (0.98 + 0.12 * beat(down, 0, 0.05, 0.08, 0.3)),
        1.79 - 0.32 * beat(down, 0, 0.09, 0.12, 0.34),
        -0.08,
        qa.setFromAxisAngle(X.set(1, 0, 0), 0.3 * beat(down, 0, 0.1, 0.14, 0.4)),
      );
  cue(P, 'snag', u > 2.75);
  cue(P, 'knot', u > 3.6);
  cue(P, 'ring', u > 8.12);
  cue(P, 'clack', down > 0);
  cue(P, 'heap', u > TUG + 0.5);
  for (const [i, a] of [
    [0, 7.35],
    [1, 7.55],
    [2, 7.75],
  ])
    cue(P, 'patter' + i, u > a + 0.17);
  F.look = -0.5;
  F.up = -0.5;
  F.brow = 0.6;
  F.mood =
    u < 2.8
      ? 'chuckle'
      : u < 3.2
        ? 'shock'
        : u < 3.98
          ? 'dazed'
          : u < 7.2
            ? u < 4.4
              ? 'blink'
              : 'chuckle'
            : u < 7.72
              ? 'smug'
              : u < 8.12
                ? 'grit'
                : u < UPSY - 0.05
                  ? 'smug'
                  : u < 9.4
                    ? 'haha'
                    : u < 9.8
                      ? 'shock'
                      : u < 10.02
                        ? 'blink'
                        : 'chuckle';
  if (u > 7.2 && u < 7.7) F.up = 0.3;
}
