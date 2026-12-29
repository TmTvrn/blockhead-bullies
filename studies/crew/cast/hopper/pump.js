// The pump in Helps: where everything is in second `u` of the round.
//   placePump(him, u)   puts board, ball, hose and little one there, or away (u < 0)
//   pressed, onTreadle, around   what his own pose has to know of it
// Everything here follows from the second alone, so any moment can be asked for, and nothing is left behind.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { snap, tween } from '../../kit/fall.js';
import { blend, hop } from '../../kit/little.js';
import { FOOT } from './model.js';
import { HINGE, OPEN } from './props.js';
import { GROWN, LANDS, PLUG, POP, PUSH } from './times.js';
const { PI, abs, cos, exp, max, sin } = Math;

export const HOME = [5.4, 1.5]; // there the ball lies
const SIZE = 1.5,
  SHUT = 0.07;

// ---- the round
const DOWN = 0.18;
// How far the treadle is down: 0 .. 1.
export const pressed = (u) => PUSH.reduce((k, a) => k + beat(u, a, a + DOWN, a + 0.34, a + 0.62), 0);
const angle = (u) => mix(OPEN, SHUT, pressed(u));
// The boot that stands on it: how high its heel, how steep.
export function onTreadle(u) {
  const a = angle(u);
  return { y: HINGE[0] + 0.12 / cos(a) + 0.2 * Math.tan(a) + 0.045, p: -a };
}
// How full the ball is: 0 flat, 1 round, 2 far too big.
function full(u) {
  if (u >= POP) return 2 * (1 - clamp01((u - POP) / (LANDS - POP)) ** 0.8);
  let f = 0;
  PUSH.forEach((a, i) => (f += (GROWN[i] - (GROWN[i - 1] ?? 0)) * snap(u - a - 0.03, 0.16, 0.14, 34, 9)));
  return f;
}
const flight = (u) => clamp01((u - POP) / (LANDS - POP));
// Once round him: low before his boots, high behind his back. How far round, 0 .. 1.
export const around = (u) => 1 - (1 - flight(u)) ** 1.5;
const LEFT = 0.2, // where on the round it starts and ends
  FAR = 4.1; // so far to his right it gets
function route(u, out) {
  const a = 2 * PI * around(u) + LEFT,
    q = flight(u),
    high = q < 0.6 ? 7 * ease((q - 0.1) / 0.5) : 7 * (1 - ((q - 0.6) / 0.4) ** 2),
    c = (HOME[0] + FAR) / (cos(LEFT) + 1);
  return out.set(c * (cos(a) + 1) - FAR, high, HOME[1] + 3.6 * (sin(a) - sin(LEFT)));
}
const at0 = new T.Vector3(),
  at1 = new T.Vector3(),
  e = new T.Euler(0, 0, 0, 'YXZ'),
  q0 = new T.Quaternion(),
  size = new T.Vector3(),
  seat = new T.Matrix4(),
  M = new T.Matrix4();
// The ball, and the seat on top of it.
function placeBall(at, u) {
  const f = full(u),
    fat = max(0, f - 1),
    s = u - LANDS,
    splat = s > 0 ? 0.35 * exp(-s * 7) * cos(s * 26) : 0,
    shiver = 0.025 * span(u, PUSH[3] + 0.3, POP, 0.1) * sin(u * 90),
    thin = f < 1 ? f : 1,
    w = (mix(1.36, 1.15, thin) + 0.5 * fat) * (1 + 0.12 * splat + shiver),
    h = max(0.12, (mix(0.36, 1.15, thin) + 0.5 * fat) * (1 - splat - shiver)),
    k = beat(flight(u), 0, 0.12, 0.72, 1);
  route(u, at0);
  route(u + 0.02, at1).sub(at0);
  // On the way it lies in the bend and its nose is up.
  const lies = PUSH[0] > u || u > LANDS ? 1 : 1 - clamp01(f);
  e.set(-0.3 * k, k ? Math.atan2(at1.x, at1.z) : 0, -0.42 * k + 0.07 * lies * (s > 0 ? tween(s, 0, 0.5) : 1));
  q0.setFromEuler(e);
  // Tilted, its lower edge would dig into the floor.
  const c = at1.set(0, 1, 0).applyQuaternion(q0).y;
  at0.y += Math.hypot(h * c, w * Math.sqrt(max(0, 1 - c * c))) - h * c;
  M.compose(at0, q0, size.set(1, 1, 1));
  seat.copy(M).multiply(at.ball.makeTranslation(0, 2 * h - mix(0.3, 0.1, clamp01(f)), 0));
  at.ball
    .copy(M)
    .multiply(M.makeTranslation(0, h, 0))
    .multiply(M.makeRotationY(4 * PI * around(u)))
    .scale(size.set(w, h, w));
  return { w, h, way: k ? e.y : 0 };
}

// ---- the hose
const A = new T.Vector3(FOOT + 0.45, 0.16, 2.28),
  B = new T.Vector3(),
  C = new T.Vector3(),
  D = new T.Vector3(),
  REST = [4.3, 0.14, 3.75],
  WAY = [-0.55, 0.835]; // on this side of the ball is the hole
function endOfHose(u, { w, h }) {
  const x = HOME[0] + WAY[0] * w * 0.97,
    z = HOME[1] + WAY[1] * w * 0.97;
  if (u < POP || u >= PLUG[1]) return B.set(x, h, z);
  const s = u - POP,
    whip = exp(-s * 3.2) * tween(s, 0, 0.08),
    k = tween(u, ...PLUG),
    lie = tween(s, 0, 0.25);
  B.set(
    mix(x, REST[0] + 0.9 * whip * sin(s * 31), lie),
    mix(h, REST[1] + 1.5 * whip * (0.6 + 0.5 * sin(s * 23)), lie),
    mix(z, REST[2] + 0.5 * whip * cos(s * 27), lie),
  );
  B.x = mix(B.x, x, k);
  B.y = mix(B.y, h, k) + 0.75 * sin(PI * k);
  B.z = mix(B.z, z, k);
  return B;
}
// With every push one swallow of air runs through it.
const swallow = (u, t) => {
  let k = 1;
  for (const a of PUSH) if (u > a - 0.05 && u < a + 0.26) k += 0.75 * max(0, 1 - 6 * abs(t - (u - a) / 0.2));
  return k;
};
function placeHose(hose, u, ball) {
  endOfHose(u, ball);
  const plugged = u < POP ? 1 : u < PLUG[0] ? 0 : tween(u, ...PLUG);
  C.set(A.x + 0.1, 0.14, A.z + 1.2);
  D.set(B.x + mix(-0.7, WAY[0] * 1.1, plugged), max(0.14, mix(B.y, 0.2, plugged)), B.z + mix(0.5, WAY[1], plugged));
  hose.set(
    (t, o) => {
      const r = 1 - t,
        a = r * r * r,
        b = 3 * r * r * t,
        c = 3 * r * t * t,
        d = t * t * t;
      o.set(
        a * A.x + b * C.x + c * D.x + d * B.x,
        max(0.13 * swallow(u, t), a * A.y + b * C.y + c * D.y + d * B.y),
        a * A.z + b * C.z + c * D.z + d * B.z,
      );
    },
    (t) => swallow(u, t),
  );
}

// ---- the little one on the ball
const him = [-0.95, 0.35], // that way is the hopper's face
  SAD = {
    sit: 1,
    yaw: -0.25,
    look: him,
    mood: 'open',
    mouth: -1,
    arms: [0.12, 0.3, 0.12, 0.3],
    rx: 0.1,
    sq: 0.08,
  },
  GLAD = { ...SAD, mouth: 0.7, arms: [0.9, 0.3, 0.9, 0.3], rx: 0, sq: 0 },
  JOY = { ...GLAD, mood: 'squeezed', mouth: 1, arms: [2.6, 0.2, 2.6, 0.2] },
  OH = { ...GLAD, mood: 'wide', mouth: -0.4, arms: [1.3, 0, 1.3, 0] },
  RIDES = { ...JOY, mood: 'wide', look: [0, 0.2], rx: -0.22 },
  DIZZY = { ...SAD, mood: 'wide', mouth: 0.6, look: [0.3, 0.6], arms: [0.9, 0.2, 0.9, 0.2] },
  PLUGS = { ...GLAD, rx: 0.34, arms: [0.1, 1.5, 0.1, 1.5], look: [-0.4, -0.7], mouth: 0.4 };
// From when on he feels like that, and how long the change takes.
const MOODS = [
  [0, SAD, 0.1],
  [PUSH[0] + 0.06, OH, 0.08],
  [PUSH[0] + 0.42, GLAD, 0.2],
  [PUSH[1] + 0.06, { ...OH, mouth: 1 }, 0.08],
  [PUSH[1] + 0.4, GLAD, 0.2],
  [PUSH[2] + 0.06, JOY, 0.1],
  [PUSH[3] + 0.08, OH, 0.08],
  [PUSH[3] + 0.3, { ...OH, look: [0.1, -0.9], arms: [0.7, 0.2, 0.7, 0.2] }, 0.1],
  [POP, RIDES, 0.1],
  [LANDS, DIZZY, 0.08],
  [LANDS + 0.42, JOY, 0.12],
  [PLUG[0] - 0.12, PLUGS, 0.14],
  [PLUG[1] + 0.02, SAD, 0.22],
];
function feels(u) {
  let i = MOODS.length - 1;
  while (i > 0 && MOODS[i][0] > u) i--;
  const [from, now, long] = MOODS[i];
  return i ? blend(MOODS[i - 1][1], now, tween(u, from, from + long)) : now;
}
// He is thrown up a little by every push, hops for joy when it is round, and once more when he wants to go again.
const HOPS = [
  [PUSH[2] + 0.3, 0.3, 2, 0.34],
  [LANDS + 0.44, 0.24, 1, 0.3],
];
function placeKid(kid, u, way) {
  const o = { ...feels(u), size: SIZE, m: seat };
  let up = 0;
  PUSH.forEach((a, i) => (up += (0.16 + 0.1 * i) * sin(PI * clamp01((u - a - 0.1) / 0.26))));
  for (const [a, long, n, high] of HOPS) {
    const j = (u - a) / long;
    if (j > 0 && j < n) up += hop(j, high).y;
  }
  const s = u - LANDS;
  if (s > 0) {
    o.sq += 0.3 * exp(-s * 8) * cos(s * 24);
    o.rz = 0.16 * sin(s * 11) * exp(-s * 3);
  }
  if (way) o.yaw = 0.3 - way + 0.4 * sin(way); // wherever it flies, one sees his face
  if (u > POP && u < LANDS) o.arms = o.arms.map((x, i) => (i % 2 ? x : x + 0.35 * sin(u * 27 + i)));
  seat.multiply(M.makeTranslation(0, up, 0));
  kid.show(o);
}

const NODES = ['pump', 'treadle', 'folds', 'ball'];
export function placePump({ J, at, props: { hose, kid } }, u) {
  const here = u >= 0;
  if (J.pump.visible !== here || hose.mesh.visible !== here) {
    for (const n of NODES) J[n].visible = here;
    hose.mesh.visible = here;
    if (!here) kid.show(null);
  }
  if (!here) return;
  const a = angle(u);
  at.pump.makeTranslation(FOOT, 0, 0);
  at.treadle.makeRotationX(-a).setPosition(FOOT, HINGE[0], HINGE[1]);
  at.folds.makeScale(1, Math.tan(a) / Math.tan(OPEN), 1).setPosition(FOOT, HINGE[0], HINGE[1]);
  const ball = placeBall(at, u);
  placeHose(hose, u, ball);
  placeKid(kid, u, ball.way);
}
