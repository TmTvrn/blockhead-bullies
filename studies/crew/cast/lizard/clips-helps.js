// He helps: a little one has fallen into the well. He lowers his plunger, pulls it out in three heaves and sets it down as if it were an egg.
// It has found out that this is worth it, and jumps straight in again. He looks at us; then he starts anew.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { until } from '../../kit/cues.js';
import { snap } from '../../kit/fall.js';
import { cue, target } from './pose.js';
import { HANGS, LAND, WELL } from './props.js';
import { HELPS } from './times.js';
const { exp, sin } = Math,
  PUT = WELL.bottom + HANGS, // so low the plunger takes hold
  { grip: GRIP, heave: HEAVE, off: OFF, jump: JUMP, in: IN } = HELPS;

export function helps(him, u) {
  const { P } = him,
    { F, calm } = P;
  // Down it goes; just above the well he stops and aims. It grips, the load pulls his chin down, and he straightens in three heaves, the tail clicking along.
  const grip = u > GRIP,
    free = u > OFF,
    down = 0.7 * ease((u - 0.12) / 0.5) + 0.3 * ease((u - 0.86) / 0.2);
  let lift = 0,
    heave = 0;
  HEAVE.forEach((c, i) => {
    lift += snap(u - c, 0.15, 0.12, 26, 11) / 3;
    heave += beat(u, c - 0.08, c + 0.03, c + 0.08, c + 0.24);
    cue(P, 'click' + i, u > c);
  });
  const over = ease((u - 2.3) / 0.6),
    set = ease((u - 2.86) / 0.4),
    away = ease((u - OFF - 0.06) / 0.4),
    look = beat(u, 3.45, 3.65, 4.4, 4.6),
    jump = clamp01((u - JUMP) / (IN - JUMP)),
    gasp = beat(u, JUMP + 0.02, JUMP + 0.16, IN, IN + 0.2),
    sigh = beat(u, 4.98, 5.14, 5.5, 5.8),
    us = beat(u, IN + 0.06, IN + 0.2, IN + 0.55, IN + 0.75), // a look at us
    back = ease((u - 5.45) / 0.5),
    load = snap(u - GRIP, 0.07, 0.3) * (1 - lift) * (1 - set),
    turned = over * (1 - ease((u - 4.5) / 0.45)),
    bend = down * (1 - 0.75 * lift) * (1 - set);
  // He bends in knees and hips and keeps his head up, so that his hood never hides his eyes.
  P.well = 1;
  P.cu = u;
  P.wind = -0.2 + 0.2 * (1 - down) + 0.2 * back + 0.9 * lift * (1 - set) + 0.12 * heave;
  P.z = 0.55 + 0.25 * bend + 0.1 * load - 0.25 * heave - 0.2 * gasp;
  P.y = 0.14 - 0.42 * bend - 0.22 * load - 0.12 * heave + 0.3 * lift * (1 - away);
  P.rx = 0.12 + 0.16 * bend + 0.04 * load - 0.26 * heave - 0.16 * gasp;
  P.hx = -0.3 - 0.06 * bend - 0.08 * load - 0.08 * heave - 0.12 * look - 0.1 * gasp - 0.12 * sigh;
  P.hz = 0.07 * heave * (u < 1.8 ? 1 : -1);
  P.ry = 0.42 * turned;
  P.hy = 0.34 * turned - 0.05 * look + 0.5 * us;
  P.shake = 0.6 * heave;
  P.p0 = P.p1 = -0.14 * heave; // on his heels
  // The plunger hangs straight down from his chin; the little one, once it holds, hangs from the plunger. Before the little one jumps it is back in its dock, out of the way.
  const px = mix(WELL.x, LAND.x, over),
    pz = mix(WELL.z, LAND.z, over),
    swing = 0.16 * sin((u - GRIP) * 6.2) * lift * (1 - set) * calm,
    py = u < GRIP ? mix(2.95, PUT, down) : mix(mix(PUT, 3.3, lift), LAND.y, set);
  P.out = u < 5 ? 1 - away : back;
  if (u < 5) target(P, px + swing * 0.8, mix(py, 2.9, away), pz);
  else target(P, WELL.x, 2.95, WELL.z);
  P.sq =
    u < GRIP
      ? 0
      : free
        ? 0.3 * sin((u - OFF) * 34) * exp(-(u - OFF) * 8)
        : -0.2 * snap(u - GRIP, 0.05, 0.6) + 0.22 * lift * (1 - set) + 0.16 * heave;
  F.mood = until(
    u,
    ...['sniff', GRIP, 'grit', 2.25, 'sniff', 2.9, 'chuckle', JUMP + 0.05, 'shock', IN + 0.08],
    ...['sleepy', IN + 0.62, 'smug', IN + 0.95, 'sniff'],
  );
  F.up = mix(-0.9, 0, us);
  F.look = 0.7 * over * (1 - ease((u - 4.5) / 0.3));
  F.brow = 0.9;
  cue(P, 'grip', grip);
  cue(P, 'plop', free);
  cue(P, 'in', jump >= 1);
  for (let i = 3; i < 6; i++) cue(P, 'click' + i, u > HEAVE[i - 3] + 0.1);
}
