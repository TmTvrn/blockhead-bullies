// How Striker moves. He weighs everybody up and finds them too light. Nobody hits harder than he does; the one he hits is himself.
// The mallet has one place and one direction: `wy`, `wz` where his wrist is over the floor (from the middle of his feet), `wh` how the head is tipped (0 upright, below 0 thrown back).
// The arm follows. `s` slides the mast (0 at rest, -2.52 the bell is over his face), `bx` `bz` swing the bell, `pk` is the puck's way: 0 low in his belly, 1 it touches the bell.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { STAND, PLATE, HIP, ANKLE, ROD, FEET, MAST, DROP, SHOULDER, BONE, HEAD, PAD, BIG, SLEEVE } from './model.js';
import { stand, soleOf, track, spring, run, hulls, lowest, burst } from './feet.js';
const { floor, round, hypot, exp, atan2, acos } = Math,
  U = 1 / SCALE,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  MID = HEAD + 0.12,
  UPQ = V(0, 1, 0);
export const CARD = {
  name: 'Striker',
  line: 'Judges how strong everybody is, and cheats when it is his turn.',
  weapon:
    'Hits his own toe with the mallet: the puck runs up through him, the bell rings, and the ring knocks you over',
  tool: 'While he admires himself, the mallet lies on his foot: hit the brass wedge at the wrist and the mallet falls off',
  helps: 'Rings softly in the evening fog, so that everybody finds the way home',
  size: [2.2, 3.7, 14],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]];
const KO = 4.2,
  KP = 2.7 / KO; // the blow-up is told in 2.7 s, the rest is falling down
export const REEL = {
  'Ring the bell!': [
    ['notice', 0.9],
    ['wind', 2.5],
    ['strike', 1.3],
    ['recover', 4.4],
  ],
  'Three tries': [
    ['notice', 0.6],
    ['wind', 0.8, { mode: 'try' }],
    ['strike', 2.3, { mode: 'try' }],
    ['recover', 3.4, { mode: 'try' }],
  ],
  Walk: [['idle', 3.3, { move: 1 }]],
  Fidget: [['idle', 9, { calm: true }]],
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.75]],
  Panic: [['panic', 1.8]],
  Fume: [['fume', 0.95]],
  Punched: [['ouch', 0.5, { hit: 1 }]],
  Dizzy: [['stun', 1.9, { hit: 1 }]],
  Disarmed: [...act('disarmed', 6), ...act('surrender', 4.8)],
  Surrender: act('surrender', 4.8),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  'Knocked out': [['die', KO]],
};
const CYCLE = 1.1,
  STANDS = 0.56,
  WALK = 0.8 * U,
  HIT = 0.07,
  TOP = 0.3,
  TRY = [0.07, 0.36, 0.7],
  BURST = 0.7,
  CAN = { wy: 1.12, wz: 1.9, wh: 0 },
  AIR = { wy: 5.1, wz: -0.75, wh: -2.0 },
  TOE = { wy: PAD[1] + 1.12, wz: PAD[2] - MID, wh: 0 },
  STUMP = { wy: PAD[1] + 0.36, wz: PAD[2], wh: 0 },
  HANG = { wy: 1.35, wz: 0.45, wh: 0 },
  LIES = V(3.5, 0.84, 3.9);
const SOLES = [soleOf(FEET), BIG.map(([x, z]) => V(x, 0, z))];

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 });
  me.tip = J.bell;
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    fx: null,
    fz: null,
    ...CAN,
    s: 0,
    bx: 0,
    bz: 0,
    pk: 0,
    pad: 0,
    key: 0,
    shake: 0,
    off: 0,
    pal: 0,
    py: 0,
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
    w1: 0.08,
    h1: 0,
  });
  let P = fresh(),
    F = { waves: [] },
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
    rx: spring(11, 0.18, 0.3, 0.25),
    rz: spring(11, 0.18, 0.3, 0.25),
    y: spring(18, 0.24, 0.25, 0.25),
    bx: spring(6.5, 0.07, 0.75, 0.42),
    bz: spring(6.1, 0.07, 0.75, 0.42),
    s: spring(22, 0.16, 0.2, 0.3),
    key: spring(40, 0.16, 0.8, 0.8),
    plate: spring(70, 0.1, 0, 0.06),
  };
  const go = (p, list) => track(P, p, list),
    put = (i, o) => {
      for (const n in o) P[n + i] = o[n];
    },
    both = (o) => (put(0, o), put(1, o)),
    hopTo = (p, a, b, y = 0.25) => {
      if (p > a && p < b) both({ y: y * sin((PI * (p - a)) / (b - a)) });
    },
    part = (p, a, b) => clamp01((p - a) / (b - a)),
    arm = (o, k = 1) => {
      for (const n in o) P[n] = mix(P[n], o[n], k);
    };
  // Rings: flat over the floor from his toe, or round the bell.
  const ground = (age, r) => {
      if (age > 0 && age < 1) F.waves.push({ age, r, low: 1 });
    },
    ring = (age, r) => {
      if (age > 0 && age < 1) F.waves.push({ age, r });
    };

  // A clomp and a drag: the giant foot comes down, the little one hurries after it, and the bell answers half a beat late.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      k = min(1, m * 1.4),
      a = min(0.7, (v * CYCLE * STANDS) / 2),
      u = (((t / CYCLE) % 1) + 1) % 1;
    for (let i = 0; i < 2; i++) {
      const w = (u + (i ? 0 : 0.5)) % 1;
      if (w < STANDS) put(i, { z: a * (1 - (2 * w) / STANDS) * k });
      else {
        const s = (w - STANDS) / (1 - STANDS);
        put(i, {
          z: -a * cos(PI * s) * k,
          y: (i ? 0.55 : 0.28) * k * sin(PI * s) ** 0.8,
          p: (i ? -0.22 * sin(PI * s) : 0.4 * sin(TAU * s)) * k,
        });
      }
    }
    const stomp = beat(u, 0, 0.04, 0.05, 0.24) + beat(u, 0.99, 1, 1, 1.1),
      q = (u - STANDS / 2) * TAU;
    P.fx = P.fz = 0;
    P.x = 0.16 * k * cos(q);
    P.rz = -0.09 * k * cos(q - 0.2);
    P.y = 0.1 * k * abs(cos(q)) - 0.24 * k * stomp;
    P.rx = 0.05 * k;
    P.bx = 0.15 * k * sin(q * 1 - 2.2);
    P.bz = 0.13 * k * cos(q - 1.8);
    P.s = 0.14 * k * beat(u, 0.05, 0.14, 0.18, 0.4);
    arm({ wy: 2.1 + 0.3 * sin(q + 0.6), wz: 1.95 + 0.35 * sin(q), wh: -0.25 + 0.15 * sin(q - 0.6) }, k);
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
    F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0, flinch: 0, k: 1, waves: [], mal: null, pin: null };
    P.t = t;
    P.calm = calm;
    P.dizzy = 0;
    // At rest he leans on the mallet as on a cane, looks you up and down, and shakes his head.
    const c = (((t + 1) % 5) + 5) % 5,
      no = beat(c, 2.4, 2.6, 3.4, 3.7);
    P.y = 0.03 * sin(t * 2.2) * calm;
    P.rz = -0.035;
    P.rx = 0.02;
    P.bz = 0.05 * sin(t * 1.4) * calm;
    P.ry = 0.1 * sin(c * 13) * no * calm;
    F.up = 0.8 * (beat(c, 0.4, 0.8, 1.1, 1.5) - beat(c, 1.4, 1.8, 2.1, 2.5));
    F.look = 0.4;
    if (k === 'idle') walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 9.5);
    if (f.mood && !['held', 'thrown'].includes(k)) emote(t, k, p, f, calm);
    const tries = mode === 'try';
    if (k === 'wind') (tries ? lift : windup)(t, p, calm);
    else if (k === 'strike') (tries ? three : hit)(t, p, calm);
    else if (k === 'recover') (tries ? blind : proud)(t, p, calm);
    else if (k === 'stun') dizzy(t, p, calm);
    else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? nod)(t, p, calm);
    else if (k === 'die') alarm(t, p, calm);
    else if (k === 'sleep') {
      const b = 0.5 + 0.5 * sin(t * 1.7);
      P.s = -2.2 + 0.2 * b;
      P.y = -0.1 * b;
      P.rx = 0.05;
      F.mood = 'sleepy';
    } else if (k === 'held') {
      P.y = 1.1;
      P.rz = 0.2 * sin(t * 5);
      both({ h: 1 });
      for (const i of [0, 1]) P['p' + i] = 0.6 * sin(t * 15 + i * PI);
      arm({ wy: 3.4 + sin(t * 9), wz: 2, wh: -0.8 });
      P.bx = 0.3 * sin(t * 11);
      F.mood = f.mood;
    } else if (k === 'thrown') {
      P.y = 1.5;
      P.rx = t * 7;
      both({ h: 1 });
      P.s = -0.5;
      F.mood = 'shock';
    } else if (k === 'idle' && extra.calm) fidget(t, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle') P.rx -= 0.14 * clamp01(flash);
  }

  // ---- ring the bell. Up with the hat, two little taps to take aim, and then the whole arm goes up, and he with it, on his toes.
  function windup(t, p, calm) {
    const tap = beat(p, 0.24, 0.28, 0.29, 0.34) + beat(p, 0.36, 0.4, 0.41, 0.46),
      back = ease((p - 0.5) / 0.3),
      hold = ease((p - 0.82) / 0.08);
    P.fx = P.fz = 0;
    P.ry = P.rz = 0;
    P.s = 0.85 * ease(p / 0.14);
    go(p, [
      [0.14, { rx: -0.1 }],
      [0.2, { rx: 0.1 }],
      [0.46, { rx: 0.12 }],
      [0.8, { rx: -0.2, y: 0.12, z: -0.15 }],
      [0.95, { rx: -0.26, y: 0.24 }],
    ]);
    arm({ wy: 2.7, wz: 0.75, wh: -0.25 }, ease((p - 0.12) / 0.1));
    arm(TOE, 0.8 * tap);
    arm({ wy: 3.7, wz: 1.7, wh: -0.9 }, beat(p, 0.48, 0.58, 0.6, 0.72));
    arm(AIR, ease((p - 0.56) / 0.24));
    P.wz -= 0.2 * hold;
    P.rz = -0.06 * back;
    both({ p: 0 });
    P.p0 = 0.35 * hold;
    P.p1 = 0.0;
    P.shake = 0.9 * hold;
    P.bx = -0.05 * back;
    P.pk = 0.05 * tap;
    F.mood = p < 0.16 ? 'smug' : p < 0.48 ? 'grit' : p < 0.8 ? 'angry' : 'manic';
    F.look = p > 0.18 && p < 0.48 ? 0.8 : 0;
    F.up = p > 0.18 && p < 0.48 ? -1 : 0;
    F.glow = 0.5 * hold;
    F.brow = -0.3;
  }
  const rise = (p, a, b) => {
    const u = part(p, a, b);
    return 1 - (1 - u) ** 1.6;
  };
  function hit(t, p, calm) {
    Object.assign(P, { s: 0.85, rx: -0.26, y: 0.24, z: -0.15, ry: 0, rz: -0.06, bx: -0.05, bz: 0, ...AIR });
    P.wz -= 0.2;
    P.fx = P.fz = 0;
    const d = part(p, 0, HIT),
      u = d * d;
    P.wy = mix(P.wy, TOE.wy, u);
    P.wz = mix(AIR.wz - 0.2, TOE.wz, u) + 1.9 * sin(PI * d);
    P.wh = mix(AIR.wh, 0, d);
    go(p, [
      [HIT, { rx: 0.24, y: -0.35, z: 0.2, rz: 0.05 }, 'in'],
      [0.16, { rx: 0.2, y: -0.3 }],
      [TOP, { rx: 0.02, y: 0 }],
      [TOP + 0.04, { rx: -0.1, y: 0.3 }, 'out'],
      [0.5, { rx: 0, y: 0 }],
      [0.8, { rx: -0.08, z: 0 }],
    ]);
    if (d >= 1) arm(TOE);
    P.pad = 0.14 * beat(p, HIT - 0.01, HIT, HIT + 0.02, 0.14);
    P.pk = p < TOP ? rise(p, HIT + 0.01, TOP) : 1 - 0.0 * p;
    const fall = part(p, 0.5, 0.86);
    P.pk = p < 0.5 ? P.pk : 1 - fall * fall;
    P.s += 0.6 * beat(p, TOP - 0.005, TOP + 0.02, TOP + 0.04, 0.55);
    const wob = p > TOP ? exp(-(p - TOP) * 3.5) : 0;
    P.bx = 0.3 * sin((p - TOP) * 24) * wob;
    P.bz = 0.24 * sin((p - TOP) * 21 + 1) * wob;
    P.shake = p > HIT ? 1.6 * exp(-(p - HIT) * 9) + 1.3 * wob * (p > TOP ? 1 : 0) : 0;
    hopTo(p, TOP, 0.46, 0.25);
    if (p < TOP)
      put(1, {
        y: 0.5 * beat(p, HIT, HIT + 0.045, HIT + 0.06, HIT + 0.13),
        p: -0.3 * beat(p, HIT, HIT + 0.045, HIT + 0.06, HIT + 0.13),
      });
    ground((p - HIT) / 0.5, 6.5);
    ground((p - HIT - 0.12) / 0.5, 6.4);
    for (const a of [0, 0.13, 0.26]) ring((p - TOP - a) / 0.38, 4.2);
    const pass = beat(p, 0.09, 0.13, 0.16, 0.22);
    P.plate = 0.09 * pass;
    F.mood = p < HIT ? 'bellow' : p < 0.24 ? 'shock' : p < 0.62 ? 'haha' : 'smug';
    F.up = p > 0.13 ? 1 : -0.5;
    F.glow = 0.4 * (1 - p);
    if (p < 0.24 && p > HIT) F.k = 1;
  }
  // He listens to it with his eyes shut. The mallet stays where it is. And then the news from his toe arrives.
  // Two hops on the good foot, down he goes, and there he sits with the big foot in the air and fans it with the mallet.
  function proud(t, p, calm) {
    Object.assign(P, { s: 0.85, rx: -0.08, ry: 0, rz: -0.06, ...TOE });
    P.fx = P.fz = 0;
    const s = p * 4.4,
      sway = beat(s, 0.05, 0.25, 0.75, 0.92),
      OW = 1.1,
      FALL = 1.85,
      up = ease((s - 3.9) / 0.32),
      on = ease((s - OW) / 0.09) * (1 - up),
      sit = clamp01((s - FALL) / 0.26) ** 2 * (1 - up),
      hops = clamp01((s - 1.2) / (FALL - 1.2)) * 2,
      h = on * abs(sin(PI * hops)) * (1 - sit),
      bump = exp(-max(0, s - FALL - 0.26) * 6) * sin(max(0, s - FALL - 0.26) * 20) * (1 - up),
      th = ((s - 2.3) / 0.42) % 1,
      throb = s > 2.3 && s < 3.86 ? beat(th, 0, 0.12, 0.2, 0.75) : 0,
      stand = 1 - sit;
    P.rz += 0.07 * sin(s * 11.4) * sway;
    P.bz = 0.12 * sin(s * 11.4 - 1.2) * sway;
    P.s =
      mix(0.85, 0, ease((s - 3.7) / 0.4)) +
      0.4 * beat(s, OW - 0.04, OW + 0.06, OW + 0.13, OW + 0.35) +
      0.5 * max(0, bump) +
      0.22 * throb;
    arm({ wy: 5.0, wz: -0.7, wh: -2.1 }, on * stand);
    arm({ wy: 2.75 + 0.35 * sin(t * 15), wz: 1.7, wh: -0.75 + 0.4 * sin(t * 15 - 0.7) }, sit * ease((s - 1.86) / 0.2));
    arm(CAN, ease((s - 3.8) / 0.35));
    P.y = 0.75 * h - 1.3 * sit + 0.25 * max(0, bump) - 0.16 * beat(s, 4.1, 4.2, 4.22, 4.38);
    P.x = -0.5 * on * stand;
    P.z = -0.35 * sit;
    P.rz += 0.17 * on * stand - 0.04 * sit;
    P.rx += -0.1 * on - 0.16 * sit + 0.05 * throb;
    P.ry = 0.34 * sit;
    put(1, {
      y: 1.05 * on * stand + 0.3 * h + (0.62 + 0.14 * throb) * sit,
      z: 0.25 * on * stand + 0.95 * sit,
      p: -0.45 * on * stand - 0.72 * sit + 0.1 * on * sin(t * 26),
      x: 0.1 * on,
    });
    put(0, { y: 0.6 * h + 0.25 * sin(PI * clamp01((s - FALL) / 0.26)), z: 0.9 * sit, p: -0.5 * sit });
    P.x0 = -0.3 * on * stand;
    P.shake = 0.8 * on * stand + 0.35 * throb;
    P.pad = 0.05 * throb;
    P.bx = 0.12 * on * sin(hops * TAU) * stand + 0.16 * bump;
    F.mood =
      s < 0.8
        ? 'smug'
        : s < 0.98
          ? 'idle'
          : s < 1.35
            ? 'shock'
            : s < 2.7
              ? 'stun'
              : s < 3.8
                ? throb > 0.5
                  ? 'grit'
                  : 'sniff'
                : 'sniff';
    F.k = s > 0.98 && s < OW ? 0.6 : 1;
    F.up = s < 0.8 ? 0.9 : s < 3.8 ? -0.9 : 0;
    F.look = s > 0.88 && s < 3.8 ? 0.8 : s > 3.95 ? sin(s * 14) : 0;
    F.brow = on;
  }

  // ---- three tries. One, no good. Two, no good. The third is meant for you too; and the bell comes down over his eyes.
  const REACH1 = { wy: 1.12, wz: 1.9, wh: 0 };
  function lift(t, p, calm) {
    P.rz = P.ry = 0;
    P.fx = P.fz = 0;
    arm({ wy: 4.7, wz: 0.9, wh: -1.5 }, ease((p - 0.05) / 0.55));
    go(p, [
      [0.25, { rx: 0.08 }],
      [0.7, { rx: -0.2, y: 0.05 }],
    ]);
    P.shake = 0.5 * ease((p - 0.75) / 0.1);
    F.mood = p < 0.35 ? 'grit' : 'angry';
    F.brow = -0.4;
  }
  function three(t, p, calm) {
    const HOLD = { wy: 4.7, wz: 0.9, wh: -1.5 },
      at = [0, 1.05, 2.1];
    Object.assign(P, { rz: 0, ry: 0, rx: -0.2, y: 0.05, ...HOLD });
    const i = p < TRY[0] + 0.13 ? 0 : p < TRY[1] + 0.13 ? 1 : 2,
      a = TRY[i],
      w = i ? a - 0.17 : 0,
      st = i ? ease((p - w) / 0.12) : 0;
    P.z = i ? mix(at[i - 1], at[i], st) : 0;
    P.fx = 0;
    P.fz = P.z;
    if (i) {
      const z = [part(p, w, w + 0.07), part(p, w + 0.06, w + 0.13)];
      [1, 0].forEach((n, j) => {
        P['z' + n] = mix(at[i - 1], at[i], ease(z[j])) - P.z;
        P['y' + n] = 0.45 * sin(PI * z[j]);
      });
    }
    const d = part(p, a - 0.05, a),
      aimAt = i === 2 ? TOE : REACH1,
      after = p >= a;
    const up = i ? ease((p - w) / 0.09) : 1;
    if (i) {
      arm(i === 1 ? REACH1 : REACH1);
      arm(HOLD, up);
      if (i === 2) arm(AIR, up);
    }
    if (d > 0) {
      const y0 = P.wy,
        z0 = P.wz,
        h0 = P.wh;
      P.wy = mix(y0, aimAt.wy, d * d);
      P.wz = mix(z0, aimAt.wz, d * d) + 0.9 * sin(PI * d) * (i === 2 ? 1.4 : 0.8);
      P.wh = mix(h0, 0, d);
    }
    P.rx = mix(-0.2, 0.2, after ? 1 : d * d) - 0.12 * (after ? ease((p - a) / 0.08) : 0);
    P.y = -0.15 * beat(p, a - 0.02, a, a + 0.02, a + 0.08);
    P.shake = after ? 1.1 * exp(-(p - a) * 30) : 0;
    ground((p - a) / 0.22, i === 2 ? 3 : 5.5);
    const nope = i < 2 ? beat(p, a + 0.045, a + 0.06, a + 0.1, a + 0.13) : 0;
    P.ry = 0.2 * sin(p * 130) * nope;
    F.mood = nope > 0.4 ? 'sniff' : p < a ? (i === 2 ? 'rage' : 'angry') : 'grit';
    F.look = 0.5 * nope;
    if (i === 2 && after) {
      const v = p - a;
      P.pad = 0.14 * beat(v, -0.01, 0, 0.02, 0.05);
      P.pk = 0.62 * beat(v, 0.01, 0.07, 0.075, 0.14);
      P.plate = 0.09 * beat(v, 0.02, 0.04, 0.06, 0.1);
      F.mood = 'shock';
      F.up = v < 0.06 ? -1 : 1;
      const sl = part(v, 0.11, 0.16);
      P.s = 0.18 * beat(v, 0.06, 0.09, 0.1, 0.12) - DROP * sl * sl + 0.22 * beat(v, 0.16, 0.185, 0.19, 0.225);
      if (v > 0.12) F.mood = 'stun';
    }
  }
  function blind(t, p, calm) {
    // Who turned off the light?
    Object.assign(P, { rx: 0.08, rz: 0, ry: 0, ...TOE });
    const back = part(p, 0.66, 0.92),
      z = 2.1 * (1 - back),
      feel1 = beat(p, 0.1, 0.16, 0.42, 0.48),
      a = p * 34;
    P.z = z;
    P.fx = 0;
    P.fz = z;
    const under = 1 - ease((p - 0.5) / 0.1),
      lift1 = beat(p, 0.46, 0.5, 0.52, 0.6);
    P.s = -DROP * under + 0.55 * lift1 * under;
    P.bx = -0.2 * lift1;
    P.ry = 0.42 * sin(a) * feel1;
    P.y = 0.1 * abs(sin(a)) * feel1;
    put(0, { y: 0.22 * max(0, sin(a * 2)) * feel1 });
    put(1, { y: 0.16 * max(0, -sin(a * 2)) * feel1 });
    arm({ wy: 1.35 + 0.35 * abs(sin(a * 1.5)), wz: 1.9, wh: -0.1 }, ease((p - 0.06) / 0.08));
    arm(CAN, ease((p - 0.5) / 0.08));
    arm({ wy: 2.2, wz: 1.9, wh: -0.3 }, beat(p, 0.62, 0.66, 0.9, 0.96));
    if (back > 0 && back < 1) {
      const c = back * 3;
      for (let i = 0; i < 2; i++) {
        const u = (c + i / 2) % 1,
          amp = 0.32 * beat(back, 0, 0.1, 0.85, 1);
        if (u < 0.55) put(i, { z: -amp * (1 - (2 * u) / 0.55) });
        else {
          const s = (u - 0.55) / 0.45;
          put(i, { z: amp * cos(PI * s), y: 0.3 * sin(PI * s) * min(1, amp * 5) });
        }
      }
      P.rz = 0.06 * sin(c * TAU);
    }
    F.mood = p < 0.46 ? 'stun' : p < 0.6 ? 'shock' : p < 0.7 ? 'sniff' : 'grit';
    F.look = p > 0.6 && p < 0.7 ? sin(p * 60) : 0;
  }

  function emote(t, k, p, f, calm) {
    F.mood = f.mood;
    P.rx += f.lean * 0.6;
    P.rz += f.roll;
    P.ry += f.look;
    F.look = f.look;
    F.up = 0;
    if (k === 'laugh') {
      const s = sin(t * 9.5);
      P.y = 0.17 * abs(s) - 0.05;
      P.rx = -0.1 * f.back + 0.05 * s;
      P.bz = 0.2 * sin(t * 9.5 - 1.1);
      P.pk = 0.62 + 0.38 * abs(s);
      const u = ((t * 9.5) / PI) % 1;
      ring(u, 2.0);
      P.s = 0.12 * abs(s);
      put(1, { p: -0.2 * max(0, s) });
      P.pad = 0;
    } else if (k === 'notice') {
      // From head to foot, and back again. No.
      P.ry = 0.05;
      P.rx = 0.12 * beat(p, 0.08, 0.2, 0.6, 0.7);
      F.up = p < 0.12 ? 0 : p < 0.32 ? 1 : p < 0.52 ? -1 : 0;
      F.look = 0;
      const no = beat(p, 0.58, 0.64, 0.86, 0.94);
      P.ry += 0.24 * sin((p - 0.58) * 48) * no;
      P.bz = 0.17 * sin((p - 0.58) * 48 - 1.2) * no;
      P.s = 0.3 * beat(p, 0.0, 0.05, 0.08, 0.16);
      F.mood = p < 0.1 ? 'shock' : p < 0.56 ? 'grit' : 'smug';
      F.k = p < 0.56 && p > 0.1 ? 0.5 : 1;
    } else if (k === 'gasp') {
      const up = beat(p, 0.02, 0.13, 0.5, 0.95);
      P.s = 1.05 * up;
      P.y = 0.25 * up;
      both({ p: 0 });
      P.p0 = 0.5 * up;
      P.rx = -0.12 * up;
      arm({ wy: 2.6, wz: 2.2, wh: -0.9 }, up);
      P.pk = 0.95 * beat(p, 0.02, 0.12, 0.3, 0.7);
    } else if (k === 'panic') {
      // The hat goes up and down, and so does everything else.
      const on = beat(p, 0.02, 0.1, 0.84, 0.94),
        a = TAU * 1.0 * clamp01(p / 0.9);
      P.x = 1.1 * sin(a) * on;
      P.z = 0.9 * (1 - cos(a)) * on;
      P.ry = 0.5 * cos(a) * on;
      const q = t * 21;
      for (const i of [0, 1]) put(i, { y: 0.5 * max(0, sin(q + i * PI)) * on, p: 0.25 * sin(q + i * PI) * on });
      P.y = 0.14 * abs(sin(q)) * on;
      P.rz = 0.09 * sin(q) * on;
      const g = 0.5 - 0.5 * cos(p * TAU * 4);
      P.s = (-1.9 * g + 0.4) * on;
      P.bz = 0.12 * sin(q - 1) * on;
      arm({ wy: 4.6 + 0.4 * sin(q), wz: 1.6 + 0.6 * cos(q), wh: -1.4 }, on);
      F.mood = 'shock';
      F.look = sin(t * 8);
    } else if (k === 'fume') {
      const up = f.hop * 4;
      put(1, { y: 0.75 * up, p: -0.2 * up });
      P.rz = 0.1 * up;
      P.fx = P.fz = 0;
      P.x = -0.15 * up;
      P.y = 0.05 * up - 0.7 * max(0, f.squash) * 0.3;
      P.pk = up;
      P.bx = 0.1 * sin(t * 25);
      for (const a of [0.31, 0.61, 0.89]) {
        ground((p - a) / 0.28, 2.6);
      }
      F.glow = 0.3;
      F.brow = -0.8;
    } else if (k === 'ouch') {
      const h = beat(p, -0.02, 0.06, 0.15, 1);
      P.z += 0.35 * f.lean;
      P.fx = P.fz = 0;
      P.bx = -0.3 * beat(p, 0.02, 0.14, 0.18, 0.5) + 0.2 * beat(p, 0.4, 0.55, 0.6, 0.95);
      P.pk = 1.0 * beat(p, 0.0, 0.09, 0.12, 0.5);
      P.s = 0.3 * h;
      ring((p - 0.1) / 0.6, 2.2);
      F.flinch = -h;
    }
  }
  function dizzy(t, p, calm) {
    const on = ease(p / 0.1) * (1 - ease((p - 0.86) / 0.12)),
      a = t * 4.4;
    P.bx = 0.36 * cos(a) * on;
    P.bz = 0.36 * sin(a) * on;
    P.s = 0.3 * on + 0.12 * sin(a * 2) * on;
    P.x = 0.22 * sin(a + 2.6) * on * calm;
    P.fx = P.fz = 0;
    P.rz = -0.1 * sin(a + 2.6) * on;
    P.rx = 0.09 * cos(a + 2.6) * on;
    P.dizzy = on;
    F.mood = p < 0.18 ? 'stun' : 'dazed';
    F.look = sin(a) * on;
    F.up = cos(a) * on;
  }
  function nod(t, p) {
    P.rx = 0.12 * abs(sin(p * PI * 4));
    F.mood = 'smug';
  }

  // Idle: how strong am I today? Tick: not even half way. Nobody looks. He pulls the bell down to the puck. DING! A record. Later he nods off on his cane, and the cane slips.
  function fidget(t, calm) {
    const test = now(t, 9, 4.6, 0.3),
      nap = now(t, 9, 3.2, 5.4);
    if (test >= 0) {
      P.rz = P.ry = 0;
      P.fx = P.fz = 0;
      F.up = F.look = 0;
      const hold = { wy: 2.9, wz: 0.8, wh: -0.45 },
        on = beat(test, 0.02, 0.1, 0.84, 0.94);
      arm(hold, on);
      arm(TOE, beat(test, 0.14, 0.17, 0.2, 0.26) + beat(test, 0.66, 0.69, 0.72, 0.78));
      P.pad = 0.08 * (beat(test, 0.165, 0.17, 0.18, 0.2) + beat(test, 0.685, 0.69, 0.7, 0.72));
      const first = 0.62 * beat(test, 0.175, 0.24, 0.27, 0.33),
        low = -1.35 * beat(test, 0.5, 0.6, 0.8, 0.9),
        up2 = beat(test, 0.695, 0.735, 0.76, 0.86);
      P.s = low + 0.25 * beat(test, 0.735, 0.745, 0.75, 0.8);
      P.pk = max(first, up2);
      if (test > 0.735) ring((test - 0.735) / 0.13, 1.8);
      const hush = beat(test, 0.38, 0.41, 0.5, 0.53);
      P.ry = 0.25 * sin((test - 0.38) * 52) * hush;
      F.look = hush * sin((test - 0.38) * 52);
      P.rx = 0.05 + 0.05 * on;
      F.up =
        test > 0.18 && test < 0.3
          ? 1
          : test > 0.7 && test < 0.8
            ? 1
            : test < 0.17 || (test > 0.6 && test < 0.69)
              ? -0.8
              : 0;
      F.mood =
        test < 0.17
          ? 'grit'
          : test < 0.3
            ? 'smug'
            : test < 0.38
              ? 'stun'
              : test < 0.52
                ? 'sniff'
                : test < 0.7
                  ? 'chuckle'
                  : test < 0.9
                    ? 'haha'
                    : 'smug';
      P.y = 0.12 * beat(test, 0.74, 0.76, 0.78, 0.84);
      if (test > 0.3 && test < 0.38) F.mood = 'dazed';
    } else if (nap >= 0) {
      P.ry = P.rz = 0;
      F.look = F.up = 0;
      const s = ease(nap / 0.3),
        slip = beat(nap, 0.55, 0.6, 0.63, 0.7),
        up = ease((nap - 0.64) / 0.08),
        z = (1 - up) * s;
      P.rx = 0.12 * z + 0.42 * slip;
      P.y = -0.14 * z - 0.2 * slip;
      P.s = -0.85 * z * (0.9 + 0.1 * sin(t * 5)) + 0.5 * beat(nap, 0.64, 0.68, 0.7, 0.82);
      P.wz = CAN.wz + 0.15 * z + 0.0;
      P.wy = 1.12;
      P.wh = 0;
      arm({ wy: 1.0, wz: 2.35, wh: 1.2 }, slip);
      arm({ wy: 2.6, wz: 1.9, wh: -0.6 }, beat(nap, 0.64, 0.7, 0.72, 0.82));
      P.rx -= 0.14 * beat(nap, 0.64, 0.7, 0.72, 0.82);
      put(0, { p: 0.5 * slip, y: 0 });
      const look = beat(nap, 0.78, 0.82, 0.93, 0.98);
      F.look = look * sin((nap - 0.78) * 40);
      F.mood = nap < 0.18 ? 'yawn' : nap < 0.56 ? 'sleepy' : nap < 0.76 ? 'shock' : 'sniff';
      P.bx = 0.1 * slip;
    }
  }

  // ---- the wedge is out. The mallet goes up, comes down, and where? On his toe. DONG: a new record! Once more, with the bare arm: tick.
  const layQ = new T.Quaternion()
      .setFromEuler(new T.Euler(0, 0.5, 0))
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, PI / 2))),
    layAt = LIES.clone().sub(V(0, 0, MID).applyQuaternion(layQ)),
    toeAt = V(SHOULDER[0], TOE.wy, TOE.wz),
    mallet = (at, q) => {
      F.mal = { at, q };
    };
  const pinned = (p) => {
    const u = part(p, 0, 0.1),
      at = V(3.35, 1.1, 1.9).lerp(V(5.0, 0.22, 2.4), u);
    at.y = u < 1 ? at.y + 9 * u * (1 - u) : 0.22;
    F.pin = { at, q: new T.Quaternion().setFromEuler(new T.Euler(14 * u, 0.7, 0)) };
    if (u >= 1) F.pin.q.setFromEuler(new T.Euler(0, 0.7, 0));
  };
  function disarmed(t, p, calm) {
    P.off = 1;
    P.ry = P.rz = 0;
    P.fx = P.fz = 0;
    F.look = F.up = 0;
    pinned(p);
    const fly = part(p, 0, 0.17),
      D = 0.17,
      B2 = 0.25;
    if (fly < 1) {
      const at = V(SHOULDER[0], 1.12, 1.9).lerp(toeAt, fly);
      at.y += 17 * fly * (1 - fly);
      mallet(at, new T.Quaternion().setFromEuler(new T.Euler(-TAU * ease(fly), 0, 0)));
    } else {
      const u = part(p, D + 0.03, 0.31),
        at = toeAt.clone().lerp(layAt, u);
      at.y += 1.6 * u * (1 - u) + 0.0;
      mallet(at, new T.Quaternion().slerp(layQ, ease(u * 1.1)));
    }
    arm({ wy: 4.2, wz: 1.9, wh: 0 }, beat(p, 0, 0.02, 0.05, 0.14));
    arm(HANG, ease((p - 0.04) / 0.1));
    P.rx = -0.14 * beat(p, 0, 0.02, 0.04, 0.1) - 0.1 * beat(p, 0.05, 0.08, 0.13, 0.17);
    F.up = p > 0.03 && p < D ? 1 : 0;
    F.look = p < D ? 0.7 : 0;
    P.pad = 0.14 * beat(p, D - 0.004, D, D + 0.01, D + 0.03);
    P.pk = p < B2 ? rise(p, D + 0.005, B2) : 1 - part(p, 0.34, 0.42) ** 2;
    P.plate = 0.09 * beat(p, D + 0.01, D + 0.03, D + 0.045, D + 0.07);
    const wob = p > B2 ? exp(-(p - B2) * 13) : 0;
    P.bx = 0.3 * sin((p - B2) * 100) * wob;
    P.bz = 0.24 * sin((p - B2) * 88 + 1) * wob;
    P.s = 0.6 * beat(p, B2 - 0.003, B2 + 0.01, B2 + 0.02, 0.36);
    P.y = -0.3 * beat(p, D, D + 0.01, D + 0.02, 0.24) + 0.3 * beat(p, B2, B2 + 0.02, B2 + 0.03, B2 + 0.07);
    P.shake = 1.4 * wob + 1.2 * beat(p, D, D + 0.005, D + 0.01, D + 0.05);
    ground((p - D) / 0.13, 4);
    for (const a of [0, 0.03, 0.06]) ring((p - B2 - a) / 0.09, 3.6);
    const cheer = beat(p, 0.33, 0.36, 0.44, 0.48);
    P.y += 0.35 * cheer * abs(sin(p * 90));
    both({ y: 0.3 * cheer * abs(sin(p * 90)) });
    arm({ wy: 4.6, wz: 1.4, wh: 0 }, cheer);
    const get = beat(p, 0.5, 0.56, 0.6, 0.64),
      tap = beat(p, 0.63, 0.655, 0.67, 0.72);
    arm({ wy: 3.4, wz: 1.2, wh: 0 }, get);
    arm(STUMP, tap);
    P.rx += 0.1 * (get + tap);
    P.pad += 0.05 * beat(p, 0.65, 0.655, 0.66, 0.68);
    P.pk = max(P.pk, beat(p, 0.655, 0.685, 0.69, 0.76));
    ring((p - 0.685) / 0.06, 0.9);
    const c1 = beat(p, 0.715, 0.73, 0.75, 0.765),
      c2 = beat(p, 0.76, 0.775, 0.79, 0.805),
      fr = beat(p, 0.7, 0.72, 0.95, 0.97),
      sh = max(0, sin(t * 6.4)) * fr;
    P.bz += 0.17 * c1 - 0.21 * c2;
    P.bx += 0.05 * sin(t * 30) * (c1 + c2);
    P.rz += 0.05 * c1 - 0.07 * c2 + 0.02 * sin(t * 62) * sh;
    P.y -= 0.08 * (c1 + c2);
    P.s -= 0.12 * c1 + 0.2 * c2;
    const down = part(p, 0.8, 0.955),
      jerk = (floor(down * 4) + ease((down * 4) % 1)) / 4;
    P.s -= DROP * (down >= 1 ? 1 : jerk);
    P.bx += 0.03 * ease((p - 0.95) / 0.02);
    F.mood =
      p < 0.03 ? 'stun' : p < 0.24 ? 'shock' : p < 0.3 ? 'stun' : p < 0.49 ? 'haha' : p < 0.655 ? 'smug' : 'shock';
    F.up = p > 0.03 && p < D ? 1 : p > 0.67 && p < 0.95 ? 1 : p > 0.5 && p < 0.66 ? -0.8 : 0;
    if (p > 0.67) F.brow = 1;
    F.k = p > 0.67 ? 0.75 : 1;
    if (p > 0.72 && p < 0.86) F.look = 0;
  }
  // Under the bell nobody can see him. It hums a little, because he trembles. The rim goes up a hand. Two eyes. Down again. Then, slowly, all of him.
  function surrender(t, p, calm) {
    P.off = 1;
    P.ry = P.rz = 0;
    P.fx = P.fz = 0;
    pinned(1);
    mallet(layAt.clone(), layQ.clone());
    arm(HANG);
    const peek = beat(p, 0.33, 0.42, 0.52, 0.56),
      out = ease((p - 0.66) / 0.2),
      hum = (1 - out) * (1 - 0.8 * peek);
    P.s = -DROP + 1.0 * peek + (DROP - 0.35) * out;
    P.bx = -0.3 * peek + 0.03 * (1 - peek) * (1 - out);
    P.y = -0.22 * (1 - out) - 0.1 * ease((p - 0.88) / 0.08);
    P.rx = 0.05 * (1 - out) + 0.15 * ease((p - 0.88) / 0.08) - 0.05 * peek;
    P.shake = 1.2 * hum * (0.6 + 0.4 * sin(p * 30));
    if (hum > 0.5) for (const o of [0, 0.5]) ring((p * 5 + o) % 1, 1.0 * hum);
    put(0, { w: -0.12 * (1 - out), x: -0.12 * (1 - out) });
    {
      const s = p * 4.8,
        bout = (a, b) => beat(s, a, a + 0.08, b - 0.08, b),
        fear = bout(0.1, 0.62) + bout(0.86, 1.34) + bout(2.7, 3.12) + 0.45 * bout(3.5, 3.95),
        gulp = beat(s, 0.62, 0.7, 0.74, 0.86) + beat(s, 1.34, 1.42, 1.46, 1.58),
        a = t * 62;
      P.rz += 0.024 * sin(a) * fear;
      P.x += 0.03 * sin(a) * fear;
      P.bz += 0.05 * sin(a - 2.4) * fear;
      P.s += 0.09 * gulp;
      P.y -= 0.09 * gulp;
      put(1, { y: 0.09 * abs(sin(a / 2)) * fear, x: -0.1 * (1 - out) });
      const slam = beat(s, 2.66, 2.7, 2.72, 2.9);
      P.y -= 0.16 * slam;
      P.rx += 0.05 * slam;
      const sigh = beat(s, 4.12, 4.32, 4.4, 4.62);
      P.y += 0.16 * beat(s, 3.95, 4.1, 4.12, 4.25) - 0.12 * sigh;
      P.bz += 0.14 * sin((s - 4.1) * 11) * exp(-(s - 4.1) * 2.6) * (s > 4.1 ? 1 : 0);
      P.bx += 0.1 * sigh;
      P.rz += 0.05 * ease((s - 4.1) / 0.3);
    }
    F.mood = p < 0.3 || (p > 0.57 && p < 0.66) ? 'stun' : 'shock';
    F.k = 0.85;
    F.brow = 1;
    F.look = peek > 0.5 ? 0.9 * sin(p * 55) : 0;
    F.up = -0.2 * peek - 0.7 * ease((p - 0.88) / 0.06) + (p > 0.68 && p < 0.84 ? 0.4 : 0);
  }
  // Later, when the fog comes. One soft stroke, and one more. The place on his toe is taken now: it is warm there.
  function helps(t, p, calm) {
    P.pal = 1;
    P.ry = 0;
    P.fx = P.fz = 0;
    F.look = 0.7;
    const st = [0.12, 0.62],
      dip = beat(p, 0.0, 0.05, 0.06, 0.12) + beat(p, 0.5, 0.55, 0.56, 0.62),
      a = sin(TAU * p);
    P.y = -0.13 * dip;
    P.rz = 0.045 * a - 0.02;
    P.bz = 0.16 * sin(TAU * p - 0.9);
    P.pk = beat(p, 0.06, 0.12, 0.13, 0.32) + beat(p, 0.56, 0.62, 0.63, 0.82);
    P.s = 0.07 * (beat(p, 0.12, 0.14, 0.15, 0.25) + beat(p, 0.62, 0.64, 0.65, 0.75));
    P.off = 1;
    arm(HANG);
    P.wz = 0.1;
    F.pin = { at: V(-3.6, 0.22, 1.3), q: new T.Quaternion().setFromEuler(new T.Euler(0, 0.5, 0)) };
    {
      const lie = new T.Quaternion()
        .setFromEuler(new T.Euler(0, -0.9, 0))
        .multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, PI / 2)));
      mallet(V(-3.3, 0.84, -0.9).sub(V(0, 0, MID).applyQuaternion(lie)), lie);
    }
    P.rx = 0.09;
    for (const c of st) {
      ring((p - c) / 0.4, 3.4);
      ring((p - c - 0.07) / 0.4, 2.6);
    }
    P.py = 0.05 * abs(sin(TAU * p * 2));
    F.mood = dip > 0.2 ? 'blink' : 'chuckle';
    if (F.mood === 'blink') F.mood = 'chuckle';
    F.up = p > 0.1 && p < 0.3 ? 0.7 : -0.8;
    F.brow = 0.6;
  }
  // ---- knocked out: the puck will not stop. Up, ding, down, up, DING, faster and faster, till the bell goes off like a rocket.
  const DINGS = [0.12, 0.24, 0.35, 0.45, 0.54, 0.62];
  function alarm(t, p, calm) {
    p /= KP;
    if (p > BURST) t = P.t = 0;
    const u = clamp01(p / BURST);
    P.ry = P.rz = 0;
    P.fx = P.fz = 0;
    go(p, [
      [0.05, { rx: -0.2 }, 'out'],
      [0.12, { rx: 0 }],
    ]);
    let i = 0;
    while (i < 5 && p > DINGS[i]) i++;
    const a = i ? DINGS[i - 1] : 0,
      b = DINGS[i],
      w = part(p, a, b);
    P.pk = p < DINGS[5] ? (i ? abs(cos(PI * w)) : ease(w)) : 1;
    const kick = DINGS.reduce((s, d) => s + (p > d ? exp(-(p - d) * 22) : 0), 0);
    P.s = 0.5 * kick * (0.5 + u) - 0.6 * beat(p, 0.62, 0.66, 0.67, 0.7) + 1.6 * part(p, 0.68, BURST);
    P.y = 0.28 * kick * u + 0.0;
    both({ y: 0.2 * kick * u });
    P.rz = 0.12 * sin(t * 24) * u;
    P.rx += 0.07 * sin(t * 19) * u;
    P.bx = 0.32 * sin(t * 27) * u;
    P.bz = 0.3 * cos(t * 23) * u;
    P.x = 0.25 * sin(t * 15) * u;
    P.fx = P.x;
    arm(
      { wy: 3.4 + 1.2 * sin(t * 17), wz: 1.9 + 0.4 * cos(t * 14), wh: -0.9 + 0.7 * sin(t * 15) },
      ease((p - 0.12) / 0.1),
    );
    P.shake = 0.4 + u;
    P.crack = (p > 0.35) + (p > 0.45) + (p > 0.54);
    P.plate = 0.03 * P.crack;
    P.key = -12 * u;
    DINGS.forEach((d) => ring((p - d) / 0.12, 2.6));
    if (F.waves.length > 4) F.waves.length = 4;
    F.mood = p < 0.08 ? 'stun' : p < 0.6 ? 'chatter' : 'shock';
    F.up = 1;
    F.glow = 0.5 * u;
    P.boom = p > BURST ? (p - BURST) * 2.7 : -1;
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
    hull = hulls(J),
    keyAt = J.key.position.clone(),
    keyTurn = J.key.rotation.clone(),
    Z = V(0, 0, 1);
  function armTo(wy) {
    const body = J.body;
    v.set(P.x + SHOULDER[0], wy, (P.fz ?? P.z) + P.wz).applyMatrix4(M.copy(body.matrix).invert());
    const dy = v.y - SHOULDER[1],
      dz = v.z - SHOULDER[2],
      far = max(0.5, min(2 * BONE - 0.01, hypot(dy, dz))),
      A = atan2(-dz, -dy),
      g = acos(far / (2 * BONE));
    J.upper.position.set(...SHOULDER);
    J.upper.rotation.set(A + g, 0, 0);
    J.fore.position.set(0, -BONE, 0);
    J.fore.rotation.set(-2 * g, 0, 0);
    J.mallet.position.set(0, -BONE, 0);
    J.mallet.rotation.set(P.wh - body.rotation.x - (A - g), 0, 0);
    J.pin.position.set(0, -BONE, 0);
    J.pin.rotation.set(0, 0, 0);
    J.upper.updateMatrix();
    J.fore.updateMatrix();
    J.mallet.updateMatrix();
    J.pin.updateMatrix();
    M.multiplyMatrices(body.matrix, J.upper.matrix).multiply(J.fore.matrix); // the lower arm on the floor
  }
  const under = (n, m) => {
    m.decompose(v, q, w);
    return v.y + lowest(hull(n), q, w);
  };
  function apply() {
    const t = P.t,
      wob = P.shake * P.calm,
      body = J.body,
      boom = P.boom >= 0;
    body.rotation.set(
      P.rx + G.rx.x + 0.01 * wob * sin(t * 97),
      P.ry + 0.01 * wob * sin(t * 71),
      P.rz + G.rz.x + 0.01 * wob * sin(t * 83),
      'YXZ',
    );
    body.position.set(P.x, max(STAND + P.y + G.y.x, 0.01 - lowest(hull('body'), body.quaternion, v)), P.z);
    body.updateMatrix();
    J.plate.position.set(PLATE[0], PLATE[1], PLATE[2] + max(0, G.plate.x) + P.plate);
    J.plate.rotation.set(-0.5 * G.plate.x + P.plate, 0, 0.6 * P.plate);
    J.key.position.copy(keyAt);
    J.key.rotation.set(keyTurn.x, keyTurn.y, P.key + wound + G.key.x);
    // The mast in two stages, the puck on it, the bell on top. Over his face the bell has hardly any room to swing.
    const s = max(-DROP, P.s + (P.s > -DROP + 0.02 ? G.s.x : 0)),
      room = P.off && P.bx < -0.02 ? 0.35 : P.off && P.bx > 0.05 ? 0.1 : mix(0.035, 0.45, ease((s + 1.0) / 0.7));
    for (const n of ['mast', 'sleeve', 'puck', 'pad']) J[n].quaternion.identity();
    J.mast.position.set(0, MAST + s, 0);
    J.sleeve.position.set(0, SLEEVE + max(s, -0.35), 0);
    J.bell.position.set(0, 0, 0);
    J.bell.rotation.set(
      max(-room, min(room, P.bx + G.bx.x + 0.02 * wob * sin(t * 91))),
      0,
      max(-room, min(room, P.bz + G.bz.x)),
    );
    J.puck.position.set(0, 0.45 + clamp01(P.pk) * (MAST + s - 0.62 - 0.45), 0);
    stand({ J, P, hip: HIP, ankle: ANKLE, rod: ROD, sole: SOLES });
    J.pad.position.set(PAD[0], PAD[1] - P.pad, PAD[2]);
    let wy = P.wy;
    armTo(wy);
    if (!P.off)
      for (let n = 0; n < 4; n++) {
        M2.multiplyMatrices(M, J.mallet.matrix);
        const low = under('mallet', M2);
        if (low > -0.002) break;
        wy -= low;
        armTo(wy);
      }
    if (!P.off) {
      M2.multiplyMatrices(M, J.pin.matrix);
      const low = under('pin', M2);
      if (low < 0) armTo(wy - low);
    }
    if (F.mal) {
      q.copy(F.mal.q);
      w.copy(F.mal.at);
      const low = w.y + lowest(hull('mallet'), q, v);
      if (low < 0) w.y -= low;
      M2.compose(w, q, ONE);
      q2.setFromRotationMatrix(M);
      M.clone().invert().multiply(M2).decompose(J.mallet.position, J.mallet.quaternion, v);
    }
    if (F.pin) {
      q.copy(F.pin.q);
      w.copy(F.pin.at);
      const low = w.y + lowest(hull('pin'), q, v);
      if (low < 0) w.y -= low;
      M2.compose(w, q, ONE);
      M.clone().invert().multiply(M2).decompose(J.pin.position, J.pin.quaternion, v);
    }
    me.waves.forEach((mesh, i) => {
      const o = F.waves[i],
        j = J['wave' + i];
      mesh.visible = !!o && !boom;
      j.position.set(0, 1, 0);
      j.quaternion.identity();
      j.scale.setScalar(0.1);
      if (!o) return;
      const d = 1 - (1 - o.age) ** 1.6;
      if (o.low) {
        j.position.set((P.fx ?? P.x) + 2.5, 0.08, (P.fz ?? P.z) + 1.3);
        j.quaternion.setFromUnitVectors(Z, UPQ);
        {
          const k = 0.5 + (o.r - 2.3) * d;
          j.scale.setScalar(k);
          j.position.y = 0.04 * k + 0.01;
        }
      } else {
        M2.multiplyMatrices(body.matrix, J.mast.matrix.compose(J.mast.position, J.mast.quaternion, ONE));
        j.position.set(0, -1.6, 0).applyMatrix4(M2);
        j.quaternion.setFromUnitVectors(Z, UPQ);
        j.scale.setScalar(1.95 + o.r * d);
      }
      mesh.material.opacity = 0.9 * (1 - o.age) ** 1.2;
    });
    me.pal.visible = P.pal > 0 && !boom;
    if (P.pal) {
      v.copy(J.bootL.position);
      J.pal.position.set(v.x + PAD[0], v.y + PAD[1] + P.py, v.z + PAD[2]);
      J.pal.rotation.set(0, -0.5, 0.08 * sin(t * PI));
    }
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
  const PIECES = {
    body: [-3.2, 3, -2.6, 3],
    plate: [-5, 7, 2.6, 6],
    key: [-3, 7, -4, 8],
    sleeve: [1.5, 6, -2, 5],
    mast: [-2, 9, 1.5, 4],
    puck: [3, 8, 2.5, 7],
    bell: [0.6, 13, 6, 1.6],
    upper: [3.6, 5, -1, 5],
    fore: [4.4, 7, 1, 6],
    mallet: [4.6, 6, -0.6, 4],
    pin: [5, 8, 1, 8],
    bootL: [2.4, 4, 2.2, 4],
    bootR: [-3.6, 6, 3.4, 6],
    legL: [1.5, 8, -2, 7],
    legR: [-2.5, 8, -2, 7],
  };

  const KEEP = ['t', 'calm', 'off', 'boom', 'pal', 'crack', 'dizzy'];
  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      key = k + (s.mode ?? '') + (s.extra?.act ?? ''),
      old = P;
    aim(s);
    if (key !== wasK || t < wasT) {
      from =
        k !== 'strike' && k !== 'die' && t >= wasT && t - wasT < 0.12 && old.boom < 0 && old.off === P.off ? old : null;
      start = t;
    }
    wasK = key;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0) {
      for (const n of ['rx', 'ry', 'key']) from[n] -= TAU * round((from[n] - P[n]) / TAU);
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
    },
    clink = (on, r, o) => me.fx?.emit('clink', { on, x: 0, y: 0, z: 0, dir: [0, 0, 1], r, ...o }),
    sparks = (on, n = 10, o) => me.fx?.emit('sparks', { on, x: 0, y: 0, z: 0, n, speed: 3.5, ...o });
  const toe = (r, n = 6) => {
      jolt(2 * r);
      sparks(J.pad, 8 * r, { y: 0.1 });
      puff(n, 0.24, { x: P.x + 2.55, z: P.z + 1.4 });
      if (r > 0.6) me.fx?.emit('slam', { on: me.root, x: P.x + 2.5, y: 0.03, z: P.z + 1.3, r });
    },
    dong = (r) => {
      jolt(r);
      G.bx.v -= 3 * r;
      G.bz.v += 2.4 * r;
      clink(J.bell, r, { y: -1.2, z: 1.7 });
    },
    pound = () => {
      jolt(2.5);
      puff(8, 0.26, { x: P.x + 2.55, z: P.z + 3.0 });
      me.fx?.emit('slam', { on: me.root, x: P.x + 2.55, y: 0.03, z: P.z + 3.0, r: 1.3 });
    };
  const EVENTS = [
    ...[0.3, 0.42].map((a) => ['wind', a, () => jolt(0.5)]),
    ['strike', HIT, () => toe(1.5, 10)],
    ['strike', TOP, () => dong(1.4)],
    ['recover', 0.25, () => jolt(2)],
    ['recover', 0.346, () => (puff(3, 0.18, { x: P.x - 0.8 }), dong(0.35))],
    ['recover', 0.482, () => (puff(9, 0.26, { x: P.x }), dong(1))],
    ...[0.55, 0.646, 0.741, 0.837].map((a) => ['recover', a, () => dong(0.22)]),
    ['recover', 0.945, () => toe(0.4, 4)],
    ['striketry', TRY[0], pound],
    ['striketry', TRY[1], pound],
    ['striketry', TRY[2], () => toe(1.2, 7)],
    ['striketry', 0.86, () => dong(0.8)],
    ['recovertry', 0.72, () => puff(3, 0.16)],
    ...[0.31, 0.61, 0.89].map((a) => ['fume', a, () => (toe(0.5, 4), dong(0.5))]),
    ['ouch', 0.1, () => dong(0.6)],
    ['gasp', 0.12, () => dong(0.3)],
    [
      'actdisarmed',
      0.004,
      () => {
        jolt(3);
        sparks(J.pin, 20, { x: 0.8 });
        clink(J.pin, 0.7, { x: 0.8 });
      },
    ],
    ['actdisarmed', 0.17, () => toe(1.4, 8)],
    ['actdisarmed', 0.25, () => dong(1.2)],
    ['actdisarmed', 0.3, () => puff(5, 0.2, { x: 3.4, z: 3.8 })],
    ['actdisarmed', 0.68, () => clink(J.bell, 0.25, { y: -1.0, z: 1.7 })],
    ['actdisarmed', 0.955, () => jolt(1.5)],
    [
      'actsurrender',
      0.56,
      () => {
        jolt(2);
        clink(J.bell, 0.35, { y: -2.0, z: 1.7 });
      },
    ],
    ...[0.12, 0.62].map((a) => [
      'acthelps',
      a,
      () => {
        G.bz.v += a < 0.5 ? 1.2 : -1.2;
      },
    ]),
    ...[0.12, 0.24, 0.35, 0.45, 0.54, 0.62].map((a, i) => [
      'die',
      a * KP,
      () => {
        dong(0.6 + 0.12 * i);
        sparks(J.body, 6, { y: 3.3 });
        if (i > 1)
          me.fx?.emit('chips', {
            on: J.plate,
            x: 0.7 - 0.4 * i,
            y: 0.6 - 0.3 * i,
            z: 0.1,
            n: 4 + i,
            colors: ['red', 'yellow'],
          });
      },
    ]),
    ...[
      [1.45, 1.2, 9],
      [2.0, 0.45, 4],
    ].map(([a, k, n]) => [
      'die',
      (BURST * 2.7 + a) / KO,
      () => {
        sparks(J.bell, n * 2, { y: -1.5 });
        puff(n, 0.24, { x: J.bell.position.x, z: 1 });
      },
    ]),
    [
      'die',
      BURST * KP,
      () => {
        const o = { on: me.root, x: 0, y: 4, z: 0 };
        clink(me.root, 1.8, { y: 4, z: 1.5 });
        me.fx?.emit('chips', { ...o, n: 34, speed: 6.5, size: 0.09, colors: ['red', 'red', 'blue', 'blue', 'yellow'] });
        me.fx?.emit('sparks', { ...o, n: 22, speed: 6, spread: 1 });
        puff(9, 0.34, { y: 4, speed: 4 });
      },
    ],
  ];
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    turned = new T.Quaternion(),
    root = V(),
    rootWas = V();
  let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm;
      J.mast.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.mast.matrixWorld).divideScalar(size);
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
      const az = max(-60, min(60, -acc.z)),
        ax = max(-60, min(60, acc.x));
      run(G.rx, dt, P.rx, az * 0.05);
      run(G.rz, dt, P.rz, ax * 0.05);
      run(G.bx, dt, P.bx + P.rx, az * 0.25);
      run(G.bz, dt, P.bz + P.rz, ax * 0.25);
      run(G.s, dt, P.s, 0);
      run(G.y, dt, P.y);
      run(G.key, dt, P.key);
      run(G.plate, dt, 0);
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
