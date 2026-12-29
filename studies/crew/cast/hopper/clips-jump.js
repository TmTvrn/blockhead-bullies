// Boing! He rams his legs together, shoots out of the picture, comes down, and the air in his rods takes it from there.
import { beat, sides, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { until } from '../../kit/cues.js';
import { HIGH } from './model.js';
import { LAND, REST, SHORT, TAU, WIDE } from './numbers.js';
import { LEG, both, buzz, jets, put, step } from './pose.js';
import { CLAP, HEAD, HEAVE, HIT, JUMPS, NOTCH, OFF, OVER, RAMS, SHADOW, TOP } from './times.js';
const { PI, cos, exp, max, min, sin } = Math,
  LEGS = [0, 1],
  HOME = [0, 0], // of a boot: x, z
  APART = [WIDE, 0];

// The full rods push him up: slowly, each time higher, and down with a bang. How far up, and how hard he has just landed: a new pair of numbers only while it lasts.
const FROM = 1.84,
  CALM = { push: 0, bang: 0 };
function surge(u) {
  if (u < FROM) return CALM;
  let push = 0,
    bang = 0,
    from = FROM;
  for (let i = 0; i < RAMS.length; i++) {
    const at = RAMS[i];
    push += (0.5 + 0.25 * i) * beat(u, from + 0.03, at - 0.06, at - 0.05, at);
    bang += beat(u, at - 0.03, at + 0.02, at + 0.03, at + 0.12);
    from = at;
  }
  return { push, bang };
}
// Wiggles like something about to pounce, goes down notch by notch, hangs, trembles.
export function wind(him, u) {
  const { P } = him,
    { F } = P,
    wig = span(u, 0.12, 0.8, 0.14),
    a = u * 23;
  let n = 0,
    jolt = 0;
  for (const at of NOTCH) {
    n += tween(u, at, at + 0.07) / 4;
    jolt += beat(u, at, at + 0.04, at + 0.06, at + 0.18);
  }
  const hang = tween(u, 1.74, 1.86),
    full = clamp01((u - 1.8) / 0.8) ** 1.5 * P.calm,
    last = tween(u, 2.44, 2.56),
    { bang, push } = surge(u);
  P.h = mix(HIGH, 2.2, tween(u, 0, 0.2)) - 0.48 * n + 0.2 * full * (1 - last) - 0.2 * last + 0.12 * jolt * (1 - n);
  P.L0 = P.L1 = mix(REST, 3.78, tween(u, 0, 0.2)) - (3.78 - SHORT) * n;
  P.ry = 0.34 * sin(a) * wig;
  P.x = 0.22 * sin(a) * wig;
  P.rz = -0.1 * sin(a) * wig;
  P.rx = 0.2 * tween(u, 0, 0.2) * (1 - n) - 0.42 * n - 0.06 * jolt - 0.3 * last;
  P.z = -0.12 * n;
  for (const i of LEGS) step(P, i, u, 0.1 + 0.28 * i, 0.34 + 0.28 * i, HOME, APART, 0.22);
  P.h += 1.15 * push * P.calm;
  P.L0 += 0.95 * push * P.calm;
  P.L1 += 0.95 * push * P.calm;
  P.rx += 0.3 * push * P.calm;
  P.shake = 0.9 * hang + 0.8 * last;
  jets(P, 0.25 * jolt + 0.3 * hang + 0.9 * full * (1 - 0.7 * push));
  // Full, and it only gets worse: the body first, knees and pad after it, in the end the boots chatter.
  P.rx += 0.055 * full * buzz(u);
  P.tz = 0.035 * full * buzz(u, 0.02, 8.3);
  P.kn += 0.13 * full * (1 + buzz(u, 0.04));
  P.seam = 0.25 * n + 0.75 * hang;
  P.pad = 0.25 * jolt + 0.22 * full * buzz(u, 0.05) + 0.3 * last + 0.45 * bang - 0.2 * push;
  P.rat = 0.4 * jolt + 0.9 * full;
  for (const i of LEGS) {
    const c = tween(full, 0.25, 0.8) * (1 - last) * max(0, sides[i] * buzz(u, 0.03, 7));
    if (c > 0) put(P, i, { y: 0.05 * c, p: -0.09 * c });
  }
  F.mood = u < 0.84 ? 'smug' : n < 0.95 ? 'grit' : u < 2.42 ? 'rage' : 'manic';
  F.up = u < 0.84 ? 0 : hang;
  F.brow = u < 0.84 ? -0.6 : -1;
  F.look = -0.5 * sin(a) * wig;
  F.glow = P.seam * 0.8;
}

// Up he shoots, steam behind him, slower and slower; hangs there; and falls. How high his middle is over where it left the floor.
const HIGHEST = 9.3,
  TALL = 8.1; // his middle over his soles, legs long
const flight = (u) =>
  u < TOP ? HIGHEST * (1 - (1 - (u - OFF) / (TOP - OFF)) ** 3) : HIGHEST * (1 - ((u - TOP) / (HIT - TOP)) ** 2);
// First he jumps, then he thinks: his legs run on nothing, his shadow runs with him. A look around, a look down. Oh. Then he likes it.
function inTheSky(P, u) {
  const { F } = P,
    run = span(u, 0.34, 1.1, 0.2),
    look = tween(u, 0.56, 0.7) * (1 - tween(u, 1.22, 1.36)),
    fall = tween(u, 1.12, 1.4),
    a = (u - 0.3) * 17,
    tuck = 0.3 * run;
  P.gx = P.sx;
  P.gz = P.sz;
  P.h = TALL - tuck;
  P.gy = max(0, flight(u) + tuck);
  P.rx = -0.3 * beat(u, OFF, 0.2, 0.28, 0.5) + 0.5 * look + 0.25 * fall;
  P.rz = 0.2 * sin(a / 2) * run;
  P.pad = 0.35 * beat(u, OFF, 0.16, 0.2, 0.4) - 0.3 * fall;
  P.rat = 0.5 * fall;
  const toes =
    0.9 * tween(u, OFF, 0.18) * (1 - tween(u, 0.34, 0.5)) - 0.35 * tween(u, 1.1, 1.3) * (1 - tween(u, 1.46, 1.56));
  for (const i of LEGS) {
    const n = LEG[i],
      s = a + i * PI;
    P[n.z] = 1.5 * sin(s) * run;
    P[n.y] = 0.8 * max(0, cos(s)) * run;
    P[n.p] = toes + 0.55 * cos(s) * run;
    P[n.L] -= 0.7 * run;
    P[n.x] = WIDE + 0.35 * fall * (1 - tween(u, 1.44, 1.58));
  }
  F.mood = u < 0.5 ? 'bellow' : u < 0.72 ? 'smug' : u < 1.24 ? 'shock' : 'manic';
  F.look = look * max(-1, min(1, P.sx / 1.5));
  F.up = u < 0.5 ? 1 : -look - fall;
  F.brow = u < 0.5 ? 0 : 0.9 * look;
}
// It makes up its mind before he does: where it stops, he lands.
function shadow(P, u) {
  let i = 0;
  while (i < SHADOW.length - 2 && u > SHADOW[i + 1][0]) i++;
  const [a, b] = [SHADOW[i], SHADOW[i + 1]],
    k = tween(u, a[0], b[0]);
  P.sx = mix(a[1], b[1], k);
  P.sz = mix(a[2], b[2], k);
  P.sk = 0.75 * tween(u, 0.3, 0.5);
  P.sr = mix(0.5, 2.6, tween(u, 0.4, 1.48) ** 1.4);
}
function touchDown(P, u) {
  const { F } = P,
    s = u - HIT,
    d = tween(s, 0, 0.1);
  P.gx = LAND[0];
  P.gz = LAND[1];
  P.h = mix(TALL, 1.4, d) + 0.25 * sin(s * 40) * exp(-s * 14);
  P.L0 = P.L1 = mix(5.35, SHORT, d);
  P.rx = 0.25 * (1 - d) + 0.2 * d;
  P.pad = 0.8 * d * (1 - tween(s, 0.14, 0.3));
  P.rat = 1 - tween(s, 0.1, 0.35);
  F.up = 0;
  F.mood = s < 0.14 ? 'bellow' : 'haha';
}
// The rods go off; the sky; the floor.
export function strike({ P }, u) {
  const { F } = P,
    go = tween(u, 0.02, 0.12);
  P.fx0 = P.fx1 = WIDE;
  P.L0 = P.L1 = mix(SHORT, 5.35, go);
  P.h = mix(1.52, TALL, go);
  P.rx = -0.72 * (1 - go);
  P.seam = 1 - go;
  F.mood = 'bellow';
  F.up = 1;
  jets(P, 0.8 * go * (1 - tween(u, 0.45, 0.7)));
  if (u < HIT + 0.05) shadow(P, u);
  if (u >= HIT) touchDown(P, u);
  else if (u > OFF) {
    const { h, rx } = P;
    inTheSky(P, u);
    P.h += h - TALL;
    P.rx += rx;
  }
}

// The rods are full of air. Three more, none of them his idea.
const START = { x: LAND[0], z: LAND[1], w: 0 },
  NOD = [-0.45, 0.5, 0],
  LEAN = [0.15, -0.15, 0];
function bounceAbout(P, u) {
  P.fx0 = P.fx1 = WIDE;
  let i = 0;
  while (i < 3 && u >= JUMPS[i].t + JUMPS[i].d) i++;
  const at = i ? JUMPS[i - 1] : START;
  if (u < JUMPS[min(i, 2)].t) onTheFloor(P, u, i, at);
  else inTheAir(P, u, min(i, 2), at);
}
// The rods go in and come out again.
function onTheFloor(P, u, i, at) {
  const { F } = P,
    first = i === 0,
    s = first ? tween(u, 0.16, 0.3) : u - JUMPS[i - 1].t - JUMPS[i - 1].d,
    down = first ? 1 - s : ease(s / 0.08) * (1 - ease((u - JUMPS[i].t + 0.09) / 0.09));
  P.gx = at.x;
  P.gz = at.z;
  P.gw = at.w;
  P.h = mix(5.2, 1.5, down);
  P.L0 = P.L1 = mix(5.0, SHORT, down);
  P.pad = 0.75 * down;
  P.rat = 0.7 * down;
  P.rx = first ? 0.2 * (1 - s) : 0.35 * down;
  F.mood = first ? (u < 0.12 ? 'haha' : 'shock') : 'stun';
  if (first) P.shake = 1.2 * (1 - s);
  jets(P, 0.4 * down);
  if (first) F.up = -0.6;
}
function inTheAir(P, u, i, at) {
  const { F } = P,
    b = JUMPS[i],
    k = clamp01((u - b.t) / b.d),
    out = 0.5 + 0.5 * cos(TAU * k),
    kk = mix(k, ease(k), 0.4);
  P.gx = mix(at.x, b.x, k);
  P.gz = mix(at.z, b.z, k);
  P.gw = mix(at.w, b.w, kk);
  P.gy = b.H * hop(k);
  P.h = 3.1 + 2.1 * out;
  P.L0 = P.L1 = 4.0 + 1.0 * out;
  F.mood = i === 1 ? 'bellow' : 'shock';
  F.up = 0.5;
  F.brow = 1;
  for (const j of LEGS)
    put(P, j, {
      z: 0.9 * sin(k * 15 + j * PI) * sin(PI * k),
      p: 0.5 * sin(PI * k) + 0.4 * sin(k * 15 + j * PI) * sin(PI * k),
      x: WIDE * (1 - sin(PI * k)),
    });
  P.rx = NOD[i] * sin(PI * k);
  P.rz = LEAN[i] * sin(PI * k);
  if (i === 2) {
    const f = tween(k, 0.12, 0.94);
    P.rx = PI * f;
    P.h = mix(5.2, 1.0, ease(k));
    for (const j of LEGS)
      put(P, j, {
        po: tween(k, 0.05, 0.3),
        al: -PI * f + 0.2 * sides[j] * sin(PI * k),
        re: mix(4.3, 7.4, tween(k, 0.1, 0.8)),
        L: 5.0,
      });
    F.mood = 'shock';
  }
}
// On his head, both legs in the air. The air goes out of the rods; the boots come down left and right of his face.
function onHisHead(P, u) {
  const { F } = P,
    s = u - HEAD,
    r = exp(-s * 1.7);
  P.h = 0;
  P.gw = 3 * PI;
  P.rx = PI + 0.13 * sin(s * 10) * r;
  P.pad = 0.9 * beat(s, -0.02, 0.03, 0.09, 0.3) + 0.3;
  let clap = 0;
  for (const j of LEGS) {
    const c = CLAP[j],
      sag = tween(u, 4.0 + 0.1 * j, c - 0.22),
      d = clamp01((u - c + 0.3) / 0.3) ** 1.8,
      wob = 0.2 * tween(s, 0, 0.2) * sin(s * 10 + 1.4 * j) * r + 0.06 * sin(u * 16 + j * 2) * sag * (1 - d);
    clap += beat(u, c - 0.01, c + 0.03, c + 0.06, c + 0.24);
    put(P, j, {
      po: 1 - tween(d, 0.3, 0.95),
      y: 1.3 * (1 - tween(d, 0.62, 1)),
      al: (wob - PI) * (1 - d) - 0.45 * d,
      re: mix(7.4, 3.3, sag),
      L: mix(5.0, 3.5, sag),
      z: -1.05,
      x: 0.12,
      jet: 0.7 * span(u, 4.0, c - 0.25, 0.1),
    });
  }
  P.rz =
    0.09 *
    (beat(u, CLAP[0], CLAP[0] + 0.05, CLAP[0] + 0.08, CLAP[0] + 0.3) -
      beat(u, CLAP[1], CLAP[1] + 0.05, CLAP[1] + 0.08, CLAP[1] + 0.3));
  P.rat = clap;
  P.pad += 0.3 * clap;
  P.dizzy = beat(s, 0.05, 0.3, 1.0, 1.5);
  F.mood =
    s < 0.7
      ? 'stun'
      : u < CLAP[0] - 0.25
        ? 'dazed'
        : until(
            u,
            'shock',
            CLAP[0] + 0.12,
            'idle',
            CLAP[1] - 0.02,
            'shock',
            CLAP[1] + 0.14,
            'idle',
            HEAVE,
            'grit',
            HEAVE + 0.28,
            'stun',
            OVER - 0.06,
            'grit',
          );
  F.look = beat(u, 4.94, 5.0, 5.1, 5.16) - beat(u, 5.4, 5.46, 5.6, 5.66);
  F.up = u > 4.2 && u < CLAP[0] - 0.2 ? -1 : 0;
  F.brow = 0.7;
  if (u > HEAVE && u < OVER) heave(P, u - HEAVE);
}
// He presses himself up on his legs, head still down. They let go again.
function heave(P, s) {
  const up = beat(s, 0, 0.2, 0.24, 0.32),
    plop = beat(s, 0.28, 0.33, 0.35, 0.48);
  P.h = 1.5 + up;
  P.kn = 0.6 * up;
  P.rx += 0.22 * up - 0.08 * plop;
  P.pad += 0.4 * plop - 0.3 * up;
  P.rat += plop + 0.4 * up;
  P.F.mood = s > 0.28 && s < 0.44 ? 'stun' : 'grit';
}
// A push: up he goes, half a turn, and swings round on his axle on the way, as if it had been the plan.
function getUp(P, u) {
  const { F } = P,
    HOP = 0.56,
    k = clamp01((u - OVER - 0.1) / HOP),
    l = u - OVER - 0.1 - HOP,
    go = ease(k),
    dip = beat(u, OVER, OVER + 0.08, OVER + 0.1, OVER + 0.2),
    sq = beat(l, -0.02, 0.07, 0.1, 0.32);
  P.gw = 3 * PI + PI * go;
  P.gy = 1.7 * hop(k);
  P.rx = PI + PI * tween(k, 0.05, 0.9) + (l > 0 ? 0.45 * sin(l * 9) * exp(-l * 4) : 0);
  P.h = mix(1.9, HIGH, tween(k, 0, 0.35)) + 0.5 * hop(k) - 0.5 * sq;
  P.pad = 0.3 * (1 - go) + 0.5 * dip + 0.4 * sq;
  P.L0 = P.L1 = mix(3.5, REST, tween(k, 0, 0.3)) + 0.5 * hop(k) - 0.4 * sq;
  for (const j of LEGS)
    put(P, j, { po: 0, x: 0.12 * (1 - go), z: -1.05 * (1 - go), p: 0.6 * hop(k) * (1 - k), jet: 0 });
  F.mood = k < 0.7 ? 'grit' : 'smug';
  F.brow = -0.3;
  F.look = 0;
  P.rat = 0.6 * sq;
  const tic = beat(u, 6.74, 6.78, 6.8, 6.94);
  if (u > 6.72) {
    P.h += 0.7 * tic;
    both(P, { y: 0.4 * tic });
    F.mood = 'shock';
    F.up = -0.8;
  }
}
export function recover({ P }, u) {
  if (u < HEAD) {
    bounceAbout(P, u);
    return;
  }
  onHisHead(P, u);
  if (u > OVER) getUp(P, u);
}
