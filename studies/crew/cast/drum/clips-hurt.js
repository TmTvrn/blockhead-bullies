// What is done to him: startled, panic, a blow, dizzy, an arm off and then the other.
import { ease, mix } from '../../../../game/src/core/math.js';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { HANGS, NONE, feelIt, play, ringsOf, tell, to } from './pose.js';
import { CUES, GONE, MISSED, SAD } from './times.js';
const { PI, abs, cos, exp, max, min, sin } = Math;

export function gasp(him, p) {
  const { P } = him,
    { F } = P,
    up = beat(p, 0, 0.14, 0.62, 1);
  P.y += 0.42 * up;
  P.rx -= 0.26 * up;
  P.vis = -1.1 * up;
  P.dome = 1 * up;
  for (const i of [0, 1]) to(P, i, [1.9, 1.75, -0.2, 1.25, -0.1], up);
  P.z = -0.5 * ease(p / 0.3) + 0.5 * ease((p - 0.6) / 0.4);
  P.drive = 0;
  F.mood = 'shock';
  F.brow = 1;
  P.shake = 0.5 * up;
  tell(him, 'gasp', p, NONE, CUES.gasp);
}

// One tread forward, one back: he does not get anywhere, but fast.
export function panic(him, p) {
  const { P } = him,
    { F, t } = P;
  const on = ease(p / 0.1) * (1 - ease((p - 0.88) / 0.12)),
    q = p * 1.5 * 9;
  P.yaw = 0.62 * sin(q) * on * P.calm;
  P.rz += 0.12 * cos(q) * on;
  P.y += 0.12 * on + 0.06 * sin(t * 40) * on;
  P.rx = 0.0;
  P.vis = -0.5 * on + 0.25 * sin(t * 33) * on;
  for (const i of [0, 1])
    to(
      P,
      i,
      [
        1.55 + 0.3 * sin(t * 24 + i * 2),
        1.5 + 0.55 * sin(t * 27 + i * PI),
        0.1 + 0.4 * cos(t * 24 + i),
        0.9 + 0.5 * sin(t * 27 + i * PI),
        0,
      ],
      min(1, ease(p / 0.2)) * (1 - ease((p - 0.78) / 0.22)),
    );
  F.mood = (p * 5) % 1 < 0.6 ? 'shock' : 'chatter';
  F.look = cos(q) * on;
  P.shake = 0.4;
  P.dome = 0.4 * abs(sin(t * 20)) * on;
  tell(him, 'panic', p, NONE, CUES.none);
}

export function ouch(him, p) {
  const { P, asked } = him,
    { F } = P,
    f = feel(P.t, 'ouch', p, { extra: asked.extra ?? {}, reduce: asked.reduce }, 12);
  const h = beat(p, -0.02, 0.07, 0.28, 1);
  P.rx -= 0.34 * h * (f.lean < 0 ? -1 : 1) * 0.8;
  P.rz += f.roll * 0.7;
  P.z = -0.55 * h;
  P.y -= 0.16 * h;
  P.vis = 0.5 * beat(p, 0, 0.12, 0.3, 0.7);
  for (const i of [0, 1])
    to(P, i, [1.75, 1.0 + 0.5 * i, 0.5, 0.95, 0.4], (0.4 + 0.1 * i) * beat(p, -0.02, 0.16, 0.3, 1));
  P.tl = 0.2 * h;
  P.tr = 0.12 * h;
  F.mood = p < 0.55 ? 'stun' : 'grit';
  tell(him, 'ouch', p, NONE, CUES.ouch);
}

// One tread still goes; the arms dangle beside him, the mallets always too late.
export function stun(him, p) {
  const { P } = him,
    { F } = P,
    u = p * 2.4,
    on = ease(p / 0.08) * (1 - ease((p - 0.86) / 0.14)),
    r = exp(-u * 1.1);
  P.yaw = (0.5 * sin(u * 2.1) + 0.12 * sin(u * 4.7)) * on;
  P.rx = mix(P.rx, 0.12 + 0.15 * cos(u * 5) * (0.4 + r), on);
  P.rz = mix(P.rz, 0.17 * sin(u * 5) * (0.5 + 0.5 * r), on);
  P.y -= 0.2 * on;
  P.vis = 0.3 * on + 0.08 * sin(u * 10) * on;
  P.visz = 0.12 * on;
  for (const i of [0, 1]) {
    P['sw' + i] += 0.6 * sin(u * 5 - 0.9 + i * 0.8) * on;
    P[HANGS[i]] = 1 - on * (0.12 + 0.1 * sin(u * 5 + i * PI));
  }
  P.tl = 0.1 * max(0, sin(u * 5)) * on;
  F.mood = p < 0.25 ? 'stun' : 'dazed';
  F.look = sin(u * 5) * on;
  F.up = cos(u * 5) * on;
  P.dizzy = on;
  tell(him, 'stun', p, NONE, CUES.stun);
}

const LASTTRY = [0.6, 2.2, -0.4, 1.0, -0.2];
// Without the right arm the song has holes. He plays it anyway, and hears it.
export function disarmed(him, u) {
  const { P } = him,
    { F } = P;
  P.loose[0] = u - 0.1;
  const hurt = beat(u, 0, 0.09, 0.2, 0.7);
  P.rz += -0.26 * hurt;
  P.rx -= 0.12 * hurt;
  P.z = -0.3 * beat(u, 0, 0.12, 0.6, 1.2);
  P.vis = 0.6 * beat(u, 0, 0.09, 0.15, 0.4);
  // He looks for it. It is over there.
  const seek = beat(u, 0.5, 0.75, 1.2, 1.45);
  P.ry -= 0.2 * seek;
  P.rz += 0.12 * seek;
  F.look = -1 * seek;
  F.up = -0.7 * seek;
  F.mood = u < 0.45 ? 'stun' : u < 1.3 ? 'shock' : u < 1.75 ? 'angry' : 'grit';
  F.brow = seek;
  P.vis -= 0.55 * seek;
  if (u > 1.2 && u < GONE) playsOn(him, u);
  if (u >= GONE) bothGone(P, u);
  tell(him, 'disarmed', u, SAD, CUES.disarmed);
}
function playsOn(him, u) {
  const { P } = him,
    { F } = P;
  play(P, SAD, u, { only: 1, from: 1.25 });
  feelIt(him, SAD, u);
  P.rings = ringsOf(him, SAD, u);
  for (const x of MISSED) {
    // The empty shoulder still plays its part.
    const d = u - x;
    if (d > -0.2 && d < 0.4) {
      const w = beat(d, -0.2, 0, 0.04, 0.4);
      P.rz += 0.2 * w;
      P.y -= 0.1 * w;
      F.look = -0.8 * w;
    }
  }
  if (u > 2.4) F.mood = u < 2.7 ? 'stun' : u < 3.2 ? 'grit' : u < 3.8 ? 'stun' : 'dazed';
  if (u > 3.3) {
    F.brow = 1;
    F.up = -0.5 * ease((u - 3.3) / 0.3);
    P.rx += 0.06;
    P.y -= 0.1 * ease((u - 3.3) / 0.4);
  }
  // Then with everything he has got left: and that lets go as well.
  const all = ease((u - 4.05) / 0.4);
  if (all > 0) {
    to(P, 1, LASTTRY, all);
    P.y += 0.35 * all;
    P.rx -= 0.16 * all;
    P.rz -= 0.1 * all;
    F.mood = 'rage';
    F.brow = -1;
    F.up = 0.4;
    F.look = 0;
    P.shake = 0.7 * all;
  }
}
function bothGone(P, u) {
  const { F } = P;
  P.loose[1] = u - GONE;
  const a = u - GONE,
    try1 = beat(a, 0.12, 0.28, 0.3, 0.5),
    try2 = beat(a, 0.55, 0.7, 0.72, 0.95),
    look = beat(a, 0.95, 1.1, 1.3, 1.45),
    look2 = beat(a, 1.4, 1.55, 1.8, 1.95),
    small = ease((a - 2.0) / 0.5);
  P.rx = 0.05 + 0.24 * (try1 + try2) + 0.05 * small;
  P.y += -0.3 * (try1 + try2) - 0.25 * small;
  P.ry = 0.2 * look - 0.2 * look2;
  P.rz += -0.1 * look + 0.1 * look2;
  P.vis = 0.55 * (try1 + try2) - 0.5 * (look + look2) + 0.3 * small;
  P.shake = 0;
  F.mood = a < 0.5 ? 'bellow' : a < 0.95 ? 'grit' : 'shock';
  if (a > 1.95) {
    F.k = 0.7;
    if (a < 2.05) F.mood = 'blink';
  }
  F.look = look - look2;
  F.up = -0.8 * (look + look2);
  F.brow = a > 0.95 ? 1 : -1;
  F.glow = 0;
  const sigh = beat(u, 7.0, 7.2, 7.24, 7.56);
  P.y += 0.14 * sigh;
  P.rx -= 0.04 * sigh;
  P.vis -= 0.25 * sigh;
  P.dome += 0.4 * sigh;
  const kept = 1 - ease(a / 0.13);
  if (a < 0.13) to(P, 1, LASTTRY, 1);
  P.y += 0.35 * kept;
  P.rx -= 0.1 * kept;
  P.rz -= 0.1 * kept;
}
