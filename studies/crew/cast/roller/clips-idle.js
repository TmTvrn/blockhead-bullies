// Nobody fights: he stands and thumps, drives, sleeps, laughs.
// The engine: a beat that goes through all of him, and a small impatient roll to and fro.
import { PI, abs, beat, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { cue, over, reach, roll } from './pose.js';
const { floor } = Math;

export function stand(P, m) {
  const { F, t } = P,
    w = 1 - min(1, m * 2),
    b = t * 1.5 * PI,
    q = t * 0.9;
  roll(P, 0.17 * sin(q) * w);
  P.y = 0.022 * abs(sin(b));
  P.rx = -0.022 * cos(q) * w + 0.008 * sin(b * 2);
  P.pop = 0.05 * max(0, sin(b)) ** 6;
  P.lean = 0.012 * sin(b);
  P.swell = 0.012 * sin(t * 1.7);
  cue(P, 'chuff' + floor(b / (2 * PI)), sin(b) > 0.8);
  F.look = 0.5 * beat(t % 5.3, 3.1, 3.2, 3.9, 4.0) - 0.5 * beat(t % 5.3, 4.1, 4.2, 4.7, 4.8);
  P.cap = 0.02 * sin(t * 1.3);
}
// Between two rounds of Fidget, when nobody fights, the engine misses a beat. He holds his breath, sinks, and the hiccup throws all of him off the floor. Was that me? He looks up at the chimney, looks round, nobody saw it.
export function coughs(P, s) {
  if (s <= 0 || s >= 1.9) return;
  const { F, calm: w } = P,
    q = s - 0.55,
    hold = beat(s, 0, 0.35, 0.5, 0.57) * w,
    up = beat(q, 0, 0.09, 0.12, 0.25) * w,
    land = beat(q, 0.23, 0.28, 0.31, 0.46) * w,
    peek = beat(q, 0.35, 0.5, 0.75, 0.9) * w;
  P.y -= 0.17 * hold + 0.13 * land;
  P.swell += 0.09 * hold;
  P.cap += 0.13 * hold - 0.09 * up + 0.2 * land - 0.08 * peek;
  P.shake = 1.2 * hold;
  P.kick = 0.42 * up;
  P.rx += -0.09 * up + 0.05 * land - 0.07 * peek;
  P.dy += 0.55 * beat(q, 0.02, 0.14, 0.17, 0.31) * w;
  P.pop += 0.95 * beat(q, 0, 0.05, 0.1, 0.34) * w;
  P.rz += 0.06 * peek;
  cue(P, 'toot6', q > 0);
  cue(P, 'tipL', q > 0.24);
  cue(P, 'tipR', q > 0.24);
  F.mood = q < 0 ? 'grit' : q < 0.35 ? 'stun' : q < 0.95 ? 'shock' : 'smug';
  F.up = q > 0.35 && q < 0.85 ? 1 : 0;
  F.look = q < 0.35 ? 0 : q < 0.85 ? 0.6 : 0.8 * sin((q - 0.85) * 13);
}
// Dead straight, with a heave in every beat: he shoves the drum ahead, hangs back, and rolls up behind it from one wheel onto the other. He sights along the brim and corrects by a hair.
export function drive(P, m) {
  const { F, t } = P,
    w = min(1, m * 1.5),
    b = t * 2.6 * PI,
    c = sin(t * 2.4) * abs(sin((t / 2.6) * PI)) ** 3;
  const g = beat(t % 3.9, 1.5, 1.68, 2.15, 2.4) * w;
  P.y = (0.21 * abs(sin(b / 2)) - 0.05 - 0.04 * g) * w;
  P.rx = (0.01 + 0.12 * sin(b) * (1 - 0.7 * g) + 0.075 * g) * w;
  P.nodd = -0.24 * sin(b - 1.1) * w;
  P.lean = 0.22 * sin(b / 2 - 0.9) * w;
  P.rz = (0.1 * sin(b / 2) - 0.05 * g) * w;
  P.by = 0.06 * sin(b / 2 - 0.5) * w;
  P.ry = 0.05 * c * w;
  P.dz = 0.25 * (1 - cos(b)) * w;
  P.dr += P.dz;
  P.dy = -0.08 * w - 0.05 * abs(sin(b)) * w;
  P.pop = 0.16 * max(0, sin(b * 2)) ** 4 * w;
  P.wet = mix(P.wet, 0.25, w);
  P.swell = 0.03 * sin(b) * w;
  P.cap = (0.06 + 0.05 * abs(sin(b)) + 0.16 * g) * w;
  P.smoke = 0.4;
  cue(P, 'chuff' + floor(b / PI), sin(b * 2) > 0.7);
  F.mood = g > 0.4 ? 'wink' : 'smug';
  F.brow = -0.4;
  F.up = g > 0.3 ? -1 : -0.2;
  F.look = g > 0.3 ? 0.5 : c;
  P.way.k = 1;
  P.way.trail = true;
}
export function notice(P, s, p) {
  const { F } = P,
    a = beat(s, 0.02, 0.1, 0.34, 0.46),
    b = snap(s - 0.44, 0.06, 0.3);
  P.cap = -0.09 * a + 0.12 * b * (1 - p);
  P.rx = -0.07 * a + 0.06 * b;
  P.y += 0.12 * a;
  P.pop = 0.35 * beat(s, 0.02, 0.08, 0.1, 0.2) + 0.3 * beat(s, 0.44, 0.5, 0.52, 0.64);
  F.mood = s < 0.44 ? 'stun' : 'manic';
  F.brow = s < 0.44 ? 0.8 : -0.8;
  F.look = s < 0.44 ? 0.6 * sin(s * 14) : 0;
  cue(P, 'toot0', s > 0.44);
}
export function sleep(P) {
  const { F, t } = P,
    b = 0.5 + 0.5 * sin(t * 1.6);
  P.cap = 0.78 + 0.05 * b;
  P.y = -0.1 + 0.05 * b;
  P.rx = 0.05;
  P.swell = 0.07 * b;
  P.pop = 0.1 * b;
  P.smoke = 0.05;
  F.mood = 'sleepy';
}
export function fume(P, s) {
  const { F } = P,
    q = s % 1;
  P.dy = 0.7 * hop(q);
  P.rx = -0.06 * hop(q);
  P.pop = 0.5 * hop(min(1, q * 2));
  P.smoke = 1;
  P.side = 0.6;
  F.mood = 'rage';
  cue(P, 'slap' + floor(s), q > 0.9);
}
/** In somebody's hands, or thrown. */
export function held(P, s, p, asked) {
  const { F, t } = P;
  P.y = 0.12;
  P.slL = t * 14;
  P.slR = -t * 14;
  reach(P, 0.8 + 0.3 * sin(t * 9), 0.3);
  P.dr = t * 6;
  P.rz = 0.1 * sin(t * 7);
  P.cap = 0.2 * abs(sin(t * 11));
  if (asked.phase === 'thrown') P.ry = p * 6;
  F.mood = 'shock';
}
// He laughs with the drum: it bounces, the chimney hops with every ha, until the last one comes up under his chin.
export function laugh(P, s) {
  const { F, calm } = P,
    n = 3.4,
    q = s * n,
    i = floor(q),
    f = q - i,
    on = 1 - ease((s - 1.75) / 0.08),
    big = s - 1.76;
  roll(P, -0.25 * ease(s / 0.2) * (1 - ease((s - 2.2) / 0.3)));
  P.dr = 0;
  const h = 0.75 + 0.13 * i;
  P.dy = on * h * hop(f) - 0.22 * on * (1 - min(1, f * 6)) * (i > 0 ? 1 : 0);
  P.dz = 0.25 * on * hop(f);
  P.pop = on * 0.55 * hop(min(1, f * 1.8));
  P.rx = -0.13 * ease(s / 0.2) * on - 0.12 * on * hop(f);
  P.y = 0.07 * on * hop(f);
  P.rz = 0.075 * sin(q * PI) * on * calm;
  P.cap = -0.06 * on * hop(f);
  P.lean = 0.1 * sin(q * PI) * on;
  P.smoke = 0.1;
  F.mood = 'haha';
  F.up = 0.3;
  F.brow = 0.3;
  if (s < 1.74) cue(P, 'ha' + i, f > 0.1);
  cue(P, 'slap' + i, i > 0 && s < 1.8);
  if (big > 0) onTheChin(P, big);
}
function onTheChin(P, big) {
  const { F } = P,
    c = clamp01(big / 0.2),
    up = ease(c * 1.2),
    r = big - 0.16,
    back = ease((r - 0.12) / 0.2);
  over(P, up * (1 - back), 0.13, 2.68);
  P.dy = 0.7 * (1 - back) * up + 0.25 * beat(r, 0.32, 0.4, 0.42, 0.5);
  if (r > 0) {
    P.rx = -0.22 * beat(r, 0, 0.05, 0.12, 0.36);
    P.cap = 0.5 * beat(r, 0.02, 0.1, 0.16, 0.34);
    P.pop = 0.8 * beat(r, 0, 0.06, 0.1, 0.36);
    cue(P, 'chin', true);
    F.mood = r < 0.34 ? 'stun' : 'chuckle';
    F.up = r < 0.34 ? 0 : -0.5;
    const g = max(0, r - 0.36);
    P.pop += 0.25 * abs(sin(g * 22)) * (1 - ease(g / 0.4));
    P.y = 0.05 * abs(sin(g * 22)) * (1 - ease(g / 0.4));
  }
}
