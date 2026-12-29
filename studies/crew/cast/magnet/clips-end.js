// He gives up, he is knocked out. What he does for others is in clips-helps.js.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { HUB, RAD, SIT } from './model.js';
import { back, ring, up } from './numbers.js';
import { put, tell, to } from './pose.js';
import { CUES, POP, STEP } from './times.js';
const { PI, exp, max, min, sin } = Math;

// He hides behind what he has: one pole. The other lies where it fell. It is quiet.
export function surrender(him, u) {
  const { P } = him,
    { F } = P;
  P.pinned = 'none';
  P.free = { u: 9 + u };
  const cover = up(u, 0.03, 0.36) + 0.1 * beat(u, 0.3, 0.4, 0.41, 0.54),
    glance = beat(u, 1.12, 1.3, 1.38, 1.46),
    dip = 0.5 * up(u, 1.98, 0.2) + 0.5 * up(u, 2.34, 0.22),
    over = up(u, 2.46, 0.3),
    low = up(u, 2.98, 0.72),
    hide = min(1, cover) * (1 - 0.32 * glance) * (1 - 0.72 * over) * (1 - low),
    bout = max(
      beat(u, 0.42, 0.48, 0.66, 0.82),
      0.7 * beat(u, 0.94, 0.98, 1.03, 1.12),
      beat(u, 1.48, 1.53, 1.68, 1.86),
      0.45 * beat(u, 2.2, 2.25, 2.3, 2.38),
      0.4 * beat(u, 2.76, 2.8, 2.86, 2.96),
    ),
    shake = (lag) => bout * sin((u - lag) * 63),
    tr = 0.035 * shake(0.04);
  // Between two shivers he draws breath and rises a little; before he goes into hiding he starts up, then sinks behind the pole.
  const breath = beat(u, 0.72, 0.9, 0.92, 1.02) + beat(u, 1.7, 1.94, 2.12, 2.26) + 0.8 * over * (1 - low),
    peek = max(0.4 * glance, over);
  // He shivers in short bouts and holds his breath between them; the shoe trembles a moment later than he does, the lever rattles along.
  // The face turns away in its yoke, into the crook of the arm; the shoe lies flat before it.
  P.hy = SIT;
  P.hx = 0.3;
  P.rz = 0.022 * shake(0) + 0.05 * hide;
  P.hy += 0.2 * beat(u, 0, 0.12, 0.14, 0.42) + 0.17 * breath;
  P.sx = 0.08 * beat(u, 0.2, 0.34, 0.36, 0.5);
  P.sz = 0.024 * shake(0.02);
  P.sy = -0.95 * hide;
  P.bp = 0.14 * hide + 0.12 * low;
  P.rx = 0.08 * hide;
  to(
    P,
    0,
    1,
    mix(2.0, 0.5 + 0.1 * over, cover) - tr,
    mix(0.4, 0.86 + 0.12 * breath * (1 - dip), cover) - 0.42 * dip,
    mix(1.6, 1.95, cover) + tr * 2,
    PI / 2,
    -0.35 * cover,
    0,
    0,
  );
  P.loosen = min(1, cover) * (1 - low);
  to(P, 0, low, 1.7, 0, 2.4, 0, -0.2);
  P.air0 = 1 - low;
  P.y0 += 0.4 * sin(PI * clamp01(cover)) * (1 - low) + 0.45 * sin(PI * low);
  F.mood = u < 1.0 ? 'blink' : (low > 0.3 && low < 0.9) || (u > 1.44 && u < 1.95) ? 'blink' : 'shock';
  F.brow = 1;
  F.x = 0.6 * peek * (1 - low);
  F.y = 0.2 * peek - 0.7 * low;
  P.lever = -0.1 + 0.09 * shake(0.05);
}

export function die(him, u) {
  const { P } = him,
    { F } = P;
  const clasp = ease(u / 0.18),
    k = min(u, POP),
    hold = up(u, 0.98, 0.05);
  let grow = 0,
    jolt = 0;
  STEP.forEach((a) => {
    grow += back((k - a) / 0.09) * (k > a ? 0.25 : 0);
    jolt += k > a ? ring(k - a, 46, 11) : 0;
  });
  const s = sin(k * 80) * grow * (1 - hold);
  P.hy = mix(HUB, SIT + 0.05, clasp) + 1.42 * grow + 0.1 * jolt;
  P.hx = 0.05 * sin(k * 67) * grow * (1 - hold);
  P.hz = -0.15 * grow;
  P.rz = 0.05 * s;
  P.sz = P.sx = 0;
  P.bp = 0.12 * jolt + 0.05 * s - 0.1 * grow;
  P.lever = 0.55 + (1.1 * jolt + 0.5 * s) * (1 - hold) - 0.55 * hold;
  P.hang = 1;
  for (const i of [0, 1]) put(P, i, mix(RAD, 2.35 - 0.5 * grow, clasp), 0, mix(0, 1.1 - 0.4 * grow, clasp), 0, 0);
  P.hum = 1 - grow;
  P.buzz = 1 - hold;
  P.cracks = clasp * grow * 4 + 0.001;
  F.mood = u > POP ? 'ko' : 'shock';
  F.brow = 1;
  F.glow = grow;
  F.y = 0.5 * hold;
  tell(P, u, CUES.die);
  if (u > POP) {
    P.burst = u - POP;
    P.hum = 0;
    P.cracks = 0;
    F.glow = 0.6 * exp(-P.burst * 5);
    P.pinned = 'fly';
  }
}
