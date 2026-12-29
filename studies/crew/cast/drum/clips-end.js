// How it ends: he gives up, he helps, or he bursts.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { FEET, SKIN } from './model.js';
import { TAU } from './numbers.js';
import { NONE, feelIt, play, tell, to } from './pose.js';
import { BURST, CRACKS, CUES, HELP, HG, LASTROLL, RATTLE } from './times.js';
const { PI, cos, exp, max, sin } = Math;

// The hood claps down, one shutter after the other, and he makes himself small behind them. Later two eyes under the rim. Nobody hits.
export function surrender(him, u) {
  const { P } = him,
    { F, t } = P;
  P.loose = [90, 90];
  const back = ease((u - 0.08) / 0.5),
    low = ease((u - 0.1) / 0.35),
    peek = ease((u - 2.0) / 0.42) * (1 - ease((u - 2.86) / 0.13)),
    end = ease((u - 3.6) / 0.85),
    hide = low * (1 - 0.72 * end),
    tremble = low * (1 - ease((u - 3.2) / 0.6)) * (1 - 0.8 * peek),
    open = max(peek, end);
  P.z = -1.15 * back + 0.25 * end;
  P.y = -0.4 * hide + 0.014 * sin(t * 47) * tremble - 0.03;
  P.rx = 0.09 + 0.2 * hide - 0.1 * peek + 0.006 * sin(t * 53) * tremble;
  P.rz = 0.012 * sin(t * 43) * tremble + 0.07 * peek;
  P.tip = 0.16 * hide;
  P.ry = 0.05 * peek;
  P.vis = 0.85 * ease((u - 0.02) / 0.15) - 0.55 * peek - 0.85 * end;
  P.lidA = ease((u - 0.17) / 0.08) * (1 - ease(open / 0.8));
  P.lidB = ease((u - 0.24) / 0.08) * (1 - ease(open / 0.6));
  P.lidC = ease((u - 0.31) / 0.09) * (1 - ease(open / 0.42));
  P.visz = -0.05 * peek;
  P.dome = -0.25 * hide;
  // He shivers in bouts, the hood a moment behind him; between two of them he holds his breath and swallows. While he peeks, his head goes with his eyes.
  const bout = (x) =>
      tremble *
      P.calm *
      (beat(x, 0.5, 0.6, 0.95, 1.08) + beat(x, 1.25, 1.33, 1.62, 1.74) + 1.4 * beat(x, 3.02, 3.08, 3.28, 3.42)),
    gulp = beat(u, 1.05, 1.13, 1.15, 1.3) + beat(u, 1.74, 1.84, 1.87, 2.0),
    peer = sin((u - 2.4) * 9) * peek * (1 - end);
  P.rx += 0.02 * sin(u * 63) * bout(u) - 0.03 * gulp;
  P.rz += 0.02 * sin(u * 58) * bout(u) + 0.03 * peer;
  P.ry += 0.06 * peer;
  P.vis += 0.09 * sin((u - 0.04) * 63) * bout(u - 0.04) - 0.1 * gulp;
  P.y += 0.1 * gulp;
  P.dome += 0.3 * gulp;
  F.mood = u < 1.95 || (u > 2.86 && u < 3.62) ? 'stun' : 'shock';
  F.k = u < 0.15 ? 1 : 0.6;
  F.brow = 1;
  F.look = peek > 0.6 ? 0.75 * sin((u - 2.4) * 9) : 0;
  F.up = peek > 0.3 || end > 0.2 ? 0.55 : -0.4;
  if ((u > 2.55 && u < 2.62) || (u > 4.3 && u < 4.38)) F.mood = 'blink';
  tell(him, 'surrender', u, NONE, CUES.surrender);
}

// The same drum later: he holds still, except when the little one is about to miss.
export function helps(him, u) {
  const { P } = him,
    { F } = P;
  P.arms = 0;
  P.nuts = 0;
  let i = HELP.length - 1;
  while (i > 0 && u < HELP[i][0]) i--;
  const [t0, long, z0] = HELP[i],
    z1 = HELP[(i + 1) % HELP.length][2],
    s = clamp01((u - t0) / long),
    high = (HG * long * long) / 8,
    y = 4 * high * s * (1 - s),
    press = max(exp(-(u - t0) * 11), exp(-(t0 + long - u) * 26)),
    big = i === HELP.length - 1;
  // He leans back to see the little one, and rolls to where it will come down.
  const fly = sin(PI * s),
    land = exp(-(u - t0) * 7),
    side1 = i % 2 ? -1 : 1,
    nudge = beat(u, 2.45, 2.62, 2.68, 2.8);
  P.z = mix(z0, z1, ease((s - 0.12) / 0.62));
  P.y = -0.5 * land * cos((u - t0) * 15) - 0.35 * nudge;
  P.rx = 0.1 - (big ? 0.34 : 0.26) * fly + 0.06 * (z1 - z0) * beat(s, 0.05, 0.25, 0.5, 0.95) + 0.1 * nudge;
  P.rz = (big ? 0.1 : 0.07) * side1 * fly;
  P.vis = 0.1 + 0.3 * land - 0.3 * fly;
  P.tl = P.tr = big ? 0.16 * fly : 0.05 * fly;
  P.toy = {
    y: SKIN + FEET + y - 0.5 * press,
    z: mix(z0, z1, s) + 0.55,
    rx: big ? -TAU * ease((s - 0.12) / 0.72) : 0.2 * sin(s * TAU) + (z1 - z0) * 0.12 * sin(s * PI),
    rz: big ? 0 : 0.24 * fly * side1,
  };
  F.up = clamp01(0.3 + y / 1.2);
  F.look = -0.3 * side1 * fly;
  F.mood = big ? (s < 0.55 ? 'shock' : 'haha') : z1 !== z0 && s > 0.12 && s < 0.6 ? 'shock' : 'chuckle';
  if (F.mood === 'shock') F.k = 0.85;
  F.brow = 0.7;
  tell(him, 'helps', u, NONE, CUES.helps);
}

// The sticks play without him. Then the last note of the song, and he is a set of parts.
export function die(him, u) {
  const { P } = him,
    { F } = P;
  u -= 0.2; // the sticks fly up on their own
  const w = clamp01(u / BURST),
    full = ease((u - 1.1) / 0.12);
  play(P, LASTROLL, u, { from: -0.2, high: 1.3 });
  feelIt(him, LASTROLL, u);
  P.part = 0.05 * w;
  P.dome = 0;
  P.vis = -0.2 * w;
  P.tl = P.tr = 0;
  // Three beats, each opens him wider: seams, treads, hood. Then he is full to the brim and holds his breath.
  CRACKS.forEach(([x, wide], i) => {
    const d = u - x,
      o = beat(d, -0.01, 0.04, 0.11 + 0.03 * i, 0.2 + 0.02 * i),
      k = (i + 1) / 3;
    P.part = max(P.part, wide * o);
    P.dome += 0.9 * k * o;
    P.vis -= 0.85 * k * o;
    P.tl += (i === 1 ? 0.12 : 0.34 * k) * o;
    P.tr += (i === 1 ? 0.3 : 0.24 * k) * o;
    P.y += 0.42 * k * o;
    P.rz += [0.09, -0.15, 0.1][i] * o;
    P.rx -= 0.14 * k * o;
    P.yaw += [0.1, -0.2, 0.28][i] * o * P.calm;
  });
  for (const x of RATTLE) {
    const d = u - x;
    if (d > 0) P.dome += 0.9 * (x - 0.7) * exp(-d * 9);
  }
  P.part = max(P.part, 1.17 * full);
  P.dome = mix(P.dome, 1.6, full);
  P.vis = mix(P.vis, -1.05, full);
  P.y = mix(P.y, 0.55, full);
  P.rx = mix(P.rx, -0.16, full);
  P.rz *= 1 - full;
  P.tl = mix(P.tl, 0.22, full);
  P.tr = mix(P.tr, 0.22, full);
  P.shake = 0.6 + 1.6 * w * (1 - 0.5 * full);
  for (const i of [0, 1]) to(P, i, [1.75, 1.7, -0.1, 1.1, 0], full);
  if (u > 1.1) F.k = 1;
  F.mood = u < 0.5 ? 'stun' : 'shock';
  F.brow = 1;
  F.glow = w;
  if (u > BURST) {
    P.burst = u - BURST;
    F.mood = 'ko';
    F.glow = max(0, 1 - P.burst * 2);
  }
  tell(him, 'die', u, LASTROLL, CUES.die);
}
