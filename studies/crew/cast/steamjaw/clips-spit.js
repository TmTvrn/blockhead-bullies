// His second trick: he lobs his bolt at you, forgets where it went, and learns.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { ROOF } from './model.js';
import { bolt, chew, cue, push, suck } from './pose.js';
import { HIT, OUT } from './times.js';
const { abs, cos, floor, max, sin } = Math;

// ---- second trick: he lobs his bolt at you, forgets where it went, and learns
export function spit(him, u) {
  const { P } = him,
    { t, F } = P;
  P.cig = 0;
  const load = beat(u, 0.86, 1.12, 1.34, OUT + 0.04),
    r = u - OUT;
  P.press = 0.15 + 0.85 * load;
  if (u < 0.92) {
    const q = u * 13;
    P.cr = 0.1 * sin(q);
    P.cx = 0.16 * sin(q);
    P.rz = -0.1 * sin(q);
    P.gape = 0.13 + 0.05 * cos(2 * q);
    P.roll = sin(q);
    F.mood = 'smug';
    F.look = 0.8 * sin(q);
    cue(P, 'cheek' + (sin(q) > 0 ? 1 : 0), abs(sin(q)) > 0.7);
  }
  if (u < 0.6) suck(P, u);
  P.rx = -0.3 * load;
  P.y = -0.45 * load;
  P.z = -0.3 * load;
  P.shake = 0.6 * load;
  const open = ease((u - OUT + 0.13) / 0.11);
  if (r <= 0) {
    P.gape = max(P.gape, 0.8 * open);
    P.share = 0.5;
    P.rx -= 0.08 * open;
    P.heat = open;
  }
  if (load > 0.05) {
    F.mood = 'grit';
    F.brow = -1;
    F.glow = load;
    P.cx = 0.1 * sin(t * 70) * load;
  }
  if (r > 0) lob(him, u, r);
  if (u > 3.96) push(P, u - 3.96);
}

// Out it goes, up, and comes down on him.
function lob(him, u, r) {
  const { P } = him,
    { F } = P;
  const blow = ease(r / 0.05),
    kick = blow * (1 - ease((r - 0.24) / 0.26));
  P.rx = mix(P.rx - 0.08, -0.38 * (1 - ease((r - 0.1) / 0.36)) - 0.1 * kick, blow);
  P.heat = max(kick, 1 - blow);
  P.share = 0.5;
  P.y = mix(P.y, 0.3 * kick, blow);
  P.z = mix(P.z, -0.45 * kick, blow);
  P.gape = mix(0.8, 0.95 * kick, blow);
  P.lid = 0.5 * kick;
  P.side = 0;
  for (const i of [0, 1]) P['p' + i] = 0.3 * kick;
  cue(P, 'spit', true);
  cue(P, 'jetA' + floor(r * 30), r < 0.16);
  F.mood = 'bellow';
  F.glow = kick;
  // Up it goes, and comes down on him.
  const T1 = HIT - OUT,
    w = clamp01(r / T1),
    top = 10;
  if (u < HIT) {
    bolt(P, 0, mix(2.0, ROOF, w) + top * hop(w), mix(2.3, 0.7, w) + 1.7 * hop(w), 8 * r, 0.4, ease((r + 0.017) / 0.06));
    if (w < 0.34 || w > 0.72) cue(P, 'trail' + floor(r * 40), true);
  } else {
    const c = clamp01((u - HIT) / 0.42);
    bolt(
      P,
      0.05,
      mix(ROOF, 1.7, c * c) + 2.4 * hop(c) * 0.8,
      mix(0.7, 1.95, ease(c * 1.3)) + 1.2 * hop(c),
      13 + 7 * c,
      0.4,
      1 - ease((c - 0.9) / 0.1),
    );
  }
  if (r > 0.35) wonder(him, u, r);
}

function wonder(him, u, r) {
  const { P } = him,
    { F } = P;
  // Right? Left? ... up.
  const a = beat(u, 1.8, 1.92, 2.12, 2.22),
    b = beat(u, 2.2, 2.32, 2.5, 2.62),
    c = beat(u, 2.62, 2.78, 3.02, 3.06),
    d = u - HIT,
    h = ease((r - 0.35) / 0.16);
  P.ry = 0.34 * (a - b);
  P.nod = -0.1 * (a + b);
  P.rx = mix(P.rx, 0.1 * (a + b) - 0.26 * c, h);
  P.y = mix(P.y, 0.08 * (a + b) + 0.12 * c, h);
  F.look = a - b;
  F.up = c;
  P.gape = mix(P.gape, 0.24 * c + 0.05 * (a + b), h);
  F.mood = u < 1.95 ? 'smug' : u < 2.62 ? 'idle' : 'shock';
  F.brow = 0.8 * (a + b) + c;
  if (d > 0) bonked(him, d);
}

function bonked(him, d) {
  const { P } = him,
    { F } = P;
  const s = beat(d, 0, 0.04, 0.07, 0.26);
  cue(P, 'bonk', true);
  P.y = -0.5 * s;
  P.nod = 0.16 * s;
  P.rx = 0.18 * s;
  P.lid = 0.5 * beat(d, 0, 0.06, 0.1, 0.3);
  P.gape = 0.85 * beat(d, 0.12, 0.26, 0.37, 0.42);
  P.share = 0.55;
  P.rx += -0.12 * beat(d, 0.12, 0.26, 0.4, 0.5);
  P.dizzy = beat(d, 0.02, 0.1, 0.5, 0.9);
  F.mood = d < 0.2 ? 'stun' : d < 0.42 ? 'shock' : 'wink';
  if (d > 0.42) {
    cue(P, 'bite', true);
    const e = d - 0.42;
    P.y = -0.16 * beat(e, 0, 0.04, 0.06, 0.2);
    P.rz = 0.1 * sin(e * 11) * (1 - ease(e / 0.8));
    P.gape = 0;
    chew(P, e, beat(e, 0.15, 0.3, 0.6, 0.85), 2);
  }
}
