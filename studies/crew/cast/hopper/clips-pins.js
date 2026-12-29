// The pins. One leg stays standing without him. He shows what he can do with the other one. It does not wait to be knocked off. And how he gets about when one leg is gone.
import { beat, sides, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { until } from '../../kit/cues.js';
import { HIGH } from './model.js';
import { BELLY, REST, SEAT, TAU } from './numbers.js';
import { LEG, arm, fling, lame, lost, put } from './pose.js';
import { BUMP, DROP, HOP, PIN2, TOP1, TOP2 } from './times.js';
const { PI, abs, exp, sin } = Math;

// One leg is gone: he stands over the other one, leans on it and waves the stump. Everything he does he does on that one.
// head = how far he stands on his head, kicks = the clip has a use of its own for the stump.
export function limp(him, head, kicks) {
  const { P } = him,
    { t } = P,
    i = lame(him);
  if (i < 0) return;
  const o = 1 - i,
    s = sides[o],
    g = 1 - head;
  P.off[i] = P.ft[i] = 9;
  P.x += 0.95 * s * g;
  P[LEG[o].x] -= 0.6 * g;
  if (!kicks) {
    P.rz -= s * (0.13 + 0.05 * sin(t * 3.1) * P.calm) * g;
    P[LEG[o].L] += 0.12 * g;
    arm(P, i, 1, mix(0.8, 0.4, head), mix(0.42, 0.9, head) + 0.14 * sin(t * 6.3) * P.calm, 0.3);
  }
}

const PIN_L = { n: 'pinL', to: [4.6, 2.9], lie: [0, 0.4, 0], up: 13, spin: [0.3, 0.2, 1], turns: 2 },
  PIN_R = { n: 'pinR', to: [-4.9, 2.4], lie: [0, 1.2, 0], up: 12, spin: [0.3, 0.2, 1], turns: 2 };
export function disarmed({ P }, u) {
  lost(P, 1, u > 0.1 ? u - 0.1 : -1, u - TOP1);
  P.pin[1] = u > 0.02 ? 1 : 0;
  fling(P, u - 0.02, PIN_L);
  if (u < DROP) {
    onOneLeg(P, u);
    if (u > PIN2) onNothing(P, u);
    P.aw1 = tween(u, 0.1, 0.26);
  } else onHisBelly(P, u);
  if (u > PIN2) fling(P, u - PIN2, PIN_R);
}
// He has one leg to stand on and leans over it.
function onOneLeg(P, u) {
  const { F } = P,
    hit = beat(u, -0.01, 0.05, 0.1, 0.4),
    w = tween(u, 0.18, 0.44),
    j = clamp01((u - HOP.t) / HOP.d),
    cr = beat(u, 2.3, 2.56, HOP.t - 0.05, HOP.t + 0.03),
    land = beat(u, HOP.t + HOP.d, HOP.t + HOP.d + 0.06, HOP.t + HOP.d + 0.1, HOP.t + HOP.d + 0.3),
    flinch = beat(u, 1.83, 1.89, 1.93, 2.08),
    wob = sin(u * 8) * w * (1 - tween(u, 1.95, 2.2)),
    tough = tween(u, 2.05, 2.26),
    stoop = beat(u, 0.98, 1.1, 1.2, 1.42),
    shove = beat(u, BUMP - 0.08, BUMP, BUMP + 0.03, BUMP + 0.2);
  P.x = -1.25 * w + 0.3 * shove;
  P.rz = 0.09 * w + 0.07 * wob * (1 - stoop) - 0.1 * shove;
  P.rx = -0.4 * hit + 0.04 * wob - 0.2 * cr + 0.12 * tough - 0.15 * land;
  P.h =
    HIGH -
    0.4 * hit +
    0.05 * wob -
    0.75 * cr -
    0.8 * land -
    0.55 * stoop +
    0.35 * flinch +
    0.4 * tough * (1 - cr) +
    1.1 * hop(j);
  P.L0 = REST - 0.55 * cr - 0.5 * land + 0.4 * tough + 0.4 * hop(j);
  put(P, 0, { x: -0.75 * w, y: 1.5 * hop(j) + 0.3 * sin(PI * clamp01((u - 0.2) / 0.24)), p: 0.35 * sin(TAU * j) });
  P.pad = 0.5 * land;
  P.ry = 0.34 * span(u, 0.5, 1.0, 0.12);
  P.nudge[1] =
    0.17 * beat(u, BUMP - 0.01, BUMP + 0.06, BUMP + 0.08, BUMP + 0.2) + 0.07 * tween(u, BUMP + 0.14, TOP1 + 0.02);
  waveStump(P, u, tough, cr);
  P.ay1 += 0.12 * wob;
  F.mood =
    u < 0.35
      ? 'stun'
      : u < 1.02
        ? 'shock'
        : until(u, 'angry', BUMP, 'shock', 1.95, 'dazed', 2.06, 'rage', HOP.t, 'bellow', 3.34, 'shock');
  F.look = u < 0.4 ? 0 : u < 2.02 ? 0.9 : u > 3.34 && u < 3.86 ? -0.8 : 0;
  F.up = u > 0.4 && u < 1.0 ? -0.2 : u > 3.4 && u < 3.86 ? -1 : 0;
  F.brow = (u > 2.05 && u < 3.3) || (u > 1.02 && u < BUMP) ? -1 : 0.9;
}
// The stump that is left: it swings down before the standing leg, he looks at it; on the way up it gives the leg a push. Oh. Then he shakes it at you.
function waveStump(P, u, tough, crouch) {
  arm(P, 1, 1, 0.24, 0.9, 0.2);
  arm(P, 1, tween(u, 0.45, 0.56), 0.05, 0.62, 0.8);
  arm(P, 1, tween(u, 0.54, 0.68), 0.42, 0.18, 0.9);
  arm(P, 1, tween(u, 0.96, 1.08), -0.05, 0.75, 0.6);
  arm(P, 1, tween(u, BUMP - 0.08, BUMP), 0.33, 0.92, 0.08);
  arm(P, 1, beat(u, BUMP + 0.02, BUMP + 0.08, BUMP + 0.3, BUMP + 0.42), 0.12, 0.92, 0.2);
  arm(P, 1, tween(u, 1.64, 1.8), 0.75, 0.62, 0.1);
  arm(P, 1, tough, 0.3, 0.72 + 0.25 * sin(u * 26) * tough * (u < 2.4 ? 1 : 0), 0.62);
  arm(P, 1, crouch, 0.7, -0.2, -0.5);
  arm(P, 1, tween(u, HOP.t, HOP.t + 0.1), 0.6, 0.85, 0.2);
}
// The second pin. For a moment he hangs there on nothing but good faith.
function onNothing(P, u) {
  const s = u - PIN2,
    dn = clamp01((u - DROP + 0.14) / 0.14) ** 2,
    go = tween(s, 0, 0.13);
  lost(P, 0, s, u - TOP2);
  P.pin[0] = 1;
  P.h = mix(mix(P.h, HIGH + 0.45, go), 1.5, dn) + 0.04 * sin(s * 40);
  P.rx = mix(P.rx, 0.28 * tween(s, 0.05, 0.14) * (1 - tween(s, 0.42, 0.5)), go);
  P.x = mix(-1.25, SEAT, tween(u, DROP - 0.3, DROP));
  P.rz *= 1 - go;
  arm(P, 0, 1, 0.55, 0.72, 0.1);
  arm(P, 0, tween(s, 0.02, 0.14), 0.95, 0.25 + 0.3 * sin(s * 40), 0.2);
  arm(P, 1, tween(s, 0.02, 0.14), 0.95, 0.25 - 0.3 * sin(s * 40), 0.2);
  P.aw0 = go;
}
function onHisBelly(P, u) {
  const { F } = P,
    s = u - DROP,
    r = exp(-s * 6),
    tryA = beat(u, 4.92, 5.03, 5.07, 5.19),
    thud = beat(u, 5.17, 5.21, 5.24, 5.4),
    tryB = beat(u, 5.55, 5.63, 5.66, 5.8),
    slip = beat(u, 5.58, 5.7, 5.88, 6.25),
    press = beat(u, 4.66, 4.8, 4.9, 4.96) + 0.7 * beat(u, 5.38, 5.48, 5.53, 5.58),
    sink = tween(u, 6.0, 6.5);
  P.x = SEAT;
  lost(P, 0, u - PIN2, u - TOP2);
  P.pin[0] = 1;
  P.h = BELLY - 0.03 + 0.7 * abs(sin(s * 11)) * r + 1.15 * tryA + 0.3 * tryB;
  P.rx = 0.12 * sin(s * 11) * r + 0.16 * press - 0.22 * tryA + 0.08 * thud + 0.05 * sink;
  P.rz = 0.09 * sin(s * 9) * r - 0.34 * slip;
  P.x += 0.15 * slip;
  P.pad = 0.6 * beat(s, 0, 0.04, 0.08, 0.3) + 0.35 * press + 0.7 * thud + 0.3 * beat(u, 5.7, 5.76, 5.8, 6.0);
  P.rat = r;
  for (const i of [0, 1]) {
    arm(P, i, 1, 0.95, 0.25 + (i ? -0.3 : 0.3) * sin((DROP - PIN2) * 40), 0.2);
    arm(P, i, ease(s / 0.07), 0.8, 0.75 - 0.9 * (1 - r), 0.35);
    arm(P, i, tween(s, 0.2, 0.5), 0.55, -0.29, 0.8);
    arm(P, i, press, 0.75, 0.55, 0.1);
    arm(P, i, tryA, 0.75, -0.55, 0.3);
  }
  // Once with all he has: up, and down again. The second time one stump slips away under him.
  arm(P, 0, tryB, 0.6, -0.7, 0.2);
  arm(P, 1, tween(u, 5.55, 5.68), 1, -0.12, 0.12);
  arm(P, 0, tween(u, 5.8, 6.1), 0.4, -0.29, 0.85);
  arm(P, 1, tween(u, 6.05, 6.4), 0.4, -0.29, 0.85);
  F.mood =
    s < 0.3
      ? 'stun'
      : u < 4.7
        ? 'shock'
        : u < 5.62
          ? tryA + tryB > 0.2
            ? 'bellow'
            : thud > 0.3
              ? 'stun'
              : 'grit'
          : u < 5.85
            ? 'shock'
            : 'dazed';
  P.sad = u > 5.85 ? 1 : 0;
  F.look = u > 4.3 && u < 4.75 ? -0.9 : 0;
  F.up = sink ? -0.5 : 0;
  F.brow = u > 5.6 ? 1 : 0.2;
}
