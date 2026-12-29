// When nobody fights: he walks, notices somebody, fidgets, laughs, sulks, sleeps.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { LS } from './model.js';
import { KNOCK, REST, SLIP, SLIPTH, TAU, side } from './numbers.js';
import { HANGS, NONE, bounce, feelIt, lame, play, put, ringsOf, root, shrug, tell, to } from './pose.js';
import { bar } from './song.js';
import { CUES, CYMBAL, GRIP, JOKE, SLIPS, SULK, TAPS, TUNING, TWIRL } from './times.js';
const { PI, abs, cos, exp, floor, max, min, sign, sin } = Math;

// Left, right: his march is the song at a stroll. The treads waddle under him, the arms swing far too wide.
export function march(him, m) {
  const { P } = him,
    { F, t } = P;
  const L = 1.7,
    n = floor(t / L),
    hits = [...bar((n - 1) * L, L, 0.8), ...bar(n * L, L, 0.8), ...bar((n + 1) * L, L, 0.8)],
    w = min(1, m * 1.4),
    q = (t / L) * TAU * 2,
    sway = sign(sin(q)) * abs(sin(q)) ** 0.6,
    late = sin(q - 0.7),
    step = abs(cos(q)) ** 6;
  // On the way he only hums it: the skin bulges with every beat, the arms swing low, one against the other, a little behind his feet.
  feelIt(him, hits, t, { hop: 0.1 });
  tell(him, 'march', t, NONE, CUES.none);
  for (const [x, , k] of hits) {
    const a = t - x;
    if (a > 0 && a < 0.6) P.dome += 0.5 * k * min(1, a * 30) * exp(-a * 9) * w;
  }
  for (const i of [0, 1]) {
    const a = side[i] * sin(q - 0.35);
    P['sw' + i] = (0.12 + (a > 0 ? 0.62 : 0.4) * a) * w;
  }
  // His weight goes over one tread, its springs sink, the other one lifts its nose: like a big drummer in a parade. He dips each time he comes down.
  P.rx = mix(0.09, P.rx - 0.07 + 0.1 * step, w);
  P.rz += 0.2 * sway * w;
  P.ry = 0.16 * sin(q + 0.6) * w;
  P.tl = 0.3 * max(0, sway) * w;
  P.tr = 0.3 * max(0, -sway) * w;
  P.y += (0.16 * abs(sway) - 0.26 * step) * w;
  P.vis += (0.12 + 0.5 * abs(cos(q - 0.55)) ** 8) * w;
  P.visz = -0.05 * late * w;
  F.mood = (t / L) % 2 < 1 ? 'smug' : 'idle';
  F.look = 0.7 * late;
}

export function notice(him, u) {
  const { P } = him,
    { F } = P,
    jump = beat(u, 0, 0.1, 0.2, 0.42);
  P.vis = -0.75 * jump + 0.35 * ease((u - 0.36) / 0.15);
  P.y += 0.32 * jump;
  P.rx -= 0.16 * jump;
  for (const i of [0, 1]) {
    to(P, i, [1.3, 1.3, -0.1, 0.9, 0.1], 0.45 * beat(u, 0, 0.14, 0.2, 0.42));
    P['sw' + i] -= 0.35 * ease((u - 0.38) / 0.17);
  }
  F.mood = u < 0.3 ? 'shock' : 'smug';
  F.brow = u > 0.3 ? -0.6 : 0.5;
}

// Tunes, listens, tunes back. Then the trick with the stick that has never worked.
const NOD = [1.75, 1.1, 0.2, 1.15, 0],
  REACH = [1.6, 1.3, 0.2, 1.1, 0],
  sinks = (u) => 1 - ease((u - 4.0) / 0.36); // the right one, from the nod into the trick
export function fidget(him, u) {
  if (lame(him) > 1) listenBare(him, u);
  else if (lame(him) >= 0) listen(him, u);
  else if (u < TWIRL) tune(him, u);
  else twirl(him, u - TWIRL, u);
}
function tune(him, u) {
  const { P } = him,
    { F } = P;
  // Two shoves with the beater turn the key of the rod: it follows the ball. Then nose to the skin: wrong. Again: right.
  const t1 = 2.2 * ease((u - 0.42) / 0.5),
    t2 = 1.0 * ease((u - 2.32) / 0.34),
    turn = t1 + t2,
    on1 = beat(u, 0.05, 0.36, 0.96, 1.15),
    on2 = beat(u, 2.0, 2.24, 2.7, 2.9),
    on = on1 + on2,
    a = u < 1.5 ? turn : turn - PI;
  P.tuner = turn;
  to(P, 1, [1.82 + 0.44 * cos(a) + 0.62 * sin(a), 0.17, 1.28 - 0.44 * sin(a) + 0.62 * cos(a), 0.42, 0.2], on);
  play(P, TUNING, u, { only: 0, high: 0.7, from: 1.1 });
  const ear = beat(u, 1.12, 1.36, 1.64, 1.7) + beat(u, 2.86, 3.08, 3.38, 3.46),
    ouch = beat(u, 1.65, 1.73, 1.92, 2.06),
    yes = ease((u - 3.44) / 0.12) * (1 - ease((u - 4.02) / 0.15)),
    nod = yes * abs(sin((u - 3.44) * 11)),
    push = on1 * sin(PI * clamp01((u - 0.42) / 0.5)) + on2 * sin(PI * clamp01((u - 2.32) / 0.34));
  P.rx += 0.26 * ear + 0.1 * on - 0.32 * ouch + 0.24 * nod;
  P.rz += -0.13 * on - 0.12 * push + 0.2 * ear - 0.12 * ouch;
  P.ry = 0.2 * on - 0.2 * push - 0.22 * ear + 0.15 * ouch;
  P.y -= 0.16 * on + 0.32 * ear - 0.25 * ouch + 0.16 * nod;
  P.vis = 0.2 * on1 + 0.55 * on2 + 0.35 * ear - 0.6 * ouch + 0.35 * nod;
  P.tr = 0.12 * push + 0.2 * ouch;
  P.tl = 0.2 * ouch;
  const up = ease((u - 3.44) / 0.12);
  to(P, 1, NOD, u > 3.08 ? 1 : min(1, ear + ouch));
  to(P, 0, REACH, min(1, ouch + 0.8 * up * sinks(u)));
  F.mood = ouch > 0.3 ? 'stun' : on > 0.5 ? 'grit' : ear > 0.3 ? 'sniff' : yes > 0.3 ? 'chuckle' : 'idle';
  F.look = on > 0.4 ? 0.9 : ear > 0.4 ? -0.5 : 0;
  F.up = on > 0.4 ? 0.8 : ear > 0.4 ? 0.9 : 0;
  tell(him, 'tune', u, TUNING, CUES.tune);
}
// The trick: v = seconds since it began, u = since he began to fidget.
const UP = [2.6, 2.7, 0.93, 1.2, 0.55],
  GROUND = [3.28, 0.55, 2.4, 0.06, 1.5], // where the stick lies in the end, and his hand reaches down for it
  CLEAR = [3.75, 5.3, 1.0, 0.5, 0.7]; // on the way back up
function twirl(him, v, u) {
  const { P } = him,
    { F } = P,
    on = ease(v / 0.3),
    see = SLIPS + 0.22,
    reach = ease((v - 2.35) / 0.55),
    got = v - GRIP;
  if (v < 0.3) put(P, 1, ...NOD);
  to(P, 0, REACH, 0.8 * sinks(u));
  P.sw0 += 0.3 * sin(v * 9) * exp(-v * 3);
  to(P, 1, UP, (v < 0.3 ? ease(v / 0.3) : 1) * (1 - ease((v - see - 0.12) / 0.4)));
  // The hand is still up there, open and empty, before he understands. Then his eyes go after the stick, up and down.
  F.mood = v < see ? (v < 0.35 ? 'idle' : 'smug') : v < 1.95 ? 'shock' : v < 3.3 ? 'chuckle' : 'smug';
  if (v < see) {
    F.look = 0.8 * on;
    F.up = 0.6 * on;
  } else if (v < 1.95) {
    F.look = 1;
    F.up = mix(0.9, -1, ease((v - see - 0.05) / 0.3));
    F.brow = 1;
  } else {
    const w = ease((v - 1.95) / 0.2) * (1 - ease((v - 3.4) / 0.2));
    F.look = -1 * w;
    F.up = 0.9 * w;
  }
  P.ry = 0.1 * on * (1 - ease((v - 1.9) / 0.3)) - 0.16 * beat(v, 1.95, 2.2, 3.1, 3.5);
  const bow = beat(v, 2.25, 2.7, 3.02, 3.3);
  P.rz -= 0.42 * bow;
  P.y -= 0.42 * bow;
  if (v > 1.95 && v < 3.3) P.rx = 0.02 + 0.03 * sin(v * 15);
  if (got < 0) root(P, 1, GROUND, reach);
  else if (got < 0.52) {
    // Up with it, and back to where it hangs.
    const w = ease(got / 0.24);
    root(
      P,
      1,
      GROUND.map((g, j) => mix(g, CLEAR[j], 0.12 * sin(PI * w))),
      1 - ease(got / 0.5),
    );
  }
  P.vis = v > SLIPS && v < 1.95 ? -0.5 : 0.1;
  if (v > 0.28 && v < SLIPS) {
    // The stick turns round his hand, faster; then it is no longer in his hand.
    const w = clamp01((v - 0.28) / (SLIPS - 0.28));
    P.free[1] = { twirl: 1.89 - TAU * 3.25 * w ** 1.7, k: min(1, w * 5) };
  } else if (v >= SLIPS && got < 0) P.free[1] = slipped(v - SLIPS);
  tell(him, 'twirl', v, NONE, CUES.twirl);
}
// It goes on turning as it did, about its own middle now, slower and slower: out and up over the shoulder, then down. s = seconds since; c = its middle, end = how it lies at last.
const LOW = 0.05,
  END = [-cos(GROUND[4]) * cos(LOW), sin(LOW), sin(GROUND[4]) * cos(LOW)];
function slipped(s) {
  const go = 1 - (1 - min(1, s / 1.25)) ** 1.6;
  return {
    slip: s,
    c: [
      mix(SLIP[0] + 0.83, GROUND[0] - END[0] * LS * 0.5, go) + 0.9 * sin(PI * go),
      bounce(s, SLIP[1] + 0.27, 4.2, 0.46, 0.3)[0],
      mix(SLIP[2] - 0.24, GROUND[2] - END[2] * LS * 0.5, go),
    ],
    th: SLIPTH - (5.75 * (1 - exp(-s / 0.25)) + 11 * s),
    flat: ease((s - 0.92) / 0.3),
    end: END,
  };
}

// Without arms he looks from one shoulder to the other.
function listenBare(him, u) {
  const { P } = him,
    { F } = P;
  const l = beat(u, 0.6, 0.8, 1.5, 1.7),
    r = beat(u, 1.65, 1.85, 2.5, 2.7),
    low = beat(u, 2.7, 3.1, 4.0, 4.6);
  P.ry = 0.2 * (r - l);
  P.rz += 0.12 * (r - l);
  P.vis = -0.4 * (l + r) + 0.6 * low;
  P.y -= 0.25 * low;
  P.rx += 0.1 * low;
  F.look = r - l;
  F.up = 0.1 - 0.6 * low;
  F.brow = 0.8 * max(l, r, low);
  F.mood = l + r > 0.3 ? 'shock' : low > 0.3 ? 'dazed' : 'idle';
  F.k = 0.7;
  tell(him, 'listen', u, NONE, CUES.listenBare);
}
// With an arm gone he only listens. Tap, tap: right. Then the other side has its turn, and nothing comes. So he reaches over and taps there himself, too.
function listen(him, u) {
  const { P } = him,
    { F } = P,
    gap = lame(him);
  const o = 1 - gap,
    g = side[gap],
    hits = TAPS[gap],
    ear = beat(u, 0.5, 0.74, 1.5, 1.7) + beat(u, 4.02, 4.2, 4.75, 4.95),
    wait = beat(u, 1.72, 1.95, 2.9, 3.1),
    yes = beat(u, 4.9, 5.05, 5.7, 5.95),
    nod = yes * abs(sin((u - 4.95) * 10)),
    reach = beat(u, 3.0, 3.3, 3.95, 4.2);
  play(P, hits, u, { from: 0.1, high: 0.8 });
  if (u > 1.02 && u < 3.0) {
    if (u < 2.75) put(P, o, 0.6, 0.02, 0.32, -0.34, 0.1);
    else P[HANGS[o]] = 0;
    to(P, o, [1.75, 1.0, 0.2, 1.0, 0.1], ease((u - 1.02) / 0.25) * (1 - ease((u - 2.8) / 0.2)));
  }
  if (u > 3.7) {
    put(P, o, -0.7, 0.02, 0.32, -0.34, 0.1);
    to(P, o, [1.75, 1.15, 0.2, 1.1, 0], ease((u - 3.99) / 0.3));
    to(P, o, REST, ease((u - 5.85) / 0.45));
  }
  const [[one], [two]] = CUES.listen;
  shrug(P, u - one, g, wait);
  shrug(P, u - two, g, 1.2 * wait);
  P.rx += 0.24 * ear + 0.22 * nod - 0.06 * wait;
  P.rz -= g * (0.16 * ear + 0.13 * reach);
  P.ry += -g * (-0.16 * ear) + g * 0.1 * wait;
  P.y -= 0.28 * ear - 0.12 * nod;
  P.vis = 0.3 * ear - 0.45 * wait + 0.3 * nod;
  F.look = g * max(wait, reach, ear);
  F.up = ear > 0.4 ? 0.9 : 0.4 * wait;
  F.brow = 0.8 * wait;
  if (ear > 0.3) F.mood = 'sniff';
  else if (wait > 0.3) F.mood = u < 2.25 ? 'idle' : 'shock';
  else F.mood = reach > 0.3 ? 'grit' : yes > 0.3 ? 'chuckle' : 'idle';
  F.k = wait > 0.3 ? 0.7 : 1;
  tell(him, 'listen', u, hits, CUES.listen);
}

// A roll on his own head, ba, dum. Tss.
export function laugh(him, u) {
  const { P } = him,
    { F, t } = P;
  u -= 0.3; // both sticks have to come up first
  const ha = abs(sin(t * 13)),
    on = 1 - ease((u - 1.2) / 0.15);
  play(P, JOKE, u, { from: -0.3, high: 1.3 });
  feelIt(him, JOKE, u, { amount: 0.7 });
  P.rx += (-0.2 - 0.08 * ha) * on;
  P.y += 0.16 * ha * on;
  P.rz += 0.1 * sin(t * 4.5) * on;
  P.vis = -0.3 - 0.5 * ha * on;
  P.tl = P.tr = 0.05 * ha * on;
  F.mood = on > 0.5 ? (ha > 0.25 ? 'haha' : 'chuckle') : 'grit';
  P.hop = 0.07 * ha * on;
  P.dome = 0.3 * ha * on;
  // The visor is his cymbal. He holds the wink, then the left stick comes down, the right one after it.
  // One arm gone: the other has the stroke. None: he waits for a tss, and none comes.
  const s = u - CYMBAL,
    gap = lame(him),
    c = gap === 1 ? 0 : 1,
    m = side[c];
  if (u > 1.4 && c) {
    put(P, 0, 0.62, 0.02, 0.34, -0.34, 0.1);
    to(P, 0, [1.7, 1.3, 0.1, 1.2, 0], ease((u - 1.44) / 0.24));
    to(P, 0, REST, ease((s - 0.33) / 0.3));
  }
  if (u > 1.62) {
    const w = ease((u - 1.66) / 0.14),
      home = ease((s - 0.25) / 0.3),
      late = ease((s - 0.33) / 0.3);
    if (!c) put(P, 0, 0.62, 0.02, 0.34, -0.34, 0.1);
    to(P, c, [1.1, 1.25, 1.4, 0.7, 0.7], w * (s < 0 ? 1 - clamp01((s + 0.1) / 0.1) ** 2 : 0));
    if (s > -0.1) {
      to(P, c, KNOCK, s < 0 ? clamp01((s + 0.1) / 0.1) ** 2 : 1);
      to(P, c, [1.25, 1.0, 1.6, 0.35, 0.7], ease((s - 0.02) / 0.1));
      to(P, c, REST, home);
    }
    P.rz -= m * 0.12 * w * (1 - late);
    P.ry = m * 0.14 * w * (1 - late);
    F.mood = s < 0 ? 'smug' : s < 0.42 ? (gap > 1 ? 'shock' : 'wink') : 'smug';
    F.look = m * 0.3 * (1 - late);
    P.vis = s > 0 && gap < 2 ? 0.55 * exp(-s * 5) * cos(s * 30) + 0.06 * home : -0.1;
  }
  tell(him, 'laugh', u, JOKE, gap > 1 ? CUES.none : CUES.laugh);
}
// He puffs and plays one bar to himself.
export function fume(him, u) {
  const { P } = him,
    { F } = P;
  play(P, SULK, u, { from: 0 });
  feelIt(him, SULK, u, { hop: 0.6 });
  P.rings = ringsOf(him, SULK, u);
  tell(him, 'fume', u, SULK, CUES.none);
  F.mood = 'angry';
  F.glow = 0.3;
}
export function sleep({ P }) {
  const { F, t } = P;
  P.y = -0.22 + 0.05 * sin(t * 1.7);
  P.vis = 0.9;
  P.rx = 0.17;
  P.dome = 0.35 * (0.5 + 0.5 * sin(t * 1.7));
  F.mood = 'sleepy';
}
