// How it ends: he hides, he helps, he comes apart.
import * as T from 'three';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { a1, a2, bounce, cOf, head, way } from './balls.js';
import { PIN, broken, lie } from './clips-bare.js';
import { BALL } from './model.js';
import { B0, DIM, TAU, mod } from './numbers.js';
import { cue, hand, hang, lies, lift, roll } from './pose.js';
import { BUMP, STEP, TOTAL } from './times.js';
const { PI, abs, cos, exp, floor, max, sin } = Math;

// Down goes his face until it sees nothing but the floor, one flat hand before eyes and mouth. Then the chin comes up a little and two fingers open. Nobody hits? The hand sinks, he rolls upright.
export function surrender(him, u, T0) {
  const { P } = him,
    { t, F, calm } = P;
  P.gold = 1;
  P.turns = T0;
  broken(P);
  P.lid = 1.1;
  P.balls = lie();
  const c = ease(u / 0.42),
    chin = ease((u - 1.4) / 0.3),
    peek = ease((u - 1.55) / 0.2) * (1 - ease((u - 2.55) / 0.2)),
    up = ease((u - 2.6) / 0.95),
    sink = ease((u - 2.55) / 0.6),
    fear = c * (1 - up);
  P.stance = fear;
  P.rx = mix(0.95 * c, 0.5, chin);
  P.rx = mix(P.rx, 0.03, up);
  P.y = mix(-0.6 * c, -0.46, chin);
  P.y = mix(P.y, -0.14, up);
  P.ry = 0.16 * c * (1 - chin) + 0.1 * chin * (1 - up);
  P.rz = -0.08 * fear;
  roll(P, mix(mix(-1.15 * c, -0.95, chin), -0.6, up));
  P.shake = 0.45 * fear * (1 - 0.6 * peek) * calm;
  for (const i of [0, 1]) {
    lift(P, i, 0.045 * abs(sin(t * 31 + i * 1.3)) * fear * calm, 0.02 * sin(t * 37 + i) * fear * calm);
    P['w' + i] += (i ? 1 : -1) * -0.12 * fear;
  }
  // He shivers in short bouts, ten a second, the hand a little later; between them he holds his breath.
  const bout =
      (beat(u, 0.42, 0.5, 0.74, 0.84) +
        0.8 * beat(u, 1.0, 1.06, 1.26, 1.36) +
        0.5 * beat(u, 1.86, 1.94, 2.1, 2.2) +
        0.35 * beat(u, 2.5, 2.56, 2.7, 2.85)) *
      calm,
    q = u * 10 * TAU,
    late = sin(q - 2.5) * bout;
  P.rx += 0.022 * sin(q) * bout;
  P.rz += 0.014 * sin(q + 0.8) * bout;
  P.shake += 1.2 * bout;
  hang(P, 1);
  hand(
    P,
    'b',
    c * (1 - ease((u - 3.0) / 0.65)),
    [mix(-0.98, -1.75, sink) + 0.05 * late, mix(3.98 - 0.3 * peek, 2.75, sink) + 0.04 * late, mix(2.02, 2.15, sink)],
    [mix(0.97, 0.55, sink), mix(0.22, 0.45, sink), mix(0, 0.5, sink)],
    [0.05, mix(0, -0.7, sink), mix(1, 0.6, sink)],
    0.05,
    { spread: 0.42 * peek, thumb: 0 },
  );
  F.mood = u > 3.55 && u < 3.68 ? 'blink' : 'shock';
  F.brow = 1;
  F.look = peek > 0.3 ? 0.35 + 0.5 * sin((u - 1.75) * 7) : up > 0.4 ? 0.25 * sin(u * 2.1) : -0.2;
  F.up = peek > 0.3 ? 0.9 : up > 0.3 ? 0.25 : -0.4;
  cue(P, 'fold', u > 0.2);
}
// The slide: hand down, up you go, over his brow, round the back, off the end, and again.
export function helps(him, u, T0) {
  const { P } = him,
    { F } = P;
  P.gold = 1;
  P.turns = floor(T0); // whole turns: the crank stands the same however often he starts anew
  broken(P);
  P.lid = 0.02; // shut, or it lies outside the picture
  P.balls = (i, o) =>
    i ? o.set(-5.7 * cos(-0.55 + i * 0.17), BALL, 1.0 + 5.7 * sin(-0.55 + i * 0.17)) : o.set(-1.6, BALL, 5.7);
  P.kids = u;
  P.stance = 1;
  const s = mod(u, STEP);
  // Four little ones, three ways up: most of them with one good push; the second is heavy, he sinks back half way and has to heave again; the third gets a toss at the top.
  const at = [-2.35, 0.55, 2.35],
    top = [-0.45, 6.75, 1.75],
    n = floor(mod(u, TOTAL.helps) / STEP),
    rise = (x) =>
      n === 1
        ? 0.5 * ease(x / 0.24) -
          0.17 * beat(x, 0.2, 0.32, 0.36, 0.48) +
          0.5 * (1 - (1 - clamp01((x - 0.36) / 0.26)) ** 2)
        : 1 - (1 - ease(x / 0.62)) ** 1.35,
    step = beat(s, 0.17, 0.23, 0.27, 0.42),
    dn = ease((s - 1.12) / 0.5),
    k = rise(s - 0.31),
    h = k * (1 - dn),
    b = rise(s - 0.24) * (1 - ease((s - 1.16) / 0.5)),
    hopOff = beat(s, 0.9, 0.94, 0.95, 1.1),
    toss = n === 2 ? beat(s, 0.84, 0.93, 0.96, 1.12) : 0,
    load = n === 1 ? beat(s, 0.46, 0.56, 0.64, 0.78) : 0;
  hand(
    P,
    'b',
    1,
    [
      mix(at[0], top[0], h) - 1.5 * hop(h),
      mix(at[1] + 0.35, top[1], h) - 0.24 * step - 0.13 * hopOff * (n === 2 ? 0 : 1) + 0.3 * toss,
      mix(at[2], top[2], h) + 0.5 * hop(h),
    ],
    [mix(0.35, 0.8, h), -0.05, mix(0.9, 0.1, h)],
    [mix(0, 0.35, beat(s, 0.8, 0.95, 1.02, 1.2)), -1, 0],
    0.12,
    { hold: 1, palm: 1, thumb: 0 },
  );
  P.rx = 0.26 * (1 - b) - 0.06 * b + 0.07 * step + 0.08 * load - 0.08 * toss;
  P.y = -0.34 * (1 - b) + 0.08 * b - 0.16 * step - 0.2 * load + 0.2 * toss;
  P.rz = 0.11 * (1 - b) - 0.05 * b + 0.05 * step + 0.09 * load;
  P.ry = -0.12 * (1 - b) + 0.05 * b;
  P.p0 -= 0.05 * step + 0.08 * load;
  if (load > 0.3) F.brow = -0.5;
  const over = s > 0.95 ? clamp01((s - 0.95) / 0.5) : s < 0.1 ? 1 : -1;
  F.mood = s > 0.9 && s < 1.5 ? 'haha' : load > 0.3 ? 'grit' : 'chuckle';
  F.look = over >= 0 ? mix(-0.1, -1, over) : -0.6 * (1 - h) - 0.2 * h;
  F.up = over >= 0 ? 0.9 : mix(-0.8, 0.8, h);
  F.brow = 0.7;
  // The heavy one takes the careful one along: that shakes him, and he laughs.
  const bump = beat(u, BUMP, BUMP + 0.05, BUMP + 0.09, BUMP + 0.4);
  P.rz -= 0.09 * bump;
  P.y -= 0.1 * bump;
  if (u > BUMP && u < BUMP + 0.16) F.mood = 'shock';
  else if (u > BUMP && u < BUMP + 0.55) F.mood = 'haha';
  cue(P, 'whee' + floor(u / STEP), s > 2.4 % STEP);
  cue(P, 'bump', u > BUMP);
}
// Only the gold one goes straight up, stays away for a while, and comes down where it always lies: in the cup on his head, wherever that lies now.
const AWAY = 1.2;
function goldFalls({ J: { body } }, s, from, o) {
  a1.copy(DIM).sub(B0).applyQuaternion(body.quaternion).add(body.position);
  const k = clamp01(s / AWAY);
  o.lerpVectors(from, a1, ease(k));
  if (k < 1) o.y = mix(from.y, a1.y, k) + 8 * hop(k);
  else o.y += bounce(s - AWAY, 0, 9, 0.42)[0];
  return o;
}
// Where ball i flies when he bursts.
function everywhere(him, s, i, o) {
  const { P } = him,
    a = i * 2.4,
    R = 3.8 + 0.6 * i,
    e = 1 - exp(-1.7 * s),
    up = 9 + 5 * abs(sin(i * 1.3)),
    [y] = bounce(s, 4, up, 0.55);
  if (i) way(him, cOf(P, i, P.turns), a2);
  else return goldFalls(him, s, head(him, a2), o);
  a2.y = 0;
  o.lerpVectors(a2, a1.set(sin(a) * R, 0, cos(a) * R), e);
  o.y = BALL + y;
  return o;
}
// Where each piece comes to rest and how it gets there: [piece, x, z, how it lies, how fast it goes up, about which axis it turns, how often].
const PIECES = [
  ['body', 0.2, -0.2, lies(-0.32, 0.25, 0), 15, [0.3, 0, 1], 1],
  ['crown', -3.4, -2.4, lies(0.03, 0.9, 0.16), 17, [1, 0, 0.2], 1],
  ['tube', 3.4, -2.3, lies(PI / 2 + 0.055, 1.35, 0), 19, [1, 0, 0], 1],
  ['crank', -3.9, 2.7, lies(0, 0.5, 1.2), 20, [0, 1, 1], 2],
  ['latch', 3.6, 3.2, PIN.lie, 22, [1, 0, 0], 3],
  ['treadL', 2.9, 2.4, lies(0, 0.7, 0), 13, [1, 0, 0], 1],
  ['treadR', -3.6, 1.4, lies(0, 0.3, PI / 2), 16, [1, 0, 0.2], 1],
  ['slideL', 1.5, 3.9, lies(PI / 2, 0.5, 0), 19, [1, 0, 0], 2],
  ['slideR', -2.2, -2.7, lies(PI / 2, 1.5, 0), 17, [1, 0, 0], 2],
  ['shankL', 3.4, 0.6, lies(PI / 2, 2.2, 0), 21, [1, 0, 0], 2],
  ['shankR', -3.6, -2.2, lies(PI / 2, 0.4, 0), 18, [1, 0, 0], 2],
  ['upper', -1.0, -4.4, lies(PI / 2, 2.0, 0), 18, [1, 0, 0], 1],
  ['fore', -0.6, 4.6, lies(PI / 2, 0.9, 0), 20, [1, 0, 0], 2],
  ['hand', -2.3, 4.4, lies(-PI / 2 + 0.25, 0.4, 0), 21, [1, 0, 0], 2],
].map(([n, x, z, lie, up, spin, turns]) => ({ n, to: new T.Vector3(x, 0, z), lie, up, spin, turns }));
// Too many turns. All of them, everywhere.
export function die(him, u, T0) {
  const { P } = him,
    { t, F, calm } = P,
    B = 0.9,
    k = clamp01(u / B),
    s = u - B;
  P.turns = T0 + 3 * k * k * u;
  P.shake = (0.5 + 2 * k * k) * calm;
  P.rattle = 1;
  P.bump = 0.2 + 0.7 * k;
  P.lid = (0.2 + 0.7 * k) * abs(sin(t * 29));
  P.rx = -0.24 * snap(u, 0.05, 0) * (1 - k) - 0.12 * k;
  P.rz = 0.1 * sin(u * 27) * k * calm;
  P.y = -0.25 * beat(k, 0, 0.2, 0.35, 0.7) + 0.3 * k * k;
  P.aim = 0.12 * sin(u * 31) * k;
  for (const i of [0, 1]) lift(P, i, (0.1 + 0.25 * k) * max(0, sin(u * 34 + i * PI)) * ease(k * 3) * calm, -0.1 * k);
  hand(
    P,
    'b',
    ease(u / 0.2),
    [-2.44 - 0.04 * abs(sin(u * 40)), 4.74 + 0.08 * sin(u * 40), 0.95],
    [0.1, 1, 0.04],
    [-1, 0.12, 0.1],
    0.45,
    { spread: 0.3 },
  );
  P.crack = ease(k * 1.3 - 0.15);
  F.glow = k;
  F.mood = k < 0.35 ? 'stun' : 'shock';
  F.brow = 1;
  if (s <= 0) return;
  cue(P, 'burst', true);
  P.crack = P.shake = P.bump = P.rattle = 0;
  F.glow = 0;
  F.mood = 'ko';
  P.dead = 1;
  P.lid = 1.1 * ease(s * 5);
  P.turns = T0 + 3 * B;
  for (const f of PIECES) P.fl.push({ ...f, t: s });
  P.gold = 1;
  P.balls = (i, o) => everywhere(him, s, i, o);
  for (let i = 0; i < 4; i++) cue(P, 'rain' + i, s > 0.5 + 0.14 * i);
  cue(P, 'home', s > AWAY);
}
