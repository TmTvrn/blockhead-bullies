// Got you! The first half: he sneaks up, winds up and shoots.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { CUPY, SPOT, TR, TY } from './numbers.js';
import { cue, put, target } from './pose.js';
import { TOTAL } from './times.js';
const { PI, exp, max, min, sin } = Math;

// Sneak, sneak ... who, me? ... sneak. Then the tail gives him away, click by click.
export const AHEAD = 1.1, // so far he has crept up
  L1 = 0.8, // where his boots stand then
  R1 = 1.5;
const CLICK = [1.24, 1.44, 1.64, 1.84, 2.04],
  SNAP = 2.52,
  HIGH = 0.8,
  SIDE = -1.75,
  WOUND = 0.84;
export function wind(him, u) {
  const { P } = him,
    { F, calm } = P;
  const stop = beat(u, 0.6, 0.7, 0.98, 1.1),
    l = clamp01((u - 0.06) / 0.36),
    r = u < 0.66 ? 0.55 * ease((u - 0.45) / 0.21) : u < 1.0 ? 0.55 : 0.55 + 0.45 * ease((u - 1.0) / 0.2),
    tip = ease(u / 0.1) * (1 - ease((u - 1.22) / 0.14));
  let g = 0,
    jolt = 0;
  CLICK.forEach((c, i) => {
    g += snap(u - c, 0.06, 0.35) / CLICK.length;
    jolt += beat(u, c, c + 0.04, c + 0.05, c + 0.14);
    cue(P, 'click' + i, u > c);
  });
  const hang = ease((u - 2.14) / 0.1),
    grow = ease((u - 2.08) / 0.34),
    quiet = 1 - ease((u - SNAP + 0.1) / 0.03),
    out = ease((u - 1.22) / 0.35),
    go =
      u < 0.45
        ? 0.42 * ease((u - 0.1) / 0.34)
        : u < 1.0
          ? 0.42 + 0.3 * ease((u - 0.45) / 0.22)
          : 0.72 + 0.28 * ease((u - 1.0) / 0.24);
  put(P, 1, L1 * ease(l), 0.85 * sin(PI * l), 0.48 * tip * (1 - 0.5 * ease(l)) + 0.4 * sin(PI * l));
  put(P, 0, R1 * r, 1.05 * sin(PI * min(1, r)) ** 0.7 * (u > 0.45 ? 1 : 0), 0.45 * tip + 0.15 * sin(PI * r));
  P.z = AHEAD * go - 0.8 * g;
  P.y = (0.12 + 0.1 * sin(PI * l)) * tip - 0.74 * g + 0.07 * jolt;
  P.rx = 0.06 + 0.22 * tip * (1 - stop) - 0.6 * g;
  P.knees = 0.3 * g;
  P.rz = 0.1 * sin(PI * l) - 0.12 * (r > 0 && r < 1 ? sin(PI * r) : 0);
  P.x = 0.12 * sin(PI * l) * -1 + 0.2 * (r > 0 && r < 1 ? 1 : 0) * sin(PI * r);
  P.hx =
    -0.06 -
    0.2 * tip * (1 - stop) -
    0.3 * stop +
    0.24 * g -
    0.08 * jolt -
    0.16 * beat(u, SNAP, SNAP + 0.05, SNAP + 0.08, 2.7);
  P.ry = 0.16 * g;
  P.hy = -0.16 * g - 0.35 * sin(PI * l) * (u < 0.5 ? 1 : 0) + 0.8 * stop;
  P.hz = -0.16 * stop;
  // Hidden first: low behind him, let out as far as his place on the round floor allows. Then it rolls up from its end, click by click, till a wheel as big as his head stands over him.
  const hide = ease((u - 0.05) / 0.5);
  P.stiff = 0.75 * hide;
  P.lead = 1.3 * g;
  P.wind = mix(0.15 * hide, WOUND, g) + 0.1 * grow;
  P.ta = mix(mix(0.3, -0.25, hide), HIGH, g);
  P.ty0 = mix(mix(TY, -0.1, hide), SIDE, out);
  P.tr = mix(mix(TR, -1.35, hide), 0, out);
  P.wag = 0.12 * hide * (1 - out) * (1 - stop) + 0.3 * grow * quiet * calm;
  P.wagf = out > 0.5 ? 62 : 9;
  if (u > SNAP) crack(P, u - SNAP);
  const off = ease((u - SNAP) / 0.07);
  P.y -= 0.16 * grow * (1 - off) + 0.12 * off;
  P.shake = (0.3 * hang + 2 * grow ** 2) * quiet * calm;
  P.poke = 0.1 * jolt - 0.16 * g - 0.14 * off;
  P.sq = -0.25 * g - 0.2 * off;
  cue(P, 'crack', u > SNAP);
  F.mood = u < 0.56 ? 'smug' : u < 1.04 ? 'sniff' : u < 1.5 ? 'smug' : u < 2.14 ? 'grit' : 'manic';
  F.look = stop > 0.3 ? 0.8 : u < 0.5 ? 0.7 : 0;
  F.up = stop > 0.3 ? 0.9 : 0;
  F.brow = stop > 0.3 ? 0.9 : -0.8;
  F.glow = 0.25 * g + 0.5 * hang;
  for (const i of [0, 1]) cue(P, 'stamp' + i, u > (i ? 0.42 : 1.2));
  cue(P, 'freeze', u > 0.6);
}
// First the tail, then the tongue: at SNAP it goes off over his head and hits him in the back, all of him is pressed flat for a moment, and only then it comes out in front.
function crack(P, v) {
  const r = ease(v / 0.1);
  P.wind = mix(WOUND + 0.1, -0.85 - 0.14 * sin((v - 0.05) * 24) * exp(-max(0, v - 0.05) * 6), r);
  P.ta = mix(HIGH, 0.75, r);
  P.ty0 = mix(SIDE, -0.66, r);
  P.tr = 0;
  P.lead = 1.3 * (1 - r);
  P.stiff = 1;
}
export const planted = (P, k = 1) => {
  put(P, 1, L1 * k);
  put(P, 0, R1 * k);
};
export function strike(him, u) {
  const { P } = him,
    { F, calm } = P;
  const REL = 0.06,
    HIT = 0.25,
    k = clamp01((u - REL) / (HIT - REL)),
    s = u - HIT,
    lunge = snap(u - REL, 0.08, 0.15, 30, 9),
    pre = ease(u / 0.05) * (1 - ease((u - REL) / 0.05));
  planted(P);
  P.z = AHEAD - 0.8 - 0.08 * pre + 1.06 * lunge;
  P.y = -0.86 - 0.05 * pre + 1.07 * lunge;
  P.poke = -0.3 * (1 - lunge);
  P.sq = -0.45 * (1 - lunge);
  P.rx = -0.54 - 0.05 * pre + 0.96 * lunge;
  P.hx = 0.18 - 0.48 * lunge;
  P.ry = 0.16 * (1 - lunge);
  P.hy = -0.16 * (1 - lunge);
  P.knees = 0.3 * (1 - lunge);
  for (const i of [0, 1]) P['p' + i] = 0.4 * lunge * (1 - ease((u - 0.5) / 0.2)) * (i ? 1 : 0.4);
  crack(P, u + TOTAL.wind - SNAP);
  if (u > REL) {
    P.out = ease((u - REL + 0.012) / 0.07);
    const e = 1 - (1 - k) ** 1.4;
    target(P, 0, mix(2.55, CUPY, e) + 1.5 * hop(k), mix(3.2, SPOT, e), mix(-0.25, PI / 2, k ** 1.6));
    P.sag = 0;
    P.wave = s < 0 ? 0.55 * k : 0.9 * exp(-s * 5.5) * calm;
    P.waves = 2.6;
    P.wavep = u * 34;
    P.sq = s < 0 ? 0.25 * k : -0.55 * snap(s, 0.03, 0.9, 38, 9);
    P.py += s > 0 ? 0.12 * sin(s * 38) * exp(-s * 9) : 0;
    P.sag = s > 0 ? 0.6 * ease(s / 0.4) : 0;
  }
  F.mood = u < 0.5 ? 'bellow' : 'manic';
  F.glow = 1 - ease(u / 0.5);
  F.brow = -1;
  cue(P, 'fire', u > REL);
  cue(P, 'slap', s > 0);
}
