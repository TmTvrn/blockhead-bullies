// What he loses: a blade first, then the buckle and with it the whole skirt.
import { PI, abs, beat, max, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { LIMP, limpAt } from './dance.js';
import { TAU, V, e3 } from './numbers.js';
import { cue, first, fling, kick, lean, off, rise, tuck } from './pose.js';
const { exp, floor } = Math;

export const LIES = {
  bladeA: [V(4.7, 0, 3.0), e3(0, 0.6, 0)],
  halfL: [V(3.9, 0, -1.6), e3(0, 0.35, 0)],
  halfR: [V(-3.3, 0, -1.3), e3(0, -0.5, 0)],
  buckle: [V(2.1, 0, 5.3), e3(-PI / 2, 0.5, 0)],
  bladeB: [V(-4.6, 0, 2.6), e3(PI, -0.9, 0)],
};
const gone = (P, a = 9, b = 9) => {
  P.off = b > 0 ? 1 : 0;
  if (b > 0) {
    fling(P, 'halfL', b, ...LIES.halfL, 12, [1, 0, 0], 1, true);
    fling(P, 'halfR', b, ...LIES.halfR, 14, [1, 0, 0], -1, true);
    fling(P, 'buckle', b, ...LIES.buckle, 4, [1, 0, 0], 2);
  }
  fling(P, 'bladeA', a, ...LIES.bladeA, 17, [0.2, 1, 0], 3); /* parents first */
};
const RUN = 1.35, // he starts to turn again
  POP = RUN + LIMP, // the buckle goes
  SAVED = 4.78, // the last time that his leg helps
  TILT = 4.88,
  HIT = 6.2;
export function disarmed(him, u) {
  const { P } = him;
  gone(P, u - 0.02, u - POP);
  cue(P, 'pin', true);
  if (u < POP) limps(him, u);
  else hopsOn(P, u);
}
function limps(him, u) {
  const { P } = him,
    { F } = P;
  // A pin flies. He looks at the hole. Two are plenty.
  const hit = beat(u, 0, 0.05, 0.1, 0.42),
    see = beat(u, 0.4, 0.54, 0.8, 0.94),
    up = clamp01((u - 0.95) / 0.36),
    s = u - RUN,
    part = (P.part = off(him, 'bladeA') ? him.lastLost : 'bladeA'),
    e = part === 'buckle' ? 0 : part === 'bladeB' ? -1 : 1;
  first(P);
  // The blow goes where the part was: a blade throws him over to the other side, the buckle folds him backwards and the seam springs open.
  P.lx = e * (-0.24 * hit + 0.1 * see);
  P.lz = e ? -0.1 * hit + 0.05 * see : -0.34 * hit + 0.2 * see;
  P.spin = 0.5 * hit * e;
  P.open = 1 - 0.5 * hit;
  P.hy = 0.75 * see * e;
  if (!e) {
    P.bz = -0.16 * hit;
    P.dy = -0.3 * hit;
    P.nod = 0.05 * see;
    P.gap = 1.5 * hit + 0.35 * beat(u, 0.3, 0.4, 0.42, 0.52) + 0.2 * see * abs(sin(u * 26));
    for (const i of [0, 1]) P['p' + i] = -0.3 * hit;
  }
  F.mood =
    u < 0.4
      ? 'stun'
      : u < 0.76
        ? 'shock'
        : u < RUN + 0.5
          ? 'smug'
          : u < RUN + 1.0
            ? 'grit'
            : u < RUN + 1.7
              ? 'chatter'
              : 'shock';
  F.look = see * e;
  F.up = -0.8 * see;
  F.brow = u > 0.76 && u < RUN + 0.5 ? -0.2 : 0.9;
  rise(P, up);
  cue(P, 'clack', up > 0.35);
  if (s > 0) thumps(P, s);
}
function thumps(P, s) {
  // Thump, thump, thump: the side with two blades is the heavy one, and it goes round with them.
  const a = limpAt(s),
    grow = ease(s / 0.5) * (0.07 + 0.24 * (s / LIMP) ** 1.3);
  P.spin = a;
  P.w = 15 * ease(s / 0.5);
  lean(P, grow, a - PI / 3 + PI);
  const turn = a / TAU,
    f = turn - floor(turn);
  P.y = (0.1 + 0.55 * (s / LIMP)) * hop(f) * ease(s / 0.6) * P.calm;
  P.x = 0.35 * sin(a * 0.31) * (s / LIMP);
  cue(P, 'thump' + floor(turn), turn > 0.8);
  P.hy = 0.25 * sin(a) * (s / LIMP);
  P.key = -0.5 * a;
}
function hopsOn(P, u) {
  const { F, calm } = P;
  // The buckle goes, the skirt goes. He is still up! Who needs a skirt: attitude, chin high ... and nothing turns any more that could hold him.
  const s = u - POP,
    k = ease((s - 0.42) / 0.35),
    th = clamp01((u - TILT) / (HIT - TILT)),
    down = u - HIT,
    drop = ease((u - HIT - 0.37) / 0.16);
  cue(P, 'buckle', true);
  P.ext = 1;
  P.tip = 1;
  const was = limpAt(9),
    ebb = exp(-s * 9),
    part = was / TAU - floor(was / TAU);
  P.y = 0.5 * hop(clamp01(s / 0.26)) + 0.65 * hop(part) * calm * (1 - ease(s / 0.12));
  tuck(P, 1);
  lean(P, 0.31 * ebb, was + (2 * PI) / 3);
  P.hy = 0.5 * beat(s, 0.1, 0.2, 0.26, 0.36) - 0.5 * beat(s, 0.26, 0.36, 0.4, 0.5);
  lean(P, 0.07 * exp(-s * 2.4) * (1 - ebb), 7 * s);
  // It works, it works ... each time he has to save it with the leg, and each time more of it. The last one he does not get back: oh no.
  const c = max(0, s - 0.55),
    more = 0.03 + 0.13 * clamp01(c / 0.6),
    fix = sin(c * 10.5) * more * ease(c / 0.12) * (1 - ease((u - SAVED) / 0.12)) * calm,
    oh = ease((u - SAVED) / 0.07) * (1 - th);
  lean(P, fix, 1.45);
  P.lx -= 0.05 * oh;
  P.roll = -0.4 * fix;
  P.hy -= 0.25 * oh;
  kick(
    P,
    1,
    k,
    1.35 + 1.2 * fix,
    mix(1.42 + 2.6 * fix + 0.1 * oh, 0.2, drop),
    mix(1.84, 1.6, drop),
    mix(1.1, 0.2, drop),
  );
  kick(P, 0, k, mix(-0.75, -0.2, drop), mix(1.0, 0.3, drop), mix(1.12, 1.3, drop), 1.0);
  P.spin = limpAt(9);
  P.key = -0.5 * limpAt(9) + 0.3 * s + 1.4 * ease((u - 6.95) / 0.5);
  const flat = PI / 2,
    tilted = 1.05;
  let a = tilted * th ** 2.3;
  if (down > 0) a = mix(tilted, flat, clamp01(down / 0.24) ** 2) - 0.16 * hop(clamp01((down - 0.24) / 0.2));
  P.flat = 1;
  P.lx = P.lx * (1 - th) - a - 0.05 * th;
  P.x =
    0.35 * sin(limpAt(9) * 0.31) * (1 - th) +
    (a > tilted ? 0.35 * ((a - tilted) / (flat - tilted)) : 0) +
    1.3 * ease(th);
  cue(P, 'edge', down > 0);
  cue(P, 'cheek', down > 0.24);
  cue(P, 'leg', u > HIT + 0.53);
  F.mood =
    s < 0.34
      ? 'shock'
      : u < 4.45
        ? 'smug'
        : u < SAVED
          ? 'grit'
          : th < 0.62
            ? 'shock'
            : down < 0
              ? 'idle'
              : u < HIT + 0.45
                ? 'stun'
                : 'sleepy';
  P.sad = down > 0.4 ? 1 : 0;
  F.look = oh > 0.3 || (th > 0.3 && down < 0) ? -1 : 0;
  F.up = 0;
  F.brow = th > 0 || oh > 0 ? 1 : 0;
  if (down > 0) {
    P.hy = 0;
    F.up = -0.2;
  }
}
