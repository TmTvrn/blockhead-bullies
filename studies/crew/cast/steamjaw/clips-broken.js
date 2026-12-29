// Without caps, jaw and teeth: how he loses them, what he does without them, and how he gives up.
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { CAPL, CAPR, JAW, TEETH } from './numbers.js';
import { bolt, cue, drop, fling, fresh, off, put, step } from './pose.js';
import { BITE, DROP, OUTT, PECKS, PULL } from './times.js';
const { PI, abs, max, min, sin } = Math;

export function gone(P, jaw = 9, teeth = 9, capL = 9, capR = 9) {
  P.off = jaw > 0 ? 1 : 0;
  P.cig = 0;
  fling(P, 'capL', capL, CAPL.to, CAPL.lie, 12, { quick: 0.55 });
  fling(P, 'capR', capR, CAPR.to, CAPR.lie, 14, { quick: 0.55 });
  fling(P, 'lower', jaw, null, null, 0, { jaw: true });
  if (teeth > 0 && teeth < 1.2) P.dent = teeth;
  else fling(P, 'denture', teeth, TEETH.to, TEETH.lie, 12);
  bolt(P, -1.6, 0, 5.2, 1.3, 1.9);
}

const Z0 = 0.4;
export function disarmed(him, u) {
  const { P } = him;
  // One cap flies, the jaw hangs down on one side. He shows you that he can still bite. Clack, clack - and the other cap goes, and the jaw with it.
  const hit = snap(u, 0.05, 0) * (1 - ease((u - 0.12) / 0.4)),
    m = (P.m = off(him, 'capR') && !off(him, 'capL') ? -1 : 1),
    sag = (off(him, 'capL') || off(him, 'capR') ? 1 : snap(u - 0.1, 0.08, 0.35)) * (1 - ease((u - DROP) / 0.16)),
    cl = max(...BITE.map((at) => beat(u, at - 0.24, at - 0.06, at, at + 0.05)));
  const first = u - 0.02,
    second = u - DROP + 0.05;
  if (m < 0) gone(P, u - DROP, u - OUTT, second, first);
  else gone(P, u - DROP, u - OUTT, first, second);
  if (u < DROP) {
    P.sk = 0;
    P.cig = 1;
  } else drop(P, u - DROP);
  P.rz = m * (-0.16 * hit - 0.08 * sag);
  P.x = -0.25 * hit * m;
  P.cr = -0.13 * sag * m;
  P.loose = m * sag;
  P.cy = 0.2 * sag;
  P.y = 0.3 * sag;
  P.lid = 0.6 * hit;
  P.side = hit;
  P.press = 0.4 * (1 - ease(u)) + 0.4 * cl;
  cue(P, 'pin', true);
  cue(P, 'pin2', u > DROP - 0.05);
  if (u <= DROP) crooked(him, u, m, cl);
  else jawless(him, u);
}

// Crooked bites: the left side swings after the right one.
function crooked(him, u, m, cl) {
  const { P } = him,
    { F } = P;
  const peer = beat(u, 0.3, 0.42, 0.6, 0.72);
  P.gape = 0.75 * cl;
  P.share = 0.45;
  P.cr -= 0.1 * cl * m;
  P.rx = 0.1 * peer - 0.06 * cl;
  P.ry = 0.22 * peer * m;
  P.y += 0.2 * cl;
  for (const [i, at] of BITE.entries()) {
    cue(P, 'clap' + i, u > at + 0.04);
    P.y -= 0.18 * beat(u, at, at + 0.04, at + 0.06, at + 0.2);
    P.z += 0.25 * beat(u, at - 0.06, at + 0.03, at + 0.08, at + 0.3);
  }
  F.mood = u < 0.3 ? 'stun' : u < 0.7 ? 'shock' : 'rage';
  F.look = peer * m;
  F.up = -peer;
  F.brow = u < 0.7 ? 0.9 : -1;
}

function jawless(him, u) {
  const { P } = him;
  const sad = ease((u - 6.3) / 0.4),
    home = ease((u - 2.62) / 0.24);
  crash(him, u);
  hammer(him, u);
  lastPeck(him, u);
  if (u > PULL) toothless(him, u, sad);
  P.y -= 0.24 * sad;
  P.rx += 0.04 * sad;
  P.press = 0.02 + 0.25 * beat(u, 5.95, 6.2, 6.3, 6.5);
  P.valve += 0.3 * beat(u, 6.36, 6.42, 6.55, 6.85);
  P.lid += 0.4 * beat(u, 6.34, 6.38, 6.42, 6.6);
  cue(P, 'peep2', u > 6.36);
  // From the first peck on he stands in line with his jaw, as crooked as it lies.
  P.ry += JAW.yaw * home;
  P.x += sin(JAW.yaw) * P.z * home;
  P.z += Z0 * home;
  if (u > 2.6) {
    P.z0 += Z0;
    P.z1 += Z0;
  }
  // The teeth go on without him for a moment.
  P.chat = beat(u, 5.54, 5.58, 5.85, 5.95);
}

// It crashes down askew, he jumps up and back from it. Air. Then he bends down to look; a last small peep. Then: who needs two?
function crash(him, u) {
  const { P } = him,
    { F } = P;
  const look = beat(u, 2.16, 2.34, 2.62, 2.8),
    leap = clamp01((u - DROP - 0.07) / 0.3),
    air = beat(u, DROP + 0.07, DROP + 0.19, 2.14, 2.32);
  P.y += 0.66 * air + 0.45 * hop(leap);
  P.rx -= 0.14 * air;
  P.z = -0.8 * ease(leap) * (1 - ease((u - 2.62) / 0.24));
  for (const i of [0, 1]) {
    put(P, i, -0.8 * ease(leap), 0.5 * hop(leap), 0.4 * sin(2 * PI * leap));
    if (u > 2.6) step(P, i, -0.8 - Z0, 0, clamp01((u - 2.6 - 0.1 * i) / 0.16), 0.3);
  }
  cue(P, 'jawdrop', u > DROP + 0.16);
  cue(P, 'peep', u > 2.3);
  P.lid += 0.35 * beat(u, 2.28, 2.33, 2.4, 2.6);
  P.valve = 0.3 * beat(u, 2.28, 2.33, 2.4, 2.6);
  P.y += 0.3 * look;
  P.rx += 0.34 * look;
  F.mood = u < 1.8 ? 'stun' : u < 2.35 ? 'shock' : u < 2.75 ? 'dazed' : u < 2.95 ? 'angry' : 'rage';
  F.up = -look;
  F.brow = u < 2.7 ? 0.9 : -1;
}

// He hammers his upper teeth into his own jaw. Peck! Peck! PECK.
function hammer(him, u) {
  const { P } = him,
    { F } = P;
  PECKS.forEach(([at, a, lead, hang], i) => {
    const s = u - at,
      up = beat(s, -lead, -hang, -0.02, 0.06),
      dn = beat(s, 0.01, 0.07, 0.11, 0.28);
    P.rx += (-0.3 * up + 0.2 * dn) * a;
    P.y += (0.38 * up - 0.12 * dn) * a;
    P.z += (-0.25 * up + 0.12 * dn) * a;
    cue(P, 'peck' + i, s > 0.05);
    if (dn > 0.3) F.mood = i ? 'bellow' : 'grit';
  });
}

// The third one gets a run-up: back, back, hang - and he lands with his teeth on his own tusks.
function lastPeck(him, u) {
  const { P } = him,
    { t, F } = P;
  const back = beat(u, 3.66, 3.92, 4.16, 4.27),
    go = ease((u - 4.17) / 0.14),
    lunge = go * (1 - ease((u - PULL) / 0.16)),
    pull = ease((u - PULL) / 0.14) * (1 - ease((u - 5.5) / 0.35)),
    hang = beat(u, 3.9, 3.96, 4.12, 4.17);
  P.rx += -0.44 * back - 0.07 * lunge;
  P.y += 0.5 * back + 0.42 * lunge + 0.72 * pull;
  P.z += -0.65 * back + 0.95 * lunge - 0.2 * pull;
  P.shake += 0.9 * hang;
  P.lid += 0.25 * hang * abs(sin(t * 40)) + 0.5 * beat(u, OUTT, OUTT + 0.05, OUTT + 0.08, OUTT + 0.3);
  if (u > 3.6) {
    step(P, 0, 0, -0.45, (u - 3.66) / 0.14, 0.25);
    step(P, 1, 0, -0.45, (u - 3.78) / 0.14, 0.25);
    if (u > 4.17) for (const i of [0, 1]) put(P, i, mix(-0.45, 0.45, go), 0.45 * hop(go), 0.3 * sin(2 * PI * go));
    if (u > 4.46) {
      step(P, 1, 0.45, 0, (u - 4.46) / 0.16, 0.25);
      step(P, 0, 0.45, 0, (u - 4.58) / 0.16, 0.25);
    }
  }
  cue(P, 'peck2', u > OUTT);
  if (go > 0.3) F.mood = 'bellow';
  if (back > 0.4) F.up = -0.6;
}

// Up he comes without them. There they sit, between his tusks. And off they go.
function toothless(him, u, sad) {
  const { P } = him,
    { F } = P;
  const where = ease((u - 4.54) / 0.12),
    see = ease((u - 4.9) / 0.22) * (1 - ease((u - 5.95) / 0.16));
  F.mood = u < 4.5 ? 'grit' : u < 5.18 ? 'shock' : u < 5.95 ? 'stun' : u < 6.35 ? 'sniff' : 'sleepy';
  if (u > 5.4 && u < 5.95) F.mood = 'shock';
  F.brow = 1;
  F.up = u < 5.95 ? -0.9 : 0;
  F.look = 0.9 * see;
  P.rx += 0.2 * where * (1 - ease((u - 5.9) / 0.2));
  P.ry = 0.2 * see + 0.05 * ease((u - 5.95) / 0.16);
  P.rz += -0.07 * see + 0.09 * beat(u, 5.95, 6.1, 6.3, 6.5) - 0.05 * sad;
  P.y += 0.1 * beat(u, 5.95, 6.08, 6.28, 6.4);
  for (let n = 1; n < 3; n++) cue(P, 'teeth' + n, u > OUTT + 0.66 + n * 0.2);
}

// A blow really took a cap, or both (kit/burst.js says so in userData.off). One: that side of the jaw hangs, whatever he does. Both: the jaw drops out at once, and there is nothing left to bite with.
export function limp(him) {
  const { lost, asked } = him,
    { time: t = 0, phase: k = 'idle' } = asked,
    act = asked.extra?.act;
  let { P } = him;
  const l = off(him, 'capL'),
    r = off(him, 'capR');
  if ((!l && !r) || act === 'helps' || act === 'disarmed' || (k === 'die' && P.dead)) return;
  if (!(l && r)) {
    if (act === 'surrender') return;
    const d = l ? 1 : -1,
      w = snap(lost[l ? 'capL' : 'capR'] + 0.02, 0.08, 0.35);
    P.loose = d * w;
    P.cr -= 0.13 * d * w * P.hk;
    P.cy += 0.2 * w * P.hk;
    P.y += 0.3 * w * (1 - P.sit);
    P.rz -= 0.07 * d * w;
    return;
  }
  const s = min(lost.capL, lost.capR);
  if (act === 'surrender') {
    P.fl = P.fl.map((f) => (f.jaw ? { ...f, t: max(0.001, s) } : f));
    if (s < 1.2) drop(P, s);
    return;
  }
  const F = P.F,
    w = ease((s - 0.07) / 0.12);
  if (['notice', 'wind', 'strike', 'recover', 'act'].includes(k)) {
    P = him.P = Object.assign(fresh(), { F, t, calm: P.calm });
    P.rx = 0.16 + 0.03 * sin(2.4 * t);
    P.rz = 0.05 * sin(1.2 * t);
    P.lid = 0.12 * max(0, sin(2.4 * t));
    P.press = 0.05;
    F.mood = s < 0.9 ? 'shock' : 'sleepy';
    F.up = -0.9;
    F.look = 0.25 * sin(1.2 * t);
    F.glow = 0;
    F.brow = 0.9;
  }
  P.gape *= 0.25;
  P.y += 0.62 * w * (1 - P.sit);
  P.z -= 0.25 * w;
  P.sk = P.ride = P.jam = 0;
  P.off = 1;
  fling(P, 'lower', max(0.001, s), null, null, 0, { jaw: true });
  drop(P, s);
  cue(P, 'jawdrop', s > 0.13);
}

// Nothing left to hide behind but his own jaw: he squats down in it, and its two tusks stand before his eyes like two hands.
export function surrender(him, u) {
  const { P } = him,
    { F, calm } = P;
  const down = ease(u / 0.3),
    peek = beat(u, 1.18, 1.4, 1.74, 1.81),
    deep = ease((u - 1.74) / 0.08),
    up = ease((u - 2.95) / 0.75),
    w = down * (1 - up),
    fear = max(
      span(u, 0.38, 0.7, 0.08),
      span(u, 0.9, 1.14, 0.08),
      span(u, 1.88, 2.28, 0.07),
      0.8 * span(u, 2.58, 2.88, 0.07),
    ),
    still = fear * w * calm;
  P.tip = (0.32 + 0.22 * deep) * w + 0.04 * sin((u - 0.04) * 63) * still;
  gone(P, 9, 0);
  fling(P, 'denture', u - 0.02, TEETH.to, TEETH.lie, 9, { quick: 0.4 });
  P.crook = 1 - ease((u - 0.04) / 0.24); // he shivers in short bouts, the jaw a moment later; between them he holds his breath
  // He leans until one eye looks through the gap, ducks back at the first movement, deeper and longer than before, and comes up slowly in the end.
  P.z = -0.22 * deep * (1 - up);
  P.y = -1.27 * down - 0.29 * deep * (1 - up) + 0.8 * up + 0.14 * peek * w + 0.03 * sin(u * 5) * w;
  P.rx = -0.1 * w - 0.025 * deep * w - 0.03 * up;
  P.rz = -0.2 * peek * w;
  P.x = 0.12 * peek * w;
  P.rz += 0.036 * sin(u * 63) * still;
  P.y += 0.02 * sin(u * 57) * still;
  P.press = 0.02;
  P.lid = 0.22 * abs(sin(u * 40)) * still;
  F.mood = (u > 0.2 && u < 1.2) || (u > 1.76 && u < 3.2) || u > 3.6 ? 'sleepy' : 'shock';
  F.brow = 1;
  F.look = peek > 0.4 ? 0.5 * sin((u - 1.28) * 9) : up > 0.7 ? 0.3 * sin(u * 2.2) : 0;
  F.up = up > 0.1 ? 0.4 * (1 - up) - 0.1 : 0;
  cue(P, 'fold', u > 0.24);
}
