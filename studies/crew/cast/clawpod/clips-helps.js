// The same hand, later: he puts the roof on a hut, for two little ones who think that is a game. Knock, knock: off again.
// Here is what he does himself; the little ones are in guests.js.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { SX, SZ } from './hand.js';
import { HUT } from './model.js';
import { ALL, LOW, ROOMY } from './numbers.js';
import { cue, free } from './pose.js';
import { reach } from './seat.js';
import { blend } from './shapes.js';
import { KNOCK, TOTAL } from './times.js';
const { PI, cos, exp, floor, sin } = Math;

const EAVE = HUT[1] * LOW + 0.01,
  LIFTED = 1.95, // so high he holds the roof: a little one fits through below
  HANGS = 0.4,
  SKEW = 0.42; // how crooked it lands
const FACE = [
  [1.3, 'chuckle'],
  [KNOCK.drop, 'smug'],
  [KNOCK.see, 'smug'],
  [KNOCK.grab, 'dazed'],
  [KNOCK.tug, 'grit'],
  [KNOCK.raps[0] + 0.06, 'smug'],
  [KNOCK.lift, 'shock'],
  [9, 'haha'],
];

// One finger holds the roof by its corner or lets it go (open).
function holdRoof(P, i, open, hook, pat) {
  const c = cos(P.rt),
    s = sin(P.rt),
    x0 = SX[i] * ROOMY * mix(0.98, 1.2, open),
    z0 = SZ[i] * ROOMY * mix(0.88, 1.08, open),
    x = x0 * c + z0 * s + P.rox,
    z = z0 * c - x0 * s + 0.7 * P.rox,
    y = EAVE + hook + x * P.rz1 * (1 - open) - z * P.rx1,
    dx = SX[i] * 0.74 * c + SZ[i] * 0.68 * s,
    dz = SZ[i] * 0.68 * c - SX[i] * 0.74 * s;
  const grip = reach(P, i, x + 1.15 * dx, y + 0.29, z + 1.15 * dz, -40),
    off = reach(P, i, x + 1.75 * dx, y + 0.35 + 0.5 * pat, z + 1.75 * dz, -12);
  free(P, i, 1, blend(grip, off, open));
}

// What the roof and his hand do at this second: `h` how high it is over the walls, `hook` how high his hand is, `open` his fingers.
function work(u) {
  const { drop, grab, tug, free: loose, raps, again, lift } = KNOCK,
    dn = ease((u - 1.35) / 0.55),
    fall = clamp01((u - drop + 0.09) / 0.09),
    up = LIFTED * ease((u - lift) / 0.5),
    high = mix(LIFTED, HANGS, dn),
    let1 = ease((u - drop + 0.05) / 0.3) * (1 - ease((u - grab) / 0.28)),
    let2 = ease((u - loose) / 0.25) * (1 - ease((u - again) / 0.25)),
    rap = raps.reduce((n, at, i) => n + (0.6 + 0.25 * i) * hop(clamp01((u - at) / 0.27)), 0);
  return {
    open: let1 + let2,
    hook: high * (1 - ease((u - drop + 0.05) / 0.3)) + up,
    h: u < drop ? high * (1 - fall * fall) : up + rap + 0.14 * hop(clamp01((u - drop) / 0.13)),
    load: 1 - ease((u - drop + 0.02) / 0.12) * (1 - ease((u - lift) / 0.2)),
    crooked:
      (u < drop ? 0.2 * ease((u - 1.4) / 0.4) : mix(0.2, 1, ease((u - drop) / 0.1))) * (1 - ease((u - tug) / 0.07)),
    rap,
  };
}
const ring = (s) => (s > 0 ? exp(-s * 9) * cos(s * 34) : 0);

export function helps(him, u) {
  const { P } = him,
    { t } = P,
    { drop, tug } = KNOCK,
    { open, hook, h, load, crooked, rap } = work(u),
    set = u - tug - 0.06,
    sway = (u * 2 * PI * 3) / TOTAL.helps,
    lands = crooked * (u < drop ? 0 : 1),
    wind = beat(u, tug - 0.26, tug - 0.06, tug - 0.02, tug + 0.06);
  P.hut = 1;
  P.play = u;
  P.held = 1 - open;
  P.spin = 22 + 10 * load;
  P.air = 0;
  P.grip = 0.6 * (1 - open);
  P.ry1 = h + 0.24 * lands;
  P.rt = SKEW * crooked + 0.07 * wind - 0.05 * (set > 0 ? exp(-set * 9) * sin(set * 32) : 0);
  P.rz1 = 0.04 * sin(sway) * load + 0.06 * ring(u - drop) * (u < tug ? 1 : 0) - 0.19 * lands + 0.1 * rap;
  P.rx1 = 0.03 * cos(sway) * load + 0.07 * lands;
  P.rox = 0.26 * lands;
  P.hsq = ring(u - drop) * (u < tug ? 1.1 : 0) + 0.7 * ring(set);
  P.y =
    0.5 +
    0.03 * sin(t * 4) * open +
    hook -
    0.12 * load +
    0.62 * open +
    0.45 * beat(u - drop, 0, 0.14, 0.18, 0.5) -
    0.22 * wind +
    0.18 * beat(u, tug, tug + 0.08, tug + 0.12, tug + 0.4);
  P.ry = (P.rt + 0.16 * wind - 0.2 * beat(u, tug, tug + 0.07, tug + 0.14, tug + 0.45)) * (1 - open);
  P.rx = 0.05 + 0.08 * open;
  P.F.mood = FACE.find(([until]) => u < until)[1];
  watch(him, u);
  for (const i of ALL) holdRoof(P, i, open, hook, pat(u, i));
  cue(P, 'soft', u > drop);
  cue(P, 'bolt', u > tug + 0.06);
  KNOCK.raps.forEach((at, i) => cue(P, 'rap' + i, u > at));
  cue(P, 'wash' + (floor(t * 5) % 9), true);
}
// Done. All four fingers wiggle, one after the other.
const pat = (u, i) =>
  beat(
    u,
    KNOCK.free + 0.2 + 0.08 * i,
    KNOCK.free + 0.3 + 0.08 * i,
    KNOCK.free + 0.34 + 0.08 * i,
    KNOCK.free + 0.5 + 0.08 * i,
  );

// Where he looks: after the little ones, at the corner that sticks out, at us, and down when it knocks.
function watch({ P }, u) {
  const { see: from, grab, free: loose, raps, again, lift } = KNOCK,
    see = beat(u, from, from + 0.15, grab, grab + 0.2),
    nice = beat(u, loose, loose + 0.2, raps[0] - 0.05, raps[0] + 0.05),
    start = beat(u, raps[0], raps[0] + 0.07, again, again + 0.3),
    glee = ease((u - lift - 0.2) / 0.2) + 1 - ease((u - 1.1) / 0.3);
  P.rz += 0.26 * see + 0.12 * nice - 0.08 * start;
  P.ry += 0.12 * see - 0.16 * nice;
  P.rx += -0.2 * see - 0.06 * nice + 0.14 * start;
  P.z -= 0.55 * see + 0.3 * start;
  P.y += 0.2 * see + 1.1 * start;
  P.rz += 0.05 * sin((u * 2 * PI * 9) / TOTAL.helps) * glee;
  P.F.up = nice > 0.4 ? 0 : -0.9;
  P.F.brow = see > 0.3 || start > 0.3 ? 0.9 : 0.5;
}
