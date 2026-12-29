// Stampede! He cranks the screw lift full, tips the tube over his shoulder and lets the whole herd go.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { cOf, inTube, slot, way } from './balls.js';
import { KICK, T_OUT, goldUp, goneAt, herd, kickAt } from './herd.js';
import { HOME, N, PITCH, RB, S0 } from './model.js';
import { INTO, KICKUP, LEVEL, LOW, OPEN, SIDE, SLID, SLOT, SPLAY, SWING, TAU, WIDE, mod } from './numbers.js';
import { cue, hand, roll } from './pose.js';
const { abs, cos, floor, max, min, sin } = Math;

const AIM = 0.6, // tube down, added to its rest
  FULL = 1.32; // loaded
export function wind(him, u, T0) {
  const { P } = him,
    { F, calm } = P,
    X = 3 + mod(INTO - T0, 1),
    lev = ease((u - 2.08) / 0.16),
    q = clamp01(u / FULL),
    E = q * q * (3 - 2 * q) * 0.35 + 0.65 * q ** 1.6,
    down = snap(u - 1.42, 0.2, 0.12),
    pull = ease((u - 1.62) / 0.36),
    hold = ease((u - 1.95) / 0.12),
    wob = hold * calm;
  P.turns = T0 + X * E;
  const a = P.turns * TAU,
    fast = beat(u, 0.05, 0.6, FULL - 0.06, FULL + 0.04);
  // He throws his weight into the crank, faster and faster.
  P.y = -0.14 * fast + 0.13 * cos(a) * fast;
  P.rz = 0.09 * sin(a) * fast;
  P.rx = 0.1 * fast + 0.05 * sin(a) * fast;
  P.rattle = 0.5 * fast;
  P.aim = 0.05 * sin(a * 2) * fast;
  P.lid = 0.12 * fast * abs(sin(a)) + 0.3 * beat(u, FULL - 0.02, FULL + 0.03, FULL + 0.05, FULL + 0.12);
  if (u < FULL) {
    const c = mod(P.turns, 1);
    F.look = mix(1, -1, c);
    F.up = 0.9;
    F.mood = u < 0.5 ? 'smug' : u < 1.0 ? 'grit' : 'manic';
    for (let i = 0; i < 6; i++) cue(P, 'pull' + i, P.turns - T0 > i + 0.5);
  } else {
    F.mood = u < 1.6 ? 'angry' : 'rage';
    F.brow = -1;
    F.glow = pull;
    F.up = -0.1;
  }
  // Down comes the tube. The lid holds; the screw winds itself out behind against its spring.
  P.aim += AIM * down + 0.22 * pull;
  P.aim = mix(P.aim, LEVEL, lev);
  P.rx = P.rx * (1 - down) + (0.14 * down - 0.36 * pull);
  P.rx = mix(P.rx, 0, lev);
  P.y += -0.1 * down - 0.12 * pull;
  P.y = mix(P.y, LOW, lev);
  P.rz += -0.07 * down;
  P.ry = SIDE * down;
  P.tip = 0.34 * down;
  P.out = WIDE * down;
  P.swing = SWING * down;
  roll(P, SLID * pull);
  P.back = min(HOME, HOME * (0.15 * floor(pull * 6.99) + 0.1 * pull));
  P.shake = wob;
  P.rattle += 0.35 * wob;
  P.p0 = P.p1 = -0.05 * hold;
  P.stance = ease(u / 0.2) * (1 - ease((u - 1.36) / 0.25));
  for (let i = 0; i < 6; i++) cue(P, 'click' + i, pull * 6.99 > i + 1);
  cue(P, 'down', u > 1.6);
  cue(P, 'fullup', u > FULL);
  // Hand: off the crank, flat on his hip, then a fist that will give the sign.
  hand(P, 'b', ease((u - 1.36) / 0.2), [-3.0, 5.0, 0.4], [-0.15, 1, 0.1], [-0.5, 0, -0.85], 1.5, { thumb: 1 });
  const from = whereTheyAre(P, T0);
  P.balls = (i, o) => climbs(him, u, E, from, i, o);
}
// Where every ball is before he winds, counted from the foot of the tube: below 0 it lies on the gutter still.
function whereTheyAre(P, T0) {
  return Array.from({ length: N }, (_, i) => {
    const c = cOf(P, i, T0);
    return c < 2.85 ? c : c - N;
  });
}
// They fill the tube in the order they come: ball i goes to its slot, E of the way.
function climbs(him, u, E, from, i, o) {
  let r = 0; // how many come before it
  for (let n = 1; n < N; n++) if (from[n] < from[i] || (from[n] === from[i] && n < i)) r++;
  const [k, s] = SLOT[r],
    to = k + INTO,
    phi = s * SPLAY * ease((u - FULL + 0.35) / 0.3),
    c = mix(from[i] > to ? from[i] - N : from[i], to, E);
  if (E >= 1) return slot(him, 0, o, [k, s]);
  // The top one stops under the lid, short of the spout.
  if (k === 3 && c > 1.5) return inTube(him, S0 + PITCH * (c + phi / TAU), phi, RB, o);
  return way(him, c, o, phi);
}
export function strike(him, u, T0) {
  const { P } = him,
    { F } = P,
    s = u - T_OUT,
    go = ease(s / 0.05),
    kick = kickAt(u),
    flow = clamp01(s / (KICK - T_OUT));
  P.turns = T0;
  P.seam = 0;
  // Each ball shoves him: his nose goes up and the tube climbs, more with every one, until the last kick.
  const climb = flow * (1 - ease((u - KICK) / 0.3));
  let jolt = 0;
  for (const g of goneAt) jolt = max(jolt, beat(u, g - 0.03, g, g + 0.01, g + 0.055));
  P.back = HOME * (1 - flow);
  P.lid = 0.02 + (OPEN - 0.02) * snap(s, 0.05, 0.05);
  P.aim = LEVEL - 0.08 * jolt - 0.22 * climb - KICKUP * kick;
  P.rx = -0.07 * jolt - 0.2 * climb - 0.36 * kick;
  P.y = LOW + 0.2 * kick;
  P.rz = -0.07;
  P.ry = SIDE;
  P.tip = 0.34 * (1 - ease((u - KICK) / 0.35));
  P.out = WIDE;
  P.swing = SWING;
  roll(P, SLID - 0.35 * flow - 0.06 * jolt - 1.0 * ease((u - KICK) / 0.3));
  P.p0 = P.p1 = -0.05 - 0.06 * jolt - 0.3 * beat(u, KICK, KICK + 0.07, KICK + 0.15, KICK + 0.4);
  P.shake = 0.5 * go * (1 - ease((u - KICK) / 0.3));
  P.rattle = go * (1 - flow);
  hand(
    P,
    'b',
    1,
    [-2.9, 4.9 - 0.4 * go, 0.7 + 1.5 * go],
    [0.0, 0.85 - 0.85 * go, 0.35 + 0.7 * go],
    [-0.5, 0.6 * go, -0.85 + 0.9 * go],
    1.5 * (1 - go) + 0.05,
    { spread: 0.3 * go },
  );
  F.mood = 'bellow';
  F.glow = 1 - flow;
  F.brow = -1;
  F.look = 0.2;
  cue(P, 'fire', s > 0);
  cue(P, 'kick', u > KICK);
  goneAt.forEach((g, i) => cue(P, 'gone1' + i, u > g));
  for (let i = 0; i < 3; i++) cue(P, 'hit' + i, u > 0.62 + i * 0.1);
  P.gold = 1;
  P.balls = (i, o) => (i ? herd(him, i - 1, u, o) : goldUp(him, u, o));
}
