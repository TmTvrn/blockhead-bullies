import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { until } from '../../kit/cues.js';
import { PLAY } from './model.js';
import { keys, snap } from './tools.js';
import { WIDE } from './numbers.js';
import { cue, look, put, step } from './pose.js';
import { HIT } from './times.js';
const { max, min, sin } = Math;

// Seconds after he let go: the pat on his cheek, three tugs [when, how hard], he gives up, he shakes the chain off his head.
const PAT = 0.56,
  TUGS = [
    [1.8, 0.45],
    [2.55, 0.7],
    [3.4, 1],
  ],
  LETGO = 4.35,
  FLIP = 5.0;

const BARE_END = [
  [0.1, 0],
  [0.22, 0.3, 'i'],
  [0.4, 2.7, 'l'],
  [PAT, 5.06, 'i'],
  [PAT + 0.1, 4.62, 'o'],
  [PAT + 0.21, 5.1, 'i'],
  [PAT + 0.3, 4.98],
  [PAT + 0.4, 5.12],
  [FLIP, 5.12],
  [FLIP + 0.16, 4.1, 'i'],
  [FLIP + 0.42, 0.25, 'l'],
  [FLIP + 0.62, -0.34, 'o'],
  [FLIP + 0.88, 0.12],
  [FLIP + 1.1, 0],
];
const LASHES = [
  [0.12, 0],
  [0.28, 1.4],
  [0.42, 1.2],
  [PAT - 0.03, 0.5],
  [PAT + 0.05, -0.35],
  [PAT + 0.13, 0.4],
  [PAT + 0.24, -0.5],
  [PAT + 0.36, -0.2],
  [PAT + 0.5, -0.5],
  [FLIP, -0.5],
  [FLIP + 0.14, 1.1],
  [FLIP + 0.3, 1.1],
  [FLIP + 0.46, -1.1],
  [FLIP + 0.68, 0.45],
  [FLIP + 0.9, 0],
];
const LEANS = [
  [0.2, 0],
  [PAT, 1],
  [FLIP, 1],
  [FLIP + 0.4, 0],
];
// Nothing holds against the one tray: the bare end of the chain runs up over its wheel and slaps his cheek, not hard, the lying tray drags him down to its side.
// He hangs over it with one stilt in the air and tugs, three times. It stays where it is. (Told for the right tray; mirror() does the rest.)
export function pulled(P, u) {
  const { calm } = P;
  P.a1 = keys(u, BARE_END);
  P.whip1 = keys(u, LASHES);
  P.f1 = 0.52 * keys(u, LEANS);
  const l0 = snap(u - 0.92, 0.3, 0.14) * (1 - ease((u - LETGO) / 0.42)),
    heave = TUGS.reduce((n, [at, k]) => n + k * beat(u, at, at + 0.2, at + 0.42, at + 0.5), 0),
    drop = TUGS.reduce((n, [at, k]) => n + k * beat(u, at + 0.42, at + 0.55, at + 0.57, at + 0.82), 0),
    crouch = TUGS.reduce((n, [at]) => n + beat(u, at - 0.16, at - 0.03, at, at + 0.14), 0),
    pat = beat(u, PAT, PAT + 0.05, PAT + 0.08, PAT + 0.26),
    l = l0 * (1 - 0.55 * heave + 0.14 * drop + 0.06 * crouch),
    home = ease((u - FLIP - 0.2) / 0.6),
    stoop = ease((u - 4.4) / 0.3) * (1 - ease((u - 5.15) / 0.45));
  P.y -= 0.5 * stoop;
  P.rz += 0.14 * stoop;
  P.rx += 0.14 * stoop;
  // He never stands up between the throw and the pull; bent as he is, the light end can drag a bit of chain back over the wheel.
  {
    const bent = ease((u - 0.05) / 0.15) * (1 - min(1, l0)) * (u < LETGO ? 1 : 0);
    P.rz = max(P.rz, 0.27 * bent);
    P.rx = max(P.rx, 0.2 * bent);
    P.x = min(P.x, -0.4 * bent);
    P.d = -PLAY + 0.75 * ease((u - 0.2) / 0.18) * (1 - ease((u - LETGO + 0.1) / 0.3)) * (1 - 0.6 * heave);
  }
  P.rz += 0.5 * l - 0.08 * home + 0.05 * pat;
  P.x += -0.95 * l + 0.1 * home;
  P.z += 0.3 * l;
  P.rx += 0.24 * l + 0.05 * pat;
  P.y += -0.12 * l - 0.12 * pat - 0.14 * drop + 0.1 * heave;
  P.ry = mix(mix(P.ry, 0.4, min(1, l0)), 0.5, stoop) * (1 - home) - 0.25 * pat;
  P.rz += 0.1 * pat;
  P.shake = 1.4 * heave * calm;
  // The stilt that lost the floor paddles for it, comes close with every tug and is snatched away again.
  const kick = l0 > 0.02 ? sin(u * 8.5) * l0 * (1 - min(1, heave)) * calm : 0,
    air = max(0, l0) * (1 - 0.72 * heave + 0.16 * drop);
  put(
    P,
    1,
    sides[1] * (WIDE + 0.95 * air),
    1.35 * air + 0.13 * kick * air,
    -0.3 - 0.75 * air + 0.22 * kick,
    0.45 * air + 0.16 * kick,
    0.28 * air,
  );
  cue(P, 'plant1', u > LETGO + 0.42);
  TUGS.forEach(([at, k], i) => {
    P.g0 += 0.32 * k * hop(clamp01((u - at - 0.44) / 0.24));
    cue(P, 'strain' + i, u > at + 0.04);
    cue(P, 'tug' + i, u > at + 0.46);
  });
  cue(P, 'pat', u > PAT);
  picksUp(P, u);
  frowns(P, u, heave);
}
// Straight again. A shake of the head throws the chain off, and he picks up what he has.
function picksUp(P, u) {
  const no = beat(u, FLIP - 0.24, FLIP - 0.14, FLIP + 0.1, FLIP + 0.24) * sin((u - FLIP) * 26);
  P.rz += 0.09 * no;
  P.ry += 0.12 * no;
  if (u > 5.25) P.d = mix(-PLAY, -1.15, ease((u - 5.25) / 0.65));
  P.a0 = 0.14 * beat(u, 5.15, 5.35, 5.6, 5.9);
  if (u > 5.45) {
    step(P, 0, [sides[0] * WIDE, 0.55], [0, 0], (u - 5.5) / 0.28);
    step(P, 1, [sides[1] * WIDE, -0.3], [0, 0], (u - 5.86) / 0.28);
    P.w0 = mix(0.42, 0.12, ease((u - 5.5) / 0.28));
    cue(P, 'stamp0', u > 5.78);
    cue(P, 'stamp3', u > 6.14);
  }
  const huff = beat(u, 6.2, 6.34, 6.6, 6.8);
  P.rz += 0.1 * huff;
  P.y += 0.1 * huff;
}
function frowns(P, u, heave) {
  const { F } = P,
    early = u < PAT - 0.1;
  F.glow = u < HIT ? 0.8 : 0;
  F.brow = u < PAT || u > LETGO + 0.3 || heave > 0.15 ? -1 : 1;
  if (u < 0) F.mood = 'rage';
  else if (u < HIT) F.mood = 'bellow';
  else if (heave > 0.15) F.mood = 'grit';
  else if (u < 1.6) F.mood = early ? 'haha' : u < PAT + 0.24 ? 'blink' : 'shock';
  else F.mood = until(u, 'shock', LETGO - 0.35, 'dazed', LETGO + 0.4, 'grit', FLIP + 0.3, 'angry', 6.8, 'idle');
  if (early) look(P, -0.6, -0.7);
  else if (u < 0.92) look(P, 0.7, 1);
  else look(P, u > LETGO - 0.35 && u < LETGO + 0.3 ? 0 : -0.8, -0.8);
}
