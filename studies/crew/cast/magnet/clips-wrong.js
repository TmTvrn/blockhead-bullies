// Wrong pole: his lever tips over by itself, and what he pulls at now is the floor.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { HUB, RAD, SIT } from './model.js';
import { back, ring, up } from './numbers.js';
import { put, tell, to } from './pose.js';
import { CLICK, CUES, FALL, FREE, SLAM, TIP } from './times.js';
const { PI, abs, exp, max, min, sin } = Math;

// ---- wrong pole. The lever tips over by itself; what he pulls at now is the floor.
export function wrong(him, u, t) {
  const { P } = him,
    { F } = P;
  const land = u - SLAM - FALL,
    down = clamp01((u - SLAM) / FALL) ** 1.7,
    up2 = up(u, 4.35, 0.45),
    sit = up(u, 4.35, 0.5),
    stand = up(u, 5.35, 0.55);
  P.lever =
    u < TIP
      ? 0.55 - 0.12 * abs(sin(u * 24)) * up(u, 0.2, 0.2)
      : u < 3.72
        ? -0.75 + 0.3 * ring(u - TIP, 40, 8)
        : mix(-0.75, 0.55, back((u - 3.72) / 0.12));
  tell(P, u, CUES.wrong);
  if (u < SLAM) {
    const f = up(u, TIP + 0.06, 0.12);
    F.mood = u < TIP + 0.05 ? 'smug' : 'shock';
    F.y = f;
    F.x = u < 0.5 ? sin(u * 9) * 0.6 : 0;
    P.sx = -0.1 * f;
    P.bp = -0.3 * f;
    P.buzz = f * 0.8;
    P.hum = f;
    P.hy -= 0.2 * f;
    return;
  }
  // Flat on his back, spread out like a star.
  // Two heaves with a small give between them; when the shoe comes off he goes on the way he pulled, and swings back once.
  const strain = u < FREE ? max(0.62 * beat(u, 1.72, 1.9, 1.99, 2.12), up(u, 2.18, 0.3)) : 1 - up(u, FREE + 0.03, 0.14),
    haul = u < FREE ? strain : 1 - up(u, FREE + 0.12, 0.45) + 0.45 * ring(u - FREE, 13, 4.5),
    pop = u > FREE ? 1 : 0,
    wave = pop * beat(u, FREE, FREE + 0.2, 3.0, 3.1),
    slap = u > 3.12,
    reach = up(u, 3.3, 0.35),
    shiver = 0.05 * sin(t * 71);
  const flat = down * (1 - up2),
    hop = 0.34 * abs(sin(min(PI * 2, max(0, land) * 13))) * exp(-max(0, land) * 6);
  P.hy -= 0.2 * (1 - down) * (1 - sit);
  P.rx = mix(0, -PI / 2, flat) + 0.12 * strain * flat;
  const peer = up(u, 1.45, 0.4) * flat;
  P.hang = 1 - flat + 0.36 * peer;
  P.hy = mix(mix(P.hy, SIT, sit), 0.98 + hop, flat);
  P.hz = mix(0, -1.9, flat);
  P.hx *= 1 - down;
  P.rz =
    P.rz * (1 - down) + (0.065 * strain * strain * (u < FREE ? sin(t * 43) : 0) - 0.16 * haul + 0.13 * wave) * flat;
  P.sx = -0.1 * (1 - down);
  P.sz *= 1 - down;
  for (const i of [0, 1]) {
    put(P, i, RAD, 0, 0);
    to(P, i, sit, 3.6, 0, 0.4);
    to(P, i, flat, 3.75, 0.31, 1.7 + 0.2 * i, 0, 0, 0, 1);
  }
  // The floor holds both shoes; the first comes off with the plop, the other when the lever is back.
  if (him.nailed) {
    P.nail0 =
      max(up(u, 1.22, 0.1) * (1 - up(u, FREE, 0.06)), up(u, 3.07, 0.05) * (1 - up(u, 3.3, 0.14)), up(u, 3.98, 0.25)) *
      (1 - up(u, 4.33, 0.1));
    P.nail1 = max(up(u, 1.22, 0.1) * (1 - up(u, CLICK, 0.1)), up(u, 4.05, 0.25)) * (1 - up(u, 4.33, 0.1));
  }
  P.hx += 0.85 * haul * flat;
  P.sz -= 0.2 * haul * flat;
  for (const i of [0, 1]) P['y' + i] += 0.8 * sin(PI * up2) ** 0.5 + 0.5 * sin(PI * down) * (u < 1.3 ? 1 : 0);
  if (u < 4.35) {
    // First pole: it stretches, it comes off with a plop, he waves with it, and it slaps back. Then the clever way: the lever.
    const k = slap ? 0 : max(0.38 * strain, wave),
      hand = reach * (1 - up(u, 3.95, 0.3));
    to(P, 0, k * flat, 2.6 + shiver * strain, 2.6 + wave * 0.5 * (1 + 0.3 * sin(t * 24)), 1.2, 0, 0, 0, 1);
    to(P, 0, hand, 1.0, 2.15, -2.5 - 0.35 * beat(u, 3.6, 3.72, 3.8, 3.95), 0, 0, 0, 1);
    to(P, 1, 0.3 * beat(u, 3.75, 3.95, 4.1, 4.35), 3.2, 2.2, 1.4, 0, 0, 0, 1);
  }
  P.hum = u < 3.74 ? 0.9 : 0;
  P.buzz = u < 3.74 ? 0.25 + strain : 0;
  P.bp = -0.3 * (1 - down) + 0.3 * peer + 0.12 * ring(land, 20, 5) - 0.25 * strain * flat + 0.2 * ring(u - 4.72, 14, 4);
  if (stand > 0) {
    P.hy = mix(P.hy, HUB, stand);
    for (const i of [0, 1]) to(P, i, stand, RAD, 0, 0);
  }
  F.mood =
    land < 0.55
      ? 'stun'
      : u < 1.75
        ? 'dazed'
        : u < FREE
          ? 'grit'
          : u < 3.1
            ? 'haha'
            : u < 3.35
              ? 'shock'
              : u < CLICK
                ? 'grit'
                : u < 4.7
                  ? 'chuckle'
                  : u < 5.1
                    ? 'dazed'
                    : 'smug';
  F.x = strain * -0.8 + wave * -0.8 + (u > 5 ? sin(u * 6) : 0);
  F.y = reach * (u < 3.9 ? 1 : 0);
  P.dizzy = beat(land, 0, 0.1, 0.5, 0.7);
}
