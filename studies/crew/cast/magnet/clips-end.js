// He gives up, he helps, he is knocked out.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { HUB, RAD, SIT } from './model.js';
import { back, ring, up } from './numbers.js';
import { put, tell, to } from './pose.js';
import { CRATE, CUES, D, DROP, FINDS, POP, STEP, dropOf } from './times.js';
const { PI, abs, cos, exp, max, min, sin } = Math;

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

// Mended with a borrowed bolt. He combs the grass: whatever would hurt a foot jumps to his pole, and goes into the crate.
const PAT = 1.12;
export function helps(him, u) {
  const { P } = him,
    { F } = P;
  P.pinned = 'spare';
  const n = D.helps,
    sweep = u < 2.35 ? sin(((u - 0.3) / 2.05) * PI * 3) * up(u, 0, 0.35) * (1 - up(u, 2.0, 0.35)) : 0,
    go = up(u, 2.35, 0.5) * (1 - up(u, 4.3, 0.5)),
    nod = beat(u, 3.3, 3.45, 4.1, 4.3);
  // He stands on the outer pole and leans over it, the face hangs clear of that arm.
  P.hx = -1.35 + 1.15 * go;
  P.hz = 0.35;
  P.hy = HUB - 0.5 - 0.1 * abs(sweep) + 0.1 * go;
  P.rz = 0.1 - 0.05 * go + 0.04 * sweep;
  P.rx = 0.12;
  P.sz = 0.3 - 0.12 * go - 0.05 * sweep;
  P.sx = -0.1;
  P.ry = 0.05 + 0.1 * go;
  put(P, 0, 2.85, 0, 0);
  const pat = beat(u, 3.86, 3.98, 4.0, 4.08) * 0.6 + beat(u, 4.08, 4.2, 4.26, 4.42),
    bob = 0.12 * beat(u, DROP - 0.12, DROP - 0.03, DROP, DROP + 0.15) + PAT * pat,
    full = up(u, 0.75, 0.3) * (1 - up(u, DROP, 0.2));
  put(
    P,
    1,
    mix(2.3 + 0.45 * sweep, CRATE[0] - 0.05, go),
    mix(0.85 + 0.65 * full, 2.15 - bob, go) + 0.4 * sin(PI * go),
    mix(1.75 + 0.2 * cos((u * 10 * PI) / n), CRATE[1], go),
    0,
    0,
    0,
    0,
  );
  P.air1 = 1;
  P.p1 = -0.16 * (1 - go);
  P.r1 = -0.1 * sweep;
  P.lever =
    u > DROP - 0.06 && u < 4.2
      ? mix(0.55, -0.75, back((u - DROP + 0.06) / 0.12))
      : u >= 4.2
        ? mix(-0.75, 0.55, back((u - 4.2) / 0.12))
        : 0.55;
  P.hum = 0.42 * (1 - go) * up(u, 0.1, 0.2) * (1 - up(u, n - 0.3, 0.25)) * (1 - 0.6 * full);
  P.only = 1;
  P.grass = [2.3, 1.85];
  P.crate = CRATE;
  FINDS.forEach(([i, a, x, z], j) => (P.loot[i] = { kind: 'help', u, a, x, z, j, drop: dropOf(j) }));
  tell(P, u, CUES.helps);
  [
    [3, -0.3, 0.3],
    [5, 0.1, -0.08],
  ].forEach(([i, x, z]) => (P.loot[i] = { kind: 'kept', x, z })); // what he found before
  F.x = mix(0.55 + 0.25 * sweep, 0.9 - 0.6 * nod, go);
  F.y = -0.7 + 1.0 * nod;
  P.sy = mix(0.35, 0.5 - 0.35 * nod, go) + 0.06 * sweep;
  P.bp = 0.16 * (1 - nod) + 0.14 * nod * sin(u * 16);
  F.mood = nod > 0.4 ? 'haha' : go > 0.5 ? 'smug' : 'chuckle';
  F.brow = 0.5;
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
