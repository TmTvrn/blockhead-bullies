// He helps: three planting holes with one blow, all in one row. The little one sows, stamps, and up they come. One comes up beside the row, and that he cannot bear:
// he lays his log along the row like a ruler, tick, tick, and pushes it in. So the little one gets into line too. The flowers throw new seeds, and it begins again.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { ease } from '../../../../game/src/core/math.js';
import { without } from './clips-bare.js';
import { moves, track } from './clockwork.js';
import { swingOf } from './garden.js';
import { STUD } from './model.js';
import { SOIL, SPOT, WAY } from './plot.js';
import { face } from './pose.js';
import { GARDEN } from './times.js';
const { PI, cos, floor, min, sin } = Math;

const { press, land, ticks, joins, pop } = GARDEN;
// up: how far the log is lifted (1 = he leans right back), push: his weight on it
const LOG = moves([
  [0.05, { up: 0.45, push: 0 }],
  [press - 0.26, { up: 1.15 }],
  [press - 0.12, { up: 1.2 }],
  [press, { up: 0, push: 0.9 }, 'in'],
  [press + 0.08, { push: 1.1 }, 'out'],
  [press + 0.3, { up: 0, push: 1 }],
  [press + 0.62, { up: 1.05, push: 0 }, 'back'],
  [3.15, { up: 1.05 }],
  [3.35, { up: 1.2 }],
  [3.62, { up: 1.2 }],
  [3.88, { up: 0.04, push: 0.3 }, 'in'],
  [5.0, { up: 0.04, push: 0.3 }],
  [5.3, { up: 1.2, push: 0 }],
  [5.6, { up: 1.2 }],
  [6.0, { up: 1.05 }],
  [6.65, { up: 1.05 }],
  [7.4, { up: 0.45 }],
]);
const FACE = [
  [0, 'chuckle', 0.8, -0.5, 0.7],
  [press - 0.35, 'grit', 0.8, -0.8, 0.8],
  [press + 0.38, 'chuckle', 0.8, -0.7, 0.8],
  [land[1], 'haha', 0.7, -0.5, 0.8],
  [2.72, 'shock', 0.8, -0.7],
  [3.2, 'sniff', 0.8, -0.8],
  [3.7, 'wink', 0.7, -0.8],
  [ticks[2] + 0.12, 'smug', 0.7, -0.6],
  [joins + 0.3, 'haha', 0.9, -0.4, 0.9],
  [pop + 0.1, 'chuckle', 0.8, -0.1, 0.9],
  [7.0, 'chuckle', 0.8, -0.5, 0.7],
];
const H = { up: 0, push: 0 };
// The ring with the log: its tip goes up the way it points.
function log(P, s) {
  H.up = 0.45;
  H.push = 0;
  track(H, s, LOG);
  const a = WAY + swingOf(s),
    steep = 0.36 * H.up;
  P.AR = P.AL = P.lv = 0;
  P.Y = -a;
  P.s = SOIL + STUD - 0.14 * min(1, H.push) + 0.02 + 0.5 * H.up;
  P.tz = steep * cos(a);
  P.tx = -steep * sin(a);
  P.RL = (PI / 5) * (1 - ease((s - press) / 0.28)) * (s < 1.5 ? 1 : 0);
}
export function helps(him, s) {
  const { F, P } = him;
  without(him);
  F.nut = F.L = F.pinL = null;
  F.R = F.pinR = { gone: true };
  P.offL = 0;
  F.garden = s;
  log(P, s);
  const start = beat(s, 2.72, 2.8, 2.84, 3.02),
    stare = beat(s, 2.78, 2.92, 3.1, 3.3),
    aims = beat(s, 3.55, 3.8, ticks[2], ticks[2] + 0.2),
    tick = ticks.reduce((k, a) => k + beat(s, a, a + 0.06, a + 0.09, a + 0.24), 0),
    nods = beat(s, joins + 0.42, joins + 0.52, joins + 0.54, joins + 0.66) + 0.7 * beat(s, 5.68, 5.77, 5.79, 5.92),
    proud = beat(s, ticks[2] + 0.2, ticks[2] + 0.45, 6.2, 6.5),
    glad = beat(s, land[0], land[0] + 0.3, 2.5, 2.72) + proud;
  P.x = SPOT[0] - 0.12 * H.up + 0.3 * H.push;
  P.z = SPOT[1];
  P.fx = SPOT[0];
  P.fz = SPOT[1];
  P.rz = 0.11 * H.up - 0.22 * H.push - 0.05 * aims - 0.04 * tick;
  P.y = -0.13 * H.push + 0.05 * proud + 0.13 * start + 0.03 * sin(s * 12) * glad;
  P.rx = 0.03 + 0.07 * stare + 0.05 * aims + 0.1 * nods - 0.05 * proud;
  P.ry = 0.5 + 0.12 * stare + 0.08 * aims - 0.1 * proud;
  P.shake = 0.8 * H.push * (s < 2 ? 1 : 0) + 0.3 * aims;
  P.lid = 0.05 * min(1, H.push) + 0.3 * start;
  P.lt = 0.1 * start;
  P.key = -(PI / 4) * (floor(s / 0.4625) + ease(((s / 0.4625) % 1) / 0.24));
  face(F, FACE, s);
  F.brow = s > 2.72 && s < 3.2 ? 1 : aims > 0.3 ? -0.5 : 0.4;
}
