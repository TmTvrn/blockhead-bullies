// "Big one!" He breathes in, blows, and conducts the bubble onto you.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { until } from '../../kit/cues.js';
import { CHEEK, HOOD } from './model.js';
import { splash } from './drops.js';
import { BIG, END, TOP } from './numbers.js';
import { both, cheeks, grip, hand, put, ringless, step } from './pose.js';
import { BLOWS, DIVE, HIT, LEAVE, PUFF, TOTAL } from './times.js';
const { PI, abs, cos, exp, max, min, sin } = Math;

// How hard each blow presses the cheeks, and how long.
const PRESS = [
    [0.1, 0.15, 0.32],
    [0.16, 0.36, 0.6],
  ],
  DEEP = [0.6, 1],
  SIP = [0.9, 1.1, 1.15, 1.3], // a fresh breath between them
  FREE = [1.72, 2.06], // the bubble gets away
  LAG = [0, 0.05]; // his right hand is always a little ahead of the left
const pressed = (u, i) => {
    const a = BLOWS[i],
      [on, off, over] = PRESS[i];
    return beat(u, a, a + on, a + off, a + over) * DEEP[i];
  },
  swell = (u, i) => tween(u, BLOWS[i] + 0.03, BLOWS[i] + (i ? 0.36 : 0.2)),
  hands = (u) => max(pressed(u, 0), pressed(u, 1));
// From the first blow on the bubble grows on his ring.
function inflate(P, u, sip, free) {
  const grow = (i) => {
      const s = u - BLOWS[i];
      return swell(u, i) * (1 + 0.1 * sin(s * 15) * exp(-s * 5) * (i ? 1.5 : 0.5));
    },
    r = 0.62 + 0.55 * grow(0) + (BIG - 1.17) * grow(1) - 0.05 * sip,
    first = tween(u, BLOWS[0], BLOWS[0] + 0.14);
  P.ball = {
    up: 1,
    r: r * mix(0.7, 1, first),
    d: r * mix(0.25, 0.97, first) + 0.04 + 0.85 * free ** 1.4,
    re: 0.7,
    pinch: tween(u, FREE[0], TOTAL.wind) ** 0.8 * 0.99,
  };
}
// Arms: they shovel the air in, and then work the bellows.
function atTheBellows(P, u, free) {
  const sweep = beat(u, 0.02, 0.22, 0.36, 0.58);
  both(P, sweep, [2.7, 1.9 + 0.5 * tween(u, 0.14, 0.4), 0.9], [0.5, 0.8, 0.3], [-0.5, 0.2, 0.8], 0.0, 0.35);
  for (let i = 0; i < 2; i++) {
    const l = LAG[i],
      on = tween(u - l, 0.4, 0.58) * (1 - tween(u, FREE[0] + 0.04, FREE[1] - 0.04)),
      off = beat(u - l, 0.9, 1.06, 1.12, 1.26);
    hand(
      P,
      i,
      on,
      [grip(P, i) + 0.42 * off, CHEEK[1] + HOOD + P.s1 - 0.05 + 0.3 * off, 0.1 + 0.35 * off],
      [0.25 * off, 0.85, 0.5],
      [-1, 0, 0],
      0.15,
      0.25 + 0.15 * off,
    );
  }
  both(P, free, [1.9, 2.2, 1.2], [0.25, 0.85, 0.35], [-0.3, 0.6, 0.6], 0.05, 0.3);
}
// Breathe in, hold, two blows with both hands on the cheeks, and off it goes.
export function blow(him, u) {
  const { P } = him,
    { F, t } = P,
    right = hands(u - LAG[0]),
    left = hands(u - LAG[1]),
    push = hands(u - 0.02),
    deep = pressed(u - 0.02, 1),
    sip = beat(u, ...SIP),
    refill = tween(u, SIP[0] + 0.08, SIP[2] + 0.04),
    inn = tween(u, 0.03, 0.48) ** 1.2,
    tense = clamp01((u - 0.44) / 0.2),
    small = swell(u, 0),
    big = swell(u, 1),
    air = inn * (1 - 0.42 * small + 0.42 * refill - 0.87 * big),
    free = tween(u, ...FREE),
    hold = tween(u, 0.42, 0.5) * (1 - tween(u, 0.56, 0.64));
  P.s1 = 0.66 * air + 0.05 * push + 0.06 * sip;
  P.s2 = 0.36 * air;
  P.y =
    0.22 * air -
    0.05 -
    0.62 * push -
    0.42 * deep -
    0.16 * tween(u, 0.48, 0.6) * (1 - tween(u, 0.62, 0.67)) +
    0.1 * sip +
    0.16 * free;
  P.rx = -0.26 * inn * (1 - tween(u, 0.48, 0.62)) + 0.09 * push + 0.13 * deep - 0.2 * sip - 0.13 * free;
  P.rz = 0.05 * (right - left);
  P.x = 0;
  P.ry = 0;
  cheeks(P, 1.15 * air * tween(u, 0.3, 0.48) * (0.85 + 0.15 * push) + 0.06 * tense * sin(t * 47) * hold);
  P.q0 = 0.95 * right;
  P.q1 = 0.95 * left;
  P.shake = 0.9 * tense * hold + 0.3 * push + 0.8 * deep * tween(u, BLOWS[1] + 0.12, BLOWS[1] + 0.2);
  P.spin = -2.5 * tween(u, 0, 0.5) - 0.5 * small - big;
  P.goo = mix(0.16, -0.5, beat(u, 0.05, 0.24, 0.4, 0.58)) + 0.3 * hold;
  P.dome = (1 + 0.12 * beat(u, 0, 0.07, 0.08, 0.16)) * (1 - tween(u, 0.08, 0.4));
  // Up on his toes while the air goes in, and once more as it leaves.
  const toes = max(beat(u, 0.12, 0.38, 0.45, 0.58), free, 0.45 * sip);
  for (let i = 0; i < 2; i++) put(P, i, 0.12, 0, 0, 0.36 * toes);
  atTheBellows(P, u, free);
  F.mood =
    u < 0.06
      ? 'angry'
      : u < 0.4
        ? 'shock'
        : u < BLOWS[0]
          ? 'grit'
          : until(u, 'chatter', SIP[0], 'shock', SIP[2], 'grit', BLOWS[1], 'bellow', FREE[0], 'manic');
  F.up = u < 0.45 ? 0.8 : u > 1.7 ? 1 : sip > 0.3 ? 0.8 : 0.1;
  F.brow = hold ? 0.6 * sin(t * 31) : 0;
  F.glow = 0.12 * tense;
  if (u > BLOWS[0]) inflate(P, u, sip, free);
}

// The bubble is off. He leads it like an orchestra, with one wide sweep and one puff from below.
const HOVER = 6.3,
  HANG = TOP + 0.2 + BIG + 0.95,
  RISE = 1.0;

// Up, out to his right side while it is still high above him, over your head, and then it drops faster and faster, goes flat on the floor and is
// thrown back up to him. `s` counts from the start of the strike and goes on in the recovery. It never passes before his face.
export function flight(s) {
  const back = ease((s - LEAVE) / 1.25) ** 0.85,
    k = clamp01((s - DIVE) / (HIT - DIVE)),
    x = 0.3 * beat(s, 0, 0.2, 0.22, 0.45) + END[0] * tween(s, 0.2, 0.98),
    z = END[2] * (0.86 * tween(s, 0.3, 1.08) + 0.14 * k);
  let a = 0.24 * k * k,
    y = mix(
      TOP +
        0.36 +
        0.85 +
        BIG +
        0.45 * tween(s, 0, 0.4) +
        (HOVER - TOP - BIG - 1.66) * tween(s, 0.45, 1.02) +
        0.42 * beat(s, PUFF, PUFF + 0.2, PUFF + 0.25, PUFF + 0.7),
      BIG * 1.15,
      k * k,
    );
  if (s > HIT) {
    a =
      mix(0.24, -0.62, 1 - (1 - clamp01((s - HIT) / 0.075)) ** 2) - 0.04 * sin(clamp01((s - HIT - 0.075) / 0.125) * PI);
    y = BIG * (1 + 0.6 * a);
  }
  if (s > LEAVE) {
    const u = s - LEAVE,
      up = 1 - (1 - clamp01(u / RISE)) ** 2;
    a = mix(-0.62, 0.3, ease(u / 0.09)) * (1 - tween(u, 0.12, 0.5));
    y = mix(BIG * 0.63, HANG, up);
  }
  return { x: x * (1 - back), y, z: z * (1 - back), a };
}

export const slap = (P, s) => splash(P, s - HIT - 0.02, END[0], 0.2, END[2], 2.0, 20, 1.5, 0.42);

const LEFT_BOOT = [
  [0.12, 0.34, 0.05, 0.85],
  [HIT + 0.01, HIT + 0.13, 0.42, 0.4],
  [HIT + 0.24, HIT + 0.38, 0.05, 0.85],
];
// Baton hands: high, wide, one after the other; then the big "there!".
function baton(P, u, away, thud, after) {
  for (let i = 0; i < 2; i++) {
    const a = u * 7.2 + i * 1.3;
    hand(
      P,
      i,
      1,
      [2.3 + 0.55 * cos(a), 2.15 + 0.6 * sin(a), 1.1 + 0.2 * sin(a)],
      [0.15, 0.75, 0.55],
      [-0.2, 0.75, 0.4],
      i ? 0.1 : 0.5 + 0.4 * sin(a),
      0.2,
    );
  }
  hand(
    P,
    1,
    away,
    [1.85 + 0.3 * thud, 1.15 + 0.24 * after + 0.7 * thud, 2.35 - 0.5 * thud],
    [-0.25, 0.1 + 0.5 * thud, 1],
    [-0.2, -0.95, 0.1],
    0.0,
    0.1 + 0.3 * thud,
  );
  hand(
    P,
    0,
    away,
    [1.45 + 0.9 * thud, -0.1 + 0.3 * after + 0.8 * thud, 1.45],
    [-0.3, 0.55, 0.6],
    [-1, 0, -0.2],
    1.4 - 1.2 * thud,
    0.3 * thud,
  );
}
export function conduct(him, u) {
  const { P } = him,
    { F } = P,
    { x, y, z, a: flat } = flight(u),
    thud = beat(u, HIT, HIT + 0.05, HIT + 0.08, HIT + 0.28),
    tail = 0.85 * exp(-u * 9) * cos(u * 26),
    puff = beat(u, PUFF - 0.24, PUFF - 0.06, PUFF + 0.06, PUFF + 0.3),
    kick = beat(u, PUFF, PUFF + 0.07, PUFF + 0.1, PUFF + 0.3),
    sway = sin(u * 7.2),
    away = tween(u, 0.84, 1.04),
    // He laughs from the belly while it falls, holds his breath just before it lands, is thrown up and back by it, and only then laughs on.
    glee = away * (1 - tween(u, HIT - 0.13, HIT - 0.07)) + tween(u, HIT + 0.24, HIT + 0.32),
    ho = (l) => abs(sin((u - l - 0.9) * 13)) * glee,
    ha = ho(0),
    after = ho(0.05),
    // It starts from where it hung on the ring, behind him, for he leaned back (and lower, if the ring is gone).
    hung = 1 - tween(u, 0, 0.5);
  slap(P, u);
  P.ball = {
    x,
    y: y - (0.23 + (ringless(him) ? 0.95 : 0)) * hung,
    z: z - 0.88 * hung,
    a: flat,
    r: BIG,
    d: BIG * (1 + max(0, tail) * 0.4),
    re: 0,
  };
  P.dome = 0;
  step(P, 1, u, 0, 0, LEFT_BOOT);
  put(P, 0, 0.1, -0.1, 0.26 * thud, 0.3 * thud, 0.3);
  P.goo = 0.35 * exp(-u * 5) * cos(u * 24) + 0.4 * puff + 0.3 * thud;
  P.z = 0.34 * tween(u, 0.12, 0.36) - 0.22 * kick - 0.42 * thud;
  P.y = -0.16 + 0.12 * sway * (1 - away) - 0.26 * kick - 0.3 * away + 0.44 * ha + 0.62 * thud;
  P.shake = 0.8 * thud;
  P.rx =
    -0.16 +
    0.36 * tween(u, 0.15, 0.36) * (0.35 + 0.65 * puff) * (1 - away) +
    0.14 * away -
    0.1 * kick -
    0.28 * ha -
    0.36 * thud;
  P.rz = 0.21 * sway * (1 - away) - 0.2 * thud;
  P.ry = -0.2 * sway * (1 - away) - 0.22 * tween(u, 0.3, 0.75) * (1 - 0.4 * away);
  P.x = 0.24 * sway * (1 - away) + 0.26 * thud;
  P.s1 = 0.22 * exp(-u * 3) + 0.26 * puff * (1 - kick) + 0.05 + 0.42 * ha + 0.2 * thud;
  P.s2 = 0.12 * puff + 0.14 * after;
  cheeks(P, (0.1 + 0.9 * puff) * (1 - beat(u, PUFF - 0.02, PUFF + 0.11, PUFF + 0.13, PUFF + 0.34)));
  P.spin = -4 + 0.4 * sway;
  baton(P, u, away, thud, after);
  F.mood = thud > 0.25 ? 'shock' : u < 0.2 ? 'manic' : kick > 0.3 ? 'bellow' : away > 0.3 ? 'haha' : 'smug';
  F.look = max(-1, min(1, x * 1.5));
  F.up = 1 - 1.4 * away;
}
