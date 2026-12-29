// Helps: a bumpy path, rolled flat for a little one. He is proud. But who has left those prints on it? He sighs, and mops his way back out, swinging the drum over both tracks,
// so that every print his wheels leave lies in front of the drum.
import { PI, abs, beat, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { little } from './little.js';
import { ASIDE, ASIDE_PIN } from './numbers.js';
import { BUMPS, NOSE } from './path.js';
import { cue, fling } from './pose.js';
import { POPS, TOTAL } from './times.js';
import { BACKW, DONE, DRIVE, HEAD, HEAR, HITS, LANES, SEE, SIGH, STOP, ride, spot } from './trip.js';
const { exp, floor } = Math;

// In the last moment everything goes back to where it began: 1 to 0.
const notHome = (u) => 1 - ease((u - TOTAL.helps + 0.32) / 0.28);
// A bump is back: too high, and settles.
const pops = (v) => snap(v, 0.07, 0.3);
export function helps(P, u) {
  fling(P, 'armR', 9, ...ASIDE);
  fling(P, 'pinR', 9, ...ASIDE_PIN);
  P.offR = 1;
  P.wet = -0.72;
  const [s, l, turned] = ride(u),
    th = u > DONE ? turned * notHome(u) : turned,
    [x, z] = spot(s, l),
    hit = HITS.map((h) => u - h),
    slam = hit[3] - 0.4;
  P.ry = HEAD + th;
  P.x = x;
  P.z = z + 1.5;
  P.drive = s;
  P.dr = s;
  P.steer = 1;
  P.smoke = 0.25;
  P.lane = {
    u,
    squash: hit.map(
      (q, i) => (i < 3 ? ease(q / 0.09) : 0.14 * ease(q / 0.05) + 0.86 * ease(slam / 0.08)) * (1 - pops(u - POPS[i])),
    ),
    loose: ease((u - POPS[0]) / 0.5),
  };
  const going = beat(u, DRIVE, DRIVE + 0.15, STOP - 0.3, STOP),
    back = beat(u, BACKW, BACKW + 0.2, DONE - 0.2, DONE);
  P.dy = -0.03;
  P.y = 0.03 * abs(sin(u * 11)) * max(going, back);
  P.pop = 0.14 * max(0, sin(u * 22)) ** 4 * max(going, back);
  P.lean = 0.03 * sin(u * 11) * max(going, back);
  cue(P, 'chuff' + floor((u * 11) / PI), max(going, back) > 0.5);
  if (u < STOP) flattens(P, u, hit, slam);
  else {
    halts(P, u);
    if (u > SEE) sighs(P, u);
    if (u > BACKW - 0.5) mops(P, u, s, th, back);
  }
  little(P, u);
}
// He sights along the path under his brim, lowers his shoulders, and goes. Every bump throws his nose up and gives way under him.
function flattens(P, u, hit, slam) {
  const { F, calm } = P,
    sight = beat(u, 0.02, 0.14, 0.4, 0.55);
  P.rx = 0.08 * sight - 0.05 * beat(u, DRIVE, DRIVE + 0.08, DRIVE + 0.2, DRIVE + 0.4);
  P.cap = 0.26 * sight + 0.06;
  F.mood = sight > 0.5 ? 'wink' : 'grit';
  F.up = -0.7;
  F.brow = -0.5;
  for (let i = 0; i < 3; i++) {
    const q = hit[i];
    if (q < 0) break;
    const h = BUMPS[i][2],
      side = BUMPS[i][1] > 0 ? 1 : -1,
      up = beat(q, 0, 0.06, 0.1, 0.25),
      down = beat(q, 0.16, 0.27, 0.31, 0.5);
    P.dy += 0.62 * h * up - 0.05 * down;
    P.rx += -0.3 * h * up + 0.17 * h * down;
    P.rz += (0.13 * up - 0.06 * down) * side * calm;
    P.tilt += -0.12 * up * side;
    P.y += 0.16 * h * up - 0.12 * down;
    P.cap += 0.2 * down;
    P.pop += 0.4 * up;
    cue(P, 'bump' + i);
    if (q < 0.5) F.mood = up > 0.3 ? 'stun' : 'smug';
  }
  if (hit[3] > 0) lastBump(P, hit[3], slam);
}
// The last one is too big. It throws him back. So: drum up, and down on it.
function lastBump(P, q, slam) {
  const { F, calm } = P,
    knock = beat(q, 0, 0.05, 0.08, 0.2),
    high = ease((q - 0.1) / 0.16) * (1 - ease((slam + 0.075) / 0.075)),
    land = beat(slam, 0, 0.03, 0.06, 0.24);
  P.dy += 0.22 * knock + 1.75 * high - 0.12 * land;
  P.dz = 0.25 * high;
  P.rx += -0.12 * knock - 0.2 * high + 0.15 * land;
  P.y += -0.14 * land;
  P.cap += -0.14 * high + 0.4 * beat(slam, 0.02, 0.08, 0.12, 0.34);
  P.pop += 0.7 * beat(slam, 0, 0.05, 0.08, 0.28);
  P.shake = 0.8 * high * calm;
  cue(P, 'bump3', slam > 0);
  F.mood = q < 0.1 ? 'stun' : slam < 0 ? 'rage' : slam < 0.3 ? 'grit' : 'smug';
  F.brow = q < 0.1 ? 1 : -1;
}
// There. Proud. Then he hears something behind him.
function halts(P, u) {
  const { F } = P,
    v = u - STOP,
    stop = beat(v, -0.05, 0.05, 0.09, 0.24),
    proud = ease((v - 0.14) / 0.22) * (1 - ease((u - HEAR) / 0.08)),
    jolt = beat(u, HEAR, HEAR + 0.05, HEAR + 0.12, HEAR + 0.3),
    turnUp =
      beat(u, HEAR + 0.06, HEAR + 0.16, HEAR + 0.5, HEAR + 0.6) +
      beat(u, BACKW - 0.54, BACKW - 0.44, BACKW - 0.14, BACKW - 0.03),
    away = beat(u, HEAR + 0.3, HEAR + 0.52, BACKW - 0.5, BACKW - 0.3);
  P.rx = 0.1 * stop - 0.17 * proud - 0.08 * jolt;
  P.y += 0.1 * proud + 0.12 * jolt;
  P.dy = 0.45 * ease((v - 0.05) / 0.2) * (1 - ease((u - BACKW + 0.1) / 0.1)) + 0.45 * turnUp - 0.03;
  P.pop += 0.5 * beat(v, 0.3, 0.38, 0.42, 0.6) + 0.5 * jolt;
  P.cap = 0.04 - 0.1 * proud - 0.12 * jolt;
  P.lean += 0.06 * sin(v * 9) * proud;
  F.mood = u < HEAR ? 'smug' : 'stun';
  F.up = u < HEAR ? 0.6 : -0.4;
  F.brow = u < HEAR ? -0.2 : 0.8;
  F.look = u > HEAR ? -0.9 : 0;
  cue(P, 'toot5', v > 0.3);
  cue(P, 'stop', v > 0);
  P.nodd = -0.12 * proud;
  if (u > HEAR + 0.2) {
    P.by = -0.34 * away;
    P.rz = 0.05 * away;
    F.look = -1 * away;
    F.up = -0.8;
    F.mood = 'stun';
  }
}
// Oh no. That was him.
function sighs(P, u) {
  const { F } = P,
    ohno = snap(u - SEE, 0.05, 0.2),
    e = u - SIGH,
    sigh = beat(e, 0, 0.22, 0.42, 0.56);
  P.rx = -0.13 * min(1, ohno) * (1 - ease(e / 0.12)) + 0.05 * sigh;
  P.cap = -0.1 * (1 - ease(e / 0.15)) + 0.3 * sigh;
  P.y = 0.1 * min(1, ohno) * (1 - ease(e / 0.12)) - 0.13 * sigh;
  P.lean = 0.12 * sin((u - SEE) * 16) * exp(-(u - SEE) * 4) + 0.36 * beat(e, 0.12, 0.34, 0.46, 0.66);
  F.mood = e < 0.02 ? 'shock' : 'sleepy';
  F.brow = 1;
  F.sad = e < 0.02 ? 0 : 1;
  P.smoke = 0.25 + 0.5 * beat(e, 0.2, 0.28, 0.4, 0.6);
  cue(P, 'sigh', e > 0.24);
}
// Back it goes. Not one print is forgiven.
function mops(P, u, s, th, back) {
  const { F, calm } = P,
    m = u - BACKW,
    sw = th / 0.34;
  F.sad = 0;
  F.mood = 'grit';
  F.brow = -0.8;
  F.up = -0.8;
  if (m > 0) {
    F.look = -0.8 * sw;
    P.rz = -0.09 * sw * back * calm;
    P.rx = 0.05 * back;
    P.by = 0.1 * sw;
    P.lean = 0.1 * sw;
    P.cap = 0.12 * back;
    P.turn = -0.12 * sw;
    cue(P, 'mop' + floor((4.5 - s - NOSE) / LANES + 0.5), back > 0.5 && abs(sw) > 0.8);
    F.mood = m < 1.7 ? 'grit' : 'smug';
  }
  if (u > DONE) looksAgain(P, u - DONE);
}
// Is it smooth now?
function looksAgain(P, end) {
  const { F } = P,
    lift = ease(end / 0.2),
    look = beat(end, 0.16, 0.3, 0.62, 0.76),
    glad = ease((end - 0.72) / 0.15);
  P.dy = 0.35 * lift;
  P.cap = 0.3 * look - 0.06 * glad;
  P.rx = 0.09 * look - 0.1 * glad;
  P.rz = 0.06 * look;
  P.y = 0.07 * glad + 0.05 * abs(sin((end - 0.72) * 9)) * beat(end, 0.75, 0.85, 1.3, 1.5);
  P.pop = 0.45 * beat(end, 0.78, 0.86, 0.9, 1.1);
  P.lean = 0;
  F.mood = look > 0.3 ? 'wink' : glad > 0.5 ? 'chuckle' : 'smug';
  F.up = -0.6;
  F.brow = glad > 0.5 ? 0.5 : -0.3;
  F.look = 0;
  cue(P, 'hush', end > 0.78);
  // And up they come again, one after the other. He cannot believe it.
  const u = DONE + end;
  POPS.forEach((a, i) => {
    const jolt = beat(u, a, a + 0.05, a + 0.07, a + 0.22);
    P.y += 0.05 * (i + 1) * jolt;
    P.rx -= 0.02 * (i + 1) * jolt;
    P.pop += 0.2 * jolt;
    cue(P, 'mole' + i, u > a);
  });
  if (u > POPS[0] + 0.05 && u < TOTAL.helps - 0.12) {
    F.mood = u < POPS[3] ? 'stun' : 'shock';
    F.brow = 1;
    F.look = 0.2;
  }
  // Drum down, just as he began: the clip may start again.
  const home = notHome(DONE + end);
  for (const n of ['rx', 'rz', 'y', 'pop']) P[n] *= home;
  P.dy = mix(-0.03, P.dy, home);
  P.cap = mix(0.06, P.cap, home);
}
