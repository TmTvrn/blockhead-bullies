// How Magma moves. Everything comes from his engine: the crank turns, the rods push, and every cylinder that fires gives him a kick the
// other way, so he never stands still. aim() turns a state into plain numbers, apply() turns numbers and springs into joints.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { course, makeLoose, rev } from '../../kit/acting/loose.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { ANKLE, HINGE, HIP, KICK, MID, MOUTH, PIN, REST, SHIN, SHOULDER, STOUT, THIGH, slider } from './model.js';
import { weld } from '../../kit/weld.js';
const { exp, floor, hypot, sqrt } = Math,
  TAU = 2 * PI,
  U = 1 / SCALE,
  RAD = PI / 180,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k;
export const CARD = {
  name: 'Magma',
  line: 'A hot rod without the car: he cannot even idle quietly.',
  weapon: 'Revs up, holds his breath, then his two cylinders lob lava by turns, in a gallop.',
  tool: 'Knock off the brass clamp on the outside of each cylinder: cap and glass fly, and a bare piston is left.',
  helps: 'Sits down and holds two warm pistons over little ones who shiver, a stove with hands.',
  size: [1.4, 2.85, 11],
};
const act = (what, time, o = {}) => [['act', time, { extra: { act: what }, ...o }]];
export const REEL = {
  'Fire in order!': [
    ['notice', 0.5],
    ['wind', 2.0],
    ['strike', 1.6],
    ['recover', 3.8],
  ],
  'Ground pound': act('pound', 2.2),
  Walk: [['idle', 2.6, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 1.9]],
  Gasp: [['gasp', 0.7]],
  Panic: [['panic', 1.4]],
  Fume: [['fume', 0.95]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 1.9, { hit: 1 }]],
  Disarmed: act('disarmed', 6.5),
  Surrender: act('surrender', 4.4),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  'Knocked out': [['die', 2]],
};
// Crank angles at which each cylinder fires, once a turn. His throws stand opposite and his cylinders in a V: long, short, long, short. A gallop.
const FIRE = [REST[0], REST[1] + PI],
  ORDER = [0, 1, 0, 1],
  SHOTS = [0.04, 0.26, 0.36, 0.55],
  FLIGHT = 0.4,
  ROUND = TAU,
  IDLE = 1.3 * TAU;
const STRIDE = 1.5,
  STAND = 0.58,
  WALK = 4.1,
  STANCE = 1.12,
  UPRIGHT = 0.02,
  REACH = THIGH + SHIN - 0.03,
  POUND = 0.53,
  LOST = [0.1, 0.52],
  BURST = 0.36;
const turns = {
  wind: rev(
    (p) =>
      (0.5 +
        3.5 * beat(p, 0.17, 0.23, 0.26, 0.38) +
        4.5 * beat(p, 0.38, 0.44, 0.48, 0.58) +
        6.5 * ease((p - 0.56) / 0.25)) *
        (1 - ease((p - 0.85) / 0.05)) +
      0.02,
    38,
    -50 * RAD,
  ),
  strike: course(
    [
      [0, -50],
      [SHOTS[0], -34],
      [SHOTS[1], 214],
      [SHOTS[2], 326],
      [SHOTS[3], 574],
      [0.75, 780],
      [1, 960],
    ].map(([p, a]) => [p, a * RAD]),
  ),
  recover: course(
    [
      [0, 960],
      [0.05, 1050],
      [0.085, 1100],
      [0.115, 1062],
      [0.14, 1076],
      [0.16, 1072],
      [0.4, 1072],
      [0.445, 1262],
      [0.475, 1196],
      [0.5, 1208],
      [0.615, 1208],
      [0.655, 1450],
      [0.72, 1760],
      [1, 2410],
    ].map(([p, a]) => [p, a * RAD]),
  ),
  pound: rev(
    (p) => 0.6 + 3 * ease(p / 0.3) * (1 - ease((p - 0.4) / 0.08)) + 5 * beat(p, POUND - 0.02, POUND, POUND + 0.05, 0.8),
    40,
    0,
  ),
  disarmed: course(
    [
      [0, 0],
      [LOST[0], 700],
      [0.13, 800],
      [LOST[1], 2320],
      [0.56, 2420],
      [0.62, 2440],
      [0.66, 2440],
      [1, 3300],
    ].map(([p, a]) => [p, a * RAD]),
  ),
  surrender: course(
    [
      [0, 0],
      [0.05, 90],
      [0.09, 110],
      [0.68, 380],
      [1, 900],
    ].map(([p, a]) => [p, a * RAD]),
  ),
  helps: (p) => p * 4 * TAU,
  die: course(
    [
      [0, 0],
      [0.08, 420],
      [0.13, 520],
      [0.17, 500],
      [0.22, 640],
      [0.26, 600],
      [0.32, 660],
      [1, 662],
    ].map(([p, a]) => [p, a * RAD]),
  ),
};
export function makeActing(me) {
  weld(me);
  for (const i of [0, 1]) me.joints['cyl' + i].userData.follows = 'head' + i; // no sparks from a barrel without its head, see kit/burst.js
  const J = me.joints,
    live = (me.live = { smoke: [0, 0], puff: [0, 0], dizzy: 0 }),
    loose = makeLoose(me, 'all', [
      'body',
      'crank',
      'bank0',
      'bank1',
      'cyl0',
      'cyl1',
      'head0',
      'head1',
      'exhR',
      'exhL',
      'kick',
      'thigh0',
      'thigh1',
      'shin0',
      'shin1',
      'foot0',
      'foot1',
    ]);
  const fresh = () => ({
    x: 0,
    y: UPRIGHT,
    z: 0,
    rx: -0.03,
    ry: 0,
    rz: 0,
    tip: 0,
    t0: 0,
    t1: 0,
    hop: 0,
    a0: 0,
    a1: 0,
    f0: 0,
    f1: 0,
    h0: 0.75,
    h1: 0.75,
    l0: 1,
    l1: 1,
    k0: 1,
    k1: 1,
    run: 1,
    kick: 0.42,
    peg: 0,
    fl0: 0,
    fl1: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    p0: 0,
    w0: 0,
    r0: 0,
    x1: 0,
    y1: 0,
    z1: 0,
    p1: 0,
    w1: 0,
    r1: 0,
  });
  let P = fresh(),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    phi = 0,
    rev = 0,
    slip = 0,
    base = 0,
    shown = 0,
    wayWas = '',
    timeWas = -9,
    speed = null,
    plain = false,
    lastFire = null,
    wasP = 0,
    winks = 0;
  const G = {
    rx: spring(15, 0.2, 0.25, 0.2),
    rz: spring(15, 0.2, 0.25, 0.2),
    y: spring(20, 0.25, 0.2, 0.15),
    tip: spring(34, 0.16, 0.35, 0.16),
    exh: [spring(30, 0.1, 0, 0.2), spring(33, 0.1, 0, 0.2)],
    arm: REST.map((_, i) => spring(19 + i, 0.18, 0.5, 0.3)),
    flap: REST.map((_, i) => spring(36 + 3 * i, 0.14, 0.6, 1.4)),
    slosh: REST.map((_, i) => spring(17 + i, 0.16, 0, 0.25)),
    kick: spring(40, 0.15, 0, 0.3),
  };
  const put = (i, z, y = 0, pitch = 0, x = 0, yaw = 0, roll = 0) => {
    P['x' + i] = x;
    P['y' + i] = max(0, y);
    P['z' + i] = z;
    P['p' + i] = pitch;
    P['w' + i] = yaw;
    P['r' + i] = roll;
  };
  const arms = (out, twist = 0) => {
      P.a0 = -out + twist;
      P.a1 = out + twist;
    },
    flaps = (k) => {
      for (let i = 0; i < 2; i++) P['f' + i] = k;
    },
    heat = (k) => {
      for (let i = 0; i < 2; i++) P['h' + i] = k;
    },
    fire = (k) => {
      P.fl0 = P.fl1 = k;
    };
  // Seconds of crank angle since cylinder i fired, as a blow that dies away.
  const blow = (i, wide = 1.1) => exp(-((((phi - FIRE[i]) % ROUND) + ROUND) % ROUND) / wide) * P['k' + i];

  // A swagger: chest out, shoulders rolling, toes up. A sole on the floor goes back exactly as fast as he goes forward.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      a = min(0.95, (v * STAND) / STRIDE / 2),
      up = min(1, m * 1.4);
    for (let i = 0; i < 2; i++) {
      const u = (((t * STRIDE + i / 2) % 1) + 1) % 1;
      if (u < STAND) put(i, a * (1 - (2 * u) / STAND));
      else {
        const s = (u - STAND) / (1 - STAND);
        put(
          i,
          -a * cos(PI * s),
          0.42 * up * sin(PI * s),
          up * (0.5 * sin(PI * min(1, s * 1.5)) * (1 - s) - 0.45 * sin(PI * s) * s),
        );
      }
    }
    const q = (t * STRIDE - STAND / 2) * TAU;
    P.x = sides[0] * 0.2 * up * cos(q);
    P.rz -= sides[0] * 0.1 * up * cos(q - 0.35);
    P.ry += 0.13 * up * sin(q);
    P.y += -0.06 * up + 0.1 * up * abs(cos(q));
    P.rx += -0.07 * up + 0.03 * up * cos(2 * q);
    arms(0.06 * up, 0.17 * up * sin(q));
    P.fl0 += 0.12 * up * max(0, sin(q));
    P.fl1 += 0.12 * up * max(0, -sin(q));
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
    extra = NONE,
  }) {
    P = fresh();
    extra = extra ?? NONE;
    const F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 },
      calm = reduce ? 0.35 : 1;
    let way = null,
      rate = IDLE,
      join = 0;
    rev = 0;
    P.w0 = -0.2;
    P.w1 = 0.2;
    P.y += 0.03 * sin(t * 2.1) * calm;
    P.rz = 0.03 * sin(1.3 * t) * calm;
    P.x = -0.05 * sin(1.3 * t) * calm;
    walk(t, m);
    if (m > 0) rate = IDLE * 1.5;
    const f = feel(t, k, p, { extra, reduce, yaw, mode }, 11);
    if (k === 'wind') {
      way = 'wind';
      join = 0.5;
      wind(t, p, F, calm);
    } else if (k === 'strike') {
      way = 'strike';
      strike(t, p, F, calm);
    } else if (k === 'recover') {
      way = 'recover';
      recover(t, p, F, calm);
    } else if (k === 'die') {
      way = 'die';
      join = 0.15;
      die(t, p, F, calm);
    } else if (k === 'act' && turns[extra.act]) {
      way = extra.act;
      join = 0.08;
      ({ pound, disarmed, surrender, helps })[extra.act](t, p, F, calm);
    } else if (k === 'laugh') {
      // Every ha is a burst of revs. It twists him to one side, and his outer cylinders slap his hips.
      const ha = f.ha;
      rate = IDLE * 3.2;
      rev = 0.6 * ha;
      P.rz = -0.13 * ha + 0.04 + 0.05 * sin(t * 3.7);
      P.rx = -0.2 * f.back + 0.13 * (1 - f.back);
      P.y += 0.12 * ha - 0.12;
      arms(0.62 * (1 - ha) + 0.05);
      flaps(0.7 * ha);
      fire(0.2 + 0.9 * ha);
      P.tip = 0.12 * ha;
      put(0, 0.1, 0.34 * max(0, sin(t * 11)), -0.3 * max(0, sin(t * 11)), 0, -0.25);
      F.mood = f.mood;
      F.up = 0.5 * f.back;
      F.glow = 0.3 * ha;
    } else if (k === 'gasp') {
      // His heart stops. Both lids stand open.
      const up = beat(p, 0, 0.14, 0.62, 1);
      rate = 0;
      rev = 1.2 * ease(p / 0.16) + 3.4 * ease((p - 0.62) / 0.38);
      P.run = 1 - up;
      P.y += 0.22 * up;
      P.rx = -0.2 * up;
      arms(-0.16 * up);
      flaps(1.25 * up);
      heat(0.75 - 0.45 * up);
      fire(0.16 * (1 - up));
      P.kick += 0.4 * up;
      F.mood = 'shock';
      F.brow = 0.9 * up;
      F.look = f.look;
      for (let i = 0; i < 2; i++) put(i, 0, 0, 0, -sides[i] * 0.22 * up, sides[i] * (0.2 - 0.35 * up));
    } else if (k === 'panic') {
      // Overheated: he runs on the spot with steam under every lid.
      rate = IDLE * 5;
      heat(1.7);
      fire(0.5 + 0.4 * sin(t * 23));
      for (let i = 0; i < 2; i++) {
        const s = sin(t * 26 + i * PI);
        put(i, 0.3 * max(0, s) * calm, 0.32 * max(0, s) * calm, 0.3 * max(0, s) * calm, 0, sides[i] * 0.2);
      }
      for (let i = 0; i < 2; i++) P['f' + i] = 0.5 + 0.4 * sin(t * 31 + i * 1.9);
      arms(0.12 + 0.3 * sin(t * 17), 0.2 * sin(t * 13));
      P.steam = 0.7;
      P.ry = 0.3 * sin(t * 9) * calm;
      P.rz = 0.06 * sin(t * 26);
      F.mood = f.mood;
      F.look = f.look;
      F.brow = 1;
      F.glow = 0.4;
    } else if (k === 'fume') {
      // Three short revs, a stamp and a flame with each.
      const up = f.hop / 0.26;
      rate = IDLE * 2.6;
      P.y += 0.2 * up - 0.18 * max(0, f.squash * 5);
      put(0, 0.1, 0.7 * up, -0.2 * up, 0, -0.2);
      P.x = 0.25 * beat(p, 0, 0.1, 0.9, 1);
      P.rz -= 0.08 * up;
      fire(0.2 + 1.1 * max(0, f.squash * 5.5));
      heat(1.2);
      arms(0.25 * up - 0.1);
      P.rx = f.lean;
      F.mood = f.mood;
      F.brow = -0.8;
      F.glow = 0.4;
    } else if (k === 'notice') {
      const up = beat(p, 0.02, 0.2, 0.45, 0.8);
      rate = 0;
      rev = IDLE * 0.5 * (p + 1.5 * ease((p - 0.4) / 0.6));
      P.y += 0.18 * up;
      P.rx -= 0.1 * up;
      arms(-0.14 * up + 0.2 * ease((p - 0.5) / 0.3));
      flaps(0.9 * up);
      fire(0.16 + 0.9 * beat(p, 0.45, 0.55, 0.65, 1));
      F.mood = p < 0.42 ? 'shock' : 'smug';
    } else if (k === 'ouch' || k === 'stun') {
      const down = k === 'ouch' ? 0 : ease(p / 0.12) * (1 - ease((p - 0.82) / 0.16)),
        hit = beat(p, -0.02, 0.05, k === 'ouch' ? 0.25 : 0.08, k === 'ouch' ? 1 : 0.2);
      P.rx = -0.32 * hit * cos(extra.from || 0) - 0.05 * down;
      P.rz += 0.3 * hit * sin(extra.from || 0);
      P.z = -0.3 * hit;
      flaps(0.8 * hit);
      arms(0.3 * hit);
      P.tip = 0.25 * hit;
      F.mood = 'stun';
      if (down) {
        // Dazed: the crank rocks to and fro and never gets over the top. All of him goes round like a top.
        const u = p * 1.9;
        rate = 0;
        rev = IDLE * 0.15 * sin(u * 9) * down;
        P.run = 1 - 0.7 * down;
        P.rz += 0.17 * sin(u * 5) * down;
        P.rx += 0.15 * cos(u * 5) * down;
        P.x = -0.25 * sin(u * 5) * down;
        P.z += -0.2 * cos(u * 5) * down;
        P.y -= 0.22 * down;
        arms(0.5 * down, 0.3 * sin(u * 5 - 0.8) * down);
        P.f0 = 0.6 * down * max(0, sin(u * 9));
        P.f1 = 0.5 * down * max(0, -sin(u * 9));
        heat(0.4);
        fire(0.05);
        P.dizzy = down;
        F.mood = p < 0.32 ? 'stun' : 'dazed';
        F.look = sin(u * 5) * down;
        F.up = cos(u * 5) * down;
        for (let i = 0; i < 2; i++) put(i, 0, 0, 0, sides[i] * 0.12 * down, sides[i] * (0.2 - 0.5 * down));
      }
    } else if (k === 'sleep') {
      rate = IDLE * 0.3;
      P.y -= 0.3;
      P.tip = 0.35;
      heat(0.35);
      fire(0);
      arms(0.6);
      F.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      rate = IDLE * 4;
      for (let i = 0; i < 2; i++) put(i, 0.5 * sin(t * 15 + i * PI), 0.8, -0.5, 0, 0);
      P.hop = k === 'held' ? 0.4 : 0;
      P.air = 1;
      F.mood = f.mood;
    } else if (k === 'idle' && extra.calm) rate = fidget(t, F, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle') {
      P.rx -= 0.2 * clamp01(flash);
      P.f0 += 0.4 * clamp01(flash);
    }
    Object.assign(P, { F, t, calm, rate, way, join, p });
  }

  function wind(t, p, F, calm) {
    // Two feet planted, two warm-up revs, one long climb. Then he holds his breath, and it is quiet.
    const b1 = beat(p, 0.17, 0.23, 0.26, 0.38),
      b2 = beat(p, 0.38, 0.44, 0.48, 0.58),
      up = ease((p - 0.56) / 0.25),
      hush = ease((p - 0.85) / 0.05),
      wide = 0.26;
    put(0, 0.15 * ease(p / 0.08), 0.4 * beat(p, 0, 0.04, 0.05, 0.09), 0, -wide * ease(p / 0.08), -0.3);
    put(
      1,
      0.15 * ease((p - 0.09) / 0.08),
      0.4 * beat(p, 0.09, 0.13, 0.14, 0.18),
      0,
      wide * ease((p - 0.09) / 0.08),
      0.3,
    );
    /* a rev to the right, a bigger one to the left, then he rears with the barrels flung wide, and drops behind them: both mouths look at you */ const rear =
      up * (1 - hush);
    P.y -= 0.12 * ease(p / 0.18) - 0.1 * rear + 0.42 * hush + 0.12 * (b1 + b2);
    P.rz = -0.24 * b1 + 0.28 * b2 + 0.03 * sin(t * 31) * rear * calm;
    P.x = 0.3 * b1 - 0.34 * b2;
    P.ry = 0.2 * b1 - 0.24 * b2;
    P.rx = -0.05 - 0.05 * (b1 + b2) - 0.26 * rear + 0.1 * hush;
    P.tip = 0.72 * hush;
    arms(0.3 * b1 + 0.36 * b2 + 0.62 * rear - 0.3 * hush);
    heat(0.75 + 0.5 * (b1 + b2) + 1.1 * up + 0.7 * hush);
    fire(0.16 + 0.9 * (b1 + b2) + 1.0 * up * (1 - hush));
    flaps(0.12 * up * abs(sin(t * 40)) * (1 - hush));
    P.run = 1 + 0.6 * up - 1.6 * hush;
    P.shake = 0.5 * up * (1 - hush) + 0.25 * hush;
    F.mood =
      p < 0.17
        ? 'smug'
        : p < 0.56
          ? b1 + b2 > 0.4
            ? 'haha'
            : 'smug'
          : hush > 0.5
            ? 'grit'
            : p < 0.7
              ? 'grit'
              : 'manic';
    F.brow = -0.8 * up;
    F.glow = 0.35 * (b1 + b2) + 0.7 * up;
  }
  function strike(t, p, F, calm) {
    put(0, 0.15, 0, 0, -0.26, -0.3);
    put(1, 0.15, 0, 0, 0.26, 0.3);
    P.y -= 0.2;
    P.y -= 0.34 * (1 - ease(p / 0.05));
    P.tip = mix(0.72, 0.42, ease(p / 0.04));
    P.rx = mix(0.02, 0.04, ease(p / 0.2));
    arms(mix(-0.3, 0.05, ease(p / 0.04)));
    heat(1.9);
    P.run = 0.3;
    fire(0.5);
    SHOTS.forEach((s, n) => {
      const i = ORDER[n],
        x = p - s,
        a = REST[i],
        sec = x * 1.6,
        kick = x < 0 ? 0 : (n === 3 ? 1.6 : 1) * ease(sec / 0.04) * (1 - ease((sec - 0.05) / (n === 3 ? 0.26 : 0.15))),
        load = beat(x, -0.09, -0.01, 0, 0.02),
        side = sin(a);
      if (x > -0.1) {
        P['l' + i] =
          n < 2
            ? x < 0
              ? 1
              : max(0.15, 1 - x / 0.015, ease((x - 0.12) / 0.14))
            : x < 0
              ? P['l' + i]
              : max(0.1, 1 - x / 0.015);
        P['h' + i] = x < 0 ? 1.9 + 1.2 * load : n < 2 ? 0.8 + 1.1 * ease((x - 0.12) / 0.14) : 0.8;
      }
      P['f' + i] += 1.6 * beat(sec, -0.025, 0, 0.21, 0.25) + 0.4 * load * abs(sin(t * 60));
      // Away from the shot, down into the knees, and that shoulder thrown back.
      P.rx -= 0.2 * kick - 0.05 * load;
      P.rz += 0.14 * side * kick;
      P.x -= 0.3 * side * kick;
      P.y -= 0.2 * kick;
      P.z -= 0.3 * kick;
      P['t' + i] -= 0.3 * kick;
      P.tip -= 0.1 * kick;
      P.ry += 0.09 * Math.sign(a) * kick;
      if (n === 3 && x > 0) {
        const back = ease((p - 0.8) / 0.12);
        P.z1 -= 0.4 * (1 - (1 - clamp01(sec / 0.16)) ** 2) * (1 - back);
        P.y1 += 0.2 * sin(PI * back);
        P.p1 -= 0.25 * kick;
      } else if (x > 0) P['p' + i] -= 0.16 * kick; // a boot gives way
      P['a' + i] -= 0.22 * Math.sign(a) * kick - 0.1 * Math.sign(a) * load;
      if (i === 0) P.fl0 += 0.9 * max(0, kick);
      else P.fl1 += 0.9 * max(0, kick);
    });
    const last = p > SHOTS[3] + 0.08;
    F.mood = last ? (p > 0.8 ? 'smug' : 'haha') : SHOTS.some((s) => p > s && p < s + 0.07) ? 'bellow' : 'manic';
    F.glow = 0.6 * (1 - ease((p - 0.6) / 0.2));
    F.up = 0.7 * ease((p - 0.62) / 0.1);
    if (last) {
      const u = ease((p - 0.63) / 0.15);
      P.rx -= 0.2 * u;
      P.tip *= 1 - u;
      P.run = mix(0.3, 1, u);
      P.y += 0.15 * u;
      arms(0.05 - 0.2 * u);
    }
  }
  function recover(t, p, F, calm) {
    // The surprise: he admires his work, coughs, and stalls. Nobody saw that. One boot on the kick-starter.
    const wide = 1 - ease((p - 0.8) / 0.06),
      dead = ease((p - 0.1) / 0.04) * (1 - ease((p - 0.62) / 0.04)),
      cough = beat(p, 0.05, 0.07, 0.075, 0.1) - 0.8 * beat(p, 0.095, 0.115, 0.12, 0.15),
      sad = ease((p - 0.12) / 0.06) * (1 - ease((p - 0.34) / 0.05));
    put(1, 0.15 * wide, 0.25 * beat(p, 0.82, 0.86, 0.87, 0.91), 0, 0.26 * wide, mix(0.2, 0.3, wide));
    put(0, 0.15 * wide, 0.3 * beat(p, 0.7, 0.74, 0.75, 0.8), 0, -0.26 * (1 - ease((p - 0.7) / 0.08)), -0.3);
    P.y -= 0.05 * wide;
    P.run = 1 - dead;
    heat(0.8 - 0.5 * dead);
    fire(0.3 * (1 - dead) * (1 - ease(p / 0.1)) + 0.16 * (1 - dead));
    P.rx = -0.15 * (1 - ease(p / 0.05)) + 0.16 * cough;
    P.y -= 0.16 * max(0, cough);
    P.tip = 0.12 * max(0, cough);
    for (let i = 0; i < 2; i++) {
      const u = p - 0.68 - 0.08 * i;
      P['l' + i] = max(0.1, ease(u / 0.06));
      P['f' + i] = 0.5 * max(0, cough) * (i % 2) + 0.7 * beat(u, -0.01, 0.01, 0.02, 0.05);
    }
    P.f1 += 1.2 * ease((p - 0.13) / 0.02) * (1 - ease((p - 0.6) / 0.03)); // one lid stays open, and smokes
    /* he hangs over his own dead engine, barrels on his knees, until it catches: that is your moment */ const slump =
        ease((p - 0.12) / 0.05) * (1 - ease((p - 0.61) / 0.03)),
      low = ease((p - 0.12) / 0.05) * (1 - ease((p - 0.36) / 0.05));
    arms(0.45 * sad + 0.55 * slump - 0.05, 0);
    P.y -= 0.46 * low + 0.12 * slump;
    P.rx += 0.3 * low + 0.1 * slump;
    P.tip += 0.75 * slump;
    P.rz += 0.06 * sin(t * 3.4) * low * calm;
    const look = beat(p, 0.17, 0.19, 0.225, 0.245) - beat(p, 0.235, 0.255, 0.29, 0.31),
      down = span(p, 0.32, 0.64, 0.03);
    P.ry = 0.22 * look;
    F.look = look - 0.8 * down;
    F.up = -0.7 * down;
    // Up on the peg, and all his weight on it. The first kick only makes it sneeze.
    const on = ease((p - 0.33) / 0.05) * (1 - ease((p - 0.67) / 0.04)),
      k1 = ease((p - 0.41) / 0.022) * (1 - ease((p - 0.49) / 0.06)),
      k2 = ease((p - 0.61) / 0.02) * (1 - ease((p - 0.68) / 0.03)),
      lift1 = beat(p, 0.35, 0.4, 0.405, 0.425),
      lift2 = beat(p, 0.51, 0.595, 0.605, 0.625),
      hit = k1 + k2;
    P.peg = on;
    P.kick = mix(0.42, 0.2, on) + 0.12 * (lift1 + 2 * lift2) - 1.05 * hit;
    P.x = 0.32 * on - 0.42 * hit;
    P.y += 0.1 * on + 0.1 * lift1 + 0.2 * lift2 - 0.34 * hit;
    P.rz += -0.06 * on + 0.17 * hit;
    P.rx += 0.05 * on;
    P.z = 0.1 * on;
    P.a0 += 0.25 * (lift1 + lift2) - 0.3 * hit;
    P.a1 += 0.3 * (lift1 + 1.4 * lift2) - 0.5 * hit;
    const alive = beat(p, 0.635, 0.665, 0.72, 0.8);
    P.fl0 += 1.2 * alive;
    P.fl1 += 1.2 * alive;
    arms(P.a1 - 0.18 * alive);
    P.y += 0.14 * alive;
    P.rx -= 0.16 * alive;
    P.run += 0.6 * alive;
    P.shake = 0.4 * alive;
    F.mood =
      p < 0.05
        ? 'smug'
        : p < 0.17
          ? 'shock'
          : p < 0.33
            ? look > 0.2 || look < -0.2
              ? 'dazed'
              : 'chatter'
            : p < 0.4
              ? 'grit'
              : p < 0.45
                ? 'grit'
                : p < 0.52
                  ? 'sniff'
                  : p < 0.61
                    ? 'grit'
                    : p < 0.66
                      ? 'bellow'
                      : p < 0.8
                        ? 'haha'
                        : p < 0.93
                          ? 'wink'
                          : 'smug';
    F.brow = 0.9 * sad - 0.7 * (lift2 + k2);
    F.glow = 0.5 * alive;
  }
  // Second trick: into the air, and both pipes go off like rockets and drive him into the floor.
  function pound(t, p, F, calm) {
    const crouch = beat(p, 0, 0.16, 0.24, 0.3),
      u = clamp01((p - 0.27) / (POUND - 0.27)),
      air = p > 0.27 && p < POUND ? 1 : 0,
      x = max(0, p - POUND),
      ring = exp(-x * 14) * cos(x * 45);
    const high = u < 0.72 ? sin((u / 0.72) * PI * 0.5) : 1 - ((u - 0.72) / 0.28) ** 2;
    P.hop = air * 3.6 * high;
    P.y += -0.42 * crouch - (p >= POUND ? 0.5 * ring * exp(-x * 4) + 0.2 * (1 - ease(x / 0.3)) : 0);
    P.air = air;
    P.rx = 0.12 * crouch - 0.12 * air * u;
    arms(0.45 * crouch - 0.2 * air + (p >= POUND ? 0.5 * ring : 0));
    P.tip = p >= POUND ? 0.3 * max(0, ring) : 0;
    const bang = p >= POUND - 0.075 ? exp(-max(0, p - POUND) / 0.06) : 0;
    fire(0.2 + 0.5 * crouch + 1.5 * bang);
    heat(1 + 0.8 * crouch + bang);
    flaps(0.25 * crouch * abs(sin(t * 45)) + (p >= POUND ? 1.1 * exp(-x * 9) : 0));
    P.shake = 0.4 * crouch;
    for (let i = 0; i < 2; i++)
      put(
        i,
        air * 0.35 * high,
        air * 0.35 * high,
        -0.3 * air * high,
        sides[i] * 0.22 * ease(p / 0.1) * (1 - ease((p - 0.9) / 0.1)),
        sides[i] * 0.3,
      );
    F.mood = p < 0.27 ? 'grit' : p < POUND - 0.08 ? 'smug' : p < POUND + 0.12 ? 'bellow' : p < 0.8 ? 'haha' : 'smug';
    F.glow = 0.4 * crouch + 0.6 * bang;
    F.brow = -0.6 * crouch;
  }
  // The bare stump comes forward, so that he can look at it.
  const see0 = (p, a) => span(p, a + 0.05, a + 0.2, 0.03);
  // One clamp goes, then the other. On one cylinder he limps and calls it a swagger; on none he only wheezes.
  function disarmed(t, p, F, calm) {
    const [A, B] = LOST,
      one = p >= A ? 1 : 0,
      two = p >= B ? 1 : 0,
      h1 = one * exp(-(p - A) * 40),
      h2 = two * exp(-(p - B) * 40),
      tough = ease((p - 0.22) / 0.05) * (1 - ease((p - B + 0.03) / 0.03)),
      limp = ease((p - 0.27) / 0.04) * (1 - ease((p - B + 0.04) / 0.03)),
      low = ease((p - B - 0.1) / 0.1);
    P.gone1 = one ? (p - A) * 6.5 : -1;
    P.gone0 = two ? (p - B) * 6.5 : -1;
    P.k1 = one ? 0 : 1;
    P.k0 = two ? 0 : 1;
    P.l1 *= 1 - one;
    P.l0 *= 1 - two;
    P.run = 1.5 - 0.9 * low;
    P.rz = 0.2 * h1 - 0.2 * h2;
    P.x = -0.3 * h1 + 0.3 * h2;
    P.y -= 0.2 * (h1 + h2) + 0.25 * low;
    flaps(0.6 * (h1 + h2));
    fire(0.16 + 0.7 * (h1 + h2) - 0.12 * low);
    heat(0.8 - 0.3 * low);
    // The missing beat: where his left cylinder should fire he drops on that side, and that knee gives.
    const c = (((turns.disarmed(p) - FIRE[1]) % ROUND) + ROUND) % ROUND,
      miss = one * limp * beat(c / ROUND, 0, 0.09, 0.14, 0.3),
      step = limp * max(0, sin((c / ROUND - 0.3) * 1.43 * PI));
    P.rz -= 0.17 * miss - 0.06 * limp;
    P.y -= 0.3 * miss;
    P.x += 0.22 * miss;
    P.tip = 0.1 * miss;
    P.a0 = tough * 0.16 - 0.12 * tough * sin(phi) - 0.15 * low;
    P.a1 = 0.3 * limp * miss + 0.15 * low;
    P.t1 = 0.35 * see0(p, A);
    P.t0 = 0.35 * see0(p, B);
    put(0, 0, 0.35 * step * (c / ROUND > 0.3 ? 1 : 0), 0.12 * step, 0, -0.2);
    put(1, 0, 0, 0, 0, 0.2);
    const see = span(p, 0.14, 0.215, 0.02),
      see2 = span(p, B + 0.06, B + 0.17, 0.02),
      both = ease((p - 0.8) / 0.06);
    P.ry = 0.25 * see - 0.25 * see2;
    F.look = see - see2 + 0.0 * both;
    F.up = 0.4 * (see + see2) * (1 - both);
    P.ry *= calm;
    F.mood =
      p < A
        ? 'angry'
        : p < A + 0.03
          ? 'stun'
          : p < 0.215
            ? 'shock'
            : p < 0.27
              ? 'dazed'
              : p < B - 0.1
                ? miss > 0.5
                  ? 'grit'
                  : 'angry'
                : p < B
                  ? 'smug'
                  : p < B + 0.03
                    ? 'stun'
                    : p < 0.7
                      ? 'shock'
                      : p < 0.8
                        ? 'dazed'
                        : 'chatter';
    F.brow = p > 0.68 ? 1 : p > 0.215 && p < B ? -0.6 : see;
    F.glow = 0.4 * tough;
    // Tries a rev. Two small puffs.
    const tryit = beat(p, 0.72, 0.75, 0.77, 0.82);
    P.run += 0.7 * tryit;
    P.rx = 0.1 * low + 0.05 * tryit;
    P.steam = 0.25 * tryit;
  }
  // The most important one. Both shoulders tip forward and the two bare pistons come down before his face like fists.
  function surrender(t, p, F, calm) {
    P.gone0 = P.gone1 = 9;
    P.k0 = P.k1 = P.l0 = P.l1 = 0;
    const cover = ease((p - 0.015) / 0.075) * (1 - ease((p - 0.7) / 0.2)),
      peek = ease((p - 0.45) / 0.07) * (1 - ease((p - 0.72) / 0.12)),
      flinch = beat(p, 0, 0.05, 0.08, 0.2),
      shiver = cover * (1 - ease((p - 0.3) / 0.14)),
      left = 1 - ease((p - 0.86) / 0.14);
    P.tip = 2.92 * cover + 0.1 * peek * cover;
    const sec = p * 4.4,
      wake = (x) =>
        (beat(x, 0.6, 0.68, 0.98, 1.05) + beat(x, 1.34, 1.42, 1.74, 1.82) + 0.6 * beat(x, 3.02, 3.06, 3.16, 3.22)) *
        calm,
      bout = wake(sec),
      late = wake(sec - 0.04);
    P.t0 = 0.05 * abs(sin(t * 31)) * late;
    P.t1 = 0.05 * abs(sin(t * 31 + 1.2)) * late;
    P.rz += 0.026 * sin(t * 63) * bout;
    P.rx0 = 0.014 * sin(t * 63 + 1) * bout;
    const part = 1.02 * cover - 0.78 * peek * cover;
    P.a0 = part - 0.12 * (1 - cover);
    P.a1 = -part + 0.12 * (1 - cover);
    P.y -= 0.3 * cover + 0.12 * flinch + 0.08 * left;
    P.rx = 0.02 * cover - 0.12 * flinch + P.rx0;
    P.z = -0.35 * cover - 0.12 * flinch;
    P.shake = 0.12 * shiver;
    P.run = 0.25 + 0.4 * (1 - cover);
    heat(0.32 + 0.12 * peek + 0.15 * (1 - left));
    fire(0.02);
    P.kick = 0.42 + 0.35 * cover;
    for (let i = 0; i < 2; i++) {
      const k = ease((p - 0.015 - 0.03 * i) / 0.05) * (1 - ease((p - 0.72 - 0.1 * i) / 0.08));
      put(i, 0, 0.7 * k * (1 - k), 0, -sides[i] * 0.1 * k, sides[i] * (0.2 - 0.55 * k));
    } // toes in, one boot after the other
    // Left. Right. Nobody. Then a breath.
    F.look = 0.95 * (span(p, 0.52, 0.585, 0.02) - span(p, 0.61, 0.68, 0.02));
    F.up = 0.35 * peek;
    P.ry = 0.1 * F.look;
    const breath = beat(p, 0.86, 0.91, 0.92, 0.985);
    P.y += 0.12 * breath;
    P.rx -= 0.05 * breath;
    P.steam = 0.12 * beat(p, 0.92, 0.935, 0.95, 0.98);
    F.mood = p < 0.45 ? 'stun' : p < 0.7 ? 'dazed' : p < 0.9 ? 'chatter' : 'sleepy';
    if (p < 0.06) F.mood = 'shock';
    F.brow = 1.2;
  }
  // Later: washing day. He sits on the floor, burns low and holds two warm cylinders behind a line of wet little ones; they swing and steam. One side done? He turns that cylinder like a roast.
  function helps(t, p, F, calm) {
    const a = p * TAU,
      s = p * 4,
      warm = 0.5 - 0.5 * cos(a * 2),
      nod = (i) => 0.14 * sin((s / 1.3333) * TAU + i * PI),
      roast = ease((s - 2.4) / 0.75),
      heave = beat(s, 2.25, 2.42, 2.9, 3.2),
      tapping = (x) => beat((s + x) % 1.3333, 0.0, 0.1, 0.14, 0.26);
    P.gone0 = P.gone1 = 99;
    P.k0 = P.k1 = 0;
    P.l0 = P.l1 = 0.22;
    P.y = -1.36;
    P.sit = 1;
    P.rx = -0.1 + 0.03 * sin(a) - 0.05 * heave;
    P.rz = 0.05 * sin((s / 1.3333) * TAU) + 0.05 * heave;
    P.tip = 1.5;
    P.t0 = nod(0) * calm;
    P.t1 = nod(1) * calm - 0.1 * heave;
    P.a0 = 0.3;
    P.a1 = -0.3 - 0.08 * heave;
    P.roast = roast * TAU;
    P.run = 0.32 + 0.3 * heave;
    heat(0.75 + 0.45 * warm);
    P.h1 += 0.5 * heave;
    fire(0.05 + 0.3 * heave);
    P.kick = 0.7;
    P.wash = 1;
    for (let i = 0; i < 2; i++) {
      const tap = tapping(i ? 0 : 0.18),
        curl = tapping(i ? -0.16 : 0.02);
      put(
        i,
        1.55,
        0.0,
        -0.95 + 0.34 * tap - 0.16 * curl,
        sides[i] * 0.8,
        sides[i] * (0.5 + 0.16 * sin((s / 1.3333) * TAU + i)),
      );
    }
    const gaze = s < 1.1 ? -0.8 : s < 2.2 ? 0 : s < 3.4 ? 0.8 : 0;
    P.ry = 0.1 * mix(-1, 1, 0.5 - 0.5 * cos(a));
    F.look = gaze;
    F.up = 0.7;
    F.brow = 0.55;
    F.glow = 0.22 + 0.15 * warm;
    F.mood = heave > 0.4 ? 'grit' : s > 3.15 && s < 3.8 ? 'smug' : 'chuckle';
    P.steam = 0.1;
    P.clean = 1;
  }
  // He seizes up, bang by bang. Light in every seam, and then he is a box of parts.
  function die(t, p, F, calm) {
    const q = min(p, BURST),
      jerk = [0.09, 0.18, 0.27].reduce((s, a) => s + (q > a ? exp(-(q - a) * 28) * cos((q - a) * 90) : 0), 0),
      w = ease(q / BURST);
    P.burst = p > BURST ? (p - BURST) * 2 : -1;
    P.y += 0.12 * jerk + 0.18 * w ** 3;
    P.rz = 0.13 * jerk;
    P.rx = -0.1 * w + 0.05 * jerk;
    P.tip = 0.12 * max(0, jerk) + 0.2 * w ** 4;
    arms(-0.1 + 0.3 * jerk);
    flaps(0.9 * max(0, jerk) + 0.8 * w ** 4);
    P.shake = 0.9 * w * w;
    P.run = 0.4;
    heat(p > BURST ? 1.4 * (1 - ease((p - BURST) / 0.5)) + 0.12 : 0.8 + 2.2 * w * w);
    fire(p > BURST ? 0 : 0.2 + 0.7 * max(0, jerk));
    F.mood = p < 0.09 ? 'stun' : p < BURST ? 'shock' : 'ko';
    F.brow = 1;
    F.glow = p > BURST ? 0 : w;
    if (p > BURST) for (let i = 0; i < 2; i++) P['l' + i] = 0.35;
    for (let i = 0; i < 2; i++) put(i, 0, 0, 0, sides[i] * 0.1 * w, sides[i] * 0.2);
  }
  function fidget(t, F, calm) {
    const flex = now(t, 8, 2.7, 0.9),
      hic = now(t, 8, 2.9, 4.6);
    let rate = IDLE;
    if (flex >= 0) {
      // Blip, blip, and a pose: both arms down and in, one more look at the left one. He would kiss it if he could reach.
      const b = beat(flex, 0.04, 0.09, 0.11, 0.18) + beat(flex, 0.18, 0.23, 0.26, 0.34),
        pose = ease((flex - 0.34) / 0.09) * (1 - ease((flex - 0.9) / 0.1)),
        pump = pose * (0.5 + 0.5 * sin(flex * 44));
      /* four extra turns: blip, blip, and the pose */ rev =
        TAU *
        (1.1 * ease((flex - 0.04) / 0.14) + 1.3 * ease((flex - 0.18) / 0.16) + 1.6 * clamp01((flex - 0.36) / 0.6));
      P.rz += -0.1 * b - 0.09 * pose;
      P.y += -0.1 * b - 0.14 * pose + 0.05 * pump;
      arms(-0.13 * b + 0.42 * pose - 0.12 * pump, 0.06 * pose);
      fire(0.16 + 0.9 * b + 0.2 * pose);
      P.h1 += 0.9 * pose;
      P.ry = 0.2 * pose;
      P.rx -= 0.1 * pose;
      put(1, 0.55 * pose, 0.18 * beat(flex, 0.33, 0.38, 0.39, 0.44), 0, 0.12 * pose, 0.2 + 0.25 * pose);
      F.look = 0.9 * pose;
      F.up = 0.8 * pose;
      F.mood = b > 0.4 ? 'haha' : flex > 0.6 && flex < 0.86 ? 'wink' : 'smug';
    } else if (hic >= 0) {
      // A hiccup in the second cylinder. He holds his breath until it is gone. It is not gone.
      const h = [0.05, 0.24, 0.86].map((a) => (hic > a ? exp(-(hic - a) * 26) : 0)),
        jump = h[0] + h[1] + 1.3 * h[2],
        hold = ease((hic - 0.38) / 0.05) * (1 - ease((hic - 0.8) / 0.04));
      P.y += 0.32 * jump * calm;
      P.f1 = 1.3 * jump;
      P.h1 += 1.6 * jump;
      {
        const kn = beat(hic, 0.47, 0.485, 0.49, 0.52) + 1.5 * beat(hic, 0.54, 0.555, 0.56, 0.6);
        P.h1 += 0.5 * kn;
        P.y += 0.07 * kn;
        P.rz -= 0.025 * kn;
      }
      /* it knocks from inside, he keeps it shut */ P.rz -= 0.06 * jump;
      /* stopped while he holds his breath; the last hiccup throws it round, one turn behind */ rev =
        -IDLE * 2.9 * 0.42 * clamp01((hic - 0.4) / 0.42) + (IDLE * 2.9 * 0.42 - TAU) * ease((hic - 0.84) / 0.1);
      P.run = 1 - hold;
      P.y += 0.12 * hold;
      arms(-0.13 * hold);
      heat(0.75 + 0.5 * hold);
      P.shake = 0.3 * hold * ease((hic - 0.55) / 0.2);
      fire(0.16 * (1 - hold));
      const eye = ease((hic - 0.09) / 0.04) * (1 - ease((hic - 0.36) / 0.04));
      F.look = -0.5 * eye;
      F.up = 0.95 * eye;
      F.brow = 0.8 * eye;
      F.mood = jump > 0.3 ? 'shock' : hold > 0.3 ? 'grit' : hic > 0.86 ? 'dazed' : eye > 0.3 ? 'chatter' : 'idle';
    }
    return rate;
  }

  // ---- numbers into joints
  const q = new T.Quaternion(),
    e = new T.Euler(),
    M = new T.Matrix4(),
    N = new T.Matrix4(),
    hip = V(),
    v = V(),
    w = V(),
    ank = V(),
    knee = V(),
    pole = V(),
    Y = V(),
    X = V(),
    ONE = V(1, 1, 1);
  const bone = (j, a, b, front) => {
    Y.subVectors(a, b).normalize();
    v.copy(front).addScaledVector(Y, -front.dot(Y)).normalize();
    X.crossVectors(Y, v);
    j.position.copy(a);
    j.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, v));
  };
  const SOLE = [
    [0.6, -0.7],
    [0.6, 0.72],
    [0.42, 1.08],
  ].flatMap(([x, z]) => [V(x * STOUT, -ANKLE, z * STOUT), V(-x * STOUT, -ANKLE, z * STOUT)]);
  function apply(spring = true) {
    const { t, calm } = P,
      body = J.body,
      s = spring ? 1 : 0,
      sh = (P.shake ?? 0) * calm * 0.05,
      hits = REST.map((_, i) => blow(i) * P.run * calm);
    let kx = 0,
      ky = 0;
    hits.forEach((h, i) => {
      kx -= sin(REST[i]) * h;
      ky -= cos(REST[i]) * h;
    });
    // Every shot of a cylinder pushes the other way.
    body.rotation.set(
      P.rx + s * G.rx.x + 0.012 * ky + sh * 0.5 * sin(t * 97),
      P.ry + sh * 0.4 * sin(t * 71),
      P.rz + s * G.rz.x - 0.038 * kx + sh * 0.5 * sin(t * 83),
      'YXZ',
    );
    body.position.set(
      P.x + 0.055 * kx + sh * sin(t * 89),
      MID + P.y + 0.07 * ky + s * G.y.x,
      P.z + sh * 0.6 * sin(t * 61),
    );
    for (let i = 0; i < 2; i++)
      J['bank' + i].rotation.set(
        min(3.12, max(0, P.tip + P['t' + i] + s * G.tip.x + 0.022 * calm * P.run * hits[i])),
        0,
        0,
      );
    if (P.sit) body.position.y = max(body.position.y, 0.08);
    // Legs: the boot stands, the hips give way when it is too far.
    const feet = [0, 1].map((i) => {
      const a = V(sides[i] * STANCE + P['x' + i], 0, P['z' + i]);
      e.set(P['p' + i], P['w' + i], P['r' + i], 'YXZ');
      q.setFromEuler(e);
      let low = 0;
      for (const c of SOLE) low = min(low, v.copy(c).applyQuaternion(q).y);
      a.y = P['y' + i] - low;
      return { a, q: q.clone(), down: P['y' + i] < 0.01 && !P.air && !P.sit };
    });
    const hipAt = (i) =>
      hip
        .set(sides[i] * HIP[0], HIP[1], HIP[2])
        .applyQuaternion(body.quaternion)
        .add(body.position);
    J.kick.rotation.set(-(P.kick + s * G.kick.x), 0, 0);
    if (P.peg > 0) {
      v.set(-0.42, 0.13, KICK.long - 0.08)
        .applyEuler(J.kick.rotation)
        .add(w.fromArray(KICK.at));
      v.applyQuaternion(body.quaternion).add(body.position);
      v.y += ANKLE;
      v.z -= 0.2;
      feet[0].a.lerp(v, P.peg);
      feet[0].down = false;
      e.set(P.p0, mix(P.w0, 0.05, P.peg), P.rz * 0.6 * P.peg, 'YXZ');
      feet[0].q.setFromEuler(e);
    }
    for (let n = 0; n < 5; n++) {
      let down = 0;
      for (let i = 0; i < 2; i++)
        if (feet[i].down) {
          const d = hipAt(i).distanceTo(feet[i].a);
          if (d > REACH) down = max(down, ((d - REACH) * d) / max(0.6, hip.y - feet[i].a.y));
        }
      if (!down) break;
      body.position.y -= min(0.4, down);
    } // out of a seat the hips can start below the boots: never far
    J.all.position.set(0, P.hop, 0);
    for (let i = 0; i < 2; i++) {
      hipAt(i);
      ank.copy(feet[i].a);
      v.subVectors(ank, hip);
      let d = v.length();
      if (d > REACH) {
        ank.copy(hip).addScaledVector(v, REACH / d);
        d = REACH;
      }
      if (d < 0.75) {
        ank.copy(hip).addScaledVector(v, 0.75 / d);
        d = 0.75;
      }
      // The knee goes forward, and out a little.
      pole.set(sides[i] * 0.35 + 0.5 * sin(P['w' + i]), P.sit ? 1 : 0, 1).applyQuaternion(body.quaternion);
      Y.subVectors(ank, hip).normalize();
      pole.addScaledVector(Y, -pole.dot(Y)).normalize();
      const x = (d * d + THIGH ** 2 - SHIN ** 2) / (2 * d);
      knee
        .copy(hip)
        .addScaledVector(Y, x)
        .addScaledVector(pole, sqrt(max(0, THIGH ** 2 - x * x)));
      w.copy(pole);
      bone(J['thigh' + i], hip, knee, w);
      bone(J['shin' + i], knee, ank, w);
      J['foot' + i].position.copy(ank);
      J['foot' + i].quaternion.copy(feet[i].q);
    }
    // The engine: the crank, and for each cylinder where its piston must be and how its rod leans.
    J.crank.rotation.set(0, 0, -phi);
    for (let i = 0; i < 2; i++) {
      const out = sides[i],
        a =
          out *
          max(
            P.gone0 >= 0 && P.gone1 >= 0 ? -0.42 : -0.07,
            min(1.02, out * (REST[i] + P['a' + i] + s * (G.arm[i].x + G.rz.x * 0.4))),
          ),
        c = J['cyl' + i];
      c.position.set(0, PIN, -HINGE[1]);
      c.rotation.set(0, 0, -a);
      if (i && P.roast) c.quaternion.multiply(q.setFromAxisAngle(v.set(0, 1, 0), P.roast));
      c.scale.setScalar(1);
      J['piston' + i].position.y = slider(phi + (i ? PI : 0) - REST[i]);
      J['head' + i].position.set(0, 0, 0);
      J['head' + i].rotation.set(0, 0, 0);
      J['flap' + i].rotation.z = -out * max(0, P['f' + i] + s * G.flap[i].x + 0.1 * hits[i]);
    }
    J.exhR.rotation.set(0, 0, s * G.exh[0].x);
    J.exhL.rotation.set(0, 0, s * G.exh[1].x);
    for (const [n, x, y, z] of HOME) J[n].position.set(x, y, z);
    if (me.line) {
      const on = P.wash > 0,
        a = P.p * TAU;
      me.line.visible = on;
      me.wash.forEach((m, i) => {
        const j = J['wash' + i],
          pet = P.p > 0.62 && i === 2 ? sin(PI * clamp01((P.p - 0.62) / 0.2)) : 0;
        j.visible = on;
        j.rotation.set(0.24 * sin(a * 3 + i * 1.9) * calm + 0.5 * pet, 0, 0.1 * sin(a * 2 + i * 2.3) * calm);
        const w = 1 + 0.06 * sin(a * 6 + i * 2);
        m.scale.set(1 / w, w, 1 / w);
      });
    }
    pieces();
    inside(s);
    const F = P.F,
      face = me.face;
    face.express(F.mood);
    face.look(max(-1, min(1, F.look)), F.up);
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
    live.dizzy = P.dizzy ?? 0;
  }
  const HOME = ['bank0', 'bank1', 'crank', 'exhR', 'exhL', 'kick'].map((n) => [n, ...J[n].position.toArray()]);

  // Where a part was at the moment it left, worked out once from the pose of that moment.
  const left = new Map();
  function leaving(tag, state, names) {
    if (left.has(tag)) return left.get(tag);
    const keep = [P, phi],
      out = {};
    plain = true;
    aim({ time: 0, move: 0, flash: 0, ...state });
    phi = turns[P.way](P.p);
    apply(false);
    plain = false;
    for (const n of names) out[n] = loose.where(n);
    [P, phi] = keep;
    left.set(tag, out);
    apply();
    return out;
  }
  const ALL = [
    'body',
    'crank',
    'bank0',
    'bank1',
    'cyl0',
    'cyl1',
    'head0',
    'head1',
    'exhR',
    'exhL',
    'kick',
    'thigh0',
    'thigh1',
    'shin0',
    'shin1',
    'foot0',
    'foot1',
  ];
  const THROW = {
    body: [0, 6, -1.5],
    crank: [-1.5, 13, -4.5],
    bank0: [-3.5, 9, -3.5],
    bank1: [3.8, 10, -3],
    cyl0: [-3, 14, 3.5],
    cyl1: [3.2, 15, 2],
    head0: [-6.5, 11, 1.5],
    head1: [6.5, 12, -0.5],
    exhR: [-6.5, 7, -2.5],
    exhL: [6.5, 7.5, -2],
    kick: [-4, 9, 4],
    thigh0: [-3, 4, 1.5],
    thigh1: [3, 5, 1],
    shin0: [-3.5, 5, 3.5],
    shin1: [4, 4, 3],
    foot0: [-3, 7, 5.5],
    foot1: [2.5, 8, 5],
  };
  function pieces() {
    for (const n of ALL) if (n !== 'body' && !/^(thigh|shin|foot)/.test(n)) J[n].scale.setScalar(1);
    if (plain) return;
    for (const [n, i, v] of [
      ['head1', 1, [2.4, 9, 2.8]],
      ['head0', 0, [-2.4, 9, 2.4]],
    ]) {
      const g = P['gone' + i];
      if (!(g >= 0)) continue;
      if (g > 50) {
        J[n].scale.setScalar(1e-4);
        continue;
      }
      const f = leaving('d' + i, { phase: 'act', p: LOST[1 - i] - 1e-4, extra: { act: 'disarmed' } }, [n])[n];
      loose.fly(n, f, { v, spin: [2, 0.5, i ? -7 : 7] }, g);
    }
    if (P.burst >= 0) {
      const f = leaving('burst', { phase: 'die', p: BURST - 1e-4 }, ALL);
      ALL.forEach((n, i) =>
        loose.fly(
          n,
          f[n],
          {
            v: THROW[n],
            spin: [3 * sin(i * 2.3 + 1), 2 * sin(i * 4.1), 4 * cos(i * 1.7)].map((x) => x * (n === 'body' ? 0.3 : 1.6)),
          },
          P.burst,
        ),
      );
    }
  }

  // Glass, lava, balls and flames follow the joints.
  const D = V(),
    R = V(),
    O = V(),
    W = V(),
    target = [V(-1.5, 0, 6.6), V(1.0, 0, 5.4), V(-0.5, 0, 7.4), V(1.8, 0, 6.4)];
  function inside(s) {
    for (let i = 0; i < 2; i++) if (J['head' + i].userData.off) P['l' + i] = 0;
    const { panes, col, balls, fire: fl } = me;
    for (let i = 0; i < 2; i++) {
      loose.where('head' + i, N);
      panes.setMatrixAt(i, N);
      loose.where('cyl' + i, N);
      const h = max(0.02, 0.5 * P['l' + i]),
        hot = P['h' + i] * (0.75 + 0.3 * cos(phi + (i ? PI : 0) - REST[i])) + 0.9 * blow(i, 0.8) * P.run;
      const y = J['piston' + i].position.y + 0.15;
      M.compose(v.set(0, y, 0), q.setFromAxisAngle(w.set(0, 0, 1), 0), ONE.set(1, h * (1 + 0.5 * s * G.slosh[i].x), 1));
      if (P['l' + i] < 0.02) M.makeScale(0, 0, 0);
      col.mesh.setMatrixAt(i, N.multiply(M));
      col.heat(i, hot * 1);
    }
    ONE.set(1, 1, 1);
    panes.instanceMatrix.needsUpdate = col.mesh.instanceMatrix.needsUpdate = true;
    // Four balls in the air, each with two drops behind it; then four puddles that cool.
    const k = S.phase,
      p = k === 'strike' ? P.p : k === 'recover' ? 1 + (P.p * 3.8) / 1.6 : -1,
      none = M.makeScale(0, 0, 0).clone();
    for (let i = 0; i < 20; i++) balls.mesh.setMatrixAt(i, none);
    if (p >= 0 && !plain)
      SHOTS.forEach((at, n) => {
        const i = ORDER[n];
        if (J['head' + i].userData.off) return;
        const f = leaving('shot' + i, { phase: 'strike', p: at }, ['cyl' + i])['cyl' + i],
          x = p - at;
        if (x < 0) return;
        O.set(0, MOUTH - 0.05, 0).applyMatrix4(f);
        W.set(0, 1, 0).transformDirection(f);
        const G0 = 26,
          T0 = FLIGHT * 1.6,
          end = target[i];
        for (let j = 0; j < 3; j++) {
          const u = (x - j * 0.032) * 1.6;
          if (u < 0 || u > T0) continue;
          D.set((end.x - O.x) / T0, (end.y + 0.3 - O.y) / T0 + (G0 * T0) / 2, (end.z - O.z) / T0);
          v.copy(O).addScaledVector(D, u);
          v.y -= (G0 * u * u) / 2;
          v.addScaledVector(W, 21 * u * (1 - u / T0) ** 3); // first out along the barrel, then over to where it will land
          const r = [0.5, 0.26, 0.15][j] * min(1, 0.8 + u * 6),
            l = 1 + 0.35 * min(1, hypot(D.x, D.y - G0 * u, D.z) / 18);
          R.set(D.x, D.y - G0 * u, D.z)
            .addScaledVector(W, 21 * (1 - u / T0) ** 2 * (1 - (4 * u) / T0))
            .normalize();
          q.setFromUnitVectors(Y.set(0, 1, 0), R);
          balls.mesh.setMatrixAt(n * 3 + j, M.compose(v, q, w.set(r / sqrt(l), r * l, r / sqrt(l))));
          balls.heat(n * 3 + j, 1.7);
        }
        const y = x - FLIGHT;
        if (y > 0) {
          const wide = 1.05 * ease(y / 0.07) * (1 - ease((y - 1.1) / 0.9));
          if (wide > 0.01) {
            balls.mesh.setMatrixAt(
              12 + n,
              M.compose(
                v.set(end.x, 0.02, end.z),
                q.identity(),
                w.set(wide, 0.16 * wide * (1 + 1.6 * exp(-y * 14)), wide * 0.85),
              ),
            );
            balls.heat(12 + n, 1.6 * (1 - ease(y / 1.3)) + 0.05);
          }
        }
      });
    balls.mesh.instanceMatrix.needsUpdate = true;
    [
      ['exhR', 0],
      ['exhL', 1],
    ].forEach(([n, i]) => {
      const { at, dir } = me.mouths[i],
        j = J[n];
      j.updateMatrix();
      q.setFromUnitVectors(Y.set(0, 1, 0), v.fromArray(dir));
      fl.at[i].compose(w.fromArray(at), q, X.set(1, 1, 1)).premultiply(j.matrix);
      fl.power.setComponent(
        i,
        P.burst >= 0 ? 0 : P['fl' + i] < 0.03 ? 0 : min(1.6, P['fl' + i] * (0.8 + 0.5 * blow(i))),
      );
      live.smoke[i] = P.burst >= 0 ? 0 : P.clean ? 0 : (P.steam ?? 0) * 0.6;
    });
    for (let i = 0; i < 2; i++)
      live.puff[i] =
        P['gone' + i] >= 0 || P.burst >= 0
          ? 0
          : max(P.steam ?? 0, S.phase === 'recover' && i === 1 && P.p > 0.13 && P.p < 0.6 ? 0.35 : 0) *
            (P['f' + i] > 0.02 ? 1 : 0.4);
  }

  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      key = k + (s.extra?.act ?? '');
    aim(s);
    const fresh = key !== wasK || t < wasT || (P.p < wasP - 0.3 && P.way);
    if (fresh) {
      const follows = t >= wasT && t - wasT < 0.12;
      from = follows && k !== 'strike' && k !== 'recover' && P.way !== 'helps' && !(old.burst >= 0) ? old : null;
      start = t;
    }
    base = P.way ? turns[P.way](P.p) : P.rate * t + rev;
    if (t < timeWas || t - timeWas > 0.2) slip = 0;
    phi = base + slip; // the crank follows from the input alone; `slip` only smooths the change of a clip, see tick
    wasK = key;
    wasT = t;
    wasP = P.p;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0)
      for (const n in P)
        if (
          typeof P[n] === 'number' &&
          typeof from[n] === 'number' &&
          !/^(t|p|calm|rate|join|gone.|burst|air|sit|wash|roast|rx0)$/.test(n)
        )
          P[n] = mix(P[n], from[n], left);
    apply();
  }

  // ---- time passes
  const root = V(),
    rootWas = V(),
    bodyWas = V(),
    vel = V(),
    acc = V();
  let seen = 0,
    pWas = 0,
    kWas = '';
  const emit = (name, node, o) => me.fx?.emit?.(name, { on: node ? J[node] : me.root, ...o });
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1;
      const wayNow = S.phase + (S.extra?.act ?? '') + (S.move > 0);
      if (wayNow !== wayWas && timeWas >= 0 && P.t >= timeWas && P.t - timeWas < 0.12) {
        const d = shown + IDLE * dt - base;
        slip = d - ROUND * Math.round(d / ROUND);
      }
      wayWas = wayNow;
      slip *= exp(-dt * 9);
      if (abs(slip) < 1e-3 || !Number.isFinite(slip)) slip = 0;
      timeWas = P.t;
      phi = shown = base + slip;
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      acc.copy(J.body.position).sub(bodyWas).divideScalar(dt);
      v.copy(acc);
      acc
        .sub(vel)
        .divideScalar(max(dt, 1 / 60))
        .clampLength(0, 200);
      vel.copy(v);
      bodyWas.copy(J.body.position);
      if (seen++ < 2) acc.set(0, 0, 0);
      const k = P.calm,
        a = acc.multiplyScalar(k);
      run(G.rx, dt, P.rx, -a.z * 0.03);
      run(G.rz, dt, P.rz, a.x * 0.03);
      run(G.y, dt, P.y);
      run(G.tip, dt, P.tip, -a.z * 0.12 - a.y * 0.08);
      G.exh.forEach((s, i) => run(s, dt, 0, a.x * 0.12 + a.y * 0.1 * sides[i]));
      run(G.kick, dt, 0, a.y * 0.2);
      for (let i = 0; i < 2; i++) {
        run(G.arm[i], dt, P['a' + i], -a.x * 0.05 - a.y * 0.05 * sides[i]);
        run(G.slosh[i], dt, 0, -a.y * 0.25);
        const f = G.flap[i],
          want = P['f' + i];
        run(f, dt, want, -a.y * 0.3);
        if (want + f.x < 0) {
          f.x = -want;
          if (f.v < 0) f.v *= -0.35;
        }
      }
      fires();
      events();
      pWas = P.p;
      kWas = S.phase + (S.extra?.act ?? '');
      const b = floor(((S.time ?? 0) + 0.7) / 3.1);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink();
      }
    }
    me.face.tick(dt);
  }
  // Every bang shakes what is loose near it.
  function fires() {
    const n = FIRE.map((a) => floor((phi - a) / ROUND));
    if (lastFire)
      n.forEach((c, i) => {
        if (c <= lastFire[i] || c > lastFire[i] + 3 || !P['k' + i] || P.burst >= 0) return;
        const k = P.run * P.calm;
        G.flap[i].v += 5 * k;
        G.exh[i].v += 1.5 * k * (i ? -1 : 1);
        G.tip.v += 0.5 * k;
        G.slosh[i].v += 2.4 * k;
        G.arm[i].v += Math.sign(REST[i]) * -0.5 * k;
      });
    lastFire = n;
  }
  function events() {
    const k = S.phase,
      p = P.p,
      same = kWas === k + (S.extra?.act ?? '') && p >= pWas,
      w = same ? pWas : -1,
      over = (x) => p >= x && w < x && x > w && p - x < 0.2;
    if (!me.fx) return;
    if (k === 'strike')
      SHOTS.forEach((s, n) => {
        const i = ORDER[n];
        if (J['head' + i].userData.off) return;
        if (over(s)) {
          emit('sparks', 'cyl' + i, { at: [0, MOUTH, 0], dir: [0, 1, 0], n: 16, speed: 6 });
          emit('puff', 'cyl' + i, { at: [0, MOUTH + 0.2, 0], dir: [0, 1, 0], kind: 'soot', n: 4, r: 0.22, speed: 2 });
          emit('puff', null, { x: 0, y: 0.05, z: 0, kind: 'dust', n: 3, r: 0.2 });
        }
        if (over(s + FLIGHT)) splat(target[i]);
      });
    else if (k === 'recover') {
      if (over(0.03) && !J.head1.userData.off) splat(target[1]);
      if (over(0.07))
        emit('puff', 'exhL', { at: me.mouths[1].at, dir: me.mouths[1].dir, kind: 'soot', n: 6, r: 0.26, speed: 1.6 });
      if (over(0.115))
        emit('puff', 'exhR', { at: me.mouths[0].at, dir: me.mouths[0].dir, kind: 'soot', n: 4, r: 0.2, speed: 1.2 });
      if (over(0.44)) {
        emit('puff', 'cyl1', { at: [0, MOUTH, 0], dir: [0, 1, 0], kind: 'soot', n: 5, r: 0.2, speed: 1.4 });
        emit('sparks', 'kick', { at: [0, 0, 0.2], n: 6, speed: 2 });
      }
      if (over(0.645))
        for (const m of me.mouths) {
          emit('sparks', m.node, { at: m.at, dir: m.dir, n: 14, speed: 5 });
          emit('puff', m.node, { at: m.at, dir: m.dir, kind: 'soot', n: 5, r: 0.25, speed: 2 });
        }
    } else if (k === 'act') {
      const a = S.extra?.act;
      if (a === 'pound') {
        if (over(POUND - 0.07))
          for (const m of me.mouths) emit('sparks', m.node, { at: m.at, dir: m.dir, n: 20, speed: 7 });
        if (over(POUND)) {
          emit('slam', null, { r: 2.2, cracks: true, star: true });
          emit('puff', null, { x: 0, y: 0.05, z: 0, n: 10, r: 0.34, speed: 2.4 });
        }
      }
      if (a === 'surrender' && over(2.2 / 4.4))
        emit('puff', 'exhL', { at: me.mouths[1].at, dir: me.mouths[1].dir, kind: 'soot', n: 4, r: 0.2, speed: 1.5 });
      if (a === 'helps')
        [0.35, 0.95, 1.55, 2.15, 2.75, 3.35].forEach((x, i) => {
          if (over(x / 4))
            emit('puff', 'wash' + (i % 3), { at: [0, -0.3, 0], dir: [0, 1, 0.2], n: 2, r: 0.16, speed: 0.9 });
        });
      if (a === 'disarmed')
        LOST.forEach((s, i) => {
          if (over(s)) {
            const x = i ? -1 : 1,
              o = { at: [x * 2.4, 3.2, 0.3], dir: [x, 0.4, 0.4] };
            emit('clink', 'body', { ...o, r: 0.6 });
            emit('chips', 'body', { ...o, n: 7, colors: ['brass', 'red'] });
          }
          if (over(s + 0.105)) emit('puff', null, { x: i ? -4.4 : 4.4, y: 0.05, z: 1.6, kind: 'dust', n: 5, r: 0.24 });
        });
    } else if (k === 'die') {
      [0.09, 0.18, 0.27].forEach((s, i) => {
        if (over(s)) emit('sparks', 'cyl' + [1, 0, 1][i], { at: [0, 1.1, 0.7], n: 14, speed: 5 });
      });
      if (over(BURST)) emit('blast', null, { x: 0, y: 3, z: 0, r: 1.5, colors: ['red', 'blue', 'yellow', 'brass'] });
    }
  }
  const splat = (t) => {
    emit('sparks', null, { x: t.x, y: 0.2, z: t.z, n: 16, speed: 4 });
    emit('puff', null, { x: t.x, y: 0.05, z: t.z, kind: 'soot', n: 5, r: 0.26, speed: 1.4 });
  };
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 2.4 * z * power;
      G.rz.v -= 2.4 * x * power;
      G.tip.v += 3 * power;
      for (const f of G.flap) f.v += 6 * power;
      for (const s of G.exh) s.v += 2 * power;
    },
  };
}
