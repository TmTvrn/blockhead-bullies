// The two little ones who pull at him, and their rope. Only in Helps; everything follows from the second of the round.
// They stand sideways to the rope, so that one sees their faces, and lean away from him.
import * as T from 'three';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop as bow, mix } from '../../../../game/src/core/math.js';
import { matrixIn } from '../../kit/joints.js';
import { blend, fall, hop, little, walk } from '../../kit/little.js';
import { Tube, rope } from '../../kit/stuff.js';
import { TUG } from './times.js';
const { PI, abs, max, min, sin } = Math;

export const BACK = 0.42, // one pull of his
  AHEAD = 0.15; // where he has slid to when he lets go
const THICK = 0.13,
  LINE = -0.12, // x of the rope
  HELD = 0.42; // how high they hold it, in heights of theirs
// Where they pull: z, how big, which way they look, how much later than the other they move. The smaller one stands nearer.
const KIDS = [
  { z: 2.5, size: 1.45, yaw: -1.5, late: 0.03 },
  { z: 4.55, size: 1.85, yaw: -1.25, late: 0 },
];
// How far the rope and all who hold it have gone: back with his three pulls, and forward again when he lets himself slide.
export const drift = (u) =>
  -BACK * TUG.pulls.reduce((n, at) => n + ease((u - at) / 0.2), 0) +
  (3 * BACK + AHEAD) * ease((u - TUG.slip) / (TUG.go - TUG.slip)) ** 1.3;

// Only for the length of one call.
const M = new T.Matrix4(),
  mouth = new T.Vector3(),
  KNOTS = [0, 1, 2, 3].map(() => new T.Vector3());

// grip = where the rope lies in his jaw, in the space of that joint.
export function makeTug(own, grip) {
  const kids = little(2),
    line = new Tube(36, THICK, rope({ color: '#e6d3a3' }), 8);
  line.mesh.userData.stays = true;
  line.mesh.visible = false;
  own('all', kids, 'little ones');
  own('all', line.mesh, 'rope');
  return { kids, line, grip: new T.Vector3(...grip) };
}

export function placeTug({ me, J, P }) {
  const { kids, line, grip } = me.tug,
    u = P.second;
  line.mesh.visible = !!P.play;
  if (!P.play) {
    kids.visible = false;
    return;
  }
  mouth.copy(grip).applyMatrix4(matrixIn(J.all, J.lower, M));
  const both = KIDS.map((k, i) => kid(k, i, u));
  kids.show(...both);
  layRope(line, both, u);
}

// ---- the little ones
const strain = (u) => max(0, ...TUG.heaves.map((at) => beat(u, at, at + 0.1, at + 0.16, at + 0.36)));
function kid({ z, size, yaw, late }, i, u) {
  const s = u - late;
  let p = pulling(s, i, yaw);
  if (u > TUG.go) p = winning(s, i, yaw, p);
  return { ...p, size, x: LINE + 0.36 * size, y: (p.y ?? 0) + 0.05, z: z + (p.dz ?? 0) };
}
function pulling(s, i, yaw) {
  const dragged = beat(s, TUG.pulls[0], TUG.pulls[0] + 0.12, TUG.pulls[2] + 0.1, TUG.see),
    worry = beat(s, TUG.see - 0.1, TUG.see + 0.05, TUG.idea, TUG.slip),
    gain = ease((s - TUG.slip) / 0.15),
    k = max(strain(s), gain),
    trot = dragged + gain;
  return {
    dz: drift(s) + 0.1 * strain(s),
    yaw: yaw - 0.25 * worry * (1 - i),
    rz: -0.34 - 0.26 * k - 0.12 * dragged + 0.28 * worry * (1 - i),
    sq: 0.05 * k,
    arms: [0.15, 1.15, 1.0, 0.75],
    mood: dragged > 0.4 || worry > 0.4 ? 'wide' : k > 0.35 ? 'squeezed' : 'open',
    mouth: dragged > 0.4 ? 1 : worry > 0.4 ? -1 : k > 0.35 ? -0.7 : 0.1,
    look: [-0.8, 0.4 + 0.3 * worry],
    ...(trot > 0.2 ? { step: s * 5 + i * 0.4, amp: 0.12 * min(1, trot) } : {}),
  };
}
// Bump, on their sides, all of the rope theirs. They see it, jump, and one of them throws him the end again.
function winning(s, i, yaw, from) {
  const a = s - TUG.go,
    f = fall(a / 0.62, -1),
    j = (s - TUG.cheer - 0.08 * i) / (i ? 0.3 : 0.24), // the smaller one is down again when it bends for the rope
    k = ease((s - TUG.home) / (TUG.end - TUG.home)),
    far = drift(9) + 0.55 * ease(a / 0.25);
  let p = blend(from, { ...f, yaw, look: [-0.6, 0.5], arms: [0.1, 0.4, f.arms[2], 0] }, ease(a / 0.08));
  p.y = 0.5 * bow(clamp01(a / 0.22)) - 0.16 * KIDS[i].size * f.rz; // he lies on his arm
  p.dz = far;
  if (j > 0 && j < 2) p = { ...p, ...hop(j, 1.1), rz: 0, dz: far };
  if (s > TUG.lift && i === 0) p = { ...p, ...throwing(s) };
  if (k > 0) p = blend({ ...p, ...walk(far * k, 1.5), dz: far * (1 - k) }, pulling(0, i, yaw), ease((k - 0.4) / 0.6));
  p.dz = far * (1 - k) + (k > 0 ? drift(0) : 0);
  return p;
}
// Down to the end, a swing over the head, there it goes.
function throwing(s) {
  const down = beat(s, TUG.lift, TUG.lift + 0.1, TUG.lift + 0.12, TUG.toss),
    up = ease((s - TUG.lift - 0.1) / 0.12) * (1 - ease((s - TUG.toss - 0.12) / 0.25));
  return {
    y: 0.08,
    rz: 0.3 * down - 0.15 * up,
    arms: [0.3 + 1.6 * up, 0, 0.9 + 1.9 * up, 0.3],
    mood: 'open',
    mouth: 0.9,
    look: [-0.8, 0.6],
  };
}

// A knot near either end.
const thick = (k) => 1 + 0.75 * max(0, 1 - abs(k - 0.95) / 0.035) + 0.5 * max(0, 1 - abs(k - 0.03) / 0.03);
// ---- the rope: his end, their two pairs of hands, and a tail with a knot in it
function layRope(line, both, u) {
  const holds = 1 - ease((u - TUG.go - 0.1) / 0.2) + ease((u - TUG.home) / 0.4),
    [end, a, b, tail] = KNOTS;
  [a, b].forEach((o, i) => {
    const { size } = KIDS[i];
    o.set(LINE, mix(THICK, HELD * size * 0.9, holds), both[i].z - 0.1);
  });
  hisEnd(end, a, u);
  tail.set(LINE + 0.35, THICK * 1.8, b.z + 1.25);
  const slack = 1 - holds + 0.35 * beat(u, TUG.home, TUG.home + 0.2, TUG.snap + 0.1, TUG.end),
    hum = 0.05 * strain(u) * sin(u * 90);
  line.set((k, o) => {
    along(k, o);
    const loose = sin(k * 3 * PI) ** 2;
    o.x += 0.4 * slack * sin(k * 11) * loose;
    o.y = max(THICK * thick(k), o.y - 0.5 * slack * loose * (o.y > 0.4 ? 1 : 0) + hum * sin(k * 3 * PI));
  }, thick);
}
// Where the end is that belongs between his teeth: there, on the floor by the smaller one, or in the air.
function hisEnd(o, a, u) {
  const lies = ease((u - TUG.go) / 0.3),
    flies = clamp01((u - TUG.toss) / (TUG.snap - TUG.toss)),
    lifted = ease((u - TUG.lift - 0.05) / (TUG.toss - TUG.lift - 0.05));
  o.copy(mouth);
  if (u < TUG.go || flies >= 1) return;
  const y = mix(THICK, 2.1, lifted),
    z = a.z - mix(1.3, 0.55, lifted);
  if (u < TUG.toss)
    o.set(mix(mouth.x, LINE - 0.2, lies), mix(mouth.y, y, lies) + 0.7 * bow(lies), mix(mouth.z, z, lies));
  else
    o.set(
      mix(LINE - 0.2, mouth.x, flies),
      mix(2.1, mouth.y, flies) + 1.7 * bow(flies),
      mix(a.z - 0.55, mouth.z, flies),
    );
}
// A bent line through the four knots, k from 0 to 1.
function along(k, o) {
  const n = min(2, (k * 3) | 0),
    f = k * 3 - n,
    g = f * f,
    h = g * f,
    p = KNOTS[max(0, n - 1)],
    q = KNOTS[n],
    r = KNOTS[n + 1],
    s = KNOTS[min(3, n + 2)];
  for (const c of ['x', 'y', 'z'])
    o[c] =
      q[c] + (r[c] - q[c]) * (3 * g - 2 * h) + 0.3 * (r[c] - p[c]) * (h - 2 * g + f) + 0.3 * (s[c] - q[c]) * (h - g);
}
