import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { until } from '../../kit/cues.js';
import { PLAY } from './model.js';
import { keys, snap } from './tools.js';
import { cue, hold, look, lost, put } from './pose.js';
const { PI, abs, cos, exp, floor, max, min, sin, sqrt } = Math;

// The end of the chain slaps him, the other tray slams, he whirls the loose end, it frays, the other hook snaps off, that tray falls.
const SLAP = 0.44,
  BOOM = 0.62,
  SPIN = 1.95,
  SNAP = 3.3,
  FRAY = SNAP - 0.32,
  FALL = SNAP + 0.27;

const SLIPS = [
  [0, 0],
  [0.11, -PLAY, 'o'],
  [SLAP, 0.15, 'i'],
  [BOOM, PLAY + 0.1, 'l'],
  [1.42, PLAY + 0.1],
  [1.52, 0.9],
  [1.6, 0.9],
  [1.7, 0.2],
  [1.78, 0.2],
  [1.9, -0.55],
  [SNAP, -0.55],
];
const FLIES = [
  [0.05, 0],
  [SLAP, 4.66, 'i'],
  [SLAP + 0.16, 3.7, 'o'],
  [SLAP + 0.5, 0.2, 'i'],
  [SLAP + 0.64, -0.36, 'o'],
  [SLAP + 0.82, 0.16],
  [1.42, 0],
];
// The end lashes his face, then over his head and back the way it came.
const LASHES = [
  [0.1, 0],
  [0.3, 1.1],
  [0.36, 1],
  [SLAP, -1.7, 'i'],
  [SLAP + 0.07, -1.8],
  [SLAP + 0.22, 0.5],
  [SLAP + 0.4, 0],
];
export function disarmed(him, u) {
  const { P } = him,
    { F } = P,
    hit = snap(u, 0.05, 0) * (1 - ease((u - 0.1) / 0.4));
  lost(him, u - 0.02, u - SNAP);
  cue(P, 'pin0');
  P.S.drop0 = u - 0.02;
  {
    const f = P.S.drop0 - lands(him);
    cue(P, 'boom0', f > 0);
    P.g0 = 0.55 * hop(clamp01((f - 0.02) / 0.27)) + 0.12 * hop(clamp01((f - 0.29) / 0.13));
  }
  if (!P.S.off1) hold(P, 1, 0, 0, 0);
  P.d = keys(u, SLIPS);
  P.a0 = keys(u, FLIES);
  P.whip0 = keys(u, LASHES);
  P.rx = -0.12 * hit;
  P.rz = -0.18 * hit;
  P.x = 0.25 * hit;
  F.mood = 'stun';
  F.brow = 0.7;
  const slap = beat(u, SLAP, SLAP + 0.05, SLAP + 0.1, SLAP + 0.4);
  cue(P, 'slap', u > SLAP);
  cue(P, 'boom1', u > BOOM);
  P.rx -= 0.24 * slap;
  P.ry = 0.28 * slap;
  P.rz += -0.12 * slap;
  P.y = -0.3 * beat(u, BOOM, BOOM + 0.05, BOOM + 0.08, BOOM + 0.3);
  P.g1 = 0.6 * hop(clamp01((u - BOOM) / 0.28));
  if (u > 0.8) {
    F.mood = until(u, 'shock', 1.4, 'angry', SPIN, 'manic', SPIN + 0.5, 'smug');
    const see = beat(u, 0.85, 1.0, 1.3, 1.44);
    look(P, -1, -0.2 + 0.5 * see);
    P.rz = 0.1 * see;
    P.ry = -0.22 * see;
    F.brow = u < 1.4 ? 1 : -1;
    for (const [i, at] of [1.44, 1.62, 1.8].entries()) {
      cue(P, 'tooth' + i, u > at);
      P.rz += -0.09 * beat(u, at, at + 0.06, at + 0.08, at + 0.17);
    }
  }
  if (u > SPIN) whirls(P, u);
}
// He whirls the loose end like a guard his whistle: look out!
function whirls(P, u) {
  const { F } = P,
    s = u - SPIN,
    x = min(s, SNAP - SPIN),
    turns = ((x * x) / (0.9 + x)) * 5.4,
    on = ease((s - 0.1) / 0.25) * (1 - ease((u - SNAP) / 0.2)),
    grow = ease(s / 1.25),
    back = beat(s, 0, 0.12, 0.14, 0.34),
    fray = ease((u - FRAY) / 0.1) * (1 - ease((u - SNAP) / 0.1)),
    home = u - SNAP,
    th = 2 * PI * turns;
  P.S.whirl = u < SNAP + 0.1;
  P.a0 = 2 * PI + th;
  P.whip0 = 0.55 * ease(s / 0.5) * (1 - ease(home / 0.2));
  // A little wind-up the other way, then every turn pulls him further round, and first one boot, then the other has to brace.
  P.rz += (0.06 + 0.13 * grow) * sin(th) * on - 0.05 * back;
  P.x = (-(0.14 + 0.2 * grow) * cos(th) + 0.15) * on + 0.12 * back;
  P.y = (0.09 * sin(th) + 0.1 - 0.22 * grow) * on - 0.12 * back;
  P.rx += -0.08 * on + 0.06 * back;
  P.ry += (0.08 - 0.3 * grow * (0.6 + 0.4 * cos(th))) * on + 0.16 * back;
  braces(P, s, home);
  look(P, -0.5 * on, 0.4 * sin(th));
  F.brow = -0.8;
  if (u > FRAY) {
    // Something rattles on the other side.
    look(P, 1, -0.5);
    F.mood = u < FRAY + 0.12 ? 'dazed' : 'shock';
    F.brow = 1;
    P.a1 = 0.09 * sin(u * 70) * fray;
    P.f1 = 0.06 * sin(u * 57) * fray;
    P.up1 = 0.1 * abs(sin(u * 48)) * fray;
    P.g1 = 0.2 * abs(sin(u * 41)) * fray;
    P.rz -= 0.07 * fray;
    cue(P, 'fray' + floor((u - FRAY) * 11), u < SNAP);
  }
  cue(P, 'whirl' + floor(turns * 2), u < SNAP);
  if (u > SNAP) snaps(P, u, th);
}
function braces(P, s, home) {
  const a = clamp01((s - 0.08) / 0.2),
    b = clamp01((s - 0.52) / 0.18),
    c = clamp01((s - 0.86) / 0.18),
    h0 = clamp01((home - 0.02) / 0.18),
    h1 = clamp01((home - 0.2) / 0.18),
    k0 = ease(b) * (1 - ease(h0)),
    k1 = 1 - ease(h1);
  put(P, 0, -0.5 * k0, 0.26 * (sin(PI * b) + sin(PI * h0)), -0.35 * k0, 0, 0, 0.12 + 0.2 * k0);
  put(
    P,
    1,
    (0.2 * ease(a) + 0.4 * ease(c)) * k1,
    0.26 * (sin(PI * a) + sin(PI * c) + sin(PI * h1)),
    (0.35 * ease(a) + 0.15 * ease(c)) * k1,
  );
  cue(P, 'plant0', b >= 1);
  cue(P, 'plant1', c >= 1);
}
const RUNS_OFF = [
  [0.12, 0],
  [1.25, 18.05, 'i'],
];
// Too much. The other hook goes, and the chain with it, link by link.
function snaps(P, u, th) {
  const { F, t } = P,
    f = u - SNAP;
  cue(P, 'pin1');
  cue(P, 'boom2', u > FALL);
  P.S.whirl = f < 0.02;
  P.d = -0.55 - keys(f, RUNS_OFF);
  P.a0 = mix(((th % (2 * PI)) + 2 * PI) % (2 * PI), 0.05 * sin(f * 17), ease(f / 0.22)) * (f < 1.1 ? 1 : 0);
  P.S.drop1 = f;
  P.g1 = 0.45 * hop(clamp01((u - FALL) / 0.24));
  cue(P, 'rattle' + floor(f * 14), f > 0.2 && f < 1.2);
  cue(P, 'last', f > 1.18);
  const j = beat(f, 0, 0.05, 0.08, 0.3),
    see = beat(f, 0.18, 0.34, 1.1, 1.3),
    tr = see * sin(t * 60) * 0.02,
    tough = beat(f, 1.36, 1.5, 2.12, 2.3),
    a = beat(f, 2.2, 2.32, 2.5, 2.62),
    b = beat(f, 2.58, 2.7, 2.9, 3.02),
    sad = ease((f - 3.12) / 0.55);
  P.rz += -0.12 * j + 0.12 * see + tr;
  P.y += -0.16 * j - 0.06 * see;
  P.ry += -0.16 * see + 0.24 * (b - a);
  look(P, f < 0.2 ? 1 : f < 1.3 ? -0.9 : b - a, f < 1.3 ? -0.6 : 0.4);
  F.mood = until(f, 'shock', 1.3, 'angry', 1.42, 'manic', 2.14, 'shock', 3.1, 'sleepy');
  F.brow = f > 1.3 && f < 2.14 ? -1 : 1;
  howls(P, f, u, { tough, sad, a, b });
}
// Then with bare wheels! He holds them out and lets them howl. Nothing on them. They run down, tick back by one tooth, and so does he.
function howls(P, f, u, { tough, sad, a, b }) {
  const { F } = P,
    rev = f - 1.42;
  const spun =
      rev < 0
        ? 0
        : rev < 0.25
          ? 44 * rev * rev
          : rev < 0.75
            ? 2.75 + 22 * (rev - 0.25)
            : 13.75 + 22 * 0.34 * (1 - exp(-(rev - 0.75) / 0.34)),
    tick = 0.25 * beat(f, 2.95, 3.05, 3.1, 3.3);
  P.wr0 = -spun + tick;
  P.wr1 = spun - tick;
  cue(P, 'whirr' + floor(f * 12), rev > 0.1 && rev < 0.8);
  const howl = tough * sin(u * 66);
  P.fold0 = 0.26 * tough + 0.17 * sad + 0.05 * a;
  P.fold1 = 0.26 * tough + 0.17 * sad + 0.05 * b;
  P.rx += 0.2 * tough + 0.17 * sad;
  P.y += 0.12 * tough - 0.36 * sad;
  P.z = 0.25 * tough;
  P.rz += 0.014 * howl + 0.07 * (a - b);
  if (f > 1.3 && f < 2.9) {
    const st = beat(f, 1.36, 1.52, 2.6, 2.8);
    put(P, 1, 0.15 * st, 0.3 * (beat(f, 1.36, 1.43, 1.45, 1.52) + beat(f, 2.6, 2.68, 2.72, 2.8)), 0.45 * st);
  }
  if (f > 1.3 && f < 2.2) look(P, 0, -0.1);
  if (f > 3.05) F.up = -1;
  P.sad = ease((f - 3.08) / 0.1);
}

// The right tray leaves from where it hung when the clip began (pose() notes that in `hung`) and falls; if it lay on the floor already it is only knocked aside.
export const jumps = ({ hung }) => (hung.p.y < 0.4 ? 9 : 0),
  lands = (him) => (jumps(him) + sqrt(jumps(him) ** 2 + 124 * max(0, him.hung.p.y))) / 62;
