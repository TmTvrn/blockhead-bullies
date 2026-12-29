// Knocked out.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { ease } from '../../../../game/src/core/math.js';
import { V, toss, moves } from './clockwork.js';
import { REST, RING } from './model.js';
import { LOW, flatNut, spot } from './numbers.js';
import { nut } from './nut.js';
import { arms, face, go } from './pose.js';
import { BURST } from './times.js';
const { abs, cos, max, min, sin } = Math;

const DIES_MOVES = moves([
  [0.25, { s: LOW }],
  [0.6, { s: LOW }],
  [1.72, { s: 1.7 }],
  [BURST, { s: 4.9 }, 'in'],
]);

// ---- Knocked out: overwound. The ring goes faster and faster, the castings gape, light in the crack, and up it goes like a whirligig.
export function dies({ P, F, hull }, s0) {
  const s = min(s0, BURST),
    t = s,
    u = s / BURST;
  P.t = s;
  P.fx = P.fz = 0;
  P.ry = 0;
  P.key = -30 * u ** 3;
  P.Y = -26 * u ** 3;
  arms(P, REST * (1 - ease((s - 0.25) / 0.6)));
  P.s = RING;
  go(P, s, DIES_MOVES);
  P.RL = P.RR = 20 * u * u;
  P.rx = -0.2 * beat(s, 0, 0.1, 0.14, 0.4) + 0.08 * u * sin(t * 21);
  P.rz = 0.09 * u * cos(t * 21);
  P.shake = 0.3 + 1.2 * u;
  const n = (s > 0.75) + (s > 1.15) + (s > 1.5);
  P.split = 0.05 * n + 0.05 * u * (n > 0);
  P.plate = 0.02 * n;
  P.lid = 0.06 * n * (0.6 + 0.4 * sin(t * 50));
  P.lt = 0.05 * n * sin(t * 37);
  P.y = 0.05 * u * abs(sin(t * 25));
  P.y0 = 0.14 * u * max(0, sin(t * 25));
  P.y1 = 0.14 * u * max(0, -sin(t * 25));
  P.lv = 0.2;
  face(
    F,
    [
      [0, 'stun', 0, 0],
      [0.3, 'shock', 0.7, 0],
      [0.75, 'dazed', 0, 0],
      [1.15, 'shock', sin(t * 12), 0.4],
    ],
    s,
  );
  F.glow = 0.7 * u;
  F.brow = 1;
  P.boom = s0 > BURST ? s0 - BURST : -1;
  if (P.boom >= 0) {
    F.mood = 'ko';
    const o = toss(P.boom, V(0.2, 3.4, 0.8), spot, 15, 1.0, hull('nut'), flatNut, 20);
    nut(F, o.at, o.q);
  }
}
