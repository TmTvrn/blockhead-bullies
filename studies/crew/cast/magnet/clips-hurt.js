// What is done to him: startled, panic, a blow, dizzy, an arm off.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { HUB, RAD, SHOE, SIT } from './model.js';
import { ring, sides, up } from './numbers.js';
import { put, tell, to } from './pose.js';
import { CUES, OFF, TUG } from './times.js';
const { PI, cos, exp, max, sin } = Math;

// Both poles jump apart, the face is left hanging and bounces after them.
export function gasp(him, u) {
  const { P } = him,
    { F } = P;
  const j = beat(u, 0, 0.12, 0.3, 0.5),
    h = sin(PI * clamp01(u / 0.34));
  P.hy = HUB - 0.5 * j + 0.75 * h;
  P.hx = 0;
  P.rz = 0;
  for (const i of [0, 1])
    to(
      P,
      i,
      1,
      RAD + 0.75 * up(u, 0, 0.2) * (1 - up(u, 0.36, 0.3)),
      0.6 * h,
      -0.5 * j,
      0,
      sides[i] * 0.5 * j,
      sides[i] * -0.35 * h,
    );
  P.sx = 0.32 * j;
  P.bp = -0.4 * j + 0.2 * ring(u - 0.3, 16, 4);
  P.lever = 0.55 - 1.0 * j;
  // Down again, his knees still knock.
  const knock = beat(u, 0.36, 0.42, 0.62, 0.78),
    shake = knock * sin(u * 57);
  P.rz = 0.03 * shake;
  P.sz = 0.07 * knock * sin(u * 57 - 1);
  P.hy -= 0.22 * knock;
  P.r0 += 0.05 * shake;
  P.r1 += 0.05 * shake;
  P.lever += 0.12 * knock * sin(u * 57 - 2);
  F.x = 0.7 * knock * sin(u * 16);
  F.mood = 'shock';
  F.brow = 1;
}
export function panic(him, u, t) {
  const { P } = him,
    { F } = P;
  const stick = up(u, 0.08, 0.16) * (u < OFF ? 1 : 0),
    o = u - OFF,
    fly = up(o, 0, 0.16),
    calm = up(o, 0.3, 0.27);
  let pull = 0,
    rise = 0;
  TUG.forEach(([a, b, k], i) => {
    pull = max(pull, k * up(u, a, 0.2) * (i < 2 ? 1 - up(u, b - 0.02, 0.05) : 1));
    rise = max(rise, beat(u, a, a + 0.05, a + 0.12, a + 0.2));
  });
  if (o > 0) pull = 0;
  const sh = sin(t * 61) * pull,
    w = 2.0;
  P.hx = 0.05 * sh;
  P.rz = 0.05 * sh * stick;
  P.sz = -0.05 * sin(t * 61 - 0.7) * pull - 0.2 * stick; // the face leans out beside the arm, to be seen
  if (o <= 0) {
    P.hy = mix(P.hy, 5.0 - 0.95 * pull + 0.03 * sin(t * 26), stick);
    P.hz = (-0.35 - 0.45 * pull) * stick;
    P.sx = (0.06 + 0.1 * pull) * stick;
    P.bp = (0.16 - 0.34 * pull) * stick;
    P.rx = -0.16 * pull;
    // Each shoe lies on its side; the lower edge stays where it is, the upper edges are pulled a little apart.
    const v = 0.2 * pull + 0.02 * sh,
      a = SHOE[0] + 0.05,
      lift = a * cos(v) + 0.75 * sin(v) - max(SHOE[0] * cos(v), 0.95 * SHOE[0] * cos(v) + 0.55 * sin(v));
    for (const i of [0, 1]) to(P, i, stick, a * sin(v) + 0.03, lift, w, 0, 0, -sides[i] * (PI / 2 + v));
    P.fix = u > 0.28 ? 1 : 0;
  } else {
    // From exactly where they stuck: `off` lets go of that pose while the poles already fly.
    const air = sin(PI * clamp01(o / 0.26)),
      wob = sin(o * 26) * exp(-o * 6),
      off = up(o, 0, 0.13),
      v = 0.2,
      a = SHOE[0] + 0.05,
      lift = a * cos(v) + 0.75 * sin(v) - max(SHOE[0] * cos(v), 0.95 * SHOE[0] * cos(v) + 0.55 * sin(v));
    P.own = o < 0.25 ? 1 : 0;
    P.loosen = 7 * (1 - up(o, 0.02, 0.2));
    P.hy = mix(4.05, HUB - 0.55 * (1 - calm), off) + 0.75 * air;
    P.hz = mix(-0.8, -0.4 * (1 - calm), off);
    P.rz = 0.12 * wob;
    P.sz *= 1 - off;
    P.sz -= 0.2 * (1 - off);
    P.sx = 0.16 * (1 - off) - 0.3 * air + 0.1 * wob;
    P.bp = -0.18 * (1 - off) + 0.4 * wob;
    P.rx = -0.16 * (1 - off) - 0.12 * air;
    for (const i of [0, 1])
      put(
        P,
        i,
        mix(mix(a * sin(v) + 0.03, 3.7, fly), RAD, calm),
        lift * (1 - off) + 0.9 * air,
        mix(w * (1 - fly), 0, calm),
        0,
        sides[i] * 0.35 * fly * (1 - calm),
        sides[i] * (-(PI / 2 + v) * (1 - up(o, 0, 0.26)) + 0.5 * air * fly),
      );
  }
  P.lever = 0.55 - 0.9 * pull + 0.25 * sin(t * 50) * pull;
  P.hum = stick * (0.45 + 0.5 * pull);
  P.buzz = pull;
  F.mood = o > 0.5 ? 'dazed' : rise > 0.5 ? 'grit' : 'shock';
  F.brow = 1;
  F.x = o > 0 ? 0 : 0.35 * sin(t * 9) * (1 - pull);
  F.y = -0.9 * stick;
  tell(P, u, CUES.panic);
}

// The blow swings the block right back through the arch; it returns and pulls him along.
export function ouch(him, u) {
  const { P } = him,
    { F } = P;
  const h = exp(-u * 6);
  P.sx = 0.75 * beat(u, 0, 0.07, 0.1, 0.3) - 0.3 * beat(u, 0.24, 0.34, 0.36, 0.5);
  P.rx = -0.3 * beat(u, 0.02, 0.1, 0.16, 0.45);
  P.hz = -1.0 * beat(u, 0, 0.1, 0.2, 0.5);
  P.sz = 0.16 * ring(u, 21, 5);
  P.rz = 0.09 * ring(u, 18, 6);
  P.bp = -0.45 * beat(u, 0, 0.06, 0.12, 0.35);
  P.hy -= 0.35 * h;
  // One pole has to step back, or he would go over.
  put(
    P,
    1,
    RAD + 0.1,
    0.3 * beat(u, 0, 0.09, 0.14, 0.3),
    -0.95 * beat(u, 0.03, 0.16, 0.3, 0.46),
    -0.3 * beat(u, 0, 0.09, 0.14, 0.3),
  );
  F.mood = 'stun';
}

// The block goes head over heels in its yoke, twice. Then he reels: he tips to one side and a pole steps out to catch him, then to the other.
const STEPS = [
    [0.95, 1.13, 1.42, 1.6],
    [1.68, 1.86, 2.08, 2.26],
  ],
  CATCH = [0.95, 0.85];
export function stun(him, u) {
  const { P } = him,
    { F } = P;
  const n = 2 * (1 - (1 - clamp01(u / 0.95)) ** 1.8),
    w = 1 - up(u, 2.05, 0.3);
  P.bp = -2 * PI * n - 0.75 * ring(u - 0.8, 8.5, 1.7);
  P.rx = 0.1 * sin(u * 4) * w;
  const reel = up(u, 0.7, 0.35) * w,
    tip = sin(u * 4.2);
  P.hx = (0.5 + 0.75 * reel) * tip * w;
  P.hz = 0.3 * cos(u * 4.2) * w - 0.3 * w;
  P.rz = -(0.12 + 0.13 * reel) * tip * w;
  P.hy = HUB - 0.35 * w;
  P.sz = (0.14 + 0.12 * reel) * sin(u * 4.2 - 1) * w;
  P.sx = 0;
  for (const i of [0, 1]) put(P, i, RAD - 0.35 * w + CATCH[i] * beat(u, ...STEPS[i]), 0, 0, 0, -sides[i] * 0.35 * w);
  F.mood = u < 1.1 ? 'stun' : 'dazed';
  F.x = sin(u * 6);
  F.y = cos(u * 6) * 0.6;
  P.dizzy = beat(u, 0.1, 0.3, 1.9, 2.2);
  P.lever = 0.55 + 0.5 * sin(u * 9) * w;
  tell(P, u, CUES.stun);
}
export function disarmed(him, u, t) {
  const { P } = him,
    { F } = P;
  P.pinned = 'none';
  P.pin = { u };
  P.free = { u };
  const wob = exp(-max(0, u - 0.3) * 1.6),
    catchB = up(u, 0.12, 0.35),
    stand = catchB,
    tough = beat(u, 1.75, 1.95, 2.95, 3.2),
    sink = up(u, 4.5, 0.35),
    try1 = beat(u, 3.1, 3.4, 4.3, 4.5),
    lean = max(0.7 * beat(u, 3.34, 3.48, 3.56, 3.68), 1.15 * beat(u, 3.7, 3.86, 4.28, 4.5)),
    jump = sin(PI * clamp01((u - 0.64) / 0.2));
  // He hops, leans the hub over the one pole he has left, and lets the face hang out to the free side as a counterweight: so the arm passes beside it.
  const foot = mix(RAD, 2.35, up(u, 0.15, 0.2)),
    hop1 = 0.5 * sin(PI * clamp01((u - 0.15) / 0.2)),
    fig = (a) => {
      const v = (u - a) / 0.36;
      return v > 0 && v < 1 ? sin(PI * v) : 0;
    },
    j = fig(1.85) + fig(2.3),
    fwd = 0.6 * (up(u, 1.85, 0.36) + up(u, 2.3, 0.36));
  P.hx = mix(0, -0.8, stand) + 0.3 * wob * sin(u * 9) * stand;
  P.rz = (0.13 + 0.14 * wob * sin(u * 9 + 0.6)) * stand;
  P.sz = (0.4 + 0.13 * wob * sin(u * 9 - 0.6)) * stand;
  P.hy = HUB - 0.15 + 0.9 * j;
  P.hz = fwd;
  P.sx = -0.12 * tough + 0.1 * j;
  P.rx = 0.1 * tough;
  P.hy += 0.17 * jump - 0.12 * ring(u - 0.84, 22, 8);
  P.bp -= 0.2 * ring(u - 0.66, 14, 4);
  put(P, 0, foot, max(hop1, j * 0.9, 0.13 * jump), fwd, 0, 0);
  P.l1 = 0;
  // Tough with what is left. Then the pull: hum, twitch... the nut rolls off the other way.
  P.hum = 0.9 * tough * 0.6 + try1 * (0.55 + 0.45 * (sin(t * 37) > -0.2 ? 1 : 0.1));
  P.buzz = try1;
  P.lever = 0.55 + 0.25 * try1;
  P.hy -= 0.55 * try1;
  P.bp += 0.12 * try1;
  P.hz += 0.7 * lean;
  P.hx += 0.2 * lean;
  P.rx += 0.16 * lean;
  P.sx -= 0.34 * lean;
  P.hy -= 0.12 * lean;
  P.loot[4] = { kind: 'snub', u: u - 1.9 };
  P.hy = mix(P.hy, SIT, sink ** 1.6);
  P.rz *= 1 - sink;
  P.sz *= 1 - sink;
  P.rx *= 1 - sink;
  P.hx = mix(P.hx, 0.5, sink);
  to(P, 0, sink, 1.9, 0, fwd + 1.9, 0, -0.2);
  P.bp += 0.3 * ring(u - 4.86, 13, 4);
  P.sx += 0.12 * ring(u - 4.86, 9, 3);
  const arm = up(u, 0.75, 0.2) * (1 - up(u, 1.5, 0.2)),
    sad = up(u, 5.2, 0.4);
  P.sy = 0.55 * arm + 0.5 * sad;
  F.x = arm + 0.9 * sad;
  F.y = -0.6 * max(arm, sad) - 0.6 * try1;
  P.bp += 0.16 * sad;
  // One thought: a deep breath out, and his pole goes a hand's width towards the arm. No. Back.
  const breath = beat(u, 5.35, 5.75, 5.82, 6.0),
    go = beat(u, 5.92, 6.12, 6.3, 6.52);
  P.hy += 0.16 * breath;
  P.sx += 0.05 * breath;
  to(P, 0, 0.75 * go, 0.9, 0, fwd + 1.7, 0, 0.1);
  P.sz += 0.05 * go;
  P.rz -= 0.03 * go;
  if (try1 > 0.3) F.x = 0.2 + 0.5 * up(u, 4.0, 0.3);
  F.mood =
    u < 0.35
      ? 'stun'
      : u < 1.6
        ? 'shock'
        : u < 3.1
          ? j > 0.2
            ? 'bellow'
            : 'rage'
          : u < 3.4
            ? 'grit'
            : u < 3.6
              ? 'manic'
              : u < 3.74
                ? 'grit'
                : u < 4.12
                  ? 'manic'
                  : u < 4.5
                    ? 'shock'
                    : u < 5.35
                      ? 'dazed'
                      : 'blink';
  F.brow = u > 4.4 || u < 1.6 ? 1 : -1;
  F.glow = 0.4 * tough + 0.5 * try1;
  tell(P, u, CUES.disarmed);
}
