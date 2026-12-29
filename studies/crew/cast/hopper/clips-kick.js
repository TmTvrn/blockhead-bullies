// Kick! One leg fires like a cannon; the body goes round once with it; then the leg will not come back in. And what becomes of it when he has only one leg left.
import { beat, sides, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { HIGH } from './model.js';
import { BELLY, REST, SHORT, TAU } from './numbers.js';
import { LEG, arm, buzz, fade, lame, put, soft } from './pose.js';
import { CLACK, FIRE, HISS, PULLS, SIT, THERE, TOTAL, TUGS, YANK } from './times.js';
const { PI, abs, exp, min, sin } = Math;

// He leans over the leg he stands on. u = seconds since the wind began, as it was drawn (see FIRE).
function lean(P, u) {
  const w = tween(u, 0, 0.3) * (1 - tween(u, 3.04, 3.38));
  P.x = 0.85 * w;
  P.rz = -0.07 * w;
  P.L1 = mix(REST, 3.9, w);
}
function shoot(P, u) {
  const { F } = P,
    c = tween(u, 0.12, 0.42),
    f = ease((u - FIRE + 0.01) / 0.04),
    s = u - FIRE,
    tr = tween(u, 0.5, 0.75) * (1 - f);
  lean(P, u);
  put(P, 0, {
    po: c,
    al: mix(mix(0, 0.95, c), 1.6, min(1, 2.5 * f)) + 0.05 * sin(s * 40) * f * exp(-s * 6),
    re: mix(mix(1.7, 1.25, tr), 7.3, f * f),
    L: mix(mix(REST, SHORT, c), SHORT + 0.1, f),
    jet: 0.6 * tr + 0.8 * f * (1 - tween(s, 0.1, 0.4)),
  });
  P.rx = 0.16 * c - 0.42 * tr - 0.6 * tween(s, 0, 0.05) * f - (TAU - 0.6) * tween(s, 0.17, 0.62) * f;
  P.z = -0.35 * tr + 0.3 * f * (1 - tween(s, 0.05, 0.2)) - 0.5 * tween(s, 0.05, 0.25);
  P.shake = 0.8 * tr;
  P.seam = tr;
  P.h = 2.45 + 0.6 * tr + 0.7 * f - 1.1 * tween(s, 0.2, 0.5);
  F.mood = u < 0.42 ? 'angry' : f < 0.5 ? 'rage' : s < 0.2 ? 'bellow' : 'shock';
  F.brow = s < 0.2 ? -1 : 0.6;
  F.glow = 0.7 * tr;
}
// It lies there, long and stiff. A look; two pulls that only stretch the rod; a look; and one with everything he has: home it comes, with a clack.
function haul(P, u) {
  lean(P, u);
  const { F } = P,
    a = u - FIRE - THERE,
    drop = clamp01(a / 0.14) ** 2,
    z0 = 6.72,
    [A, B] = TUGS,
    bow = [A, B, YANK].reduce((k, x) => k + beat(a, x - 0.13, x - 0.03, x - 0.02, x + 0.05), 0),
    one = beat(a, A, A + 0.06, A + 0.12, A + 0.22),
    two = beat(a, B, B + 0.06, B + 0.12, B + 0.22),
    tug = one + two,
    big = beat(a, YANK, YANK + 0.09, CLACK - 0.02, CLACK + 0.12),
    n = soft(clamp01((a - YANK - 0.03) / (CLACK - YANK - 0.03)), 0.5),
    clack = beat(a, CLACK - 0.01, CLACK + 0.04, CLACK + 0.07, CLACK + 0.3),
    after = beat(a, CLACK + 0.04, CLACK + 0.09, CLACK + 0.12, CLACK + 0.34),
    end = tween(a, CLACK + 0.06, CLACK + 0.32);
  P.rx =
    0.4 * sin(a * 8) * exp(-a * 5) +
    0.2 * span(a, 0.2, A - 0.1, 0.08) +
    0.24 * bow -
    0.62 * one -
    0.4 * two -
    0.3 * big -
    0.42 * clack +
    0.2 * span(a, B + 0.2, YANK - 0.1, 0.08);
  P.z = (-0.5 + 0.2 * bow - 0.7 * tug - 0.55 * big) * (1 - end) - 0.15 * clack;
  P.h = 2.65 - 0.2 * bow + 0.25 * tug + 0.75 * big - 0.2 * end - 0.3 * after;
  P.pad = 0.45 * after + 0.15 * bow;
  P.L1 -= 0.3 * after;
  P.rat = clack;
  put(P, 0, {
    z: (z0 - 0.4 * two) * (1 - n),
    y:
      mix(1.85, 0.05, drop) * (1 - tween(a, YANK, YANK + 0.1)) +
      0.95 * sin(PI * n) +
      0.12 * sin(a * 30) * exp(-a * 12) * drop,
    p: mix(-1.5, -0.12, drop) * (1 - n),
    L: mix(SHORT + 0.1 + 1.1 * tug, REST, tween(n, 0.4, 1)),
    jet: 0.6 * tug + 0.9 * big,
    al: 1.6,
    re: 7.3,
  });
  F.mood =
    a < 0.2
      ? 'stun'
      : a < A - 0.12
        ? 'shock'
        : a < B + 0.2
          ? 'grit'
          : a < YANK - 0.1
            ? 'dazed'
            : a < CLACK
              ? 'rage'
              : a < CLACK + 0.16
                ? 'stun'
                : 'smug';
  F.up = a < CLACK - 0.1 ? -0.8 : 0;
  F.look = a < CLACK - 0.1 ? -0.5 : 0;
  F.brow = a < A - 0.12 || (a > B + 0.2 && a < YANK - 0.1) ? 0.8 : -0.6;
}
function kick({ P }, u) {
  const late = u - FIRE - THERE;
  if (late < 0) shoot(P, u);
  else if (late >= 0.16) haul(P, u);
  else {
    // From one into the other. The boot is already where it will lie.
    const old = { ...P, F: {} };
    shoot(old, u);
    haul(P, u);
    for (const n of ['fx0', 'fy0', 'fz0', 'fp0']) old[n] = P[n];
    fade(P, old, 1 - ease(late / 0.16));
    if (P.po0 < 1) P.fy0 -= (0.55 * sin(PI * P.po0)) / (1 - P.po0);
  }
}
// Boot pulled back, three notches more: each time he leans farther behind it, the boot comes up at you, and it trembles worse, until it hisses.
function tremble(P, u) {
  const k = tween(u, 0.7, 0.9),
    n = clamp01((u - 0.75) / (TOTAL.kickwind - 0.75)),
    go = tween(u, HISS, HISS + 0.08);
  let tight = 0,
    jerk = 0;
  for (const at of PULLS) {
    tight += tween(u, at, at + 0.07) / 3;
    jerk += beat(u, at, at + 0.05, at + 0.07, at + 0.18);
  }
  P.al0 += k * (0.03 + 0.05 * n) * buzz(u, 0, 11) + 0.42 * tight + 0.1 * jerk;
  P.re0 -= 0.1 * go;
  P.jet0 = 0.12 * k + 0.5 * jerk + 0.9 * go;
  P.rx -= 0.34 * tight + 0.1 * jerk + 0.1 * go;
  P.z -= 0.45 * tight + 0.08 * jerk;
  P.h -= 0.35 * tight + 0.1 * jerk;
  P.L1 -= 0.3 * tight;
  P.rat = 0.5 * jerk;
  P.pad = 0.12 * k * buzz(u, 0.05) + 0.3 * jerk;
}

export function pullBack(him, u) {
  kick(him, min(u, 0.75) + 0.2 * clamp01((u - 0.75) / (TOTAL.kickwind - 0.75)));
  tremble(him.P, u);
}
export const fire = (him, u) => kick(him, FIRE + u);
export const bringHome = (him, u) => kick(him, FIRE + TOTAL.kickstrike + u);

// The kick needs two: one to stand on, one to kick with. The stump kicks, nothing is on it, and down he sits.
function sitDown(him, u) {
  const { P } = him,
    { F } = P,
    i = lame(him),
    o = 1 - i,
    s = u - TOTAL.kickwind,
    c = tween(u, 0.12, 0.45),
    tr = tween(u, 0.5, 0.8) * (1 - tween(s, -0.02, 0.02)),
    f = tween(s, 0, 0.09),
    sits = clamp01((s - 0.1) / (SIT - 0.1)) ** 1.7,
    a = s - SIT,
    r = a > 0 ? exp(-a * 7) : 0,
    up = tween(s, 2.0, 2.36),
    low = sits * (1 - up),
    pat = beat(s, 1.0, 1.08, 1.12, 1.24) + beat(s, 1.34, 1.42, 1.46, 1.58),
    hops = sin(PI * clamp01((s - 1.98) / 0.36));
  P.h = mix(mix(HIGH, 2.5, c), HIGH, up) + 0.25 * f * (1 - sits);
  P.h = mix(P.h, BELLY, low) + 0.4 * abs(sin(a * 12)) * r * (a > 0 ? 1 : 0);
  P[LEG[o].L] = mix(REST, SHORT + 0.2, 0.5 * c * (1 - up) + 0.5 * low);
  P.rx =
    0.2 * c * (1 - f) + 0.05 * tr * buzz(u) - 0.5 * f * (1 - 0.6 * sits) * (1 - up) + 0.2 * low * tween(s, 0.8, 1.0);
  P.rz = sides[o] * (-0.1 * c * (1 - low) + 0.12 * low * r);
  P.z = -0.3 * tr - 0.55 * low;
  put(P, o, { z: 1.3 * low, x: 0.95 * low, p: -0.45 * low * (1 - 0.3 * r), y: 0.3 * hops });
  P.pad = 0.6 * beat(a, 0, 0.05, 0.1, 0.3);
  P.shake = 0.7 * tr;
  P.rat = 0.5 * tr + r * (a > 0 ? 1 : 0);
  arm(P, i, 1, 0.5, 0.3, 0.4);
  arm(P, i, c, 0.22, 0.12 + 0.03 * tr * buzz(u), -0.95);
  arm(P, i, f, 0.2, 0.35 + 0.12 * sin(a * 22) * r, 0.95);
  arm(P, i, tween(s, 0.75, 0.95), 0.35, 0.5 + 0.35 * pat, 0.8);
  arm(P, i, up, 0.8, 0.42, 0.3);
  F.mood =
    u < 0.42
      ? 'angry'
      : s < 0
        ? 'rage'
        : s < 0.2
          ? 'bellow'
          : a < 0.35
            ? 'stun'
            : s < 1.6
              ? 'shock'
              : s < 2.0
                ? 'dazed'
                : 'grit';
  F.look = s > 0.75 && s < 1.9 ? -0.8 * sides[o] : 0;
  F.up = s > 0.75 && s < 1.9 ? 0.1 : 0;
  F.brow = s < 0.2 ? -1 : 0.8;
}
export const lameWind = sitDown;
export const lameStrike = (him, u) => sitDown(him, TOTAL.kickwind + u);
export const lameRecover = (him, u) => sitDown(him, TOTAL.kickwind + TOTAL.kickstrike + u);
