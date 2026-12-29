// Fresh coat! Dip, test, perfect. Then a run-up, on his hind wheels, drum over his head, and down.
import { PI, abs, beat, max, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { BACK, FAR, strip } from './drive.js';
import { R } from './numbers.js';
import { cue, over, splash } from './pose.js';
const { floor } = Math;

const TURNS = 2.6 * R * PI,
  COCK = 0.13;
export function wind(P, u) {
  const { F, calm } = P;
  // The drawer comes out, the drum goes in, twice round, the green climbs up it.
  const lift = beat(u, 0, 0.2, 0.34, 0.5),
    dip = ease((u - 0.36) / 0.16) * (1 - ease((u - 1.12) / 0.14)),
    out = ease((u - 0.1) / 0.24) * (1 - ease((u - 1.2) / 0.22)),
    turn = ease((u - 0.44) / 0.74);
  P.out = out;
  P.level = 0.72 - 0.34 * turn;
  const up = max(lift, ease((u - 0.02) / 0.18) * (1 - ease((u - 1.42) / 0.12)));
  P.dy = 0.98 * up - 0.36 * dip;
  P.dz = 0.12 * up;
  P.dip = dip;
  P.dr = TURNS * turn;
  P.wet = mix(-0.72, 1.35, clamp01((u - 0.44) / 0.6));
  P.swell = 0.03 + 0.05 * turn;
  P.shiver = 0.6 * dip;
  P.rx = -0.05 * up + 0.05 * dip;
  P.rz = 0.03 * sin(u * 22) * dip * calm;
  P.y = 0.05 * lift;
  P.drip = u > 1.14 && u < 1.6 ? 1 : 0.4 * ease((u - 1.7) / 0.3);
  F.mood = u < 1.3 ? 'smug' : u < 1.62 ? 'wink' : u < 1.92 ? 'chuckle' : u < 2.5 ? 'angry' : 'rage';
  F.up = u < 1.3 ? -1 : -0.6;
  F.look = u < 1.3 ? 0.35 * sin(u * 9) : 0;
  F.brow = u < 1.9 ? -0.3 : -1;
  cue(P, 'dip', u > 0.5);
  cue(P, 'slurp' + floor(u * 7), dip > 0.8);
  cue(P, 'drawer', u > 1.38);
  if (u > 1.25) testsIt(P, u);
  if (u > 1.94) rears(P, u);
}
// One corner of the drum, one dab. He bends down to it with one eye. Perfect.
function testsIt(P, u) {
  const d = beat(u, 1.42, 1.54, 1.6, 1.68),
    look = beat(u, 1.6, 1.68, 1.84, 1.94),
    yes = beat(u, 1.82, 1.88, 1.92, 2.02);
  P.tilt = 0.3 * beat(u, 1.36, 1.48, 1.62, 1.72);
  P.dy =
    mix(P.dy, 0.42 - 0.1 * d, ease((u - 1.3) / 0.14) * (1 - ease((u - 1.62) / 0.1))) + 0.75 * ease((u - 1.62) / 0.12);
  P.dz = 0.12 + 0.35 * ease((u - 1.62) / 0.12);
  P.rx = 0.07 * look - 0.05 * yes;
  P.rz = 0.09 * look;
  P.cap = 0.3 * look;
  P.y = -0.06 * look + 0.07 * yes;
  P.pop = 0.4 * yes;
  cue(P, 'dab', u > 1.54);
  cue(P, 'toot2', u > 1.86);
  P.way.dab = [-1.25, 2.72, 0.42 * ease((u - 1.5) / 0.08), 0.9 * (1 - ease((u - 2.7) / 0.3))];
}
// The run-up, then on his hind wheels, the drum over his head.
function rears(P, u) {
  const { F, t, calm } = P,
    load = ease((u - 1.94) / 0.32),
    back = ease((u - 1.98) / 0.56),
    rear = ease((u - 2.44) / 0.24),
    hang = clamp01((u - 2.6) / 0.5),
    cock = ease((u - 2.9) / 0.18); // one last haul backwards
  over(P, load, mix(0.2, 1.05, load) + 0.09 * hang + COCK * cock, mix(3.4, 3.62, load));
  P.z = P.drive = BACK * back;
  P.shake = (0.6 + 1.0 * rear) * load * calm;
  P.swell = mix(0.08, 0.2, load) + 0.02 * sin(t * 40) * load;
  P.rx = 0.05 * load * (1 - rear) - (0.5 + 0.07 * hang) * rear - COCK * cock;
  P.y = -0.08 * load * (1 - rear);
  P.smoke = 0.3 + 0.7 * load;
  P.side = 0.7 * load * (1 - rear);
  P.pop = 0.22 * abs(sin(u * 26)) * load;
  P.cap = 0.13 * load;
  P.tilt = 0.05 * sin(t * 37) * rear * calm;
  P.rz = 0.03 * sin(t * 33) * rear * calm;
  P.slL = P.slR = 0;
  F.glow = 0.3 * load + 0.6 * rear;
  F.up = 0;
  P.drip = load;
  cue(P, 'back', back > 0.15);
  cue(P, 'rev' + floor((u - 1.94) * 9), u < 3.05);
  cue(P, 'rear', rear > 0.5);
  P.shiver = 0.7 * rear;
}
// Down: the drum stops dead, so his tail flies up behind it and claps down again. And straight on.
export function strike(P, u) {
  const { F } = P,
    down = ease(u / 0.13) ** 1.3,
    s = u - 0.13,
    run = s < 0 ? 0 : clamp01(s / 0.52),
    go = run < 1 ? run * run * (2.2 - 1.2 * run) : 1,
    z = mix(BACK, FAR, go),
    hit = beat(s, 0, 0.03, 0.05, 0.2),
    kick = beat(s, 0, 0.09, 0.12, 0.26),
    clap = beat(s, 0.24, 0.29, 0.31, 0.46);
  P.z = P.drive = z;
  over(P, 1 - down, 1.14 + COCK, 3.62);
  P.kick = 0.75 * kick;
  P.dy = -0.12 - 0.34 * hit;
  P.dz = 0.45 * (1 - ease(s / 0.4));
  P.dr = z - BACK - P.dz + 0.45;
  P.rx = mix(-0.57 - COCK, 0.05, down) + 0.2 * kick - 0.09 * clap - 0.04 * run * (1 - run);
  P.y = -0.08 * hit - 0.17 * clap + 0.05 * abs(sin(u * 40)) * (1 - run);
  P.swell = 0.2 * (1 - down) + 0.05;
  P.wet = 1.35 - 0.75 * go;
  P.smoke = 1;
  P.side = run > 0 && run < 1 ? 1 : 0;
  P.pop = 0.4 * hit + 0.2 * abs(sin(u * 50));
  P.cap = 0.13 - 0.2 * hit;
  P.level = 0.38;
  F.mood = s < 0 ? 'bellow' : run < 1 ? 'manic' : 'grit';
  F.glow = 1 - 0.7 * down;
  F.brow = -1;
  cue(P, 'slam', s > 0);
  cue(P, 'tipL', s > 0.25);
  cue(P, 'tipR', s > 0.25);
  cue(P, 'go' + floor(u * 14), s > 0.05 && run < 1);
  strip(P, s > 0 ? z + 2.5 + P.dz : -9);
  if (s > 0) splash(P, s, BACK + 2.95, 15);
}
