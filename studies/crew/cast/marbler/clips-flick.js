// Flick! One shot, all the way round, and he does not even look.
import * as T from 'three';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { a1, a2, bounce, head, queue } from './balls.js';
import { BALL } from './model.js';
import { cue, hand, lift, roll, toCrank, toHead } from './pose.js';
const { PI, abs, max, min, sin } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

const TAKE = 0.38,
  SHOT = 1.72,
  BACK = 3.1,
  TOSS = 3.42,
  DOWN = 4.0,
  AT_REST = 2.1; // so high the ball is when he shoots
// Its way: straight out as from a gun, turns far out, home behind his back.
const TRACK = new T.CatmullRomCurve3([
  V(-1.25, 0, 3.0),
  V(-1.0, 0, 5.8),
  V(0.4, 0, 7.3),
  V(3.4, 0, 6.6),
  V(5.7, 0, 3.4),
  V(4.9, 0, -1.8),
  V(1.6, 0, -4.4),
  V(-1.4, 0, -3.6),
  V(-2.8, 0, -1.9),
]);
// The gold one: into his hand, all the way round, into the same hand behind his back, and up onto his head.
function goldRound(him, u, o) {
  const { grasp } = him,
    r = u - SHOT;
  if (u < TAKE) return head(him, o);
  if (r < 0) {
    head(him, a2);
    return o.lerpVectors(a2, grasp, ease((u - TAKE) / 0.1));
  }
  if (u < BACK) {
    const k = r / (BACK - SHOT);
    TRACK.getPointAt(min(1, 0.78 * (1 - (1 - k) ** 2) + 0.22 * k), o);
    o.y = BALL + bounce(r, AT_REST - BALL, 0, 0.42)[0];
    const l = ease((k - 0.88) / 0.12);
    if (l > 0) o.lerp(grasp, l);
    return o;
  }
  if (u < TOSS) return o.copy(grasp);
  head(him, a2);
  const k = clamp01((u - TOSS) / (DOWN - TOSS));
  if (k < 1) {
    o.lerpVectors(a1.set(-2.8, 0, -0.9), a2, ease(k));
    o.y = mix(2.2, a2.y, k) + 5 * hop(k);
    o.z -= 0.6 * hop(k);
    return o.lerp(grasp, 1 - ease((u - TOSS) / 0.12));
  }
  return head(him, o, bounce(u - DOWN, 0, 7, 0.42)[0]);
}
export function flick(him, u, T0) {
  const { P } = him,
    { F } = P;
  P.gold = 1;
  const crouch = beat(u, 0.6, 0.95, SHOT, SHOT + 0.045),
    cock = beat(u, 1.3, 1.55, SHOT - 0.02, SHOT + 0.03),
    dip = beat(u, SHOT - 0.17, SHOT - 0.06, SHOT - 0.005, SHOT + 0.03),
    r = u - SHOT,
    kick = beat(r, 0, 0.042, 0.07, 0.25),
    late = beat(r, 0, 0.05, 0.1, 0.24) - 0.6 * beat(r, 0.16, 0.26, 0.3, 0.5),
    again = max(0, u - DOWN - 0.1);
  P.turns = T0 + 0.5 * again * again * 1.33;
  const rest = queue(him, T0, u);
  toHead(P, ease(u / 0.24) * (1 - ease((u - 0.7) / 0.2)), mix(0.3, 0.85, ease((u - 0.3) / 0.1)));
  // Low behind his hand, one eye shut, the other one over the ball.
  P.rx = 0.2 * crouch - 0.06 * cock + 0.15 * dip - 0.4 * kick;
  P.y = -0.52 * crouch - 0.1 * dip + 0.24 * kick;
  P.x0 = -0.1 * crouch;
  P.stance = crouch;
  P.p0 -= 0.2 * kick;
  P.p1 -= 0.2 * kick;
  P.rz = 0.2 * crouch;
  P.ry = 0.1 * crouch;
  P.x = -0.2 * crouch;
  roll(P, -0.35 * crouch + 0.12 * dip - 0.6 * kick);
  P.aim = -0.12 * crouch + 0.34 * late;
  lift(P, 1, 0, 0.12 * crouch);
  hand(
    P,
    'a',
    ease((u - 0.62) / 0.3) * (1 - ease(r / 0.04)),
    [-1.25, AT_REST, 3.0 - 0.1 * cock],
    [0.08, -0.05, 1],
    [-1, 0.05, 0],
    r > 0 ? mix(1.0, 0.05, ease(r / 0.05)) : 0.6 + 0.4 * cock,
    { hold: 1, thumb: r > 0 ? 0 : 1 },
  );
  P.shake = 0.35 * cock;
  hand(P, 'b', beat(r, 0, 0.045, 0.17, 0.42), [-3.0, 5.35, 1.7], [-0.15, 0.95, 0.35], [-0.2, 0.3, -1], 0.05, {
    spread: 0.45,
    thumb: 0,
  });
  F.mood = u < 0.6 ? 'smug' : u < 1.3 ? 'wink' : r < 0 ? 'grit' : r < 0.3 ? 'manic' : u < BACK - 0.1 ? 'smug' : 'wink';
  F.up = u < 0.4 ? 0.7 : crouch > 0.3 ? -0.2 : 0;
  F.look = u < 0.4 ? -0.8 : 0;
  cue(P, 'take', u > TAKE);
  cue(P, 'shot', r > 0);
  if (r > 0.25) leansBack(P, r, u);
  takesAim(P, u);
  toCrank(P, ease((u - DOWN + 0.05) / 0.22));
  P.balls = (i, o) => (i ? rest(i, o) : goldRound(him, u, o));
}
// The hand stays where it is; behind it all of him wriggles into place, left, right, left, right, more each time ... and holds his breath.
function takesAim(P, u) {
  const from = 0.96,
    to = 1.5,
    w = beat(u, from, from + 0.1, to - 0.08, to) * mix(0.55, 1, clamp01((u - from) / (to - from))),
    q = sin(((u - from) / (to - from)) * 4 * PI) * w;
  P.x += 0.27 * q;
  P.rz += 0.16 * q;
  P.ry -= 0.1 * q;
  P.y -= 0.07 * abs(q);
  P.tip -= 0.08 * q;
  lift(P, 0, 0.16 * max(0, -q));
  lift(P, 1, 0.16 * max(0, q));
}
// He leans back, polishes nothing, watches nobody. Behind him an open hand waits.
function leansBack(P, r, u) {
  const { F } = P,
    pose = (0.5 * ease((r - 0.27) / 0.16) + 0.5 * ease((r - 0.6) / 0.14)) * (1 - ease((u - TOSS) / 0.3)),
    hum = beat(r, 0.42, 0.55, BACK - SHOT - 0.16, BACK - SHOT),
    z = sin((r - 0.42) * 11.4),
    ready = ease((u - BACK + 0.3) / 0.12),
    got = beat(u, BACK, BACK + 0.05, BACK + 0.09, BACK + 0.28),
    th = beat(u, TOSS - 0.2, TOSS - 0.06, TOSS - 0.02, TOSS + 0.1),
    th2 = beat(u, TOSS, TOSS + 0.1, TOSS + 0.2, TOSS + 0.4);
  P.rx -= 0.24 * pose;
  P.rz += 0.1 * pose + 0.075 * z * hum;
  P.ry += 0.22 * pose;
  P.x += 0.1 * pose + 0.09 * z * hum;
  P.y -= 0.07 * abs(z) * hum;
  P.p0 -= 0.1 * max(0, z) * hum;
  P.p1 -= 0.1 * max(0, -z) * hum;
  P.lid += 0.3 * hum * abs(z);
  if (u < BACK) {
    F.look = 0.9;
    F.up = 0.7;
    F.mood = hum > 0.3 && z > 0.1 ? 'blink' : 'smug';
  }
  hand(
    P,
    'b',
    ease((r - 0.35) / 0.35),
    [
      -2.55 - 0.4 * ready + 0.1 * got - 0.7 * th2,
      1.62 - 0.12 * got - 0.25 * th + 3.6 * th2,
      -1.05 + 0.45 * got + 1.6 * th2,
    ],
    [-0.35, -0.55 + 1.2 * th2, -0.7],
    [0.4, 0.2, 0.75],
    0.35 + 0.95 * (1 - ready) + 0.5 * ease((u - BACK) / 0.05) * (1 - ease((u - TOSS) / 0.05)),
    { hold: 1 },
  );
  P.x += 0.12 * got;
  P.rz += 0.08 * got;
  roll(P, 0.14 * got);
  P.y -= 0.2 * th;
  P.y += 0.12 * th2;
  cue(P, 'caught', u > BACK);
  cue(P, 'tossed', u > TOSS);
  if (u > TOSS) {
    F.up = u < DOWN ? 0.9 : 0.4;
    F.look = -0.6;
    F.mood = u < DOWN ? 'smug' : 'chuckle';
  }
  cue(P, 'clonk', u > DOWN);
  P.y -= 0.1 * beat(u, DOWN, DOWN + 0.04, DOWN + 0.07, DOWN + 0.2);
}
