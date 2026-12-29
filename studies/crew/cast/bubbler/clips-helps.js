// Later. He has learned to blow clear bubbles, and a little one is muddy from top to toe: he gives it a bath. It is so glad that it hugs him, and then it is muddy again.
import * as T from 'three';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { mix } from '../../../../game/src/core/math.js';
import { until } from '../../kit/cues.js';
import { tween } from '../../kit/fall.js';
import { blend, hop, walk } from '../../kit/little.js';
import { TOP } from './numbers.js';
import { cheeks, hand, put } from './pose.js';
import { BATH } from './times.js';
const { PI, cos, exp, max, sin } = Math;

const SIZE = 1.7,
  R = 1.42, // the bubble
  HOME = [3.4, 1.55, 0.2], // there the little one stands: x, z, and how it is turned
  HIGH = 1.85, // so high the middle of the bubble floats
  HALF = 0.49 * SIZE; // and of the little one, over its soles
const { over: OVER, spin: SPIN, pop: POP, joy: JOY, leap: LEAP, hug: HUG, down: DOWN, home: BACK } = BATH;

// ---- the bubble
// It swells on his ring, comes off, drifts over the little one and closes round it.
function blows(P, u) {
  const out = tween(u, 0.25, 0.85),
    pinch = tween(u, 0.82, OVER[0]),
    way = tween(u, ...OVER),
    r = mix(1.24, R, out);
  if (u < 0.25 || u >= POP) return;
  P.ball =
    u < OVER[0]
      ? { up: 1, r, d: mix(0.86, r * 0.97, out) + 0.45 * pinch ** 1.4, re: 0.7, pinch: pinch * 0.99 }
      : {
          x: mix(0.1, HOME[0], way),
          y: mix(TOP + P.y + P.s1 + P.s2 + 0.5 + R, HIGH, way) + 0.9 * sin(PI * way) + floats(u),
          z: mix(0, HOME[1], way),
          r: R,
          d: R,
        };
}
const floats = (u) => 0.1 * sin((u - OVER[1]) * 4) * tween(u, OVER[1], OVER[1] + 0.4);

// ---- the little one
const wheel = new T.Matrix4(),
  turn = new T.Matrix4(),
  low = new T.Matrix4();
// Muddy and sad; then a big shadow comes down on it.
function waits(u) {
  const sees = tween(u, 0.72, 0.9),
    drip = sin(u * 9) * (1 - sees);
  return {
    x: HOME[0],
    z: HOME[1],
    yaw: HOME[2],
    size: SIZE,
    rz: 0.05 * sin(u * 4.5) * (1 - sees),
    sq: 0.05 * (1 - sees) + 0.16 * sees * (1 - tween(u, 1.2, OVER[1])),
    look: [mix(0.1, -0.7, tween(u, 0.3, 0.45)), mix(-0.5, 0.9, tween(u, 0.3, 0.45))],
    mood: sees > 0.5 ? 'wide' : 'open',
    mouth: mix(-0.9, 0.5, sees),
    arms: [0.75 + 0.1 * drip, 0.2 + sees, 0.75 - 0.1 * drip, 0.2 + sees],
  };
}
// Twice head over heels, with its face to us.
function tumbles(u) {
  const up = tween(u, OVER[1] - 0.12, OVER[1] + 0.35),
    round = 4 * PI * tween(u, ...SPIN),
    fun = tween(u, SPIN[0] + 0.25, SPIN[0] + 0.45),
    flap = sin(u * 13);
  wheel
    .makeTranslation(HOME[0], mix(HALF, HIGH, up) + floats(u), HOME[1])
    .multiply(turn.makeRotationY(HOME[2]))
    .multiply(turn.makeRotationZ(-round))
    .multiply(low.makeTranslation(0, -HALF, 0));
  return {
    m: wheel,
    size: SIZE,
    mood: fun > 0.5 ? 'squeezed' : 'wide',
    mouth: mix(0.5, 1, fun),
    look: [-0.2, 0.5],
    arms: [1.5 + 0.5 * flap, 0.4, 1.5 - 0.5 * flap, 0.4],
    step: u * 1.4,
    amp: 0.13,
  };
}
// Pop: it drops, lands, and throws its arms up. Clean!
function shines(u) {
  const f = (u - POP) / 0.24,
    drop = max(0, HIGH - HALF + floats(POP)) * max(0, 1 - f * f),
    land = beat(u, POP + 0.22, POP + 0.28, POP + 0.3, POP + 0.46),
    p = {
      x: HOME[0],
      y: drop,
      z: HOME[1],
      yaw: HOME[2],
      size: SIZE,
      sq: 0.26 * land,
      mood: f < 1 ? 'wide' : 'squeezed',
      mouth: 1,
      arms: f < 1 ? [1.9, 0, 1.9, 0] : [2.7, 0.1, 2.7, 0.1],
    };
  if (u < JOY) return p;
  const j = (u - JOY) / 0.36;
  return { ...p, ...hop(j, 0.7), arms: [2.7, 0.1, 2.7, 0.1], mood: 'squeezed', mouth: 1 };
}
// Up at him with its whole body, and down his cheek like a sponge, which is what it is.
const face = new T.Vector3();
function hugs(him, u) {
  const { P } = him,
    fly = tween(u, LEAP, HUG),
    k = (u - LEAP) / (HUG - LEAP),
    rub = tween(u, HUG, HUG + 0.1) * (1 - tween(u, DOWN - 0.3, DOWN - 0.15)),
    slide = tween(u, HUG + 0.12, DOWN - 0.12),
    off = tween(u, DOWN - 0.2, DOWN);
  face.set(0.72 + 0.2 * sin(u * 24) * rub, 0.62 - 0.55 * slide, 1.56 + 0.3 * SIZE).applyMatrix4(him.at.hood);
  const x = mix(mix(HOME[0], face.x, fly), HOME[0] - 0.75, off),
    z = mix(mix(HOME[1], face.z, fly), HOME[1] + 0.5, off);
  return {
    x,
    z,
    y: max(0, mix(face.y * fly, 0, off ** 1.6)) + (u < HUG ? 0.45 * sin(PI * k) : 0),
    yaw: mix(mix(HOME[2], P.ry - PI, fly), HOME[2] - 0.5, off),
    rx: 0.12 * fly * (1 - off),
    rz: 0.14 * sin(u * 24) * rub,
    size: SIZE,
    sq: -0.1 * sin(PI * max(0, k < 1 ? k : 0)) + 0.1 * rub,
    arms: [1.5, 1.1, 1.5, 1.1],
    mood: 'squeezed',
    mouth: 1,
    step: u * 3,
    amp: 0.12 * (1 - off),
  };
}
// Muddy again, and proud of it. Back to its place; there it sees what it looks like.
function goesHome(u) {
  const w = tween(u, DOWN + 0.35, BACK),
    going = w > 0 && w < 1,
    there = waits(0),
    p = {
      x: mix(HOME[0] - 0.75, HOME[0], w),
      z: mix(HOME[1] + 0.5, HOME[1], w),
      yaw: HOME[2] - 0.5 * (1 - w),
      size: SIZE,
      sq: 0.24 * beat(u, DOWN - 0.02, DOWN + 0.04, DOWN + 0.06, DOWN + 0.25),
      mood: 'open',
      mouth: 0.8,
      look: [0, 0],
      arms: [2.2, 0.2, 2.2, 0.2],
      ...(going ? walk(w * 0.9, SIZE) : {}),
    };
  return blend(p, there, tween(u, BACK, BATH.long - 0.05));
}
function kidOf(him, u) {
  if (u < OVER[1] - 0.12) return waits(u);
  if (u < POP) return tumbles(u);
  if (u < LEAP) return shines(u);
  return u < DOWN ? hugs(him, u) : goesHome(u);
}
// The little one is put there when his head is where it belongs in this picture, see joints.js.
export function bathe(him) {
  const { bath } = him.P;
  if (!bath) return;
  const { mud: u } = bath;
  bath.kid = kidOf(him, u);
  bath.wash = tween(u, BATH.wash, SPIN[1]) * (1 - tween(u, HUG + 0.05, HUG + 0.45));
  bath.at[1] = HIGH + floats(u);
}

// ---- and he
const MOODS = [
  ...['chuckle', 0.22, 'grit', OVER[0], 'chuckle', OVER[1], 'grit', 2.75, 'shock', POP + 0.08],
  ...['blink', POP + 0.5, 'shock', LEAP + 0.05, 'wink', HUG, 'haha', BATH.long - 0.3, 'chuckle'],
];
function hands(P, u, { hold, hit, hug, glad }) {
  const a = u * 4 * PI * (1 / (SPIN[1] - SPIN[0])),
    lead = tween(u, OVER[0] - 0.05, OVER[0] + 0.2) * (1 - tween(u, POP, POP + 0.12));
  hand(P, 0, 1, [1.8, -0.1, 1.0], [-0.55, 0.1, 0.7], [-0.7, 0.2, -0.6], 1.0);
  hand(P, 1, 1, [2.2, 0.1, 1.2], [-0.05, 0.3, 0.95], [-0.8, 0.5, 0], 0.4, 0.2);
  // One finger leads the bubble round, the other hand helps to hold his breath.
  hand(P, 1, lead, [2.35 + 0.3 * cos(a), 1.55 + 0.36 * sin(a), 1.3], [0.1, 0.95, 0.3], [-0.3, -0.4, 0.8], 0.1, 0.2);
  P.solo = lead * hold;
  for (const i of [0, 1]) {
    hand(P, i, hit, [2.3, 1.2, 1.0], [0.4, 0.9, 0.1], [0, 0.1, 1], 0.05, 0.5);
    hand(P, i, glad, [2.4, 0.9, 1.0], [0.4, 0.85, 0.3], [-0.2, 0.3, 0.9], 0.05, 0.4);
  }
  hand(P, 1, hug, [2.15, 0.5, 1.9], [-0.7, 0.2, 0.6], [-0.8, 0, -0.5], 0.4, 0.3);
}
export function helps(him, u) {
  const { P } = him,
    { F } = P,
    swell = beat(u, 0.05, 0.6, 0.86, 1.02),
    blow = beat(u, 0.88, OVER[0], OVER[0] + 0.04, 1.35),
    hold = tween(u, 1.2, 1.5) * (1 - tween(u, POP, POP + 0.1)),
    turns = tween(u, ...SPIN),
    circle = 4 * PI * turns,
    rolls = hold * beat(u, SPIN[0], SPIN[0] + 0.2, SPIN[1] - 0.2, SPIN[1]),
    hit = beat(u, POP + 0.06, POP + 0.14, POP + 0.36, POP + 0.62),
    hug = beat(u, LEAP - 0.1, HUG, DOWN - 0.25, DOWN + 0.05),
    glad = beat(u, DOWN - 0.1, DOWN + 0.1, DOWN + 0.45, BATH.long - 0.1),
    ha = glad * sin(u * 26);
  P.bath = {
    mud: u,
    small: SIZE,
    r: R,
    at: [HOME[0], HIGH, HOME[1]],
    wash: 0,
    kid: null,
  };
  P.tip = 0.13;
  P.g0 = 0.28;
  P.s1 = 0.05 + 0.34 * swell + 0.2 * hold + 0.05 * ha - 0.03 * hug;
  P.s2 = 0.14 * swell + 0.1 * hold;
  P.y = -0.12 + 0.1 * swell - 0.2 * blow + 0.06 * hold - 0.14 * hit - 0.34 * hug + 0.05 * ha;
  P.x = 0;
  P.ry = 0.5 + 0.09 * sin(circle) * rolls;
  P.rx = 0.02 - 0.1 * swell + 0.16 * blow + 0.04 * hold - 0.2 * hit + 0.3 * hug - 0.06 * glad;
  P.rz = -0.12 * blow - 0.05 * hold + 0.08 * rolls * sin(circle) - 0.1 * hug + 0.03 * ha;
  P.shake = 0.3 * rolls + 0.9 * hold * tween(u, 2.6, POP); // his record is in danger
  const full = 0.05 + 0.95 * swell + 0.9 * hold - 0.4 * blow + 0.04 * hold * sin(u * 31);
  cheeks(P, max(0, full), max(0, full));
  P.goo = 0.16 + 0.2 * exp(-max(0, u - POP) * 3) * (u > POP ? sin((u - POP) * 20) : 0);
  P.dome = u < 0.25 ? 1 : tween(u, HUG + 0.3, BATH.long - 0.15);
  for (let i = 0; i < 2; i++) put(P, i, 0.05, i ? 0.15 : -0.1);
  hands(P, u, { hold, hit, hug, glad });
  blows(P, u);
  F.mood = until(u, ...MOODS);
  F.look = u < OVER[0] ? 0.9 : 0.75 + 0.35 * rolls * cos(circle);
  F.up = rolls * 0.8 * sin(circle) - 0.3 * (1 - hold) + (u > OVER[0] && u < OVER[1] ? 0.4 : 0);
  F.brow = 0.8;
}
