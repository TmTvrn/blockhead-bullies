// What he does with his bite once he is good: tug of war with two little ones, and he lets them win.
// Here is what he does himself; the little ones and their rope are in tug.js.
import * as T from 'three';
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { bolt, cue, fling, put, seat, shift, step } from './pose.js';
import { TUG } from './times.js';
import { AHEAD, BACK, drift } from './tug.js';
const { PI, abs, cos, exp, max, sin } = Math;

const TURN = 1.2, // side on, so that the rope runs across the picture
  HOME = -2.8, // how far back he stands: the rope needs the room in front of him
  GRIP = 0.2, // how far the rope keeps his teeth apart
  LEAN = 0.05; // so far he leans against the rope
const OUT = { to: new T.Vector3(2.4, 0, -5.7), lie: new T.Quaternion().setFromEuler(new T.Euler(PI, 1.0, 0, 'YXZ')) }; // behind him
// Which boot goes back when, and how far: two short steps, one long one.
const STEPS = [
  [0, 1.45, 0, -2 * BACK],
  [1, 1.8, 0, -3 * BACK],
  [0, 2.15, -2 * BACK, -3 * BACK],
];
const FACE = [
  [0.45, 'smug'],
  [1.2, 'wink'],
  [1.45, 'smug'],
  [TUG.see, 'chuckle'],
  [TUG.idea, 'shock'],
  [TUG.slip, 'smug'],
  [TUG.seat + 0.15, 'shock'],
  [TUG.up, 'haha'],
  [TUG.snap, 'manic'],
  [9, 'smug'],
];

export function helps(him, u) {
  const { P } = him;
  P.play = 1;
  P.second = u;
  P.turn = TURN;
  P.off = 0;
  P.cig = 0;
  P.press = 0.16;
  P.share = 0.4;
  P.gape = GRIP;
  // His upper teeth stay out, and the old bolt lies with them: he has something better now.
  fling(P, 'denture', 9, OUT.to, OUT.lie);
  bolt(P, 3.9, 0, -5.4, 1.3, 1.0);
  P.F.mood = FACE.find(([until]) => u < until)[1];
  P.F.brow = 0.2;
  if (u < TUG.see) rock(him, u);
  if (u > TUG.pulls[0] - 0.1 && u < TUG.idea) pull(him, u);
  if (u > TUG.see - 0.1 && u < TUG.slip + 0.2) look(him, u);
  if (u > TUG.slip && u < TUG.go) slide(him, u);
  if (u >= TUG.go) lose(him, u);
  if (u > TUG.up) again(him, u);
  shift(P, 0, HOME);
}

// They pull with all they have. He is a rock, and a rock can wink.
function rock({ P }, u) {
  const w = span(u, 0.35, 1.28, 0.2);
  P.ry = -0.3 * w;
  P.rz = 0.07 * w;
  P.rx = -LEAN * (1 - ease((u - TUG.see + 0.25) / 0.25));
  P.y = 0.04 * sin(u * 5) + 0.06 * w;
  for (const at of TUG.heaves) P.nod += 0.05 * beat(u, at, at + 0.1, at + 0.16, at + 0.34);
}

// Three steps backwards, no trouble at all.
function pull({ P }, u) {
  P.z = drift(u);
  TUG.pulls.forEach((at, i) => {
    const k = beat(u, at - 0.1, at + 0.08, at + 0.14, at + 0.34);
    P.rx -= 0.24 * k;
    P.nod += 0.1 * k;
    P.y -= 0.1 * k;
    P.rz += 0.09 * k * (i % 2 ? 1 : -1);
  });
  for (const [i, at, from, to] of STEPS) {
    if (u >= at) step(P, i, from, to, clamp01((u - at) / 0.22), 0.45);
    cue(P, 'backstep' + i, u > at + 0.2 && u < at + 0.35);
  }
}

// Oh. The smaller one looks at him. He bends down to her, thinks, and looks at us: watch this.
function look({ P }, u) {
  const see = beat(u, TUG.see, TUG.see + 0.14, TUG.idea, TUG.idea + 0.12),
    idea = beat(u, TUG.idea, TUG.idea + 0.12, TUG.slip - 0.04, TUG.slip + 0.1);
  P.z = drift(u);
  if (u <= TUG.slip) for (const i of [0, 1]) put(P, i, -3 * BACK);
  P.rx += 0.2 * see;
  P.nod += 0.06 * see;
  P.F.up = -0.8 * see;
  if (see > 0.3) P.F.brow = 0.9;
  P.ry -= 0.38 * idea;
  P.rz += 0.06 * idea;
  P.lid += 0.3 * idea;
}

// A boot that runs on the spot and never gets hold of the floor.
function paddle(P, i, s, z, w) {
  const q = s * 23 + i * PI;
  put(P, i, z + 0.55 * w * cos(q), w * (0.04 + 0.5 * max(0, sin(q))), 0.45 * w * cos(q));
}
// Help, they are too strong! His boots run on the spot, his lid hops, and all of it is acted.
function slide({ P }, u) {
  const s = u - TUG.slip,
    w = ease(s / 0.12),
    lean = w * (1 - ease((u - TUG.go + 0.12) / 0.12)); // upright again when he lets go
  P.z = drift(u);
  P.rx += (0.24 + 0.05 * sin(s * 31)) * lean;
  P.rz = 0.13 * sin(s * 23) * lean;
  P.ry += 0.1 * sin(s * 15) * lean;
  P.y = 0.2 * abs(sin(s * 23)) * lean;
  P.press = 0.16 + 0.6 * w;
  P.valve = 0.6 * w;
  P.lid = 0.55 * abs(sin(s * 17)) * w;
  P.F.brow = 1;
  for (const i of [0, 1]) paddle(P, i, s, P.z, w);
  cue(P, 'skid' + (((s * 23) / PI) | 0), true);
}

// He lets go, flies back onto his seat, and is happier about it than they are.
function lose({ P }, u) {
  const s = u - TUG.go,
    f = clamp01(s / (TUG.seat - TUG.go)),
    down = ease(f * 1.2) * (1 - ease((u - TUG.up) / 0.24)),
    land = max(0, u - TUG.seat),
    r = exp(-land * 4),
    ha = span(u, TUG.seat + 0.2, TUG.up - 0.05, 0.1),
    beatOf = abs(sin(land * 17));
  P.z = mix(AHEAD, -0.5, ease(f)) * (1 - ease((u - TUG.up) / 0.3));
  for (const i of [0, 1]) paddle(P, i, u - TUG.slip, mix(AHEAD, 0, f), 1 - ease(f * 1.6));
  seat(P, down, P.z, 0.5 * sin(land * 17) * ha);
  P.y = 1.1 * hop(f);
  for (const i of [0, 1]) P['y' + i] += 0.9 * hop(f) + 0.45 * hop(clamp01((u - TUG.up) / 0.3));
  P.rx = down * (-0.36 + 0.16 * r * sin(land * 14)) - 0.05 * beatOf * ha;
  P.rz = 0.08 * r * sin(land * 15) * down + 0.05 * sin(land * 8.5) * ha;
  P.ry = -0.28 * down;
  P.share = 0.5;
  P.gape = mix(0.95, 0.34 + 0.22 * beatOf * ha, ease((s - 0.1) / 0.3)) * ease(s / 0.05);
  P.gape = max(P.gape, GRIP);
  P.lid = 0.5 * beat(s, 0, 0.08, 0.2, 0.5) + 0.25 * beatOf * ha;
  cue(P, 'plop', u > TUG.seat && u < TUG.up);
}

// Again! He is up, all eyes on the end of the rope, and snaps it out of the air.
function again({ P }, u) {
  const wait = ease((u - TUG.up - 0.1) / 0.2) * (1 - ease((u - TUG.snap + 0.05) / 0.07)),
    got = u - TUG.snap,
    shake = got > 0 ? exp(-got * 7) * (1 - ease((got - 0.3) / 0.15)) : 0;
  P.gape = mix(max(GRIP, P.gape * (1 - ease((u - TUG.up) / 0.2))), 0.95, wait);
  P.share = mix(0.5, 0.4, ease((u - TUG.up) / 0.3));
  P.rx -= 0.24 * wait + LEAN * ease((got - 0.1) / 0.3); // as the round begins
  P.y += 0.2 * wait - 0.12 * shake;
  P.F.up = 0.9 * wait;
  P.hop = 0.45 * hop(clamp01((u - TUG.snap + 0.12) / 0.24));
  P.rz += 0.16 * sin(got * 30) * shake;
  cue(P, 'bite', got > 0);
}
