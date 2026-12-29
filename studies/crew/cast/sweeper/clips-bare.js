// His logs come off, and what he does without them.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { Q, TAU, V, bounce, part, toss, moves } from './clockwork.js';
import { ELBOW, STUD } from './model.js';
import { A2, LOW } from './numbers.js';
import { nut, nutIn } from './nut.js';
import { arms, face, go, lidPop } from './pose.js';
import { HITLOG, OFF2 } from './times.js';
const { PI, abs, cos, floor, max, min, sin } = Math;

const pinL = V(3.4, 0, 6.0);
const pinR = V(-6.6, 0, -1.3);
const lieL = Q(PI / 2, 0, 0.5);
const lieR = Q(PI / 2, 0, -0.8);
// ---- a loose log rolls on a curve round a point far out on its own line, so its stump goes farther than its tip. d: seconds since it came off
// The left one ends in front of him, lying across; the right one swings right round, is thrown out and ends with its cap to the front. far, turn, thrown out by x, z. a0: the way it points when it comes off
const PATH = { L: [8, -0.3, 0, 0], R: [-2.2, -1.3, -2.2, 0.2] };
// hit: seconds since the other log knocked it. Then it rolls on round him, out of the way.
const ROLL = 0.44;
const UPW = V(0, 1, 0);
function loose({ F, P }, side, d, a0, y0, y1 = 6, hit = -1) {
  const [far, turn, dx, dz] = PATH[side],
    e = 1 - (1 - clamp01((d - 0.06) / 1.5)) ** 2.2,
    a = a0 + turn * e,
    sg = side === 'L' ? 1 : -1,
    c = cos(a0),
    n = sin(a0);
  F[side] = {
    at: V(
      (ELBOW + far) * c - far * cos(a) + dx * e,
      bounce(d, y0, y1, STUD, 0.3),
      (ELBOW + far) * n - far * sin(a) + dz * e,
    ),
    q: Q(0, side === 'L' ? -a : PI - a, 0),
    spin: (sg * -turn * e * (far - 2.2)) / STUD,
    d,
  };
  P['off' + side] = 1;
  if (hit > 0) {
    const w = ROLL * (1 - (1 - clamp01(hit / 0.85)) ** 3.2),
      o = F[side];
    o.at.applyAxisAngle(UPW, -w);
    o.q.premultiply(Q(0, -w, 0));
    o.at.y += 0.3 * beat(hit, 0, 0.07, 0.08, 0.2);
    o.spin -= (6.4 * w) / STUD;
  }
}

const pinOff = ({ hull, F }, side, d, a) => {
  const from = V(ELBOW * cos(a), 1.6, ELBOW * sin(a)),
    o = toss(d, from, side === 'L' ? pinL : pinR, 9, 1.0, hull('latch' + side), side === 'L' ? lieL : lieR, 17);
  o.d = d;
  F['pin' + side] = o;
};
const SWINGS_ROUND = moves([
  [1.2, { Y: 0 }],
  [1.62, { Y: 0.75 }],
  [1.72, { Y: 0.8 }],
  [HITLOG, { Y: -1.99 }, 'in'],
  [2.38, { Y: -2.07 }, 'out'],
  [2.48, { Y: -2.04 }],
  [3.12, { Y: -A2 }, 'in'],
  [3.2, { Y: -A2 + 0.05 }, 'out'],
]);
const RING_UP = moves([
  [1.2, { s: LOW }],
  [1.5, { s: 1.85 }],
  [3.25, { s: 1.85 }],
  [4.2, { s: 1.85 }],
  [4.35, { s: LOW }, 'in'],
]);
const DISARMED_FACE = [
  [0, 'stun', -0.6, 0],
  [0.18, 'shock', -1, -0.2],
  [0.95, 'shock', -0.3, 0],
  [1.2, 'angry', 0.6, 0],
  [1.75, 'rage', 0.3, 0],
  [2.0, 'shock', 0.6, 0],
  [2.34, 'stun', -0.6, 0],
  [2.52, 'shock', -0.8, -0.2],
  [3.27, 'stun', 0.6, 0],
  [3.45, 'shock', 1, -0.2],
  [4.15, 'grit', 0, 0],
  [4.45, 'rage', 0, 0],
  [5.88, 'smug', 0, 0.2],
  [6.35, 'stun', 0.4, -1, 0.5],
  [6.6, 'shock', 0.4, -1, 0.7],
  [6.78, 'shock', 1, -0.2],
  [7.1, 'shock', -1, -0.2],
  [7.44, 'shock', 0, 0, 0.8],
];

export function disarmed(him, s) {
  const { P, F } = him;
  P.fx = P.fz = 0;
  P.ry = 0;
  P.Y = 0;
  P.AL = 0;
  P.AR = 0;
  P.s = LOW;
  P.key = 0;
  nutIn(him, s);
  lidPop(P, s);
  loose(him, 'R', s, PI, LOW, 6, s - HITLOG);
  pinOff(him, 'R', s, PI);
  P.lv = 0.3;
  P.rz = -0.13 * beat(s, 0, 0.08, 0.14, 0.5);
  P.s = LOW + 0.0;
  P.ry = -0.4 * beat(s, 0.28, 0.5, 1.0, 1.25);
  P.rx = 0.03;
  // On with one. The log is heavy and there is nothing on the other side: it drags him about like a badly loaded wheel.
  go(P, s, SWINGS_ROUND);
  go(P, s, RING_UP);
  const pull = beat(s, 1.6, 1.95, 3.1, 3.4),
    a = -P.Y;
  P.rx = 0.03 + 0.17 * pull * sin(a);
  P.rz -= 0.17 * pull * cos(a);
  P.x = 0.3 * pull * cos(a);
  P.z = 0.3 * pull * sin(a);
  P.lv = mix(0.3, 0.05, pull);
  P.RL = -1.2 * TAU * ease((s - 1.6) / 1.6);
  const tilt = pull * 0.9;
  P.y0 = 0.22 * tilt * max(0, cos(a));
  P.y1 = 0.22 * tilt * max(0, -cos(a));
  P.shake = 0.5 * beat(s, 1.3, 1.6, 1.7, 1.8);
  if (s >= OFF2) {
    const d = s - OFF2;
    loose(him, 'L', d, A2, 1.85, 5);
    pinOff(him, 'L', d, A2);
    P.rz += 0.16 * beat(d, 0, 0.1, 0.15, 0.6);
    P.rx -= 0.1 * beat(d, 0, 0.1, 0.15, 0.6);
  }
  // And now with the two empty forks, three times round, as hard as he can.
  const e = part(s, 4.45, 5.85);
  P.Y +=
    -3 * TAU * (e < 0.8 ? (e / 0.8) ** 1.6 * 0.86 : 0.86 + 0.14 * (1 - (1 - (e - 0.8) / 0.2) ** 2)) +
    (e >= 1 ? 3 * TAU : 0);
  P.Y += A2 * ease(e) * 1;
  const v = beat(e, 0, 0.4, 0.8, 1);
  P.rx += 0.05 * v * sin(s * 20);
  P.rz += 0.05 * v * cos(s * 20);
  P.shake += 0.6 * v;
  P.rx += -0.08 * beat(s, 5.8, 5.95, 6.15, 6.3) + 0.15 * beat(s, 6.3, 6.5, 6.75, 6.95);
  P.ry = P.ry + 0.2 * beat(s, 6.3, 6.5, 6.75, 6.9);
  P.y += 0.05 * beat(s, 5.86, 5.95, 6.0, 6.15);
  face(F, DISARMED_FACE, s);
  {
    const see = (d) =>
      0.55 * ease((s - 6.84 - d) / 0.1) - 1.08 * ease((s - 7.16 - d) / 0.12) + 0.53 * ease((s - 7.46 - d) / 0.3);
    P.ry += see(0);
    P.Y += 0.55 * see(0.08) * (s > 6.5 ? 1 : 0);
    const small = ease((s - 7.42) / 0.4);
    P.y += 0.07 * beat(s, 6.84, 6.9, 6.94, 7.06) + 0.07 * beat(s, 7.16, 7.23, 7.27, 7.4) - 0.13 * small;
    P.rx += 0.05 * small;
  }
  F.brow = s > 6.4 ? 1 : 0;
  F.glow = 0.3 * v;
}

export const without = (him) => {
  const { P, F } = him;
  P.fx = P.fz = 0;
  P.Y = P.ry = 0;
  P.key = 0;
  arms(P, 0);
  nut(F);
  loose(him, 'L', 9, A2, 1);
  loose(him, 'R', 9, PI, 1, 6, 9);
  pinOff(him, 'L', 9, A2);
  pinOff(him, 'R', 9, PI);
};
const HIDE = 3.68,
  PEEK = 2.86, // how high the ring is
  SURRENDER_MOVES = moves([
    [0.12, { s: LOW - 0.08 }],
    [0.42, { s: HIDE }],
    [1.36, { s: HIDE }],
    [1.68, { s: PEEK }],
    [2.34, { s: PEEK }],
    [2.44, { s: HIDE + 0.2 }, 'out'],
    [2.58, { s: HIDE }],
  ]);
// ---- He pulls the ring up until it hides his eyes, like a child in a barrel. Only the mouth is there, and it trembles. A hand's width down. Left, right. Nobody. Then click by click.
export function surrender(him, s) {
  const { P, F } = him;
  without(him);
  const n = part(s, 2.98, 4.15) * 6,
    i = floor(min(5.999, n)),
    down = s < 2.98 ? 0 : (i + ease((n - i) / 0.35)) / 6;
  P.s = LOW;
  go(P, s, SURRENDER_MOVES);
  if (down > 0) P.s = mix(HIDE, LOW, down);
  // He shivers in two bouts, holds his breath in between, and is a little smaller after each. d: the ring comes .04 s later.
  const fit = (x) =>
      beat(x, 0.46, 0.51, 0.76, 0.84) + beat(x, 1.0, 1.05, 1.28, 1.36) + 0.6 * beat(x, 2.56, 2.6, 2.68, 2.74),
    shiver = fit(s),
    late = fit(s - 0.04),
    sunk = ease((s - 0.46) / 0.35) + ease((s - 1.0) / 0.32),
    hid = ease((s - 0.3) / 0.2) * (1 - ease((s - 2.9) / 0.9)),
    breath = beat(s, 2.7, 2.88, 2.9, 3.06),
    left = part(s, 1.74, 1.82),
    right = part(s, 2.05, 2.13),
    back = ease((s - 2.36) / 0.1),
    HZ = 10 * TAU,
    wag = (a, b) => 0.2 * (-ease(a) + 2.1 * ease(b)) * (1 - back);
  P.y = -0.13 - 0.07 * sunk * (1 - down) + 0.05 * down + 0.17 * breath + 0.16 * beat(s, 2.34, 2.42, 2.44, 2.6);
  P.rx = 0.05 * hid + 0.07 * down - 0.09 * breath - 0.1 * beat(s, 2.34, 2.42, 2.46, 2.64);
  P.w0 = P.w1 = 0.1 - 0.16 * hid;
  P.lv = 0;
  P.rz = 0.03 * shiver * P.calm * sin(s * HZ);
  P.tz = 0.036 * late * P.calm * sin((s - 0.04) * HZ);
  P.s += 0.035 * late * P.calm * sin(s * HZ * 2);
  P.ry = wag(left, right) + 0.018 * shiver * P.calm * cos(s * HZ);
  P.Y = 0.5 * wag(part(s, 1.8, 1.92), part(s, 2.11, 2.23));
  P.key = 0.3 * shiver * P.calm * sin(s * HZ);
  P.lid = 0.05 * shiver * abs(sin(s * HZ));
  F.mood = 'shock';
  F.k = 0.75;
  F.brow = 1;
  F.up = -0.1;
  F.look = 0;
  if (s > 1.45 && s < 2.36) F.look = s < 1.69 ? 0 : s < 2.0 ? -1 : 1;
  if ((s > 0.4 && s < 1.42) || (s > 2.46 && s < 2.96)) {
    F.mood = 'stun';
    F.k = 0.8 + 0.5 * shiver * sin(s * HZ);
  }
  if (s > 2.96) {
    F.mood = 'shock';
    F.k = 0.65;
    F.up = s > 4.12 ? -0.8 : 0.1;
  }
  // Down. One long breath out.
  P.y += 0.05 * beat(s, 4.15, 4.28, 4.3, 4.55);
  P.key -= 0.4 * ease((s - 4.2) / 0.3);
}
