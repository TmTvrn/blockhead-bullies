// Mended with a borrowed bolt. A little one has stepped on something: he combs the grass, and whatever would hurt a foot jumps to his pole and goes into the crate. But the crate has steel bands.
// He pats the lot down, lifts his shoe, and the crate comes along. He shakes it. It takes the little one to pull it off, and then it all lies in the grass again.
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { TALL } from './meadow.js';
import { HUB } from './model.js';
import { back, ring, up } from './numbers.js';
import { put, tell } from './pose.js';
import { CRASH, CRATE, CUES, D, DROP, FINDS, LET, LIFT, OUCH, PAT, dropOf } from './times.js';
const { abs, sin } = Math;

// Where his left pole hangs: from when on, how far out, how high the sole, how far to the front; how long the way takes.
const [ONE, TWO, THREE] = FINDS,
  [OUT, FAR] = CRATE,
  HAND = [
    [-9, OUT, 2.0, FAR, 1],
    [OUCH + 0.35, 3.3, 1.5, 2.5, 0.4],
    [ONE[1] - 0.42, ONE[2] + 0.1, 0.95, ONE[3] - 0.15, 0.36],
    [TWO[1] - 0.2, TWO[2], 1.45, TWO[3] + 0.05, 0.24],
    [THREE[1] - 0.2, THREE[2], 1.6, THREE[3] - 0.1, 0.24],
    [DROP - 0.46, OUT, 2.7, FAR, 0.4],
    [PAT - 0.13, OUT, TALL, FAR, 0.13],
    [LIFT, OUT - 0.3, 2.85, FAR, 0.4],
    [LET + 0.02, OUT - 0.45, 3.4, FAR - 0.3, 0.16],
    [LET + 0.4, OUT, 2.0, FAR, 0.5],
  ];
function hand(u) {
  let w = OUT,
    y = 2,
    z = FAR;
  for (const [from, a, b, c, long] of HAND) {
    const k = ease((u - from) / long);
    w = mix(w, a, k);
    y = mix(y, b, k);
    z = mix(z, c, k);
  }
  return [w, y, z];
}
// He looks at it from below, and shakes: twice politely, then for good.
const shakes = (u) => 0.35 * span(u, 4.3, 4.5, 0.06) + span(u, 4.55, LET, 0.08);

export function helps(him, u) {
  const { P } = him,
    comb = ease((u - OUCH - 0.4) / 0.4) * (1 - up(u, DROP - 0.46, 0.4)),
    shake = shakes(u),
    wag = shake * sin(u * 34) * P.calm,
    let_ = u - LET,
    glad =
      span(u, DROP + 0.2, LIFT + 0.05, 0.12) + ease((u - CRASH - 0.2) / 0.15) * (1 - ease((u - D.helps + 0.12) / 0.1)),
    [w, y, z] = hand(u);
  P.pinned = 'spare';
  P.meadow = u;
  // He stands on the outer pole and leans over it, the face hangs clear of that arm.
  P.hx = -0.35 - 0.75 * comb + 0.12 * wag - 0.35 * beat(let_, 0, 0.1, 0.16, 0.6);
  P.hz = 0.35 + 0.45 * comb;
  P.hy = HUB - 0.35 - 0.25 * comb + 0.1 * abs(wag) - 0.65 * beat(let_, 0.02, 0.2, 0.3, 0.75);
  P.rz = 0.05 + 0.05 * comb + 0.05 * wag - 0.12 * ring(let_, 11, 4);
  P.rx = 0.05 + 0.08 * comb;
  P.sz = 0.14 + 0.14 * comb - 0.14 * wag + 0.3 * ring(let_, 9, 3);
  P.sx = -0.08;
  P.ry = 0.12;
  put(P, 0, 2.85, 0, 0);
  put(P, 1, w + 0.32 * wag, y + 0.12 * abs(wag) - 0.1 * beat(u, DROP - 0.1, DROP - 0.02, DROP, DROP + 0.14), z);
  P.air1 = 1;
  P.r1 = 0.16 * wag;
  P.q1 = 0.16 * wag;
  P.lever = mix(0.55, -0.75, back((u - DROP + 0.06) / 0.12) - back((u - PAT + 0.1) / 0.12));
  P.hum = 0.39 * comb;
  P.only = 1;
  P.stuck = u >= LIFT - 0.02 && u < LET ? 1 : 0;
  FINDS.forEach(([i, a, x, far], j) => (P.loot[i] = { kind: 'help', u, a, x, z: far, j, drop: dropOf(j) }));
  P.loot[3] = { kind: 'kept', at: 3 }; // what he found before
  P.loot[5] = { kind: 'kept', at: 4 };
  tell(P, u, CUES.helps);
  face(P, u, comb, glad, shake);
}
const MOODS = [
  [0, 'smug'],
  [OUCH, 'shock'],
  [OUCH + 0.62, 'chuckle'],
  [DROP - 0.3, 'smug'],
  [DROP + 0.15, 'haha'],
  [LIFT + 0.12, 'smug'],
  [LIFT + 0.3, 'shock'],
  [4.52, 'grit'],
  [LET, 'shock'],
  [CRASH + 0.3, 'haha'],
  [D.helps - 0.1, 'smug'],
];
function face(P, u, comb, glad, shake) {
  const { F } = P,
    crate = span(u, LIFT + 0.2, LET, 0.12);
  for (const [from, mood] of MOODS) if (u >= from) F.mood = mood;
  F.x = mix(0.25, 0.75, comb) + 0.5 * crate;
  F.y = mix(-0.4, -0.7, comb) + 0.6 * crate;
  F.brow = crate > 0.5 && shake < 0.5 ? 1 : 0.4;
  P.sy = 0.1 + 0.25 * comb + 0.3 * crate;
  P.bp = 0.12 + 0.06 * comb - 0.12 * glad + 0.12 * glad * sin(u * 16);
  P.F.glow = 0;
}
