// Hit, frightened, or without his drum.
import * as T from 'three';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap, thrown } from '../../kit/fall.js';
import { rest } from './clips-idle.js';
import { TR, TY } from './numbers.js';
import { SOLID, both, cue, fling, fresh, put, seat, turn } from './pose.js';
const { PI, abs, cos, exp, floor, max, min, sin, sqrt } = Math;

export function gasp(him, s) {
  const { P } = him,
    { F } = P;
  // His jaw drops: the plunger falls out of its dock and swings on the cable. The tail stands up like an exclamation mark.
  const d = snap(s, 0.08, 0.2),
    tail = ease((s - 0.05) / 0.12),
    late = ease((s - 0.09) / 0.17),
    curl = beat(s, 0, 0.04, 0.05, 0.13),
    back = ease((s - 0.86) / 0.2),
    w = d * (1 - back);
  P.wind = 0.4 * curl + (-0.92 + 0.12 * sin((s - 0.17) * 26) * exp(-max(0, s - 0.17) * 7)) * tail * (1 - back);
  P.whip = 1.1 * (tail - late) + 0.5 * (1 - tail) * curl;
  P.ta = mix(0.3 - 0.12 * curl, 0.95, tail * (1 - back));
  P.y = 0.3 * w;
  P.rx = -0.12 * w;
  P.hx = -0.06 - 0.1 * w;
  both(P, 0, 0, 0.42 * ease(s / 0.08) * (1 - back));
  P.hang = ease(s / 0.05) * (1 - ease((s - 0.98) / 0.1));
  P.hangL = 1.55 * min(1, (s / 0.2) ** 2) * (1 - back) + 0.09 * abs(sin(s * 22)) * exp(-s * 7);
  P.sq = 0.12 * sin(s * 30) * exp(-s * 5);
  F.mood = 'shock';
  F.brow = 0.9;
  cue(P, 'drop', s > 0.2);
  cue(P, 'dock', s > 1.02);
}
export function panic(him) {
  const { P } = him,
    { t, F, calm } = P;
  const beats = t * 24;
  P.rz = 0.09 * sin(beats) * calm;
  P.x = 0.3 * sin(t * 6.1);
  P.ry = 0.35 * sin(t * 6.1);
  P.hy = 0.5 * sin(t * 8.7);
  P.y = 0.12;
  P.wind = -0.55;
  P.ta = 0.3;
  P.ty0 = -0.7;
  P.tr = -0.2;
  P.wag = 0.8 * calm;
  P.wagf = 15;
  P.poke = 0.75 * max(0, sin(t * 19)) ** 2 * calm;
  P.sq = 0.2 * sin(t * 19 + 1);
  for (const i of [0, 1]) {
    const q = sin(beats + i * PI),
      a = calm * ease((q - 0.2) / 0.6);
    put(P, i, 0.32 * a, 0.5 * calm * sqrt(max(0, q)), 0.4 * a);
  }
  F.mood = 'shock';
  F.brow = 1;
  F.look = sin(t * 8.7);
  cue(P, 'pop' + floor(t * 3.02), true);
}
export function ouch(him, s) {
  const { P, asked } = him,
    { F } = P;
  const r = snap(s, 0.05, 0) * (1 - ease((s - 0.14) / 0.36)),
    a = asked.extra?.from ?? 0,
    e = sin(a) >= 0 ? 1 : -1;
  P.rx = 0.06 - 0.28 * r;
  P.z = -0.25 * r;
  P.rz = 0.15 * r * e;
  P.hx = -0.06 - 0.4 * r * abs(cos(s * 17));
  P.hy = 0.4 * r * e;
  P.hz = 0.2 * r * e;
  P.wind = -0.75 * r * cos(s * 12);
  P.poke = 0.7 * beat(s, 0, 0.06, 0.12, 0.3);
  P.sq = 0.25 * r * sin(s * 50);
  P.y = 0.06 * r;
  F.mood = s < 0.32 ? 'stun' : 'dazed';
}
export function dizzy(him, u) {
  const { P } = him,
    { t, F, calm } = P;
  // He sits, the plunger hangs out and goes round, and the tail draws circles in the air.
  const down = ease(u / 0.24),
    up = ease((u - 2.02) / 0.3),
    w = down * (1 - up),
    q = u * 6.6;
  P.z = -0.5 * w;
  seat(P, w, P.z, sin(t * 7) * exp(-u));
  P.y = 0.5 * hop(clamp01(u / 0.24)) * (1 - up) + 0.3 * hop(up);
  P.rx = w * (-0.05 + 0.1 * cos(q) * calm) + 0.06 * (1 - w);
  P.rz = 0.13 * w * sin(q) * calm;
  P.hx = 0.12 * w + 0.16 * w * cos(q - 0.7);
  P.hz = 0.26 * w * sin(q - 0.7);
  P.hang = w;
  P.hangL = 0.62;
  P.swx = 0.75 * w * sin(q - 1.4);
  P.swz = 0.5 * w * cos(q - 1.4) + 0.3;
  P.wind = w * (0.05 + 0.22 * sin(q));
  P.ty0 = TY + w * (0.12 + 0.2 * sin(q + 0.6));
  P.tr = TR + w * (-0.22 + 0.14 * cos(q + 0.6));
  P.ta = 0.3 + 0.25 * w;
  P.sad = w;
  P.crook = w * (0.8 + 0.2 * sin(q));
  P.dizzy = w;
  F.mood = u < 0.5 ? 'stun' : 'dazed';
  F.look = sin(q) * w;
  F.up = cos(q) * w;
  cue(P, 'seat', u > 0.24 && w > 0.5);
}
// ---- broken: pin, drum and plunger lie where they came to rest
const PIN = { to: new T.Vector3(3.3, 0, 1.2), lie: turn(0, 0.6, 0) },
  PLUG = { to: new T.Vector3(1.5, 0, 3.7), lie: turn(-0.62, -0.6, 0) };
export const gone = (him, drum = 9, pin = 9) => {
  const { P } = him;
  P.off = 2;
  const [h, , n] = thrown(drum, 1.98, 4);
  P.dropY = drum > 5 ? 0 : h;
  P.fall = drum > 5 ? 1 : ease(drum / 0.22);
  P.run = ease((drum - 0.16) / 1.5);
  P.fly = 1 - ease((drum - 0.1) / 0.3);
  if (him.lost === null) fling(P, 'pin', pin, PIN.to, PIN.lie, 15, [0, 1, 0], 3);
  fling(P, 'plug', drum, PLUG.to, PLUG.lie, 5, [1, 0, 0], 0);
  for (let i = 1; i < 3; i++) cue(P, 'clang' + i, n >= i && drum < 3);
};
// The pin has just gone: for `wait` seconds the drum sags on its other bearing and rattles, then it drops out and rolls away. `age` = seconds since.
export const falling = (him, age, wait) => {
  const { P } = him;
  if (age >= wait) gone(him, age - wait, age);
  else if (him.lost === null) fling(P, 'pin', age, PIN.to, PIN.lie, 15, [0, 1, 0], 3);
  P.droop = 0.3 * snap(age, 0.07, 0.35, 34, 9) * (age < wait + 0.6 ? 1 : 0);
  cue(P, 'pin', him.lost === null && age < 3);
  cue(P, 'drumdrop', age > wait && age < 3);
};
// What is left to attack with: a look at the drum, then the tail over his head, three clicks, sproing. The same story as in the second half of Disarmed. Then he has to pick it up again.
const LONGEST = 6.05; // so far Disarmed goes
export function tailOnly(him, u) {
  const v = u + 0.76,
    s = v - LONGEST;
  disarmed(him, min(v, LONGEST));
  if (s <= 0) return;
  const a = him.P, // how he stands at the end of it
    k = ease((s - 0.85) / 0.45),
    look = beat(s, 2.2, 2.4, 3.3, 3.55);
  a.roll = mix(14.4, 3.6, ease(s / 0.85));
  a.y -= 0.1 * abs(sin(s * 11)) * (1 - k);
  a.hy = 0.5 * ease(s / 0.2);
  a.hx += 0.1 * ease(s / 0.2);
  const P = (him.P = fresh());
  P.t = a.t;
  P.calm = a.calm;
  rest(him, 0);
  for (const n in a) if (typeof a[n] === 'number' && !SOLID.has(n)) P[n] = mix(a[n], P[n], k);
  P.roll = a.roll;
  P.sad = k < 0.5 ? 1 : 0;
  for (const n of ['off', 'run', 'fall', 'fly', 'dropY', 'droop']) P[n] = a[n];
  P.fl = a.fl;
  P.on = a.on;
  P.hy -= 0.75 * look;
  P.hx += 0.16 * look;
  P.ry -= 0.15 * look;
  if (k < 0.5) Object.assign(P.F, a.F, { mood: 'grit', look: 0.7 });
  else if (look > 0.3) Object.assign(P.F, { mood: 'dazed', look: -0.8, up: -0.6, brow: 1 });
  for (let i = 0; i < 3; i++) cue(P, 'click' + (i + 5), s > 0.2 + 0.25 * i);
}
// Nothing shoots, bulges or clicks into a dock without the drum.
const NOT_NOW = /^(fire|slap|whirr|drop|dock|plop|face|chin|letgo|slip[12]|pin|(pop|tug).*)$/;
/** The pin is gone (kit/burst.js took it): the drum hangs, falls and stays on the floor, whatever he does. */
export function unarmed(him) {
  const { P } = him;
  if (!P.off && him.asked.phase !== 'die') falling(him, him.lost, 0.3);
  for (const n in P.on) if (NOT_NOW.test(n)) delete P.on[n];
  P.poke = P.hang = P.stuck = P.hook = 0;
}
const DROP = 0.5, // the drum falls out
  WHIP = 3.46, // and the tail goes off
  // [when, how much tighter]
  CLICKS = [
    [2.52, 0.18],
    [2.78, 0.3],
    [3.04, 0.52],
  ];
export function disarmed(him, u) {
  const { P } = him,
    { F } = P;
  // The pin flies. The drum hangs by one bearing ... and is off, unrolling everything he has.
  const hit = snap(u, 0.05, 0) * (1 - ease((u - 0.14) / 0.4));
  falling(him, him.lost === null ? u : max(him.lost, u), DROP);
  if (u < DROP) P.poke = 0.1 * abs(sin(u * 40));
  P.rz = 0.16 * hit;
  P.hx = -0.06 - 0.3 * hit;
  P.hz = 0.2 * hit;
  P.wind = -0.6 * hit * cos(u * 14);
  P.y = 0;
  F.mood = 'stun';
  if (u > DROP) {
    const look = beat(u, 0.72, 0.9, 1.9, 2.1),
      k = ease((u - 0.9) / 1.0),
      th = clamp01((u - 2.02) / 0.42) * (1 - ease((u - WHIP) / 0.1)),
      lo = ease((u - 5.15) / 0.4);
    P.hy = mix(-0.2, -0.75, k) * look;
    P.ry = -0.22 * k * look;
    P.hx = -0.06 + 0.2 * look;
    P.rx = 0.06 + 0.1 * look;
    P.hz = 0.1 * look;
    F.look = -0.8 * look;
    F.up = -0.8 * look;
    F.mood = u < 1.6 ? 'shock' : u < 2.1 ? 'dazed' : 'rage';
    F.brow = u < 2.1 ? 1 : -1;
    windUp(P, u, th);
    if (u > WHIP) sproing(P, u, lo);
  }
}
// Then the tail has to do it. Up over his head, wound to the last click ...
function windUp(P, u, th) {
  const { F } = P;
  let g = 0,
    jolt = 0,
    tilt = 0;
  CLICKS.forEach(([c, w], i) => {
    g += w * snap(u - c, 0.07, 0.22);
    jolt += (0.6 + 0.3 * i) * beat(u, c, c + 0.05, c + 0.06, c + 0.17);
    tilt +=
      (i % 2 ? -1 : 1) * (0.1 + 0.07 * i) * ease((u - c) / 0.07) * (1 - ease((u - c - 0.24) / 0.07) * (i < 2 ? 1 : 0));
    cue(P, 'click' + i, u > c);
  });
  if (u > 2.02) {
    const last = ease((u - 3.2) / 0.08);
    P.claw = th;
    P.load = g;
    P.wind = 0.6 * th;
    P.y = (0.18 - 0.85 * g - 0.12 * jolt) * th;
    P.rx = 0.06 + (0.3 - 0.5 * g) * th;
    P.hx = -0.06 + (-0.3 + 0.42 * g - 0.1 * jolt) * th;
    P.hz = tilt * th;
    P.rz = -0.4 * tilt * th;
    P.knees = 0.3 * g * th;
    P.shake = 1.5 * last * th;
    F.glow = 0.7 * g * th;
    F.mood = u < 2.5 ? 'rage' : u < 3.2 ? 'grit' : 'manic';
    both(P, 0, 0, 0.3 * th * (1 - g), 0.0);
  }
}
// ... SPROING. It has never been the same since. It stands there a moment, quivering, then it topples from the root; the middle hits first, the end slaps down after it.
function sproing(P, u, lo) {
  const { F } = P,
    loaded = { ...P },
    s = u - WHIP,
    r = exp(-s * 5),
    still = ease((s - 0.4) / 0.12),
    FALL = 0.6,
    HIT = FALL + 0.52,
    f = clamp01((s - FALL) / 0.52) ** 2.1,
    slap = s - HIT - 0.06,
    bump = beat(s, HIT - 0.01, HIT + 0.04, HIT + 0.06, HIT + 0.24);
  P.wind = -0.92 + 0.12 * still + 0.14 * f + 0.8 * sin(s * 34) * r * (1 - still) + 0.05 * sin(s * 70) * still * (1 - f);
  P.ta = mix(mix(0.8, 1.2, still), 0.25, f);
  P.ty0 = -0.4 * (1 - still) + 0.4 * sin(s * 17) * r * (1 - still);
  P.tr = -1.8 * f;
  P.wag = 0.9 * r;
  P.wagf = 17;
  P.limp = clamp01((s - HIT + 0.02) / 0.2);
  P.flip = 0.5 * hop(clamp01(slap / 0.17));
  P.kink = 1 + 0.35 * sin(slap * 25) * exp(-max(0, slap) * 6) * (slap > 0 ? 1 : 0);
  P.y = 0.3 * beat(s, 0, 0.06, 0.1, 0.3) - 0.22 * lo - 0.22 * bump;
  const see = beat(s, 1.26, 1.42, 1.9, 2.12),
    hark = ease((s - FALL) / 0.1) * (1 - ease((s - 1.2) / 0.1));
  P.rx = -0.14 * beat(s, 0, 0.06, 0.2, 0.5) + 0.06 + 0.12 * lo - 0.2 * bump;
  P.z = -0.12 * bump;
  P.hy = 0.95 * see;
  P.ry = 0.25 * see;
  P.hx = -0.06 - 0.1 * see + 0.2 * lo * (1 - see) + 0.12 * bump;
  P.hz = -0.12 * see + 0.08 * lo;
  F.mood = s < HIT ? 'shock' : s < 1.95 ? 'stun' : 'sleepy';
  P.sad = lo;
  F.look = 0.9 * max(see, 0.7 * hark);
  F.up = see > 0.3 ? -0.4 : -0.7 * lo;
  F.brow = 1;
  F.glow = 0;
  if (s < 0.1) for (const n of ['y', 'z', 'rx', 'hx', 'hy', 'hz', 'rz']) P[n] = mix(loaded[n], P[n], ease(s / 0.1));
  cue(P, 'sproing');
  cue(P, 'flop', s > HIT);
  cue(P, 'tipslap', slap > 0);
}
