// Later. The ring sits a little crooked, one cheek is a bit slack. He sends plants up to a high shelf in the sun; the one from before goes on to somebody else.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { dot, splash } from './drops.js';
import { BODY, POST } from './model.js';
import { TOP, most } from './numbers.js';
import { both, cheeks, hand, put } from './pose.js';
import { PUFFS, SEND, SET_DOWN } from './times.js';
const { PI, cos, exp, max, sin } = Math;

// `u0` counts from the start of the clip, `u` from the moment the one from before is off.
const [X, Y, Z] = POST,
  SX = 2.15, // his left hand holds the plant so far out
  R = 1.3; // the bubble
const inHand = ({ y: high, ry }, x, y, z) => [x * cos(ry) + z * sin(ry), BODY + y + high, z * cos(ry) - x * sin(ry)];
// The one from before: he sends it a small bubble, that lies down on the plant and closes round it, and only then it lifts, slowly at first.
function goesOn(P, u0) {
  const u = u0 - SEND,
    f = tween(u0, 0.92, 3.4) ** 1.5,
    y = Y + 12 * f,
    gets = tween(u0, 0.22, 0.62),
    wrap = tween(u0, 0.58, 0.86),
    gone = 1 - tween(u, 1.9, 2.3),
    bx = X + 0.5 * sin(f * 7) * f;
  P.box.push({ x: bx, y, z: Z, rz: 0.12 * sin(u0 * 5) * tween(u0, 0.9, 1.4), ry: 1.57 + f, k: gone });
  if (u0 > 0.2)
    dot(
      P,
      mix(0.15, bx, gets),
      mix(TOP + P.y + 0.45, Y + 1.62, gets) + 1.0 * sin(PI * gets) + (y - Y) - 1.0 * wrap,
      mix(0.2, Z, gets),
      (0.36 * tween(u0, 0.2, 0.3) +
        0.76 * wrap +
        0.05 * sin((u0 - 0.86) * 18) * exp(-max(0, u0 - 0.86) * 5) * (u0 > 0.86 ? 1 : 0)) *
        gone,
    );
}
// And he picks up a new one.
function picksUp(P, u) {
  const k = tween(u, 4.34, 4.62),
    [fx, fy, fz] = inHand(P, 2.3, -0.75, -0.9),
    [hx, hy, hz] = inHand(P, SX, 0.34, 1.8);
  P.box.push({
    x: mix(fx, hx, k) + 0.7 * sin(PI * k),
    y: mix(fy, hy, k),
    z: mix(fz, hz, k),
    rz: 0,
    ry: 0.5,
    k: tween(u, 4.34, 4.42),
  });
}
// The plant while he holds it, and its way up to the shelf in a bubble of its own.
function sendsUp(P, u0, { out, pinch, over, go, sway, set }) {
  const u = u0 - SEND,
    [hx, hy, hz] = inHand(P, SX, 0.34, 1.8),
    at = [mix(hx, X, go) + 0.4 * sin(PI * go) + 0.12 * sway, mix(hy, Y + 0.75, go) - 0.75 * set, mix(hz, Z, go)];
  P.box = [{ x: at[0], y: at[1], z: at[2], rz: 0.1 * sway, ry: 0.5 + 1.07 * go }];
  if (u < 2.3) goesOn(P, u0);
  else if (u > 4.34) picksUp(P, u);
  if (u > 0.3 && u < SET_DOWN) {
    if (u < 1.38) {
      const r = mix(0.6, R, out);
      P.ball = {
        up: 1,
        r,
        d: r * mix(0.2, 0.97, tween(u, 0.3, 0.6)) + 0.45 * pinch ** 1.4,
        re: 0.7,
        pinch: pinch * 0.99,
      };
    } else
      P.ball = {
        x: mix(0, at[0], over) + 0.9 * sin(PI * over),
        y: mix(TOP + P.y + 0.05 + P.s1 + P.s2 + 0.45 + R, at[1] + 0.62, over) + 0.7 * sin(PI * over),
        z: mix(0, at[2], over),
        r: R,
        d: R,
        re: 0,
        thin: 0.45 * over,
      };
  }
}
export function helps({ P }, u0) {
  const { F } = P,
    u = u0 - SEND,
    blowing = beat(u0, 0.0, 0.14, 0.2, 0.32),
    sent = beat(u0, 0.2, 0.26, 0.3, 0.55),
    wave = beat(u0, 0.05, 0.3, 0.75, 1.1),
    out = tween(u, 0.3, 1.1),
    pinch = tween(u, 1.1, 1.38),
    over = tween(u, 1.38, 1.8),
    go = tween(u, 1.9, 3.15),
    set = tween(u, 3.15, 3.6),
    puff = most(PUFFS, (a) => beat(u, a - 0.18, a - 0.02, a + 0.04, a + 0.3)),
    kick = most(PUFFS, (a) => beat(u, a, a + 0.06, a + 0.1, a + 0.3)),
    h = 1 - tween(u, 1.86, 2.1) + tween(u, 4.4, 4.66),
    fetch = beat(u, 4.08, 4.32, 4.36, 4.6),
    glad = tween(u, 3.6, 3.85) * (1 - tween(u, 4.15, 4.4)),
    TURN = 0.34;
  P.tip = 0.13;
  const swell = beat(u, 0.0, 0.26, 0.36, 1.05),
    sway = sin((u - 1.9) * 4) * go * (1 - set);
  P.s1 = 0.05 + 0.34 * swell + 0.14 * puff + 0.16 * glad;
  P.s2 = 0.16 * swell;
  P.y = -0.12 + 0.1 * swell - 0.18 * out * (1 - pinch) - 0.14 * kick + 0.16 * glad;
  P.rx =
    -0.05 +
    0.02 * swell -
    0.13 * go * (1 - fetch) * (1 - tween(u, 4.36, 4.74)) +
    0.1 * puff -
    0.06 * glad +
    0.08 * fetch;
  P.rz = -0.08 * glad + 0.1 * fetch;
  P.x = 0;
  cheeks(P, 0.05 + 0.75 * swell - 0.7 * kick, 0.05 + 0.95 * swell - 0.7 * kick);
  P.g0 = 0.28;
  P.ry = TURN + 0.12 * go * (1 - tween(u, 4.1, 4.5));
  P.dome = (1 + 0.25 * blowing) * (1 - tween(u0, 0.2, 0.27)) + tween(u, 3.95, 4.7);
  P.s1 += 0.16 * blowing - 0.03 * sent;
  P.y += 0.05 * blowing - 0.12 * sent;
  P.rx += 0.08 * sent - 0.06 * blowing;
  P.rz += -0.1 * sent;
  P.ry += 0.22 * wave;
  P.c0 += 0.7 * blowing - 0.5 * sent;
  P.c1 += 0.7 * blowing - 0.5 * sent;
  for (let i = 0; i < 2; i++) put(P, i, 0.05, i ? 0.15 : -0.1);
  hand(P, 1, h, [SX, 0.05, 1.6], [-0.1, 0.05, 0.95], [0, 1, 0], 0.12, 0.2);
  hand(P, 0, h, [1.75, -0.2, 1.3], [-0.5, 0.3, 0.6], [-0.9, 0, -0.4], 1.0);
  hand(P, 0, wave, [1.35, 1.0 + 0.25 * sent, 2.0], [0.1, 0.75, 0.6], [-0.6, 0.5, 0.5], 0.05, 0.3);
  hand(P, 1, 1 - h, [2.75, 0.75 + 0.75 * go, 1.1], [0.15, 0.7, 0.55], [-0.1, 0.9, -0.4], 0.05, 0.3);
  hand(P, 1, fetch, [2.3, -0.95, -0.9], [0.1, -0.6, -0.7], [-0.3, 0.7, -0.5], 0.2, 0.2);
  P.hx1 += 0.5 * (beat(u, 4.08, 4.2, 4.24, 4.36) + beat(u, 4.36, 4.49, 4.53, 4.72));
  P.elbow = tween(u, 4.02, 4.16) * (1 - tween(u, 4.6, 4.78));
  hand(P, 0, 1 - h, [1.65, 0.0 + 0.35 * go, 1.7], [-0.4, 0.75, 0.4], [-0.2, 0.3, 0.8], 0.05, 0.25);
  both(P, glad, [2.5, 1.5, 0.9], [0.35, 0.9, 0.1], [-0.2, 0.2, 0.9], 0.0, 0.4);
  sendsUp(P, u0, { out, pinch, over, go, sway, set });
  splash(P, u - SET_DOWN, X, Y + 0.6, Z, 0.9, 9, 0.6);
  F.mood =
    u0 < 0.18
      ? 'grit'
      : u0 < 0.34
        ? 'shock'
        : u < 0.28
          ? 'chuckle'
          : u < 1.2
            ? 'grit'
            : puff > 0.35
              ? 'shock'
              : u < SET_DOWN
                ? 'chuckle'
                : u < 4.35
                  ? 'haha'
                  : 'chuckle';
  F.look = 0.9 * (u < 0.45 ? 0.95 : out < 1 || over < 0.5 ? 0 : 1) * (1 - fetch);
  F.up = (u < 0.35 ? 0.6 : out * (1 - over) > 0.3 ? 0.7 : 0.9 * go) * (1 - tween(u, 4.1, 4.4));
  F.brow = 0.8;
}
