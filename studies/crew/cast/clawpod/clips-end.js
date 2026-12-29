// The good end and the bad one: he sets the roof on a hut, or his fingers clench until he bursts.
import * as T from 'three';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { SX, SZ } from './hand.js';
import { HUT } from './model.js';
import { ALL, eu } from './numbers.js';
import { bend, cue, fling, free, plant } from './pose.js';
import { reach } from './seat.js';
import { blend, fist } from './shapes.js';
import { BURST, DROP, SEE, TAPS, TOTAL, TUG } from './times.js';
const { PI, cos, exp, floor, min, sin } = Math;

const EAVE = HUT[1] + 0.01;
const HANGS = 0.34;
const order = [1, 0, 2, 3];
// One finger holds the roof by its corner, lets it go (open), or taps that corner: `tap` how much, s0 = seconds since.
function holdRoof(P, i, s0, tap, open, hook) {
  const c = cos(P.rt),
    s = sin(P.rt),
    x0 = SX[i] * mix(0.98, 1.2, open),
    z0 = SZ[i] * mix(0.88, 1.08, open),
    x = x0 * c + z0 * s + P.rox,
    z = z0 * c - x0 * s + 0.7 * P.rox,
    y = EAVE + hook + x * P.rz1 * (1 - open) - z * P.rx1,
    dx = SX[i] * 0.74 * c + SZ[i] * 0.68 * s,
    dz = SZ[i] * 0.68 * c - SX[i] * 0.74 * s;
  const grip = reach(P, i, x + 1.15 * dx, y + 0.29, z + 1.15 * dz, -40),
    off = reach(P, i, x + 1.75 * dx, y + 0.35, z + 1.75 * dz, -12);
  let l = blend(grip, off, open);
  if (tap > 0) {
    const raise = beat(s0, -0.26, -0.12, -0.08, 0),
      hit = reach(
        P,
        i,
        x + 1.02 * dx,
        y + 1.17 + 0.5 * raise + 0.25 * ease((s0 - 0.04) / 0.12),
        z + 1.02 * dz,
        -20 + 22 * raise,
      );
    l = blend(l, hit, tap);
  }
  free(P, i, 1, l);
}

// The same hand, later: it sets the roof on a hut without a click, counts the corners, finds it a hair crooked, and does it again.
export function helps(him, u) {
  const { P } = him,
    { t, F } = P;
  // Down almost to the walls, hang back a moment, and the last hand's width it falls: that is where it gets crooked.
  const dn = ease((u - 0.2) / 0.75),
    fall = clamp01((u - DROP + 0.09) / 0.09),
    hitAt = u - DROP,
    up = ease((u - 5.35) / 0.85),
    let1 = ease((u - DROP + 0.05) / 0.32),
    grab = ease((u - 3.98) / 0.3),
    open = let1 * (1 - grab),
    hook = mix(1.05, HANGS, dn) * (1 - let1) + 1.05 * up,
    h = u < DROP ? mix(1.05, HANGS, dn) * (1 - fall * fall) : 1.05 * up + 0.14 * hop(clamp01(hitAt / 0.13)),
    air = u < DROP ? 1 - 0.6 * fall : ease(up * 4),
    load = 1 - ease((hitAt + 0.02) / 0.12) * (1 - ease((u - 5.25) / 0.2));
  const jolt = (s) => (s > 0 ? exp(-s * 9) * cos(s * 34) : 0),
    set = u - TUG - 0.06,
    askew = u < DROP ? 0 : ease(hitAt / 0.1),
    skew = 0.36 * (u < DROP ? 0.25 * ease((u - 0.9) / 0.2) : mix(0.25, 1, ease(hitAt / 0.1))),
    wind = beat(u, TUG - 0.26, TUG - 0.06, TUG - 0.02, TUG + 0.06),
    turnIn = ease((u - TUG) / 0.07);
  P.hut = 1;
  P.held = 1 - open;
  P.spin = 22 + 10 * load;
  P.air = 0;
  P.ry1 = h;
  P.rt = (skew + 0.07 * wind) * (1 - turnIn) - 0.05 * (set > 0 ? exp(-set * 9) * sin(set * 32) : 0);
  P.rz1 =
    0.05 * sin(((u * 2 * PI) / TOTAL.helps) * 3) * air +
    0.06 * jolt(hitAt) * (u < TUG ? 1 : 0) -
    0.1 * askew * (1 - turnIn);
  P.rx1 = 0.04 * cos(((u * 2 * PI) / TOTAL.helps) * 3) * air + 0.07 * askew * (1 - turnIn);
  P.rox = 0.2 * askew * (1 - turnIn);
  P.ry1 += 0.13 * askew * (1 - turnIn);
  P.hsq = 1.1 * jolt(hitAt) * (u < TUG ? 1 : 0) + 0.7 * jolt(set);
  P.y =
    0.5 +
    0.03 * sin(t * 4) * open +
    hook -
    0.12 * load +
    0.62 * open +
    0.55 * beat(hitAt, 0, 0.14, 0.18, 0.5) -
    0.22 * wind +
    0.18 * beat(u, TUG, TUG + 0.08, TUG + 0.12, TUG + 0.4);
  P.ry = (P.rt + 0.16 * wind - 0.2 * beat(u, TUG, TUG + 0.07, TUG + 0.14, TUG + 0.45)) * (1 - open);
  P.rx = 0.05 + 0.08 * open;
  F.up = -0.9;
  // One, two, three, four corners: a finger goes up, comes down on its corner, and he bends over to see.
  const b = order.map((_, k) => beat(u, TAPS[k] - 0.26, TAPS[k] - 0.06, TAPS[k] + 0.05, TAPS[k] + 0.2));
  order.forEach((i, k) => {
    const e = b[k];
    P.rz -= SX[i] * 0.13 * e;
    P.rx += SZ[i] * 0.09 * e;
    P.ry += SX[i] * SZ[i] * 0.16 * e;
    P.x += SX[i] * 0.15 * e;
    if (e > 0.3) F.look = SX[i];
    cue(P, 'corner' + i, u > TAPS[k]);
  });
  // Wait. He leans back, one eye shut, and holds his look at the corner that sticks out.
  const see = beat(u, SEE, SEE + 0.15, 3.92, 4.12),
    nice = beat(u, 4.72, 4.86, 5.1, 5.3);
  P.rz += 0.24 * see + 0.1 * nice;
  P.ry += 0.12 * see;
  P.rx -= 0.2 * see;
  P.z -= 0.55 * see;
  P.y += 0.2 * see;
  order.forEach((i, k) => holdRoof(P, i, u - TAPS[k], b[k], open, hook));

  F.mood = u < DROP ? 'idle' : u < SEE ? 'smug' : u < 3.98 ? 'dazed' : u < TUG ? 'grit' : u < 5.4 ? 'chuckle' : 'idle';
  F.brow = see > 0.3 ? 0.9 : 0.5;
  cue(P, 'soft', hitAt > 0);
  cue(P, 'bolt', u > TUG + 0.06);
  const out = beat(u, 1.55, 1.95, 5.0, 5.5);
  P.by1 = 0.5 + 0.75 * out;
  P.by2 =
    u > DROP && u < TUG
      ? 0.3 * hop(clamp01((hitAt - 0.02) / 0.22))
      : 0.34 * hop(clamp01((set - 0.02) / 0.2)) + 0.2 * hop(clamp01((set - 0.24) / 0.17));
  cue(P, 'wash' + (floor(t * 5) % 9), true);
  P.grip = 0.6 * (1 - open);
}

// How each piece ends up: [joint, where, how it lies, how high it goes, about which axis it turns, how often]
const land = (x, z) => new T.Vector3(x, 0, z);
const side = (y) => eu(0, y, PI / 2);
const back = (y) => eu(PI / 2, y, 0);
const SHARDS = [
  ['body', land(-0.3, -0.5), eu(0.05, 0.3, -1.75), 17, [0.15, 0, 1], 1],
  ['rotor', land(3.4, -2.4), eu(0, 0.3, 0), 27, [0, 1, 0], 3],
  ['bent', land(-1.0, -4.7), eu(0.35, 0.8, 0), 24, [0, 0, 1], 2],
  ['nut', land(-3.4, 3.4), eu(0, 0.2, 0), 22, [1, 0, 0], 2],
  ['pin', land(0.4, 4.7), eu(PI / 2 - 0.22, 2.2, 0), 14, [1, 0, 0], 2],
  ...[
    [-2.9, 2.0, -4.3, 0.2, -1.9, 4.6],
    [3.1, 1.0, 5.2, 0.3, 2.7, 3.6],
    [-3.4, -2.8, -5.2, -1.4, -5.0, 2.2],
    [0.9, -4.6, 4.9, -1.2, 4.6, 2.6],
  ].flatMap(([a, b, c, d, e, f], i) => [
    ['bone' + i, land(a, b), i % 2 ? side(i + 0.4) : back(i * 1.7), 15 + i * 2, [1, 0, 0], 2],
    ['shank' + i, land(c, d), i % 2 ? back(i * 1.3) : side(i + 1), 21 - i * 2, [1, 0, 0.3], 2],
    ['tip' + i, land(e, f), i % 2 ? eu(0, i * 2, 0) : side(i * 2 + 0.7), 16 + i * 3, [1, 0, 0], i % 2 ? 2 : 1],
  ]),
];
// His fingers clench until he bursts.
export function die(him, u) {
  const { P } = him,
    { F, calm } = P;
  const k = clamp01(u / BURST),
    s = u - BURST,
    stop = ease((u - 0.74) / 0.04),
    alive = 1 - stop,
    pull = 0.36 * ease((u - 0.1) / 0.09) + 0.32 * ease((u - 0.32) / 0.08) + 0.32 * ease((u - 0.54) / 0.08);
  P.shake = (0.6 + 4.2 * k * k) * calm * alive;
  P.spin = 8 + 34 * k;
  P.rx = -0.22 * snap(u, 0.05, 0) * (1 - k);
  P.nod = 0.5 * sin(u * 31) * k * calm * alive;
  P.grip = pull;
  // Three jerks and the four hooks are a fist: tips together, knuckles up, the box squeezed up on top of it. One stop, everything tight.
  P.hand = 1;
  P.rest = ease(pull * 1.2);
  P.y = 0.5 * pull * pull;
  P.sq = -0.4 * pull - 0.7 * stop;
  for (const i of ALL) {
    plant(P, i, -SX[i] * 0.5 * min(1, pull * 2), -SZ[i] * 0.45 * min(1, pull * 2), 0, 0.2 * min(1, pull * 2));
    free(P, i, ease((pull - 0.3) / 0.7), fist(i, 1 + 1.6 * pull));
    bend(P, i, 0.05 * sin(u * 66 + i * 1.6) * pull * alive * calm);
  }
  P.crack = ease(k * 1.3 - 0.15);
  F.glow = k;
  F.mood = k < 0.35 ? 'stun' : stop > 0.5 ? 'blink' : 'grit';
  F.brow = 1;
  for (let n = 0; n < 3; n++) cue(P, 'clench' + n, u > 0.12 + 0.22 * n);
  if (s <= 0) return;
  cue(P, 'burst', true);
  P.dead = 1;
  P.crack = P.shake = P.spin = F.glow = P.sq = 0;
  P.nod = 0.3;
  F.mood = 'ko';
  for (const piece of SHARDS) fling(P, piece[0], s, ...piece.slice(1));
  P.fl[0].rock = 0.34;
  cue(P, 'rain1', s > 0.55);
  cue(P, 'rain2', s > 0.75);
}
