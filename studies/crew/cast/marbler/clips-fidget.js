// Alone with his favourite: he breathes on it, rubs it bright, looks at it; then he spins it on one finger until his own head goes round.
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { tipAt } from './arm.js';
import { a1, a2, head, onBody, queue } from './balls.js';
import { DIM } from './numbers.js';
import { cue, hand, roll, toCrank, toHead } from './pose.js';
const { cos, floor, max, sin } = Math;

const TAKE = 0.4,
  SPUN = 3.75, // it spins
  SLIP = 6.72, // it slips off his finger
  GOT = 7.02, // he has it again
  BACK = 7.62; // it lies on his head
// The gold one: into his hand, onto the tip of his finger, off it, into his hand again and back.
function onHisFinger(him, u, o, cx, cz) {
  const { grasp } = him;
  head(him, a2);
  if (u < TAKE) return o.copy(a2);
  if (u > BACK) return o.lerpVectors(grasp, a2, ease((u - BACK) / 0.1));
  o.lerpVectors(a2, grasp, ease((u - TAKE) / 0.1));
  const tip = ease((u - 3.55) / 0.25);
  if (tip > 0) {
    tipAt(him, a1);
    const l = clamp01((u - 3.55) / 0.25);
    a1.y += 1.1 * hop(l);
    if (u < SLIP) o.lerp(a1, tip);
    else {
      const k = clamp01((u - SLIP) / (GOT - SLIP));
      a1.set(cx + 0.35, 4.85, cz + 0.2);
      onBody(him, a1, a1);
      o.lerpVectors(a1, grasp, k * k);
      o.x += 0.3 * hop(k);
      const l = 1 - ease((u - SLIP) / 0.14);
      if (l > 0) {
        tipAt(him, a1);
        o.lerp(a1, l);
      }
    }
  }
  return o;
}
export function fidget(him, u, T0) {
  const { P } = him,
    { F } = P;
  P.gold = 1;
  const again = max(0, u - BACK - 0.12);
  P.turns = T0 + 0.5 * again * again * 1.2;
  const rest = queue(him, T0, u);
  toHead(P, ease(u / 0.26) * (1 - ease((u - 0.62) / 0.2)), mix(0.3, 0.85, ease((u - 0.3) / 0.1)));
  cue(P, 'take', u > TAKE);
  polishes(P, u);
  // On the tip of one finger.
  const dz = ease((u - 4.6) / 1.2) * (1 - ease((u - SLIP - 0.1) / 0.5)), // how dizzy he gets
    w = 4 * (u - SPUN) + 1.1 * max(0, u - SPUN) ** 2, // how far it has turned
    seek = (x) => beat(x, 3.85, 4.1, 4.9, 5.6) * 1.7 * (sin(x * 8.3) + 0.6 * sin(x * 13.7 + 1)),
    wob = dz * 0.16,
    cx = -2.0 + wob * sin(w * 0.9) + 0.13 * seek(u),
    cz = 2.2 + wob * cos(w * 0.9) + 0.09 * seek(u + 0.4);
  P.rz -= 0.045 * seek(u - 0.12);
  P.x += 0.07 * seek(u - 0.12);
  P.rx += 0.03 * seek(u + 0.28);
  P.aim += 0.05 * seek(u - 0.2);
  const on = ease((u - 3.55) / 0.25) * (1 - ease((u - SLIP - 0.05) / 0.12));
  hand(P, 'b', on, [cx + 0.1, 4.55 - 0.86 - 0.9 + 0.3, cz], [0.0, 1, 0], [-0.35, 0, -1], 1.45, { point: 1, thumb: 1 });
  P.ry -= 0.2 * on;
  const ang = w * 0.55;
  P.rx += 0.17 * dz * cos(ang);
  P.rz += 0.17 * dz * sin(ang);
  P.x += 0.14 * dz * sin(ang);
  P.aim += 0.12 * dz * sin(ang + 1);
  const fall = beat(u, SLIP + 0.05, SLIP + 0.2, GOT + 0.12, GOT + 0.42);
  hand(
    P,
    'b',
    ease((u - SLIP - 0.08) / 0.16) * (1 - ease((u - GOT - 0.3) / 0.2)),
    [-1.85, 1.5, 2.4],
    [0.15, 0.1, 1],
    [-0.1, -1, 0.1],
    0.3 + 0.55 * ease((u - GOT) / 0.05),
    { hold: 1 },
  );
  P.rx += 0.38 * fall;
  P.y -= 0.4 * fall;
  P.rz += 0.16 * fall;
  roll(P, -0.2 * fall);
  cue(P, 'caught', u > GOT);
  const lay = ease((u - GOT - 0.32) / 0.22);
  hand(
    P,
    'b',
    lay * (1 - ease((u - BACK - 0.02) / 0.1)),
    [DIM.x, DIM.y, DIM.z],
    [0.75, 0.1, -0.05],
    [-0.1, 1, 0.1],
    0.8,
    { hold: 1 },
  );
  cue(P, 'clonk', u > BACK);
  toCrank(P, ease((u - BACK) / 0.2));
  F.mood =
    u < 0.7
      ? 'idle'
      : u < 1.0
        ? 'chuckle'
        : u < 1.42
          ? 'shock'
          : u < 2.62
            ? 'grit'
            : u < 3.6
              ? 'manic'
              : u < 4.7
                ? 'chuckle'
                : u < 5.7
                  ? 'idle'
                  : u < SLIP
                    ? 'dazed'
                    : u < GOT + 0.14
                      ? 'shock'
                      : u < BACK
                        ? 'blink'
                        : 'smug';
  F.look = u < 0.7 ? -0.9 : u < 3.55 ? -0.65 : u < SLIP ? -0.6 + 0.6 * dz * sin(ang * 1.4) : -0.7;
  F.up =
    u < 0.7
      ? 0.8
      : u < 1.5
        ? -0.5
        : u < 2.6
          ? -1
          : u < 3.55
            ? 0.8
            : u < SLIP
              ? 0.1 + 0.7 * dz * cos(ang * 1.4)
              : u < GOT + 0.2
                ? -1
                : 0.6;
  F.brow = 0.4;
  P.spin = u > 3.7 && u < SLIP ? w * 2.2 : 0;
  P.balls = (i, o) => (i ? rest(i, o) : onHisFinger(him, u, o, cx, cz));
}
// He breathes on it, rubs it bright, looks at it.
function polishes(P, u) {
  const breath = beat(u, 0.95, 1.12, 1.35, 1.5),
    rub = span(u, 1.62, 2.62, 0.16),
    show = beat(u, 2.66, 2.92, 3.4, 3.7),
    q = u * 17;
  hand(
    P,
    'b',
    ease((u - 0.64) / 0.24) * (1 - ease((u - 1.5) / 0.14)),
    [-0.62, 3.35, 3.05],
    [0.35, 0.3, 0.88],
    [-0.3, -0.9, 0.3],
    0.75,
    { hold: 1, thumb: 0.7 },
  );
  P.rx +=
    0.1 * ease((u - 0.7) / 0.2) * (1 - ease((u - 1.45) / 0.15)) - 0.09 * beat(u, 0.85, 0.97, 1.0, 1.12) + 0.1 * breath;
  cue(P, 'haa', u > 1.12 && u < 1.3);
  hand(P, 'b', rub, [-1.6 + 0.3 * cos(q), 2.58 + 0.17 * sin(q), 1.86], [0.92, 0.2, -0.2], [-0.15, 0.2, 1], 0.75, {
    hold: 1,
  });
  P.rz += 0.045 * cos(q) * rub;
  P.y += 0.03 * sin(q) * rub;
  cue(P, 'shine' + floor(u * 5), rub > 0.6);
  hand(P, 'b', show, [-1.75, 5.55, 2.35], [0.2, 0.75, 0.6], [-0.3, -0.5, 0.75], 0.65, { hold: 1, thumb: 0.8 });
  P.rx -= 0.2 * show;
  P.ry -= 0.24 * show;
  P.rz += 0.08 * show;
  P.y += 0.12 * show;
  cue(P, 'glint', u > 3.0);
  cue(P, 'glint2', u > 3.28);
}
