// Proud. Then stuck. Then very stuck. Then: POP.
// From the bite on the bolt sticks between his tusks like a cork, its shank under the brick, and keeps the jaws wide apart and crooked: no way on, no way back.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { FAR, JAM } from './numbers.js';
import { askew, bolt, both, chew, cue, jam, push, seat, shift, shock, step } from './pose.js';
import { HEAVE, JERK, POP, SEEN, UP } from './times.js';
const { PI, abs, cos, exp, floor, max, min, sin } = Math;

const BACK = [0, -0.35, -0.7, -FAR];
export function recover(him, real) {
  const { P } = him;
  const u = min(real, 4) + max(0, real - 4) * 1.217; // from the seat on everything goes a little faster
  P.cig = 0;
  both(P, 0, 0, 0, 0.24 * (1 - ease((u - 5) / 0.3)));
  P.press = 0.1;
  if (u < 1.3) proud(him, u);
  else if (u < POP) {
    if (u < HEAVE[3]) tugs(him, u);
    else toes(him, u);
    P.valve = (0.35 + 0.65 * ease((u - 2.4) / 0.6)) * (1 - ease((u - 3.44) / 0.03));
  } else seated(him, u);
  shift(P, 0, u < HEAVE[3] ? FAR : 0);
}

// Stuck: he stays down over the mouth that will not shut, nose to the floor, seat up.
function crouch(P, w) {
  P.rx += 0.38 * w;
  P.y -= 0.02 * w;
  P.nod += 0.1 * w;
}

// How the bolt keeps his mouth open while he pulls.
function corked(him, give, twist = 0) {
  const { P } = him;
  P.gape = JAM + 0.12 * give;
  P.share = 0.4;
  P.cr += askew(him) + 0.06 * twist;
  jam(P, give, twist);
}

function proud(him, u) {
  const { P } = him,
    { F } = P;
  if (u < 0.12) shock(P, u + 0.275);
  const pr = beat(u, 0.12, 0.34, 0.6, 0.78),
    tug = beat(u, 0.8, 0.87, 0.93, 1.02) + beat(u, 1.05, 1.12, 1.2, 1.3);
  P.rx = -0.16 * pr - 0.13 * tug;
  P.y = 0.12 * pr + 0.18 * tug;
  P.rz = 0.06 * sin(u * 24) * pr;
  P.nod = -0.03 * tug;
  P.shake = 0.5 * tug;
  P.press = 0.1 + 0.25 * tug;
  P.lid = 0.06 * tug;
  F.mood = u < 0.8 ? 'smug' : u < 1.03 ? 'idle' : 'shock';
  F.up = u > 0.85 ? -0.8 : 0.2;
  F.look = u > 1.03 ? 0.5 : 0;
  F.brow = u > 0.8 ? 0.7 : -0.2;
  cue(P, 'tug1', u > 0.85);
  cue(P, 'tug2', u > 1.1);
  crouch(P, ease((u - 0.76) / 0.14) * (1 - 0.8 * tug));
  P.rat = tug;
  corked(him, 0.7 * tug);
  // One boot scrapes for a hold between the tugs.
  const paw = beat(u, 0.92, 1.0, 1.03, 1.1) + beat(u, 1.15, 1.2, 1.23, 1.29);
  P.y1 += 0.42 * paw;
  P.p1 -= 0.35 * paw;
}

// Two short jerks that end in a stumble, one deep heave with a boot that slips.
function tugs(him, u) {
  const { P } = him,
    { t, F } = P;
  let twist = 0;
  const n = u < HEAVE[1] ? 0 : u < HEAVE[2] ? 1 : 2,
    q = (u - HEAVE[n]) / (HEAVE[n + 1] - HEAVE[n]),
    a = BACK[n],
    b = BACK[n + 1],
    d = n % 2 ? 1 : -1;
  let heave;
  if (n < 2) {
    heave = beat(q, 0.02, 0.26, 0.42, 0.74);
    for (const i of [0, 1]) {
      const k = clamp01((q - (i === n ? 0.12 : 0.5)) / 0.4);
      step(P, i, a, b, k, i === n ? 0.5 : 0.3);
      cue(P, 'heave' + n + i, k > 0.95);
    }
    P.z = mix(a, b, ease(q / 0.7));
    P.rz = 0.2 * heave * d - 0.07 * d * beat(q, 0.7, 0.84, 0.9, 1);
    P.ry = -0.14 * heave * d;
    P.y = 0.24 * heave - 0.14 * beat(q, 0.72, 0.84, 0.9, 1);
    P.rx = -0.3 * heave;
  } else {
    heave = beat(q, 0.1, 0.32, 0.7, 0.9);
    const tr = heave * sin(u * 58),
      slip = beat(q, 0.46, 0.56, 0.62, 0.78);
    step(P, 0, a, b, clamp01((q - 0.02) / 0.22), 0.5);
    step(P, 1, a, b, clamp01((q - 0.16) / 0.22), 0.45);
    P.z1 += 0.75 * slip;
    P.y1 += 0.05 * slip + 0.4 * beat(q, 0.62, 0.68, 0.7, 0.78);
    P.p1 -= 0.3 * slip;
    cue(P, 'heave20', q > 0.24);
    cue(P, 'heave21', q > 0.78);
    P.z = mix(a, b, ease(q / 0.6)) + 0.12 * slip;
    P.rx = -0.5 * heave;
    P.y = 0.4 * heave - 0.22 * slip;
    P.rz = 0.05 * tr + 0.17 * slip;
    P.ry = 0.03 * tr - 0.12 * slip;
    twist = 0.25 * tr;
  }
  P.rat = heave;
  corked(him, heave * (n === 2 ? 1.2 : 0.8), twist);
  P.nod = -0.05 * heave;
  P.shake = 0.8 * heave;
  F.mood = n === 0 ? 'grit' : n === 1 ? 'chatter' : 'rage';
  P.press = 0.25 + 0.2 * n + 0.22 * heave;
  P.lid = 0.08 + 0.14 * heave * abs(sin(t * 40));
  cue(P, 'tug' + (3 + n), heave > 0.6);
  F.up = -0.5;
  crouch(P, 1 - heave);
}

// Up on his toes in three jerks, each time a bit of the bolt comes out. Quiet. POP.
function toes(him, u) {
  const { P } = him,
    { t, F, calm } = P;
  const toe = JERK.reduce((a, at) => a + snap(u - at, 0.07, 0.25) / 3, 0),
    jolt = max(...JERK.map((at) => beat(u, at, at + 0.04, at + 0.06, at + 0.17))),
    late = clamp01((u - 2.84) / 0.6),
    quiet = 1 - ease((u - 3.44) / 0.03);
  for (const i of [0, 1]) P['p' + i] = 0.66 * toe;
  P.y = 0.8 * toe;
  P.rx = -0.04 - 0.16 * toe - 0.06 * jolt;
  P.rz = (0.09 * late * late * sin(u * 52) + 0.05 * jolt) * quiet;
  P.key = -2.4 * toe;
  P.shake = (0.25 + 3 * late * late) * quiet * calm;
  P.press = 0.4 + 0.75 * toe;
  P.lift = 1.4 * toe;
  P.lid = 0.35 * jolt + 0.3 * late * abs(sin(t * 52)) * quiet;
  corked(him, 0.25 + 0.75 * toe);
  P.jz += 0.75 * toe;
  P.rat = late;
  crouch(P, 1 - ease((u - 2.8) / 0.1));
  P.heat = 0.9 * late;
  F.glow = late;
  F.mood = u < JERK[2] ? 'chatter' : 'shock';
  F.brow = 0.9;
  F.up = 0.9 * ease((late - 0.3) / 0.2);
  P.side = 0.45 * late * quiet;
  JERK.forEach((at, i) => cue(P, 'jerk' + i, u > at));
}

function seated(him, u) {
  const { P } = him,
    { F } = P;
  const s = u - POP,
    fall = clamp01(s / 0.36),
    sit = s < 0.36 ? ease(fall * 1.2) : 1 - ease((u - UP) / 0.26),
    land = max(0, s - 0.36),
    r = exp(-land * 4.2),
    rise = ease((u - UP) / 0.3),
    away = -1.15;
  cue(P, 'pop', true);
  cue(P, 'seat', s > 0.36 && u < UP);
  // Off his feet and onto his seat; the mouth flaps after it.
  P.z = away * ease(s / 0.36) * (1 - ease((u - UP) / 0.36));
  seat(P, sit, P.z, sin(u * 21) * r);
  if (s < 0.36) {
    P.y = 1.5 * hop(fall);
    for (const i of [0, 1]) P['y' + i] += 1.3 * hop(fall);
  }
  if (u > UP) for (const i of [0, 1]) P['y' + i] = max(P['y' + i] * (1 - rise), 0.5 * hop(clamp01((u - UP) / 0.36)));
  P.rx = sit * (-0.5 * mix(1, 0.35 + 0.65 * r * cos(land * 13), ease(land * 9)) + 0.1 * ease((u - SEEN + 0.1) / 0.2));
  const tall = 1 - ease(s / 0.13);
  P.rx -= 0.2 * tall;
  P.y += 0.8 * tall;
  if (tall > 0) for (const i of [0, 1]) P['p' + i] += 0.66 * tall;
  P.rz = 0.1 * r * sin(land * 15) * sit;
  P.gape = snap(s, 0.05, 0.2) * mix(1.05, 0.42 + 0.4 * r * abs(cos(land * 12)), ease(land * 6));
  P.gape = max(P.gape, (JAM + 0.12) * (1 - ease(s / 0.06)));
  P.cr = askew(him) * (1 - ease(s / 0.12));
  P.share = 0.5;
  P.press = 0.05;
  P.side = beat(s, -0.01, 0, 0.2, 0.5);
  P.valve = beat(s, -0.01, 0, 0.1, 0.4);
  P.lid = 0.7 * beat(s, 0, 0.08, 0.14, 0.42);
  P.key = 9 * 2 * PI * ease(s / 1.1) - 2 * (1 - ease(s / 0.1));
  F.mood = s < 0.4 ? 'shock' : u < 4.35 ? 'stun' : u < SEEN ? 'dazed' : 'haha';
  F.up = u > 4.35 ? -1 : 0;
  F.look = u > 4.35 ? 0.3 : 0;
  F.brow = 0.8;
  // Out falls what he has been chewing all the time.
  const [h, z, n, oa, ob] = cork(s);
  bolt(P, 0.55 * ease(s / 0.4) * (1 - ease((s - 0.9) / 0.4)), h, z, oa, ob, ease(s / 0.03));
  if (s < 0.04) {
    jam(P, 1);
    P.jz += 0.75;
  }
  for (let i = 1; i <= n; i++) cue(P, 'clang' + i, u < 5);
  cue(P, 'jetB' + floor(s * 30), s < 0.14);
  if (u > SEEN && u < UP) {
    P.rz += 0.07 * sin((u - SEEN) * 26);
    P.gape = 0.3 + 0.1 * abs(sin((u - SEEN) * 26));
  }
  if (u > UP) fetch(him, u);
}

// The cork: flat and fast, two bounces, and a slow roll all the way back to him. [height, z, landings, roll, heading]
function cork(s) {
  const f = clamp01(s / 0.15),
    a = clamp01((s - 0.15) / 0.3),
    b = clamp01((s - 0.45) / 0.17),
    k = ease((s - 0.7) / 0.68);
  return [
    s < 0.15 ? 2.9 * (1 - f * f) : 1.3 * hop(a) + 0.28 * hop(b),
    k > 0 ? mix(7.2, 2.6, k) : 2.6 + 2.9 * f + 1.35 * a + 0.35 * b,
    (s > 0.15) + (s > 0.45) + (s > 0.62),
    s < 0.7 ? PI * (1 + 3 * clamp01(s / 0.62)) : 4 * PI * (1 - k),
    (PI / 2) * (s < 0.15 ? 1 : s < 0.7 ? 1 - ease(a) : ease((k - 0.62) / 0.36)),
  ];
}

// Jaw down to the floor, a push under the bent end, up on the lip it goes; a jerk of the head, gone.
function fetch(him, u) {
  const { P } = him,
    { F } = P;
  const a = u - UP,
    dn = ease((a - 0.08) / 0.24),
    dig = ease((a - 0.38) / 0.22),
    hook = ease((a - 0.52) / 0.09),
    toss = ease((a - 0.78) / 0.11),
    done = ease((a - 1.16) / 0.18),
    bend = dn * (1 - toss),
    bite = ease((a - 1.08) / 0.06),
    c = clamp01((a - 0.8) / 0.32);
  P.rx = mix(P.rx, 0.08 + 0.06 * dig, bend) - 0.34 * toss * (1 - done);
  P.y = 0.62 * bend + 0.3 * toss * (1 - done);
  P.z += (-0.35 * dn + 1.25 * dig - 0.45 * toss) * (1 - done);
  P.gape = mix(mix(P.gape, 1.15, dn), 1.05, toss) * (1 - bite);
  P.share = mix(0.72, 0.4, toss);
  P.shake = 0.8 * beat(a, 0.38, 0.42, 0.55, 0.62);
  F.up = toss > 0.5 ? 0.8 : -1;
  F.mood = bite < 0.5 ? 'haha' : 'chuckle';
  F.look = 0;
  cue(P, 'chindown', dn > 0.95);
  cue(P, 'scrape' + floor(dig * 5), dig > 0.05 && dig < 0.95);
  if (bite > 0.6) cue(P, 'gulp', true);
  if (hook > 0) {
    P.sk = 1 - hook;
    P.ride = c < 1 ? 1 : 0;
    P.toss = c;
  }
  // Bliss: chewing with his whole head, one gulp.
  const joy = done * (1 - ease((u - 6.6) / 0.15));
  if (done > 0) {
    chew(P, u - 6.1, joy, 2.2);
    P.rz = 0.07 * sin(u * 14) * joy;
    P.rx -= 0.08 * joy;
  }
  if (u > 6.62) push(P, u - 6.62);
}
