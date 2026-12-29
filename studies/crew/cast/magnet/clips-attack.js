// His attack: he notices steel, pulls it all onto himself, counts it, throws his poles over and shoots it back. And what comes of it.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { ANKLE, SIT } from './model.js';
import { back, ring, sides, up } from './numbers.js';
import { squat, swing, tell, to } from './pose.js';
import { BONK, CLONK, CUES, D, DOWN, FLIP, HITS, LAST, LOOT, RECOIL, RISE, SHOT, SLIP } from './times.js';
const { PI, abs, cos, exp, max, min, sin } = Math;

// ---- the attack. Pieces first: `w` counts seconds of the pull.
function loot(P, w) {
  for (let i = 0; i < LOOT.length; i++) P.loot[i] = { kind: 'pull', w };
}

// Every catch knocks at him, from the side it came from.
const knocks = (P, w) =>
  LOOT.forEach((l, i) => {
    const d = w - HITS[i],
      s = i === 4 ? 0 : /L$/.test(l.on[0]) ? 1 : -1;
    P.rz += s * 0.07 * ring(d, 26, 7);
    P.hy -= 0.16 * ring(d, 30, 9);
    P.sz -= s * 0.07 * ring(d, 9, 3);
    if (i === 4) P.sx += 0.16 * ring(d, 15, 4);
  });
export function notice(him, u) {
  const { P } = him,
    { F } = P;
  // Something steel over there. And there. And there!
  const a = up(u, 0.05, 0.12) - 2 * up(u, 0.28, 0.12) + 1.6 * up(u, 0.52, 0.1);
  F.x = a;
  F.y = -0.5;
  P.sy = a * 0.45;
  P.sz = -a * 0.13;
  P.ry = a * 0.12;
  P.hx += a * 0.5;
  P.rz -= a * 0.06;
  P.hy -= 0.25 * up(u, 0.5, 0.2);
  P.sx = -0.14 * up(u, 0.5, 0.2);
  F.mood = u < 0.5 ? 'sniff' : 'manic';
  F.brow = 0.4;
  loot(P, u - D.notice);
}
export function pull(him, w, t) {
  const { P } = him,
    { F } = P;
  const down = back(w / 0.42),
    eager = up(w, 0.7, 1.5);
  const last = up(w, 2.6, 0.35),
    haul = (x) =>
      max(0.42 * beat(x, 0.42, 0.56, 0.66, 0.8), 0.7 * beat(x, 0.86, 1.0, 1.1, 1.24), beat(x, 1.3, 1.48, 2.5, 2.9)),
    h = haul(w),
    tug = w > 1.48 ? 1 - 0.35 * abs(sin((w - 1.48) * 7)) : 1;
  // Three heaves, each deeper: he digs in, throws himself back, and the block hangs behind. Before each one a shoe finds a wider stand.
  squat(P, min(1.04, down) * mix(0.42, 0.93, last), 3.3, 0.3);
  P.w0 += (0.45 * up(w, 0.68, 0.16) + 0.3 * up(w, 1.12, 0.16)) * (1 - last);
  P.w1 += (0.65 * up(w, 1.12, 0.16) + 0.1) * (1 - last);
  P.hy -= 0.72 * h * tug;
  P.hz = 0.45 * down - 1.05 * h * tug + 0.1 * eager * last;
  P.rx = 0.12 * down - 0.42 * h * tug;
  P.sx = -0.3 * haul(w - 0.08);
  P.bp = 0.1 * haul(w - 0.08);
  P.rz += 0.022 * h * h * sin(t * 57);
  P.hx = 0.03 * h * h * sin(t * 61);
  P.hum = up(w, 0.35, 0.5) * (1 - 0.7 * up(w, LAST, 0.3));
  P.buzz = P.hum * (0.35 + 0.65 * eager);
  P.lever = mix(0.55, 0.8, down);
  // He leans to each piece as it comes.
  let look = 0,
    sum = 0.001;
  LOOT.forEach((l, i) => {
    const h = exp(-(((w - HITS[i] + 0.12) / 0.13) ** 2));
    look += h * Math.sign(l.at[0]) * min(1, abs(l.at[0]) / 3);
    sum += h;
  });
  look *= 1 / max(1, sum);
  F.x = look;
  F.y = -0.45;
  P.sy = 0.4 * look;
  P.sz -= 0.05 * look;
  F.mood = w < 0.4 ? 'grit' : w < 1.1 ? 'angry' : w < 2.45 ? 'manic' : 'haha';
  F.glow = 0.55 * P.hum;
  F.brow = w < 1.1 ? -0.7 : 0.3;
  loot(P, w);
  tell(P, w, CUES.pull);
  knocks(P, w);
  // The nut on his head: he goes cross-eyed after it.
  if (w > HITS[4] && w < HITS[4] + 0.35) {
    F.mood = 'shock';
    F.y = 1;
    F.x = 0;
  }
}

// One for me... and one for me... He weighs each pole in turn, then hugs both.
export function count(him, u, t) {
  const { P } = him,
    { F } = P;
  const rise = up(u, 0, 0.35);
  squat(P, 0.93 * (1 - 0.7 * rise), 3.75, 0.3 * (1 - rise));
  P.hz = 0.1 * (1 - rise);
  // The left one is light: up, a nod, down. The right one hardly leaves the floor, sinks back, and needs all of him.
  const L = beat(u, 0.12, 0.32, 0.56, 0.76),
    R = max(0.34 * beat(u, 0.78, 0.96, 1.0, 1.14), beat(u, 1.18, 1.5, 1.86, 2.06)),
    hug = up(u, 2.02, 0.22),
    lift = L - R,
    sag = beat(u, 1.3, 1.62, 1.86, 2.06),
    heft = beat(u, 0.78, 0.92, 1.4, 1.55);
  P.hx -= lift * 1.7;
  P.rz += lift * 0.16;
  to(P, 1, L, 2.3, 1.5 + 0.18 * sin(u * 22), 2.2, 0, -0.3, 0, 0.45);
  to(P, 0, R, 2.5, 1.15 - 0.4 * sag + 0.05 * sin(t * 47) * heft, 2.1, 0, 0.3, 0, 0.45);
  P.rz += 0.3 * sag - 0.1 * heft * R;
  P.hy -= 0.4 * sag;
  P.hx -= 0.5 * sag;
  F.x = lift;
  F.y = -0.35;
  P.sy = lift * 0.5;
  P.sz = -lift * 0.12;
  P.bp = 0.12 * abs(lift) + 0.24 * L * abs(sin((u - 0.3) * 13)) - 0.2 * heft;
  P.sx += 0.14 * heft;
  // Everything jingles for joy.
  P.hy += hug * (0.12 * abs(sin(u * 13)) - 0.35);
  P.rz += hug * 0.07 * sin(u * 13);
  P.sz += hug * 0.12 * sin(u * 13 - 0.8);
  P.sx += hug * -0.12;
  F.mood =
    u < 0.8 ? 'chuckle' : u < 1.0 ? 'manic' : u < 1.18 ? 'shock' : u < 1.6 ? 'grit' : u < 2.02 ? 'manic' : 'haha';
  loot(P, D.pull + u);
  P.hum = 0.25;
  P.jingle = max(L * 0.6, R * 0.6, hug);
  P.buzz = 0.1;
}
export function shoot(him, u, t) {
  const { P } = him,
    { F } = P;
  count(him, D.count, t);
  P.jingle = 0;
  /* the poles go out wide on their way over, so his face stays free */ const sit = up(u, 0, 0.22),
    a = u < 0.2 ? 0 : mix(0, 1.5 * PI - 0.07, back((u - 0.2) / (FLIP - 0.2))),
    aim = up(u, 0.12, 0.2),
    shot = max(0, u - SHOT),
    hang = up(u, FLIP, 0.12) * (u < SHOT ? 1 : 0);
  P.hx = P.rz = P.sz = P.sx = P.bp = 0;
  P.hy = mix(P.hy, SIT, sit);
  P.lever = mix(0.8, -0.75, back((u - 0.1) / 0.14));
  // Level, aimed, and off it goes in the same frame; only then the poles punch out and are thrown up.
  const late = max(0, shot - RECOIL),
    kick = up(late, 0, 0.09) * exp(-max(0, late - 0.09) * 6),
    long =
      3.7 +
      0.5 * sin(min(PI, max(0, a - 0.5))) -
      0.75 * up(u, FLIP + 0.05, 0.35) +
      1.35 * up(shot, 0, 0.05) -
      0.6 * up(late, 0, 0.3),
    rest = up(u, SHOT + 0.52, 0.4);
  for (const i of [0, 1]) {
    to(P, i, sit * (1 - aim), 3.7, 0, 0.2);
    swing(P, i, aim, 2.75 + 1.35 * up(u, 0.27, 0.22), long * (1 - 0.16 * up(u, 0.27, 0.22)), a - 0.8 * kick);
    to(P, i, rest, 3.3, 0, 2.2, 0, sides[i] * 0.2, 0, 0);
    P['w' + i] += 1.1 * sin(PI * rest);
  }
  // The flip throws him back, stopping it throws him forward; the shot shoves him back once more.
  P.rx = -0.2 * beat(u, 0.2, 0.42, 0.5, 0.75) + 0.1 * ring(u - FLIP, 24, 7) - 0.34 * kick;
  P.hz = -0.55 * up(late, 0, 0.1) * (1 - up(late, 0.35, 0.35));
  P.sx = 0.16 * kick;
  P.hy += 0.14 * max(0, kick);
  P.hum = hang * 1.0;
  P.buzz = hang;
  F.mood = u < 0.25 ? 'wink' : u < FLIP ? 'grit' : u < SHOT ? 'rage' : u < SHOT + 0.5 ? 'bellow' : 'smug';
  F.glow = hang;
  F.brow = u < SHOT ? -1 : 0;
  F.x = F.y = 0;
  P.sy = 0;
  LOOT.forEach((_, i) => (P.loot[i] = u < SHOT ? { kind: 'stuck', shake: hang } : { kind: 'shot', u: u - SHOT }));
  tell(P, u, CUES.shoot);
}
const LEAN = 0.76; // first on the lever, then over the front of the hub, then on his head
export function after(him, u, t) {
  const { P } = him,
    { F } = P;
  const d = u - BONK,
    c = u - CLONK,
    rise = up(u, RISE, 0.46),
    huh = up(u, CLONK + 0.08, 0.12) * (d < 0 ? 1 : 0),
    preen = beat(u, 0, 0.16, 0.26, CLONK + 0.06),
    f = u - SLIP - DOWN;
  shootEnd(P, 1 - up(u, RISE + 0.16, 0.5));
  F.mood =
    c < 0.07
      ? 'smug'
      : d < 0
        ? 'shock'
        : d < 0.3
          ? 'stun'
          : f < 0
            ? 'shock'
            : f < 0.48
              ? 'stun'
              : f < 0.92
                ? 'grit'
                : f < 1.15
                  ? 'shock'
                  : u < RISE
                    ? 'dazed'
                    : u < 3.25
                      ? 'grit'
                      : 'smug';
  F.y = huh || 0;
  F.x = c < 0 ? 0.8 * sin(u * 14) : 0;
  F.brow = huh || (d > 0.3 ? 0.7 : 0);
  // Well done, me: a nod and a shrug of the arch. Then something knocks at the lever.
  const chin = up(u, 0, 0.3) * (1 - up(d, 0, 0.2));
  P.hy += 0.3 * preen - 0.12 * ring(c, 24, 9);
  P.sx -= 0.24 * chin;
  P.bp += 0.24 * preen * sin(u * 20) - 0.16 * huh;
  P.rz += 0.05 * ring(c, 22, 7);
  P.lever = mix(P.lever, 0.55, back(c / 0.12));
  const stay = 1 - rise;
  P.bp += 0.34 * ring(d, 13, 3) * stay;
  P.dizzy = beat(d, 0.1, 0.3, 1.5, 1.9);
  tell(P, u, CUES.after);
  // One pole skids away under him, he tips over it onto his cheek and rocks. One heave to get up, he drops back, and the pole in the air goes limp.
  const fall = clamp01((u - SLIP) / DOWN) ** 2 * stay,
    slip = up(u, SLIP - 0.04, 0.42) * (1 - up(u, RISE + 0.04, 0.44)),
    heave = beat(f, 0.5, 0.78, 0.86, 1.0) * stay,
    lean =
      fall * LEAN -
      (0.13 * abs(ring(f, 9, 3.2)) + 0.27 * heave * (1 - 0.12 * sin(t * 53)) + 0.07 * abs(ring(f - 1, 11, 4))) * stay,
    high = up(u, SLIP, 0.3) * (1 - up(u, RISE - 0.04, 0.5)),
    limp = up(f, 1.02, 0.4),
    sway = (sin(t * 7) * (1 - 0.6 * limp) + 0.5 * ring(f, 17, 3)) * high;
  if (fall > 0) {
    P.hang = 1 - fall;
    P.rz = mix(P.rz, 0, fall) + lean;
    P.hx = mix(P.hx, 0, fall) - 1.2 * (1 - cos(lean)) - SIT * sin(lean);
    P.hy = mix(P.hy, 1.2 * sin(lean) + SIT * cos(lean) - 0.3 * min(1, 3 * fall), fall);
    P.sz *= stay;
    P.sx *= 1 - fall;
  }
  to(P, 0, slip, 7.35, 0, 2.7, -0.5 * fall, -0.5);
  P.tip = lean > 0 ? 1 : 0;
  // The other pole in the frame of the hub: `lx` out along its drum, `r` away from it, turned a little to the front and back. So the elbow always bends upward.
  const lx = mix(4.35, 3.15, limp) + 0.3 * heave,
    r = mix(1.5, 3.3, limp) - 0.5 * heave + 0.3 * sway + 0.12 * ring(f - 1.35, 15, 4),
    a = 0.35 * sway - 0.25 * (1 - limp),
    co = cos(P.rz),
    si = sin(P.rz);
  to(
    P,
    1,
    high,
    P.hx + co * lx + si * r * cos(a),
    P.hy + si * lx - co * r * cos(a) - ANKLE,
    P.hz - r * sin(a),
    0,
    0,
    0,
    1,
  );
  P.w1 += 1.1 * sin(PI * high);
  LOOT.forEach((_, i) => (P.loot[i] = { kind: 'shot', u: D.shoot - SHOT + u }));
  P.loot[4] = { kind: 'bonk', u };
}
function shootEnd(P, k) {
  P.hy = mix(P.hy, SIT, k);
  P.hx *= 1 - k;
  P.rz *= 1 - k;
  P.sz *= 1 - k;
  P.sx *= 1 - k;
  for (const i of [0, 1]) to(P, i, k, 3.3, k > 0.02 && k < 0.98 ? 0.35 * sin(PI * k) : 0, 2.2, 0, sides[i] * 0.2);
  P.lever = mix(0.55, -0.75, k);
}
