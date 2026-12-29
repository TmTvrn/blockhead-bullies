// "Loop the loop!"  He burns his pads on the floor, then loops round you leaning in like a racer, and adds a pirouette.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { R } from './model.js';
import { F0, FLUSH, FOLDED } from './numbers.js';
import { between, both, out, put, tuck } from './pose.js';
import { FROM, LOOP, SPIN, look, loop } from './rolling.js';
import { GO, STOP } from './times.js';
const { sin } = Math;

export function wind(him, u) {
  const { P } = him,
    { F } = P;
  // One boot up, the other boot up, a balance; then he burns his pads on the floor where he stands, creeping backwards, and stops dead: that is your warning.
  const u0 = tween(u, 0.12, 0.36),
    u1 = tween(u, 0.36, 0.6),
    q = clamp01((u - GO) / (STOP - GO)),
    stop = tween(u, STOP, STOP + 0.07),
    bal = beat(u, 0.3, 0.55, 0.6, 1.0);
  both(P, 0, 2.2 + 0.25 * bal, -2.1 + 0.45 * bal - 0.1 * q, 1.15, mix(-0.25 - 0.3 * bal, 0.25, q) - 0.5 * stop);
  P.t1 = u0;
  P.t0 = u1;
  put(P, 1, 0, 0, 0.4 * u0);
  put(P, 0, 0, 0, 0.4 * u1);
  P.x = -0.24 * beat(u, 0.05, 0.25, 0.32, 0.55) + 0.12 * bal * sin(u * 17) + FROM * q ** 1.4;
  P.a = 0.07 * bal * sin(u * 23) - 0.26 * q ** 1.5 + 0.08 * stop;
  P.f = F0 * q ** 3 - (P.x * (1 - q)) / R;
  P.r = 0.14 * bal * sin(u * 15) + 0.3 * q + 0.16 * stop;
  P.shake = 2 * q * q * (1 - stop) + 0.25 * stop;
  P.slide = 0.12 * q;
  P.grind = q > 0.12 && q < 1 ? q * 1.3 : 0;
  F.mood = u < 0.12 ? 'idle' : u < GO ? 'grit' : u < 1.5 ? 'angry' : u < STOP ? 'rage' : 'manic';
  F.brow = bal > 0.3 ? 0.8 : -0.6 * q;
  F.glow = 0.7 * q;
  F.look = bal > 0.3 ? sin(u * 12) : 0.5 * q;
}

export function strike(him, u) {
  const { P } = him,
    { F } = P;
  look(loop, u, P);
  P.f += F0;
  const k = u / LOOP,
    s = u - LOOP;
  P.r += 0.46 * out(u, 0, 0.12) - 0.36 * beat(u, 0.06, 0.2, 0.3, 0.8) + 0.25 * beat(k, 0.75, 0.95, 1, 1.15);
  both(P, 1, 2.2, -2.0, 1.15, -0.45);
  P.shake = 0.35;
  P.slide = 0.12 * out(u, 0, 0.3);
  if (s < 0) {
    F.mood = u < 0.3 ? 'rage' : 'manic';
    F.glow = 0.7;
    P.grind = u < 0.3 ? 1.3 : 0.5;
  } else {
    // The pirouette: boots in, then one long leg out. Look at me. By the end the block has slid flush and the right boot has folded in: he knows how this goes on.
    const j = s / SPIN,
      shows = tween(j, 0.3, 0.55) * out(j, 0.85, 1);
    P.lift = 0.5 * beat(j, 0.02, 0.2, 0.28, 0.45);
    tuck(P, 1, 1, 2.2 + 0.55 * shows, -2.0 + 1.0 * shows, 1.15 + 0.15 * shows, -0.45 - 0.45 * shows);
    tuck(P, 0, 1, ...between([2.2, -2.0, 1.15, -0.45, 0], FOLDED, tween(j, 0.6, 0.9)));
    P.un0 = tween(j, 0.6, 0.9);
    P.slide = FLUSH * tween(j, 0.55, 0.95);
    F.mood = j < 0.25 ? 'manic' : j < 0.86 ? 'smug' : 'shock';
    F.look = 0.7 * shows;
    F.up = 0.3 * shows;
  }
}
