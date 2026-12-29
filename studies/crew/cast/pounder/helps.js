// The little one on the stool, while he helps (clips-helps.js): afraid of the fist, less afraid of the finger, and at last on top of the thumb.
import * as T from 'three';
import { clamp01, ease } from '../../../../game/src/core/math.js';
import { blend } from '../../kit/little.js';
import { SEAT, STOOL, putPegs, sprung } from './stool.js';
import { D, HOPOFF, HOPON, LIFT, LOWER, TICKS } from './times.js';
import { noArm } from './walk.js';
const { PI, abs, sin } = Math;
const SIZE = 1.5,
  THUMBTOP = 0.72, // of its last joint
  soft = (a, b, x) => ease((x - a) / (b - a)),
  bow = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);

// ---- what it feels, by the second
const HOME = { x: STOOL.x - 0.8, y: SEAT, z: STOOL.z + 0.2, yaw: 0.45, size: SIZE },
  CALM = { mood: 'open', look: [0.5, 0.2], mouth: 0.4, arms: [0.35, 0.2, 0.35, 0.2], sq: 0 },
  AFRAID = { mood: 'wide', look: [0.1, 1], mouth: -0.8, arms: [0.8, 0.6, 0.8, 0.6], sq: 0.05 },
  COVER = { mood: 'squeezed', look: [0, 0], mouth: -1, arms: [2.75, 0.5, 2.75, 0.5], sq: 0.22 },
  PEEP = { mood: 'open', look: [0.9, -0.1], mouth: 0, arms: [0.9, 0.7, 0.9, 0.7], sq: 0.05 },
  BRAVE = { mood: 'open', look: [0.9, 0.3], mouth: 0.6, arms: [0.4, 0.3, 0.4, 0.3], sq: 0 },
  JOY = { mood: 'squeezed', look: [0, 0.3], mouth: 1, arms: [2.6, 0, 2.6, 0], sq: -0.05 };
const FEELS = [
  [0, CALM],
  [0.3, AFRAID],
  [0.62, AFRAID],
  [0.78, COVER],
  [TICKS[0] + 0.12, COVER],
  [TICKS[0] + 0.24, PEEP],
  [TICKS[1] - 0.2, PEEP],
  [TICKS[1] - 0.06, { ...PEEP, mood: 'squeezed', sq: 0.1 }],
  [TICKS[1] + 0.12, BRAVE],
  [TICKS[2] - 0.02, BRAVE],
  [TICKS[2] + 0.08, JOY],
  [HOPON[0] - 0.1, BRAVE],
  [HOPON[0], JOY],
  [LOWER[1], JOY],
  [HOPOFF[1] + 0.1, { ...CALM, mood: 'wide', look: [0.9, 0.2], mouth: 0.5 }],
  [HOPOFF[1] + 0.5, { ...JOY, arms: [0.8, 0.6, 0.8, 0.6] }],
  [D.helps, CALM],
];
function feels(s) {
  let i = 0;
  while (i < FEELS.length - 2 && s >= FEELS[i + 1][0]) i++;
  const [a, A] = FEELS[i],
    [b, B] = FEELS[i + 1];
  return blend(A, B, soft(a, b, s));
}

// ---- where it is
const top = new T.Vector3(),
  turn = new T.Quaternion();
// The tip of the thumb, down the arm joint by joint.
function thumb({ J }) {
  top.set(0, THUMBTOP, 0);
  for (const n of ['thumb1', 'thumb0', 'fist', 'rod', 'fore']) {
    const j = J[n];
    if (n === 'fist') turn.copy(j.quaternion);
    top.multiply(j.scale).applyQuaternion(j.quaternion).add(j.position);
  }
  return top;
}
function placed(him, s) {
  const o = { ...HOME, ...feels(s), sit: 1 },
    on = clamp01((s - HOPON[0]) / (HOPON[1] - HOPON[0])),
    off = clamp01((s - HOPOFF[0]) / (HOPOFF[1] - HOPOFF[0])),
    k = off > 0 ? 1 - off : on;
  // It ducks under the fist; at the third tick it hops with it.
  TICKS.forEach((t, i) => {
    o.sq += 0.16 * bow((s - t + 0.08) / 0.3);
    o.y += (i > 1 ? 0.35 : 0.04) * bow((s - t - 0.12) / 0.26);
  });
  o.y += 0.3 * bow((s - HOPOFF[1] - 0.02) / 0.22);
  if (k <= 0) return o;
  const p = thumb(him);
  o.x += (p.x - o.x) * k;
  o.z += (p.z - o.z) * k + 0.9 * bow(k);
  o.y += (p.y - 0.04 - o.y) * k + 0.9 * bow(k);
  o.sit = 1 - soft(0, 0.3, k);
  o.sq += 0.2 * bow((s - HOPON[1]) / 0.14);
  o.rz = 0.07 * sin(s * 13) * soft(LIFT[0], LIFT[1], s) * (k === 1 ? 1 : 0);
  return o;
}
// 1 = sticks out. Each goes in with its tick, all come out when the little one lands.
const out = (s) => (i) => (s > HOPOFF[1] ? sprung(s - HOPOFF[1] - 0.04 * i) : 1 - clamp01((s - TICKS[i]) / 0.05));
// With his great arm gone there is nobody who could mend: it sits there and waves at him.
const waits = (s) => ({
  ...HOME,
  sit: 1,
  ...BRAVE,
  arms: [2.5 + 0.4 * sin((s * 2 * PI * 13) / D.helps), 0.1, 0.3, 0.2],
  sq: 0.04 * abs(sin((s * PI * 6) / D.helps)),
});
export function helping(him) {
  const { P, me } = him,
    { kids, bench, pegs } = me.guests,
    here = P.name === 'helps';
  bench.visible = pegs.visible = here;
  if (!here) {
    kids.visible = false;
    return;
  }
  const lost = noArm(him);
  putPegs(pegs, lost ? () => 0 : out(P.s));
  kids.show(lost ? waits(P.s) : placed(him, P.s));
}
