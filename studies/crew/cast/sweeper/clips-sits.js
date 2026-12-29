// After the sweep: he sits, the nut comes back, and he gets up as if nothing had been.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { dragged, spins } from './clips-sweep.js';
import { Q, TAU, V, lowest, moves, part, track } from './clockwork.js';
import { under } from './joints.js';
import { REST, RING, STAND, TOP } from './model.js';
import { LEAN, LOW, WEDGE, flatNut, spot } from './numbers.js';
import { nut, nutHome } from './nut.js';
import { both, face, go } from './pose.js';
import { DRAG, LEN, SIT, TEAR } from './times.js';
const { PI, cos, exp, max, min, sin } = Math;

const SEAT_MOVES = moves([
  [0.4, { s: LOW, tx: 0 }],
  [0.6, { s: 2.25, tx: -0.1 }, 'out'],
  [0.7, { s: 2.25 }],
  [0.9, { s: 0.98 }, 'in'],
  [0.98, { s: 1.08 }, 'out'],
  [1.06, { s: 0.98 }, 'in'],
  [3.02, { s: 0.98, tx: -0.1 }],
  [3.18, { s: 2.3, tx: 0 }, 'out'],
  [3.54, { s: 2.3 }],
  [3.68, { s: LOW }, 'in'],
]);
const FOLD_MOVES = moves([
  [3.75, { AL: null, uL: null, AR: 0 }],
  [3.95, { AL: 0.2 }, 'in'],
  [4.05, { uL: 0.5 }],
  [SIT.pin, { uL: 0 }, 'slam'],
  [4.3, { AL: 0.2, AR: 0, s: LOW }],
  [SIT.fold, { AL: REST, AR: REST }, 'back'],
  [4.6, { s: RING }, 'back'],
]);
const UP_MOVES = moves([
  [3.0, { rx: null }],
  [3.12, { rx: -0.54, bz: 3.62 }, 'out'],
  [3.25, { rx: -0.52, bz: 0.95, up: 0, z: 0 }],
  [3.38, { rx: 0.2, up: 0.42, z: 0.62 }],
  [3.44, { rx: 0.23, up: 0.5, z: 0.7 }],
  [3.57, { rx: -0.03, up: 1.13 }, 'out'],
  [3.64, { z: 0.6 }],
  [3.7, { rx: 0.03, up: 0.97 }],
  [3.78, { rx: 0.02, up: 1 }],
  [3.88, { z: 0 }],
]);
const EMPTY_FORK_FACE = [
  [3.68, 'grit', 1, -0.6],
  [4.0, 'shock', 1, -0.7, 0.6],
  [4.26, 'sniff', -0.5, 0.3],
];

// He sits. The world turns a little longer. And then something small comes back from very far up.
export function sits(him, s) {
  const { P } = him;
  still(P);
  const pulled = him.lost.L ? pulledDown(him, s) : null;
  if (!pulled) spins(P, s + LEN.strike - TEAR);
  fallsDown(him, s, pulled);
  go(P, s, SEAT_MOVES);
  nutComesBack(him, s);
  P.lid += 0.18 * beat(s, 5.36, 5.42, 5.44, 5.56);
  P.y += 0.05 * beat(s, 5.36, 5.42, 5.44, 5.58);
  const { hit } = SIT;
  P.rx += 0.1 * beat(s, hit, hit + 0.05, hit + 0.07, hit + 0.35);
  P.lid +=
    -0.03 * beat(s, hit, hit + 0.02, hit + 0.03, hit + 0.12) +
    0.12 * beat(s, hit + 0.05, hit + 0.1, hit + 0.12, hit + 0.3);
  const lean = beat(s, 2.75, 2.95, 3.0, 3.1);
  P.rx += 0.16 * lean;
  P.shake = 0.9 * lean;
  if (s >= 3.0) standsUp(him, s);
  go(P, s, FOLD_MOVES);
  foldsUp(him, s);
  if (s > 4.62) nutHome(him, spot, (s - 4.62) / 0.8);
  showsFace(him, s, pulled);
}

// Where the sweep left him.
function still(P) {
  P.s = LOW;
  P.Y = 0;
  P.fx = P.fz = 0;
  P.AR = 0;
  P.AL = WEDGE;
  P.uL = 0.36;
  P.RL = -31;
  P.RR = -36;
  P.lv = 0.35;
  P.key = 0;
  P.ry = 0;
}
// Without the left log the right one still pulls him round once. What is left of that pull: a copy of the pose.
function pulledDown(him, s) {
  const { P } = him;
  P.AL = P.uL = 0;
  dragged(him, min(DRAG, s + LEN.strike - 1.5));
  const pulled = { ...P };
  if (s >= 0.55) {
    P.Y = 0;
    P.fy = 0;
  }
  return pulled;
}
function fallsDown({ P, seat }, s, pulled) {
  if (s < 0.52) return;
  const down = part(s, 0.55, 0.78);
  P.y = 0.03 * (1 - down) + seat * down * down;
  P.rx = -LEAN * down;
  P.rz = 0;
  if (pulled) {
    const k = 1 - ease((s - 0.52) / 0.26);
    P.y += (pulled.y - 0.03) * (1 - down);
    P.rx = -LEAN * ease((s - 0.52) / 0.18) + pulled.rx * k;
    P.rz = pulled.rz * (1 - ease((s - 0.56) / 0.34));
    for (const n of ['ry', 'x', 'z', 'tx', 'tz', 'dR', 'fx', 'fz']) P[n] = pulled[n] * k;
    P.fy = pulled.fy * k;
    P.lv = 0.35 * (1 - k);
  }
  // The boots shoot out in front of him, under the ring, heels on the floor and toes up. The ring stays in the air a moment longer, then its back meets the floor and its front lies on his shins.
  const out = ease(part(s, 0.52, 0.7)) * (1 - ease((s - 3.3) / 0.2)),
    toes = ease(part(s, 0.62, 0.8)) * (1 - ease((s - 3.22) / 0.13)),
    hop = 1.4 * out * (1 - out);
  P.sit = s < 3.35 ? ease(down * 2) : out;
  both(P, { z: 3.62 * out, x: 0.1 * out, p: -1.24 * toes, y: hop * 0.5, w: 0.1 + 0.03 * out });
  if (pulled) {
    const k = 1 - ease((s - 0.52) / 0.2);
    P.y0 += pulled.y0 * k;
    P.y1 += pulled.y1 * k;
  }
  const { t } = P,
    wag = beat(s, 0.95, 1.1, 1.6, 1.8);
  P.w0 += 0.16 * sin(t * 6) * wag;
  P.w1 += 0.16 * sin(t * 6 + 1.6) * wag;
  const c = beat(s, 0.7, 0.85, 1.35, 1.8);
  P.rz += 0.06 * sin(t * 5) * c;
  P.rx += 0.03 * cos(t * 5) * c;
  P.dizzy = c;
}
// Tink. On the lid, and then exactly where it was.
function nutComesBack({ F, lost, hull, seat }, s) {
  const { hit, lies } = SIT,
    top = V(0.6, TOP + 0.42, 0.5)
      .applyQuaternion(Q(-LEAN))
      .add(V(0, STAND + seat + 0.2, 0)),
    f = part(s, hit, lies),
    g = s - lies;
  if (lost.L && lost.R) nut(F);
  else if (s > 1.8 && s < hit) nut(F, top.clone().setY(top.y + 38 * (hit - s)), Q(9 * s, 0, 4 * s));
  else if (s >= hit && f < 1) {
    const at = top.clone().lerp(spot, f);
    at.y += 13 * f * (1 - f);
    at.x += 0.9 * sin(PI * f);
    nut(F, at, Q(TAU * 2 * f, 0, 0).multiply(flatNut));
  } else if (g >= 0) {
    const w = 0.5 * exp(-g * 5) * (g < 0.8 ? 1 - g / 0.8 : 0),
      q = Q(w * cos(g * 26), 0, w * sin(g * 26)).multiply(flatNut),
      at = spot.clone();
    at.y = 0.0 + max(0, 1.6 * beat(g, 0, 0.09, 0.09, 0.2) * 0.3) - lowest(hull('nut'), q);
    nut(F, at, q);
  }
}
// Up. Shakes the log loose, bangs the pin home, folds up. Never happened.
// He rocks back, and the boots come in under the edge that lifts. They stand. He tips forward over them, and then he pushes. Two small steps home.
function standsUp({ P, hull }, s) {
  const H = { rx: P.rx, up: 0, z: 0, bz: 3.62 };
  track(H, s, UP_MOVES);
  const flat = 1 - part(s, 3.12, 3.23),
    air = beat(s, 3.1, 3.16, 3.18, 3.25),
    a = part(s, 3.64, 3.76),
    b = part(s, 3.75, 3.87);
  P.rx = H.rx;
  P.y = mix(min(0, 0.008 - under(hull, Q(H.rx)) - STAND), 0, H.up);
  P.z = H.z;
  P.sit = 1 - ease((s - 3.36) / 0.12);
  both(P, { p: -1.24 * flat, y: 0.22 * air, x: 0.1, w: 0.13 });
  P.z0 = H.bz * (1 - ease(a));
  P.z1 = H.bz * (1 - ease(b));
  P.y0 += 0.2 * sin(PI * a);
  P.y1 += 0.2 * sin(PI * b);
}
function foldsUp({ P, late }, s) {
  const pull = beat(s, 3.65, 3.75, 3.85, 3.97);
  if (!late.L) {
    P.ry = -0.22 * pull;
    P.rz += 0.09 * pull;
  }
  // No left log: he turns to the empty fork and gives the ring one small shake. Nothing drops out. He stares at it. Then he folds up what he has, as if all were in order.
  else if (s > 3.6) {
    const to = beat(s, 3.64, 3.78, 4.18, 4.32),
      sh = beat(s, 3.8, 3.84, 3.96, 4.0);
    P.ry = 0.42 * to;
    P.rx += 0.13 * to;
    P.rz -= 0.06 * to;
    P.Y = 0.1 * sh * sin((s - 3.8) * 42);
    P.tz -= 0.05 * sh * sin((s - 3.8) * 42 + 0.6);
    P.shake = 0.4 * sh;
  }
  const prim = beat(s, 4.55, 4.75, 5.3, 5.5);
  P.ry -= 0.3 * prim;
  P.rx = mix(P.rx, -0.07, prim);
}
function showsFace({ P, F, late }, s, pulled) {
  const { t } = P;
  face(
    F,
    [
      [0, 'stun', 0, 0],
      [0.8, 'dazed', sin(t * 5), cos(t * 5)],
      [1.75, 'stun', 0.2, 1, 0.6],
      [1.9, 'shock', 0.2, 1],
      [2.05, 'stun', 0, 0],
      [2.3, 'shock', 0.35, -0.4],
      [2.62, 'shock', 0.4, -1, 0.6],
      [2.95, 'grit', 0.4, -1],
      [3.3, 'angry', 0.2, 0],
      [3.7, 'grit', 0.7, -0.5],
      [4.2, 'grit', 0, 0],
      [4.62, 'sniff', -0.7, 0.4],
      [5.4, 'shock', 0, 0.5, 0.5],
      [5.52, 'idle', 0, 0],
    ],
    s,
  );
  if (late.L && s > 3.68 && s < 4.62) face(F, EMPTY_FORK_FACE, s);
  if (pulled && s < 0.62) F.mood = 'shock';
  F.brow =
    late.L && s > 3.98 && s < 4.26
      ? 1
      : late.L && s >= 4.26
        ? 0
        : s > 2.3 && s < 2.95
          ? 1
          : s > 2.95 && s < 4.5
            ? -0.8
            : 0;
}
