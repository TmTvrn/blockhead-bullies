// The little one of Helps.
// Hops for joy beside the path, comes after him, falls over a wheel print, gets out of the way, and has the smooth path for itself in the end.
import { PI, abs, beat, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { cue } from './pose.js';
import { DONE, DRIVE, HEAD, SEE, STOP, TRIP, spot } from './trip.js';

export function little(P, u) {
  const NEAR = 3.95,
    ON = STOP - 0.95,
    put = (s, l, y, yaw, roll = 0, pitch = 0) => {
      const [x, z] = spot(s, l);
      P.kidAt = [x, y + 0.05, z, yaw, roll, pitch];
    },
    along = HEAD,
    face = HEAD - PI,
    n = clamp01((u - ON) / 0.34),
    walk = clamp01((u - ON - 0.34) / (TRIP - ON - 0.34)),
    fall = u - TRIP,
    OUT = SEE + 0.12,
    o = clamp01((u - OUT) / 0.4),
    RUN = DONE + 0.3,
    r1 = clamp01((u - RUN) / 0.34),
    r2 = clamp01((u - RUN - 0.34) / 1.15);
  // It waits at the far end, where the bumps begin for it. When he sets off it jumps aside and scampers past him to the smooth side.
  const a = clamp01((u - DRIVE - 0.05) / 0.34),
    b = clamp01((u - DRIVE - 0.45) / 1.75),
    home = along - 1.5;
  if (a < 1)
    put(
      mix(4.5, 4.2, a),
      mix(0.4, NEAR, a),
      a > 0 ? 0.95 * hop(a) : 0.3 * abs(sin(u * 9)) * beat(u, 0, 0.1, 0.45, 0.55),
      mix(home, face, a),
      0,
      0.12 * sin(a * PI),
    );
  else if (u < ON)
    put(
      mix(4.2, -2.5, b),
      NEAR,
      0.26 * abs(sin(b * 7 * PI)),
      b < 1 ? face : mix(face, 0.4, ease((u - DRIVE - 2.2) / 0.2)),
      0.14 * sin(b * 7 * PI),
      0.1 * (1 - ease(b * 6 - 5)),
    );
  else if (n < 1) put(-2.5, mix(NEAR, 1.7, n), 0.95 * hop(n), mix(0.4, along, ease(n * 1.5)), 0, 0.15 * sin(n * PI));
  else if (fall < 0)
    put(
      mix(-2.5, -1.5, walk),
      mix(1.7, 2.0, walk),
      0.28 * abs(sin(walk * 3 * PI)),
      along,
      0.17 * sin(walk * 6 * PI),
      0.08,
    );
  else if (o <= 0) {
    const d = min(1, fall / 0.13),
      sit = ease((u - SEE + 0.2) / 0.25);
    put(
      mix(-1.5, -1.3, d),
      2.0,
      0.05 * beat(fall, 0.13, 0.17, 0.19, 0.25),
      mix(along, along - 0.9, sit),
      0,
      mix(1.5 * d * d, 0, sit),
    );
    if (sit > 0 && sit < 1) P.kidAt[1] += 0.3 * hop(sit);
  } else if (o < 1)
    put(-1.3, mix(2.0, NEAR, o), 0.05 + 0.9 * hop(o), mix(along - 0.9, 0.2, ease(o * 2)), 0, 0.12 * sin(o * PI));
  else if (r1 <= 0)
    put(-1.3, NEAR, 0.1 * abs(sin(u * 6)), mix(0.2, HEAD + PI * 0.75, ease((u - OUT - 0.6) / 0.4)), 0.05 * sin(u * 6));
  else if (r1 < 1)
    put(-1.3, mix(NEAR, 0.4, r1), 0.95 * hop(r1), mix(HEAD + PI * 0.75, along, ease(r1 * 1.4)), 0, 0.12 * sin(r1 * PI));
  else
    put(
      mix(-1.3, 4.5, ease(r2)),
      0.4,
      0.3 * abs(sin(r2 * 5 * PI)) * (r2 < 1 ? 1 : 0),
      along - 1.5 * ease((u - RUN - 1.35) / 0.25),
      0.14 * sin(r2 * 5 * PI) * (1 - r2),
      0.1 * (1 - ease(r2 * 3 - 2)),
    );
  cue(P, 'fallen', fall > 0.12);
}
