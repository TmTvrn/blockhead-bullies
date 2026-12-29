// How Orbiter moves. He is the middle of the world: he looks straight ahead, and everything else goes round.
// `th` is the ring's own angle, `spin` turns HIM inside it. A ball is on its arm or free (`F.free[i]`: a place in his space on the floor).
// The arms hang from the ring; how high they fly is said by l0..l2 (0 hangs, 1.57 level), and no ball ever goes into the floor.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, now } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { WAIST, NECK, PLATE, HIP, ANKLE, ROD, SUN, PIN, PITCH, CLASP, HINGE, ARM, BALL, TURN } from './model.js';
import { stand, soleOf, track, spring, run, hulls, lowest, burst } from './feet.js';
import { weld } from '../../kit/weld.js';
const { exp, floor, round, hypot, atan2 } = Math,
  U = 1 / SCALE,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  FLAT = PI / 2,
  CROWN = WAIST + NECK + 3.2;
export const CARD = {
  name: 'Orbiter',
  line: 'He is quite sure that everything turns round him.',
  weapon: 'Whirls three heavy balls and lets them go: they fly a wide loop and come back, except for one',
  tool: 'Stand outside the loop. Hit the brass buckle of his ring when it stops: the ring drops round his ankles',
  helps: 'Plays catch with the little ones, and is glad every time a ball comes back',
  size: [2.3, 2.6, 13],
};
const DIE = 4; // 1.68 s until he bursts, the rest until the last piece has come to lie
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Everything comes back!': [
    ['notice', 0.7],
    ['wind', 1.8],
    ['strike', 2.3],
    ['recover', 3.2],
  ],
  'World tour': [
    ['notice', 0.5],
    ['wind', 1.2, { mode: 'tour' }],
    ['strike', 2.3, { mode: 'tour' }],
    ['recover', 1.9, { mode: 'tour' }],
  ],
  Walk: [['idle', 2.6, { move: 1 }]],
  Fidget: [['idle', 9, { calm: true }]],
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.75]],
  Panic: [['panic', 1.6]],
  Fume: [['fume', 0.95]],
  Punched: [['ouch', 0.5, { hit: 1 }]],
  Dizzy: [['stun', 1.9, { hit: 1 }]],
  Disarmed: [...act('disarmed', 5), ...act('surrender', 4)],
  Surrender: act('surrender', 4),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  'Knocked out': [['die', DIE]],
};
const CYCLE = 0.8,
  STANDS = 0.56,
  WALK = 1.2 * U,
  BURST = 0.7,
  SLOW = DIE / 2.4,
  REST = 0.1;
const SOLE = soleOf(1),
  HULL = [-1.42, 1.42]
    .flatMap((x) => [0.3, 2.42].flatMap((y) => [-1.1, 1.2].map((z) => V(x, y, z))))
    .concat([V(0, 3.2, 0), V(0.36, 3.06, 0), V(-0.36, 3.06, 0)]),
  POT = Array.from({ length: 12 }, (_, i) => V(0.95 * cos((i * PI) / 6), -0.98, 0.95 * sin((i * PI) / 6))).concat(
    [-1, 1].flatMap((s) =>
      [0, 1, 2, 3, 4, 5].map((k) => V(s * HIP[0] + 0.37 * cos((k * PI) / 3), -0.9, 0.37 * sin((k * PI) / 3))),
    ),
  );
// Where the big attack lets each ball go and has it back, as angles of the ring. They leave on his right, straight ahead, and come home on his left.
const TURNS = 4.6 * TAU,
  LET = TURN.map((a) => {
    let q = (-FLAT - a) % TAU;
    while (q < 1) q += TAU;
    return q;
  }),
  HOME = LET.map((q) => q + PI + TAU * 2),
  HIGH = 1.36,
  LAST = 2; // LAST: the one that does not come back

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 });
  me.tip = J.ball2;
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    spin: 0,
    fx: null,
    fz: null,
    hx: 0,
    hy: 0,
    hz: 0,
    hop: 0,
    th: 0,
    l0: REST,
    l1: REST,
    l2: REST,
    drop: 0,
    lift: 0,
    sway: 0,
    tx: 0,
    tz: 0,
    open: 0,
    key: 0,
    shake: 0,
    guest: 0,
    gy: 0,
    boom: -1,
    plate: 0,
    crack: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    p0: 0,
    w0: 0.16,
    h0: 0,
    x1: 0,
    y1: 0,
    z1: 0,
    p1: 0,
    w1: 0.16,
    h1: 0,
  });
  let P = fresh(),
    F = { free: [] },
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    winks = 0,
    last = { k: '', p: 0 },
    wound = 0;
  const G = {
    rx: spring(12, 0.18, 0.3, 0.3),
    rz: spring(12, 0.18, 0.3, 0.3),
    y: spring(19, 0.25, 0.25, 0.25),
    hx: spring(14, 0.17, 0.35, 0.35),
    hz: spring(14, 0.17, 0.35, 0.35),
    key: spring(40, 0.16, 0.8, 0.8),
    plate: spring(70, 0.1, 0, 0.06),
    l0: spring(8.5, 0.12, 0.12, 0.6),
    l1: spring(7.8, 0.12, 0.12, 0.6),
    l2: spring(6.9, 0.12, 0.12, 0.6),
  };
  const go = (p, list) => track(P, p, list),
    put = (i, o) => {
      for (const n in o) P[n + i] = o[n];
    },
    both = (o) => (put(0, o), put(1, o)),
    arms = (l, k = 1) => {
      for (const i of [0, 1, 2]) P['l' + i] = mix(P['l' + i], l, k);
    };
  function steps(way, k = 1, a = 0.55) {
    for (let i = 0; i < 2; i++) {
      const u = (((way / ((2 * a) / STANDS) + i / 2) % 1) + 1) % 1;
      if (u < STANDS) {
        P['z' + i] = k * a * (1 - (2 * u) / STANDS);
        P['y' + i] = P['p' + i] = 0;
      } else {
        const s = (u - STANDS) / (1 - STANDS);
        P['z' + i] = -k * a * cos(PI * s);
        P['y' + i] = 0.34 * k * sin(PI * s);
        P['p' + i] = 0.4 * k * sin(TAU * s);
      }
    }
  }
  // Where a ball sits when the ring stands at `th`, he upright on his place.
  const seat = (i, th, l, o = V()) => {
    const f = th + TURN[i],
      r = HINGE + sin(l) * (ARM + BALL[i]);
    return o.set(sin(f) * r, WAIST - cos(l) * (ARM + BALL[i]), cos(f) * r);
  };

  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      k = min(1, m * 1.4),
      a = min(0.85, (v * CYCLE * STANDS) / 2),
      u = (((t / CYCLE) % 1) + 1) % 1;
    for (let i = 0; i < 2; i++) {
      const w = (u + i / 2) % 1;
      if (w < STANDS) put(i, { z: a * (1 - (2 * w) / STANDS) * k });
      else {
        const s = (w - STANDS) / (1 - STANDS);
        put(i, { z: -a * cos(PI * s) * k, y: 0.36 * k * sin(PI * s), p: 0.42 * k * sin(TAU * s) });
      }
    }
    // The heavy ring wants to stay where it is: hips one way, ring the other, balls after both.
    const q = (u - STANDS / 2) * TAU;
    P.x = -0.17 * k * cos(q);
    P.rz = 0.11 * k * cos(q - 0.3);
    P.ry = 0.16 * k * sin(q);
    P.y = 0.09 * k * abs(cos(q));
    P.rx = 0.05 * k;
    P.hy = -P.ry * 0.9;
    P.hz = -0.1 * k * cos(q - 0.9);
    P.th = -0.38 * k * sin(q - 0.5);
    for (const i of [0, 1, 2]) P['l' + i] = REST + k * (0.2 + 0.2 * sin(2 * q + i * 2));
  }

  function aim({
    time: t = 0,
    phase: k = 'idle',
    p = 0,
    move: m = 0,
    flash = 0,
    mode = '',
    yaw = 0,
    reduce = false,
    extra,
  }) {
    P = fresh();
    extra = extra ?? {};
    const calm = reduce ? 0.35 : 1;
    F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0, flinch: 0, k: 1, free: [] };
    P.t = t;
    P.calm = calm;
    P.dizzy = 0;
    // At rest: chin up, and the ring swings slowly as if somebody had just left the room.
    P.y = 0.03 * sin(t * 4) * calm;
    P.hx = -0.1;
    P.hz = 0.03 * sin(t * 1.3) * calm;
    P.th = 0.3 * sin(t * 1.1) * calm;
    if (k === 'idle' || k === 'notice' || k === 'laugh') P.tz = 0.17; // the belt sits askew, his left side high: a vain man's sash
    if (k === 'idle') walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 11);
    if (f.mood && !['held', 'thrown'].includes(k)) emote(t, k, p, f, calm);
    const tour = mode === 'tour';
    if (k === 'wind') (tour ? tilt : whirl)(t, p, calm);
    else if (k === 'strike') (tour ? pound : loose)(t, p, calm);
    else if (k === 'recover') (tour ? home : wait)(t, p, calm);
    else if (k === 'stun') dizzy(t, p, calm);
    else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? nod)(t, p, calm);
    else if (k === 'die') unscrew(t, p, calm);
    else if (k === 'sleep') {
      const b = 0.5 + 0.5 * sin(t * 1.7);
      P.y = -0.7 - 0.05 * b;
      P.hx = 0.25 + 0.06 * b;
      P.hz = 0.12;
      F.mood = 'sleepy';
    } else if (k === 'held') {
      P.y = 1.1;
      P.rz = 0.2 * sin(t * 5);
      P.rx = 0.12 * sin(t * 6);
      both({ h: 1 });
      for (const i of [0, 1]) P['p' + i] = 0.8 * sin(t * 15 + i * PI);
      P.th = 1.5 * sin(t * 3);
      arms(0.7);
      F.mood = f.mood;
    } else if (k === 'thrown') {
      P.y = 1.2;
      P.rx = t * 7;
      both({ h: 1 });
      P.th = t * 6;
      arms(1.3);
      F.mood = 'shock';
    } else if (k === 'idle' && extra.calm) fidget(t, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle') P.rx -= 0.18 * clamp01(flash);
  }

  // ---- everything comes back. He swings the ring back, gives it a hip, and stands in the middle of it as calm as a king.
  const lean = (th, k) => {
    P.x += -0.16 * k * sin(th + TURN[2]);
    P.z += -0.16 * k * cos(th + TURN[2]);
    P.rz += 0.08 * k * sin(th + TURN[2]);
    P.rx += -0.08 * k * cos(th + TURN[2]);
  }; // he leans against the big one
  const brace = (k = 1) => {
    put(0, { x: 0.3 * k, z: -0.15 * k, w: 0.4 * k + 0.16 * (1 - k) });
    put(1, { x: 0.3 * k, z: 0.15 * k, w: 0.4 * k + 0.16 * (1 - k) });
  };
  function whirl(t, p, calm) {
    const back = ease(p / 0.2),
      u = clamp01((p - 0.22) / 0.78),
      on = ease(u / 0.8);
    P.fx = P.fz = 0;
    brace(clamp01(p / 0.08));
    if (p < 0.08) both({ y: 0.25 * sin((PI * p) / 0.08) });
    P.th = -0.9 * back + (0.9 + 2 * TAU) * u * u;
    arms(REST - 0.05 * back);
    arms(HIGH, ease(u / 0.5));
    arms(HIGH + 0.55, beat(u, 0.3, 0.62, 0.8, 0.98));
    go(p, [
      [0.2, { y: -0.34, ry: -0.35, rx: 0.1 }],
      [0.3, { y: 0.05, ry: 0.3, rx: -0.05 }],
      [0.45, { ry: 0, rx: 0, y: 0.14 }],
      [0.86, { y: 0.32 }],
      [1, { y: -0.12 }],
    ]);
    P.hy = -P.ry;
    lean(P.th, on);
    P.hx = -0.05 - 0.14 * on;
    P.hz = -P.rz * 0.8;
    P.shake = 0.3 * on * u;
    P.key = -5 * u;
    F.mood = p < 0.22 ? 'grit' : p < 0.5 ? 'smug' : p < 0.8 ? 'wink' : 'manic';
    F.glow = 0.5 * u;
    F.brow = -0.5 * u;
    F.up = 0.1;
  }
  // One ball on its loop. u 0..1 from hand to hand.
  const A = V(),
    B = V(),
    C = V(),
    D = V();
  function loop(i, u, o) {
    const f0 = LET[i] + TURN[i],
      f1 = HOME[i] + TURN[i],
      K = 7.4;
    seat(i, LET[i], HIGH, A);
    seat(i, HOME[i], HIGH, D);
    B.set(A.x + K * cos(f0), A.y + 0.2, A.z - K * sin(f0));
    C.set(D.x - K * cos(f1), D.y - 0.2, D.z + K * sin(f1));
    const w = 1 - u;
    return o
      .set(0, 0, 0)
      .addScaledVector(A, w * w * w)
      .addScaledVector(B, 3 * w * w * u)
      .addScaledVector(C, 3 * w * u * u)
      .addScaledVector(D, u * u * u);
  }
  const LOB = V(-3.2, 12, 3.5);
  function loose(t, p, calm) {
    const th = TURNS * p;
    P.th = th;
    P.fx = P.fz = 0;
    brace();
    arms(HIGH);
    P.y = -0.12 + 0.12 * ease(p / 0.1);
    P.hx = -0.19 + 0.05 * sin(t * 9);
    lean(th, 1 - 0.75 * clamp01((th - LET[2]) / 2));
    P.hz = -P.rz * 0.8;
    P.shake = 0.3;
    P.key = -5 - 6 * p;
    for (const i of [0, 1, 2]) {
      if (th < LET[i]) continue;
      const kick = beat(th, LET[i], LET[i] + 0.8, LET[i] + 1.2, LET[i] + 4);
      P.rx += 0.1 * kick;
      P.y -= 0.1 * kick;
      if (i === LAST) {
        const u = clamp01((th - LET[i]) / 14),
          a = seat(i, LET[i], HIGH, V());
        F.free[i] = {
          at: V(mix(a.x, LOB.x, u), a.y + 12 * (1 - (1 - u) ** 2) + 5 * u * u, mix(a.z, LOB.z, ease(u))),
          roll: 9 * u,
          u: min(u, 0.5),
        };
      } else if (th < HOME[i]) {
        const u = (th - LET[i]) / (HOME[i] - LET[i]);
        F.free[i] = { at: loop(i, u, V()), roll: 16 * u, u };
      }
      const got = beat(th, HOME[i], HOME[i] + 0.5, HOME[i] + 0.9, HOME[i] + 3);
      if (i !== LAST) {
        P.rz -= 0.14 * got;
        P.x += 0.15 * got;
      }
    }
    F.mood = th < LET[2] + 1 ? 'bellow' : th < HOME[1] ? 'manic' : 'haha';
    F.glow = 0.8 * (1 - p);
    F.brow = -0.5;
  }
  // One, two, ... He looks right, he looks left, he shows the empty cup. He looks up.
  function wait(t, p, calm) {
    const s = clamp01(p / 0.4),
      hit = 0.6,
      fall = clamp01((p - hit) / 0.1);
    P.fx = P.fz = 0;
    brace(1 - ease((p - 0.8) / 0.06));
    if (p > 0.8 && p < 0.86) both({ y: 0.25 * sin((PI * (p - 0.8)) / 0.06) });
    const end = 6 * TAU;
    P.th = TURNS + (end - TURNS) * (1 - (1 - s) ** 2);
    if (p > 0.4) P.th = end;
    const slow = ease(p / 0.36);
    arms(HIGH);
    arms(REST, slow);
    lean(P.th, 0.25 * (1 - slow));
    const search = beat(p, 0.24, 0.28, 0.5, 0.56);
    go(p, [
      [0.24, { hy: 0, hx: -0.12 }],
      [0.29, { hy: -1.15, hx: 0.2 }],
      [0.36, { hy: -1.15 }],
      [0.41, { hy: 1.0, hx: 0.1 }],
      [0.47, { hy: 1.0, hx: 0.1 }],
      [0.52, { hy: 0, hx: -0.5 }],
      [hit, { hx: -0.52 }],
      [hit + 0.02, { hx: 0.3 }, 'out'],
      [0.7, { hx: 0.1 }],
      [0.95, { hx: -0.05 }],
    ]);
    P.l2 += 0.9 * beat(p, 0.27, 0.31, 0.48, 0.55) + 0.25 * search * sin(p * 90);
    const squash = beat(p, hit, hit + 0.015, hit + 0.03, hit + 0.12);
    P.y = -0.95 * squash - 0.1 * search;
    P.shake = squash;
    P.hz = 0.1 * sin(p * 70) * beat(p, hit, hit + 0.03, hit + 0.05, 0.85);
    if (p < hit) {
      const u = clamp01((p - 0.38) / (hit - 0.38));
      F.free[2] = {
        at: V(mix(LOB.x, 0, u), u > 0 ? mix(18, CROWN - 0.12 + BALL[2], u * u) : 30, mix(LOB.z, 0.1, u)),
        roll: 9 + 5 * u,
        u: 0.5,
        gone: u <= 0,
      };
    } else if (fall < 1) {
      const a = seat(2, end, REST),
        b = V(0, CROWN - 0.12 - 0.95 * squash + BALL[2], 0.1);
      F.free[2] = {
        at: V(mix(b.x, a.x, fall), mix(b.y, a.y, fall * fall) + 2.4 * fall * (1 - fall), mix(b.z, a.z, fall)),
        roll: 14 + 4 * fall,
        u: 0.5 + 0.5 * fall,
      };
    }
    P.rz += 0.16 * beat(p, hit + 0.1, hit + 0.12, hit + 0.14, hit + 0.24);
    P.dizzy = beat(p, hit + 0.02, hit + 0.04, 0.78, 0.84);
    F.mood =
      p < 0.22
        ? 'haha'
        : p < 0.28
          ? 'smug'
          : p < 0.5
            ? 'shock'
            : p < hit
              ? 'shock'
              : p < 0.68
                ? 'stun'
                : p < 0.84
                  ? 'dazed'
                  : 'smug';
    F.k = p > 0.28 && p < 0.48 ? 0.6 : 1;
    F.up = p > 0.48 && p < hit ? 1 : 0;
    F.brow = p > 0.28 && p < hit ? 1 : 0;
    F.look = clamp01((p - 0.26) * 20) * (p < 0.38 ? -0.6 : p < 0.48 ? 0.6 : 0);
  }

  // ---- the world tour: he tips the whole system over and lets the balls beat the floor before him. Then the big one digs in, the ring stops, and HE goes round.
  const TOUR = 3.55 * TAU; // the big ball is in front when the ring has turned this far (less its own place)
  const STOP = TAU * 4 - TURN[2];
  function tilt(t, p, calm) {
    const u = clamp01((p - 0.15) / 0.85);
    P.fx = P.fz = 0;
    P.th = -0.5 * ease(p / 0.15) + (0.5 + TAU) * u * u;
    arms(1.15, ease(u));
    go(p, [
      [0.15, { y: -0.3, rx: -0.16 }],
      [0.6, { y: 0.12, rx: -0.14 }],
      [1, { y: -0.3, rx: 0.3 }],
    ]);
    P.hx = -P.rx * 0.9 - 0.05;
    lean(P.th, 0.6 * u * (1 - ease((p - 0.6) / 0.4)));
    brace(clamp01(p / 0.12));
    if (p < 0.12) both({ y: 0.22 * sin((PI * p) / 0.12) });
    P.shake = 0.3 * u;
    F.mood = p < 0.4 ? 'grit' : p < 0.8 ? 'angry' : 'rage';
    F.glow = 0.5 * u;
    F.brow = -0.5;
  }
  function pound(t, p, calm) {
    const dig = 0.62,
      u = min(1, p / dig),
      z = 1.7 * ease(p / dig);
    P.th = STOP * u;
    P.z = z;
    P.y = -0.3;
    P.rx = 0.3;
    arms(1.15);
    const m = beat(p, 0, 0.05, dig - 0.06, dig);
    brace(1 - ease(p / 0.05));
    if (p < dig) steps(z, m, 0.45);
    const w = P.th * 3 + TURN[0] * 3;
    P.y += 0.13 * max(0, sin(w * 1 + 0.6)) * m;
    P.hx = -0.32;
    P.shake = 0.3;
    F.mood = p < dig ? 'bellow' : p < 0.7 ? 'shock' : 'stun';
    F.glow = 0.7 * (1 - u);
    F.brow = p < dig ? -0.6 : 0;
    if (p >= dig) {
      const q = clamp01((p - dig) / 0.36),
        a = 1 - (1 - q) ** 1.7;
      P.spin = a * 2 * TAU;
      const up = beat(p, dig, dig + 0.05, 0.86, 0.985);
      P.y = mix(-0.3, 0.5, up);
      P.rx = 0.3 * (1 - ease(q));
      P.hx = -0.32 * (1 - q);
      P.hz = 0.25 * up;
      P.rz = 0.1 * up * sin(q * 20);
      both({ h: up });
      for (const i of [0, 1]) P['p' + i] = -0.9 * up + 0.3 * sin(t * 22 + i * 2) * up;
      P.key = 6 * q;
      arms(REST + 0.5, 1 - up);
      P.shake = 0;
      F.look = 0.7 * sin(q * 30);
    }
  }
  function home(t, p, calm) {
    const back = clamp01((p - 0.42) / 0.5),
      z = 1.7 * (1 - back);
    P.z = z;
    P.fx = 0;
    P.th = STOP + (4 * TAU + 0 - STOP) * ease((p - 0.3) / 0.5);
    P.spin = 0;
    if (p > 0.4) steps(z, beat(p, 0.4, 0.44, 0.9, 0.96), 0.45);
    const d = 1 - ease((p - 0.32) / 0.1);
    P.dizzy = d;
    P.hz = 0.3 * sin(t * 6) * d;
    P.hx = 0.12 * cos(t * 6) * d;
    P.rz = 0.1 * sin(t * 6 - 0.8) * d;
    P.x = 0.1 * sin(t * 6 - 0.8) * d;
    P.y = -0.2 * d;
    arms(REST + 0.35 * d);
    F.mood = p < 0.35 ? 'dazed' : p < 0.55 ? 'shock' : p < 0.8 ? 'angry' : 'smug';
    F.look = sin(t * 6) * d;
    if (p > 0.4 && p < 0.6) {
      P.hy = 0.5 * sin((p - 0.4) * 5 * TAU);
      F.k = 0.6;
    }
  }

  function emote(t, k, p, f, calm) {
    F.mood = f.mood;
    P.rx += f.lean * 0.6;
    P.rz += f.roll;
    P.hy += f.look;
    F.look = f.look;
    if (k === 'laugh') {
      // All three balls clap up and down round him; everybody has to laugh with him.
      const s = abs(sin(t * 11));
      arms(0.25 + 0.95 * s);
      P.l1 = 0.25 + 0.95 * abs(sin(t * 11 - 0.5));
      P.l2 = 0.25 + 0.95 * abs(sin(t * 11 - 1));
      P.y = -0.12 + 0.16 * s;
      P.hx = -0.3 * f.back + 0.08;
      P.hop = 0.14 * s;
      P.th += 0.5 * sin(t * 3.7);
      F.up = 0.4 * f.back;
    } else if (k === 'notice') {
      // Somebody who does not turn round him! He turns his head after you, once all the way, and it is not enough.
      go(p, [
        [0.12, { hop: 0.3, hx: -0.15 }, 'out'],
        [0.24, { hop: 0 }],
        [0.3, { hy: 0.35 }],
        [0.55, { hy: -0.35, hz: -0.14 }],
        [0.8, { hy: 0, hz: 0, hx: -0.12 }],
      ]);
      arms(REST + 0.5 * beat(p, 0, 0.1, 0.14, 0.4));
      F.mood = p < 0.28 ? 'shock' : p < 0.8 ? 'angry' : 'smug';
      F.brow = -0.4;
    } else if (k === 'gasp') {
      const up = beat(p, 0.02, 0.14, 0.5, 0.95);
      arms(1.95 * up + REST);
      P.hop = 0.6 * up;
      P.y = 0.3 * up;
      both({ y: 0.25 * up });
      P.hx = -0.1 * up;
      F.up = 0.3 * up;
      P.th = 0;
      P.rx = 0;
    } else if (k === 'panic') {
      // His feet run one way, the ring another, and his head has not decided.
      const on = beat(p, 0.02, 0.1, 0.86, 0.98);
      P.ry = 0;
      P.spin = 0;
      P.th = TAU * 2 * ease((p - 0.05) / 0.85);
      arms(0.9 * on + REST);
      P.hy = 1.1 * sin(p * TAU * 2.5) * on;
      P.y = 0.12 * on;
      P.rx = 0.14 * on;
      for (const i of [0, 1]) {
        const s = t * 27 + i * PI;
        put(i, { z: 0.55 * cos(s) * on, y: (0.12 + 0.4 * max(0, -sin(s))) * on, p: 0.5 * sin(s) * on });
      }
      P.rz = 0.07 * sin(t * 27) * on;
      F.mood = (p * 5) % 1 < 0.7 ? 'shock' : 'stun';
      F.look = sin(p * TAU * 2.5);
    } else if (k === 'fume') {
      const up = f.hop * 4;
      P.y = up * 0.45 - 1.4 * max(0, f.squash);
      both({ y: up * 0.45, p: 0.15 * up });
      P.th = TAU * ease(p);
      arms(REST + 0.8 * up + 0.4 * beat(p, 0.1, 0.3, 0.7, 1));
      P.hx = 0.12;
      F.glow = 0.3;
      F.brow = -0.8;
    } else if (k === 'ouch') {
      // His head goes once round on its axle.
      const hit = beat(p, -0.02, 0.08, 0.2, 1);
      P.hy = TAU * ease(p / 0.8);
      P.hop = 0.2 * hit;
      P.z += 0.35 * f.lean;
      P.fx = P.fz = 0;
      P.th = 0.5 * hit;
      arms(REST + 0.5 * hit);
      F.flinch = -hit;
    }
  }
  function dizzy(t, p, calm) {
    // He has stopped. The world has not.
    const on = ease(p / 0.1) * (1 - ease((p - 0.86) / 0.12)),
      a = t * 5;
    P.th = TAU * (2 * ease(p)) * 1;
    arms(REST + 0.55 * on);
    P.x = 0.2 * sin(a) * on * calm;
    P.fx = P.fz = 0;
    P.rz = -0.1 * sin(a) * on;
    P.rx = 0.1 * cos(a) * on;
    P.hz = 0.28 * sin(a - 0.7) * on;
    P.hx = 0.2 * cos(a - 0.7) * on;
    P.y = -0.35 * on;
    put(0, { x: 0.25 * on, w: 0.16 - 0.35 * on });
    put(1, { x: 0.25 * on, w: 0.16 - 0.35 * on });
    P.dizzy = on;
    F.mood = p < 0.2 ? 'stun' : 'dazed';
    F.look = sin(a) * on;
    F.up = cos(a) * on;
  }
  function nod(t, p) {
    P.hx = 0.2 * abs(sin(p * PI * 4));
    F.mood = 'smug';
  }

  // Idle: he watches one of his balls go by, and round, and further round than a neck goes. Later he shows what hips are for.
  function fidget(t, calm) {
    const watch = now(t, 9, 3.4, 0.6),
      hula = now(t, 9, 3.5, 4.8);
    if (watch >= 0) {
      const u = ease((watch - 0.08) / 0.8),
        a = TAU * u,
        on = beat(watch, 0, 0.1, 0.9, 1);
      P.th = P.th * (1 - on) + a;
      arms(REST + 0.35 * sin(PI * u));
      const f = TURN[0] + a; // the small ball: from his front left, behind him, home
      const far = clamp01((watch - 0.1) / 0.42),
        snap = ease((watch - 0.56) / 0.05);
      P.hy = on * mix(min(2.7, f * 0.98), (f - TAU) * (f > PI ? 1 : 0), snap);
      if (watch > 0.6) P.hy = on * min(0, max(-2.4, f - TAU)) * 1;
      P.hx = 0.18 * on * (1 - ease((watch - 0.86) / 0.06));
      P.hz = -0.12 * sin(PI * far) * on;
      P.ry = 0.25 * clamp01(far) * (1 - snap) * on - 0.2 * snap * (1 - ease((watch - 0.75) / 0.15));
      F.mood = watch < 0.5 ? 'smug' : watch < 0.62 ? 'shock' : watch < 0.9 ? 'idle' : 'smug';
      F.up = -0.4 * on;
      P.hop = 0.16 * beat(watch, 0.53, 0.57, 0.58, 0.64);
    } else if (hula >= 0) {
      const on = beat(hula, 0.02, 0.14, 0.78, 0.84),
        a = hula * 3.5 * TAU * 1.15;
      P.x = 0.28 * sin(a) * on;
      P.z = 0.22 * cos(a) * on;
      P.fx = P.fz = 0;
      P.rz = 0.12 * sin(a) * on;
      P.rx = -0.12 * cos(a) * on;
      P.hz = -0.16 * sin(a) * on;
      P.hx = 0.14 * cos(a) * on - 0.1 * on;
      P.th += TAU * 3 * ease(hula / 0.95);
      arms(REST + 0.85 * on);
      P.tz = 0.1 * sin(a + 0.8) * on;
      P.tx = -0.1 * cos(a + 0.8) * on;
      P.y = -0.15 * on;
      brace(ease(hula / 0.05) * (1 - ease((hula - 0.92) / 0.06)));
      if (hula < 0.05) both({ y: 0.2 * sin((PI * hula) / 0.05) });
      if (hula > 0.92 && hula < 0.98) both({ y: 0.2 * sin((PI * (hula - 0.92)) / 0.06) });
      F.mood = hula < 0.15 ? 'smug' : hula < 0.8 ? 'haha' : 'smug';
      P.hx -= 0.14 * beat(hula, 0.82, 0.88, 0.94, 1);
    }
  }

  // ---- the buckle is off. The ring hangs askew; he pretends that it is meant to. Then it goes down like a pair of trousers.
  function disarmed(t, p, calm) {
    const hang = beat(p, 0.02, 0.05, 0.42, 0.44),
      tough = beat(p, 0.14, 0.18, 0.36, 0.4),
      slip = clamp01((p - 0.43) / 0.05),
      roll = clamp01((p - 0.47) / 0.2),
      tries = beat(p, 0.74, 0.77, 0.9, 0.93);
    P.open = 1;
    P.th =
      1.0 * ease(p / 0.05) +
      TAU * 1.5 * ease((p - 0.16) / 0.24) +
      1.2 * ease((p - 0.45) / 0.25) -
      (1.0 + 1.2 - PI) * ease(p / 0.7);
    P.tx = 0.2 * hang + 0.05 * tough * sin(t * 13);
    P.tz = 0.14 * hang + 0.06 * tough * cos(t * 13);
    arms(REST + 0.75 * tough);
    P.drop = slip * slip;
    P.boughs = 0;
    // Like a coin on a table: lower and lower, faster and faster.
    const w = (1 - roll) ** 1.3 * (slip > 0.9 ? 1 : 0),
      a = 7 / max(0.12, 1.05 - roll);
    P.tx += 0.17 * w * cos(a);
    P.tz += 0.17 * w * sin(a);
    go(p, [
      [0.03, { rx: -0.16, hx: -0.2 }, 'out'],
      [0.08, { rx: 0, hx: 0.42 }],
      [0.13, { hx: 0.42 }],
      [0.18, { hx: -0.16, y: 0.08 }],
      [0.4, { hx: -0.16 }],
      [0.46, { hx: -0.05, y: -0.1 }],
      [0.58, { hx: 0.0 }],
      [0.63, { hx: 0.48 }],
      [0.72, { hx: 0.48 }],
      [0.77, { hx: 0.3 }],
      [0.92, { hx: 0.3 }],
      [0.97, { hx: 0 }],
    ]);
    P.fx = P.fz = 0; // He wants to step out. Two little hops with the ring caught on his shins, then a big one: up it goes, and back it comes, on his toes.
    P.y -= 0.35 * tries;
    for (const [a, h, side] of [
      [0.765, 0.22, 1],
      [0.81, 0.3, -1],
      [0.862, 0.85, 1],
    ]) {
      const w = (p - a) * 5,
        up = w > 0.05 && w < 0.27 ? sin((PI * (w - 0.05)) / 0.22) : 0,
        down = w > 0.27 ? exp(-9 * (w - 0.27)) * sin(30 * (w - 0.27)) : 0;
      P.y += h * up - 0.35 * h * beat(w, -0.06, 0.02, 0.03, 0.08) - 0.5 * h * down;
      both({ y: 0.9 * h * up });
      P.tx += side * 0.34 * h * (up - 0.5 * abs(down));
      P.tz += 0.3 * h * up;
      P.rz += 0.1 * side * up;
      P.hx += 0.25 * h * up;
      P.hz -= 0.1 * side * up;
    }
    {
      const w = p * 5 - 3.35,
        k = beat(w, 0, 0.1, 0.12, 0.3);
      P.hz += 0.22 * k;
      P.hy += 0.3 * k;
    } // is that really my ring?
    P.y -= 0.25 * beat(p, 0.47, 0.485, 0.49, 0.54);
    P.shake = 0.5 * beat(p, 0.47, 0.48, 0.5, 0.56);
    F.mood =
      p < 0.05
        ? 'stun'
        : p < 0.15
          ? 'shock'
          : p < 0.4
            ? 'grit'
            : p < 0.6
              ? 'shock'
              : p < 0.74
                ? 'blink'
                : p < 0.92
                  ? 'grit'
                  : 'shock';
    if (p > 0.15 && p < 0.42) F.mood = p < 0.3 ? 'manic' : 'smug';
    F.up = -0.5 * beat(p, 0.6, 0.64, 0.9, 0.95);
    F.brow = p > 0.42 ? 1 : p > 0.15 ? -0.5 : 0;
    F.k = p > 0.92 ? 0.8 : 1;
    if (p > 0.6 && p < 0.74) F.mood = (p * 40) % 1 < 0.3 ? 'blink' : 'shock';
  }
  // The world is not to see him now: he turns his face away and makes himself small in the middle of his ring. He looks back round his own shoulder.
  function surrender(t, p, calm) {
    // He has no hands to hide behind. But he has hips: he whirls the ring up from his ankles until it hides his eyes, and has to keep on whirling to keep it there.
    const up = ease((p - 0.03) / 0.13),
      peek = beat(p, 0.44, 0.49, 0.555, 0.575),
      tired = ease((p - 0.6) / 0.12),
      fall = clamp01((p - 0.72) / 0.055),
      bounce = p > 0.775 ? abs(sin((p - 0.775) * 34)) * 0.07 * max(0, 1 - (p - 0.775) / 0.12) : 0,
      hoop = up * (1 - clamp01((p - 0.72) / 0.03)),
      low = ease((p - 0.84) / 0.12),
      w = p < 0.72 ? p : 0.72;
    P.open = 1;
    P.drop = 1;
    P.lift =
      p < 0.72
        ? up * (1 - 0.36 * peek - 0.12 * tired * (0.5 + 0.5 * sin(p * 130)))
        : (1 - 0.12 * (0.5 + 0.5 * sin(0.72 * 130))) * (1 - fall * fall) + bounce;
    P.th = PI + TAU * 8 * (max(0, w) / 0.72) ** 1.15;
    if (p >= 0.72) P.th = PI + TAU * 8;
    const q = P.th;
    P.sway = hoop;
    P.fx = P.fz = 0;
    P.x = -0.16 * hoop * sin(q);
    P.z = -0.12 * hoop * cos(q);
    P.rz = 0.07 * hoop * sin(q);
    P.rx = -0.05 * hoop * cos(q);
    P.hz = -P.rz;
    P.hx = -P.rx + 0.1 * hoop * (1 - peek) + 0.22 * low;
    arms(0.25 + 0.95 * hoop);
    if (P.lift <= 0.15) arms(REST);
    P.y =
      -0.5 * beat(p, 0, 0.03, 0.05, 0.12) - 0.3 * hoop + 0.12 * peek - 0.35 * tired * hoop - 0.45 * fall - 0.1 * low;
    P.hop = -0.1 * hoop * (1 - peek);
    P.shake = 0.45 * hoop * (1 - peek) + 0.6 * beat(p, 0.57, 0.585, 0.6, 0.66);
    put(0, { w: 0.3 });
    put(1, { w: 0.3 });
    const k = beat(p, 0.8, 0.88, 1.2, 1.3);
    F.mood = p < 0.44 ? 'stun' : p < 0.575 ? 'shock' : p < 0.72 ? 'grit' : p < 0.8 ? 'stun' : 'shock';
    F.k = 0.9 - 0.1 * low;
    F.brow = 1;
    F.up = -0.2 * peek + 0.4 * k * (1 - low);
    F.look =
      0.7 * beat(p, 0.48, 0.5, 0.515, 0.53) -
      0.7 * beat(p, 0.525, 0.54, 0.555, 0.57) +
      0.3 * k * (1 - low) * sin(p * 50);
  }
  // Later: to and fro. It comes back every time, and he could laugh about it every time.
  const YOU = V(1.7, 0, 5.9);
  function helps(t, p, calm) {
    // He swings back with his hips, throws them forward, and the ring lets the ball go. When it comes home it knocks the ring round, and him with it.
    const swing = -0.42 * beat(p, -0.02, 0.035, 0.045, 0.075) + 0.6 * beat(p, 0.045, 0.085, 0.1, 0.26),
      caught = p > 0.9 ? exp(-9 * (p - 0.9) * 4) * sin(16 * (p - 0.9) * 4) : 0;
    P.guest = 1;
    P.th = swing - 0.5 * caught;
    P.ry += 0.3 * swing - 0.12 * caught;
    P.fx = P.fz = 0;
    const a = seat(0, 0, REST),
      r = BALL[0],
      out = clamp01((p - 0.08) / 0.38),
      hold = p > 0.46 && p < 0.54,
      back = clamp01((p - 0.54) / 0.36),
      from0 = V(a.x, r, a.z),
      touch = V(YOU.x - 0.1, r, YOU.z - 0.5 - r);
    if (p > 0.06 && p < 0.96) {
      const k = p < 0.5 ? 1 - (1 - out) ** 1.6 : 1 - (1 - (1 - back) ** 1) ** 1.35,
        at0 = from0.clone().lerp(touch, k);
      const drop = p < 0.5 ? clamp01((p - 0.06) / 0.06) : 1 - clamp01((p - 0.9) / 0.06);
      at0.y = mix(a.y, r, drop * drop);
      F.free[0] = {
        at: at0,
        roll: 0,
        u: p < 0.5 ? clamp01((p - 0.06) / 0.4) * 0.5 : 0.5 + 0.5 * clamp01((p - 0.54) / 0.42),
        along: (k * from0.distanceTo(touch)) / r,
        dir: atan2(touch.x - from0.x, touch.z - from0.z),
      };
      void hold;
    }
    const mid = F.free[0]?.at ?? a;
    P.hy = 0.75 * atan2(mid.x, mid.z) * beat(p, 0, 0.08, 0.92, 1);
    P.hx = mix(0.3, 0.1, clamp01((mid.z - 2) / 4));
    const glad = beat(p, 0.92, 0.955, 0.965, 1);
    P.y = -0.35 * beat(p, 0.02, 0.07, 0.1, 0.2) + 0.3 * glad;
    both({ y: 0.25 * glad });
    P.rx = 0.12 * beat(p, 0.02, 0.07, 0.12, 0.25);
    P.rz = -0.08 * beat(p, 0.02, 0.07, 0.12, 0.25);
    {
      const keen = beat(p, 0.24, 0.32, 0.44, 0.5) + beat(p, 0.58, 0.66, 0.84, 0.9),
        b = abs(sin(p * TAU * 5));
      P.y += 0.13 * keen * b;
      P.rx += 0.1 * keen;
      arms(REST + 0.22 * keen * b);
      P.hz += 0.08 * keen * sin(p * TAU * 5);
    } // he can hardly wait P.gy = 0.9 * beat(p, 0.45, 0.5, 0.5, 0.58) + 0.35 * abs(sin(p * TAU * 2)) * (p > 0.6 ? 1 : 0.5);
    F.mood = p > 0.86 || p < 0.04 ? 'haha' : p > 0.44 && p < 0.6 ? 'shock' : 'chuckle';
    F.k = p > 0.44 && p < 0.6 ? 0.5 : 1;
    F.look = 0.4;
    F.up = -0.2;
    F.brow = 0.5;
  }
  // ---- knocked out: the ring runs away with itself, his head comes up its thread like a nut, turn by turn, and pop.
  function unscrew(t, p, calm) {
    p *= SLOW; // the numbers below count in shares of 2.4 s
    const u = clamp01(p / BURST),
      up = ease((p - 0.2) / 0.42);
    P.th = TAU * 5 * u ** 1.6;
    arms(1.5, ease(u * 1.6));
    P.fx = P.fz = 0;
    P.hy = TAU * 3.5 * up ** 1.3;
    P.hop = 1.25 * up;
    go(p, [
      [0.05, { rx: -0.25, y: -0.2 }, 'out'],
      [0.14, { rx: 0 }],
      [0.6, { y: 0.1 }],
      [BURST, { y: -0.35 }, 'in'],
    ]);
    P.hz = 0.1 * sin(p * 60) * up;
    lean(P.th, 1.3 * ease(u));
    P.shake = 0.4 + 0.6 * u;
    P.crack = (p > 0.18) + (p > 0.32) + (p > 0.46);
    P.plate = 0.025 * P.crack;
    brace(ease(p / 0.06));
    if (p < 0.06) both({ y: 0.2 * sin((PI * p) / 0.06) });
    F.mood = p < 0.08 ? 'stun' : p < 0.42 ? 'chatter' : 'shock';
    F.glow = 0.4 * u;
    P.boom = p > BURST ? (p - BURST) * 2.4 : -1;
    if (P.boom >= 0) F.mood = 'ko';
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    v = V(),
    w = V(),
    M = new T.Matrix4(),
    M2 = new T.Matrix4(),
    ONE = V(1, 1, 1),
    hull = hulls(J, (o) => o === me.guest),
    keyAt = J.key.position.clone(),
    keyTurn = J.key.rotation.clone(),
    low = [9, 9, 9];
  const e2 = new T.Quaternion(),
    e3 = new T.Quaternion(),
    UPW = V(0, 1, 0),
    EYES = 2.12;
  const inAll = (n, o) => {
    o.identity();
    for (let j = J[n]; j && j !== J.all; j = j.parent) {
      j.updateMatrix();
      o.premultiply(j.matrix);
    }
    return o;
  }; // joint to his own space on the floor
  function apply() {
    const t = P.t,
      wob = P.shake * P.calm,
      body = J.body,
      head = J.head,
      boom = P.boom >= 0;
    body.rotation.set(
      P.rx + G.rx.x + 0.012 * wob * sin(t * 97),
      P.ry + P.spin,
      P.rz + G.rz.x + 0.012 * wob * sin(t * 83),
      'YXZ',
    );
    head.rotation.set(
      P.hx + G.hx.x + 0.014 * wob * sin(t * 89),
      P.hy + 0.012 * wob * sin(t * 71),
      P.hz + G.hz.x,
      'YXZ',
    );
    head.position.set(0, NECK + max(-0.1, P.hop), 0);
    head.updateMatrix();
    let deep = 9;
    for (const c of POT) deep = min(deep, v.copy(c).applyQuaternion(body.quaternion).y);
    for (const c of HULL) deep = min(deep, v.copy(c).applyMatrix4(head.matrix).applyQuaternion(body.quaternion).y);
    body.position.set(P.x, max(WAIST + P.y + G.y.x, 0.02 - deep), P.z);
    body.updateMatrix();
    stand({ J, P, hip: HIP, ankle: ANKLE, rod: ROD, sole: SOLE });
    J.plate.position.set(PLATE[0], PLATE[1], PLATE[2] + max(0, G.plate.x) + P.plate);
    J.plate.rotation.set(-0.5 * G.plate.x + P.plate, 0, 0.8 * P.plate);
    J.key.position.copy(keyAt);
    J.key.rotation.set(keyTurn.x, keyTurn.y, P.key + wound + G.key.x);
    // The ring: round his waist, askew, or down on the floor round his ankles.
    const ring = J.ring;
    ring.rotation.set(P.tx, P.th - P.spin, P.tz, 'ZXY');
    q.setFromEuler(e.set(P.tx, 0, P.tz, 'ZXY')).multiply(q2.setFromAxisAngle(v.set(0, 1, 0), P.th - P.spin));
    ring.quaternion.copy(q);
    ring.position.set(0, -0.12 * min(1, abs(P.tx) * 5) * P.open, 0);
    ring.updateMatrix();
    if (P.drop > 0) {
      M.multiplyMatrices(body.matrix, ring.matrix).decompose(w, q2, v);
      const d = P.drop;
      q2.slerp(q, d);
      w.lerp(v.set(0, 0.34 + 2.3 * (abs(P.tx) + abs(P.tz)) * 0.8, 0), d);
      w.y = max(w.y, 0.33 + 2.3 * hypot(P.tx, P.tz) * d);
      if (P.lift > 0) {
        const l = min(1, P.lift),
          pass = beat(l, 0.25, 0.5, 0.9, 1);
        M.multiplyMatrices(body.matrix, head.matrix);
        v.set(0, EYES, 0).applyMatrix4(M);
        v.x += 0.14 * P.sway * sin(P.th);
        v.z += 0.1 * P.sway * cos(P.th) - 0.1 - 0.2 * pass;
        w.lerp(v, l);
        q.setFromRotationMatrix(M)
          .multiply(e2.setFromEuler(e.set(0.17 * l, 0, 0)))
          .multiply(e3.setFromAxisAngle(UPW, P.th - P.spin));
        q2.slerp(q, l);
      } // the hoop, up to his eyes; behind, it stays above his key
      M.copy(body.matrix)
        .invert()
        .multiply(M2.compose(w, q2, ONE))
        .decompose(ring.position, ring.quaternion, v);
      ring.updateMatrix();
    }
    const buckle = J.buckle;
    buckle.position.set(0, 0, 0);
    buckle.rotation.set(0, CLASP, 0);
    if (P.open > 0) {
      const a = S.extra?.act === 'disarmed' ? clamp01((S.p - 0.005) / 0.14) : 1;
      if (a > 0) {
        q2.setFromEuler(e.set(0.22 * a + 9 * (1 - a) * a, CLASP + 1.1 * a, 0));
        w.set(-0.8 * a, WAIST + 6 * a - 14 * a * a, 3.4 * a);
        const l = -lowest(hull('buckle'), q2, v);
        w.y = a >= 1 ? l : max(w.y, l);
        inAll('ring', M);
        M.invert()
          .multiply(M2.compose(w, q2, ONE))
          .decompose(buckle.position, buckle.quaternion, v);
      }
    }
    for (let i = 0; i < 3; i++) {
      const arm = J['arm' + i],
        ball = J['ball' + i],
        r = BALL[i],
        L = ARM + r,
        free = F.free[i];
      J['pinion' + i].rotation.y = ((P.th - P.spin) * SUN) / PIN + 0.2 * i;
      J['pinion' + i].rotation.x = J['pinion' + i].rotation.z = 0;
      const pa = TURN[i],
        pc = PITCH * (1 + PIN / SUN);
      J['pinion' + i].position.set(sin(pa) * pc, 0, cos(pa) * pc);
      arm.position.set(sin(TURN[i]) * HINGE, 0, cos(TURN[i]) * HINGE);
      let l = max(-0.25, P['l' + i] + (P.drop >= 1 ? 0.2 : 1) * G['l' + i].x);
      inAll('ring', M);
      const height = (a) =>
        v.set(sin(TURN[i]) * (HINGE + sin(a) * L), -cos(a) * L, cos(TURN[i]) * (HINGE + sin(a) * L)).applyMatrix4(M).y -
        r;
      for (let n = 0; n < 60 && height(l) < 0.005; n++) l += 0.05;
      arm.rotation.set(-l, TURN[i], 0, 'YXZ');
      ball.position.set(0, -L, 0);
      ball.rotation.set(0, (P.th - P.spin) * 2, 0);
      low[i] = height(l);
      ball.visible = true;
      if (free) {
        inAll('ball' + i, M);
        M.decompose(w, q2, v);
        const k = ease(free.u / 0.1) * ease((1 - free.u) / 0.1);
        w.lerp(free.at, k);
        if (free.along !== undefined) {
          q.setFromAxisAngle(v.set(cos(free.dir), 0, -sin(free.dir)), free.along);
          q2.slerp(q, k);
        } else {
          q.setFromAxisAngle(v.set(0.3, 1, 0.2).normalize(), free.roll);
          q2.multiply(q);
        }
        w.y = max(w.y, r);
        low[i] = w.y - r;
        inAll('arm' + i, M);
        M.invert()
          .multiply(M2.compose(w, q2, ONE))
          .decompose(ball.position, ball.quaternion, v);
        ball.visible = !free.gone;
      }
    }
    J.guest.position.set(YOU.x, P.gy, YOU.z);
    J.guest.rotation.set(0, PI + 0.2 * sin(t * 6), 0.08 * sin(t * 7));
    me.guest.visible = P.guest > 0;
    const s = 1 + 0.12 * P.gy;
    me.guest.scale.set(1 / s, s, 1 / s);
    if (boom) burst(J, PIECES, P.boom, hull);
    live.dizzy = P.dizzy ?? 0;
    const face = me.face;
    face.express(F.mood, F.k);
    face.look(max(-1, min(1, F.look)), F.up);
    face.brow = F.brow;
    face.glow = max(0, F.glow);
    face.flinch = F.flinch;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  // From here each piece flies: speed x, y, z, turns, and which of its own axes looks up when it lies. The ring comes down flat round his belly, the face looks at the sky.
  const Y = [0, 1, 0],
    Z = [0, 0, 1],
    PIECES = {
      body: [0.8, 4, 0.8, 3, Y],
      head: [-5.4, 9, -2.8, 5, Y],
      plate: [0.4, 7.5, 9.6, 6, Z],
      key: [-1, 8, -5, 8, Y],
      ring: [0.8, 6.5, 0.8, 2.4, Y],
      buckle: [-1, 6, 5, 7, Z],
      arm0: [4, 8, 4.5, 6, Z],
      arm1: [0, 9, -5, 7, Z],
      arm2: [-5, 7, 0.5, 5, Z],
      ball0: [6, 6, 4, 4],
      ball1: [4, 7, -5, 4],
      ball2: [-6, 5, 2, 3],
      pinion0: [1.6, 11, 5.5, 9, Y],
      pinion1: [3, 10, -3, 9, Y],
      pinion2: [-3, 11, 2, 9, Y],
      bootL: [7.2, 6, 2.6, 6, Y],
      bootR: [-3.4, 7, 4, 6, Y],
      legL: [4.5, 8, -2.5, 7, Z],
      legR: [-1, 8, 6, 7, Z],
    };

  const KEEP = ['t', 'calm', 'open', 'drop', 'boom', 'guest', 'crack', 'dizzy', 'spin'];
  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      key = k + (s.mode ?? '') + (s.extra?.act ?? ''),
      old = P;
    aim(s);
    if (key !== wasK || t < wasT) {
      from =
        k !== 'strike' && k !== 'die' && t >= wasT && t - wasT < 0.12 && old.boom < 0 && old.drop === P.drop
          ? old
          : null;
      start = t;
    }
    wasK = key;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0) {
      for (const n of ['rx', 'hy', 'th', 'key']) from[n] -= TAU * round((from[n] - P[n]) / TAU);
      P.fx ??= P.x;
      P.fz ??= P.z;
      const f = { ...from, fx: from.fx ?? from.x, fz: from.fz ?? from.z };
      for (const n in P) if (typeof P[n] === 'number' && !KEEP.includes(n)) P[n] = mix(P[n], f[n] ?? P[n], left);
    }
    apply();
  }

  // ---- what happens once, on its moment
  const puff = (n, r, o) => me.fx?.emit('puff', { on: me.root, x: P.x, y: 0.05, z: P.z, n, r, speed: 2, ...o }),
    jolt = (n) => {
      G.plate.v += 1.1 * n;
      G.key.v += 3 * n;
      G.hx.v += 0.7 * n;
    },
    clink = (on, r, o) => me.fx?.emit('clink', { on, x: 0, y: 0, z: 0, dir: [0, 0, 1], r, ...o }),
    sparks = (on, n = 10, o) => me.fx?.emit('sparks', { on, x: 0, y: 0, z: 0, n, speed: 3.5, ...o }),
    turn = (th) => th / TURNS;
  const EVENTS = [
    ['wind', 0.24, () => (jolt(1), puff(4, 0.2))],
    ...[0, 1, 2].map((i) => [
      'strike',
      turn(LET[i]),
      () => {
        jolt(1.5);
        clink(J['ball' + i], 0.6);
        me.fx?.emit('slash', {
          on: me.root,
          x: -3.6,
          y: 2.0,
          z: 1.5,
          axis: [0, 1, 0],
          dir: [-0.4, 0, 1],
          r: 1.6,
          sweep: 1.4,
          wide: 0.14,
          color: 'cream',
        });
      },
    ]),
    ...[0, 1].map((i) => [
      'strike',
      turn(HOME[i]),
      () => {
        jolt(2.5);
        clink(J['ball' + i], 0.5);
        sparks(J['ball' + i], 8);
      },
    ]),
    [
      'recover',
      0.6,
      () => {
        jolt(4);
        clink(J.head, 1.0, { y: 3.2, dir: [0, 1, 0] });
        puff(8, 0.26);
        me.fx?.emit('chips', { on: J.head, x: 0.4, y: 2.8, z: 0.4, n: 9, colors: ['red', 'red', 'brass'] });
      },
    ],
    ['recover', 0.7, () => (jolt(1.5), clink(J.ball2, 0.4))],
    [
      'striketour',
      0.62,
      () => {
        jolt(4);
        me.fx?.emit('slam', { on: me.root, x: 0, y: 0.03, z: P.z + 3.7, r: 1.2 });
        puff(8, 0.28, { z: 5 });
      },
    ],
    ['striketour', 0.97, () => puff(5, 0.22)],
    [
      'actdisarmed',
      0.006,
      () => {
        jolt(3);
        sparks(J.buckle, 20, { z: 2.4 });
        clink(J.buckle, 0.7, { z: 2.6 });
      },
    ],
    ['actdisarmed', 0.135, () => puff(3, 0.16, { x: -1, z: 4.6 })],
    [
      'actdisarmed',
      0.48,
      () => {
        jolt(4);
        puff(9, 0.28);
        me.fx?.emit('slam', { on: me.root, x: 0, y: 0.03, z: 0, r: 1.3, cracks: false });
      },
    ],
    ...[0.53, 0.58, 0.62, 0.65].map((a) => [
      'actdisarmed',
      a,
      () => puff(2, 0.13, { x: 2.3 * sin(a * 90), z: 2.3 * cos(a * 90) }),
    ]),
    ['actsurrender', 0.04, () => puff(4, 0.18)],
    [
      'actsurrender',
      0.775,
      () => {
        jolt(3);
        puff(9, 0.26);
        me.fx?.emit('slam', { on: me.root, x: 0, y: 0.03, z: 0, r: 1.2, cracks: false });
      },
    ],
    ...[0.18, 0.32, 0.46].map((a, i) => [
      'die',
      a / SLOW,
      () => {
        jolt(3);
        sparks(J.body, 8, { y: 0.5 });
        me.fx?.emit('chips', {
          on: J.plate,
          x: 0.9 - 0.8 * i,
          y: 0.7 - 0.6 * i,
          z: 0.1,
          n: 5 + i,
          colors: ['red', 'yellow'],
        });
      },
    ]),
    [
      'die',
      BURST / SLOW,
      () => {
        const o = { on: me.root, x: 0, y: 3, z: 0 };
        clink(me.root, 1.6, { y: 3, z: 1.5 });
        me.fx?.emit('chips', {
          ...o,
          n: 34,
          speed: 6.5,
          size: 0.09,
          colors: ['red', 'red', 'blue', 'yellow', 'brass'],
        });
        me.fx?.emit('sparks', { ...o, n: 22, speed: 6, spread: 1 });
        puff(8, 0.32, { speed: 3 });
      },
    ],
  ];
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    turned = new T.Quaternion(),
    root = V(),
    rootWas = V(),
    down = [1, 1, 1];
  let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm;
      J.head.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.head.matrixWorld).divideScalar(size);
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 60 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 300);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
      } else vel.set(0, 0, 0);
      was.copy(top);
      seen = min(2, seen + 1);
      J.body.getWorldQuaternion(turned).invert();
      acc.applyQuaternion(turned).multiplyScalar(k);
      root.copy(me.root.position).divideScalar(size);
      const g = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = g > 0.4 && g < 14 ? mix(speed ?? g, g, 0.35) : null;
      rootWas.copy(root);
      if (S.phase === 'strike' || S.phase === 'die')
        for (const n of ['rx', 'rz', 'y']) if (G[n].was !== null) G[n].was = mix(P[n], G[n].was, 0.25);
      if (abs(P.rx) > 1.3) G.rx.was = P.rx;
      const az = max(-60, min(60, -acc.z)),
        ax = max(-60, min(60, acc.x));
      run(G.rx, dt, P.rx, az * 0.05);
      run(G.rz, dt, P.rz, ax * 0.05);
      run(G.hx, dt, P.hx, az * 0.12);
      run(G.hz, dt, P.hz, ax * 0.12);
      run(G.y, dt, P.y);
      run(G.key, dt, P.key);
      run(G.plate, dt, 0);
      for (const i of [0, 1, 2]) run(G['l' + i], dt, P['l' + i], max(-60, min(60, acc.y)) * -0.12);
      // A ball that comes down on the floor says so.
      for (const i of [0, 1, 2]) {
        if (low[i] > 0.25) down[i] = 0;
        else if (!down[i] && low[i] < 0.03 && P.boom < 0) {
          down[i] = 1;
          inAll('ball' + i, M);
          v.setFromMatrixPosition(M);
          if (S.phase === 'strike') me.fx?.emit('slam', { on: me.root, x: v.x, y: 0.03, z: v.z, r: 0.55 + 0.25 * i });
          else puff(3, 0.16, { x: v.x, z: v.z });
          jolt(0.8);
        }
      }
      wound += dt * (S.phase === 'idle' ? 0.5 : 0) * k;
      const key = S.phase + (S.mode ?? '') + (S.extra?.act ?? ''),
        p = S.p ?? 0,
        before = last.k === key && p >= last.p ? last.p : -1;
      for (const [n, a, f] of EVENTS) if (n === key && before < a && p >= a && p - a < 0.2) f();
      last = { k: key, p };
      const b = floor(((S.time ?? 0) + 0.4) / 2.9);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink();
      }
      apply();
    }
    me.face.tick(dt);
  }
  void exp;
  void sides;
  void TOUR;
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 4 * z * power;
      G.rz.v -= 4 * x * power;
      jolt(2 * power);
    },
  };
}
