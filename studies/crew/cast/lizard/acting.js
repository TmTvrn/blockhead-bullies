// The sneak. Everything he is up to shows in his tail: `aim()` turns a state into plain numbers, body.js turns numbers and springs into joints,
// `tick()` lets the springs run. The tail is the engine: winding it loads the shot, and when it curls up again it turns the winch and reels him in.
import { split } from '../gravitydrop/split.js';
import { makeSeam } from '../gravitydrop/seam.js';
import * as T from 'three';
import { ease, clamp01, mix, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { weld } from '../../kit/weld.js';
import { makeBody, thrown, turn } from './body.js';
import { BODY, STEM, DEEP, LEG } from './model.js';
const { exp, floor, hypot, sqrt, sign } = Math,
  U = 1 / SCALE,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const WALK = 1.5 * U,
  STAND = 0.68,
  PACE = 1.55;
export const CARD = {
  name: 'Reel Sneak',
  line: 'He cannot keep a secret: whatever he is up to, his tail says it first.',
  weapon: 'Winds up his spring tail, shoots a suction cup out of his chin and wants to reel you in.',
  tool: 'Knock the brass pin out of his chin and the cable drum rolls away. His tail alone is only good for one swing.',
  helps: 'Lowers his suction cup into the old well, very carefully, for a little one who loves falling in.',
  size: [2.7, 3.1, 13.5],
};
const T_WIND = 2.7,
  T_STRIKE = 0.8,
  T_REC = 8.4,
  T_BOING = 5.2,
  T_DIS = 6.0,
  T_SUR = 4,
  T_HELP = 6.15,
  T_FID = 9.0,
  T_DIE = 3.3;
export const REEL = {
  'Got you!': [
    ['notice', 0.8],
    ['wind', T_WIND],
    ['strike', T_STRIKE],
    ['recover', T_REC],
  ],
  'Boing!': [['act', T_BOING, { extra: { act: 'boing' } }]],
  Walk: [['idle', 2.6, { move: 1 }]],
  Fidget: [['act', T_FID, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', 2.6]],
  Gasp: [['gasp', 1.1]],
  Panic: [['panic', 1.5]],
  Punched: [['ouch', 0.55, { hit: 1 }]],
  Dizzy: [['stun', 2.4, { hit: 1 }]],
  Disarmed: [['act', T_DIS, { extra: { act: 'disarmed' }, hit: 1 }]],
  Surrender: [['act', T_SUR, { extra: { act: 'surrender' } }]],
  Helps: [['act', T_HELP, { extra: { act: 'helps' } }]],
  'Knocked out': [['die', T_DIE, { hit: 1 }]],
};
export const SOLES = ['footL', 'footR'];
// One loose thing: how far it is behind where the pose wants it. `lag` = how much of a sudden move it misses.
const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
function run(s, dt, want, push = 0) {
  if (s.was !== null) s.x -= (want - s.was) * s.lag;
  s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (!Number.isFinite(s.x + s.v)) {
    s.x = s.v = 0;
    s.was = null;
  }
  if (abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= 0.4;
  }
}
// Something that snaps into place and rings a little. s = seconds since.
const snap = (s, quick = 0.07, ring = 0.25, f = 42, d = 13) =>
  s <= 0 ? 0 : ease(s / quick) + (s > quick ? ring * sin((s - quick) * f) * exp(-(s - quick) * d) : 0);
const SPOT = 6.9,
  CUPY = STEM + 0.5 * DEEP,
  AHEAD = 1.1; // where the plunger lands, how high its eye stands then, how far he has sneaked by then

export function makeActing(me) {
  weld(me);
  split(me, me.strip.mesh, 6, null, { ring: 16, rings: me.strip.n, cuts: () => [18, 36, 54, 72, 90] }); // he bursts: the tail breaks up; every other part hangs on `all` for good
  const rig = makeBody(me),
    J = me.joints,
    live = (me.live = { dizzy: 0 });
  const TY = -1.12,
    TR = -0.5; // at rest the snail stands out to his left, leaning away from the hood, so that you see it from the front
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0.06,
    ry: 0,
    rz: 0,
    hx: -0.06,
    hy: 0,
    hz: 0,
    sit: 0,
    hop: 0,
    turn: 0,
    shake: 0,
    air: 0,
    knees: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    p0: 0,
    w0: -0.18,
    r0: 0,
    x1: 0,
    y1: 0,
    z1: 0,
    p1: 0,
    w1: 0.18,
    r1: 0,
    ax0: 0,
    ay0: -1.55,
    az0: 0.4,
    ap0: 0.3,
    ax1: 0,
    ay1: -1.55,
    az1: 0.4,
    ap1: 0.3,
    wind: 0,
    ta: 0.3,
    tp: 0,
    ty0: TY,
    tr: TR,
    wag: 0,
    wagf: 5,
    wag2: 0,
    wagf2: 5,
    wrap: 0,
    tdrop: 0,
    peek: 0,
    tap: 0,
    claw: 0,
    dspin: 0,
    seam: 0,
    sad: 0,
    crook: 0,
    hand: 0,
    tx: 0,
    ty: 0,
    tz: 0,
    sit4: 0,
    coil: 3.2,
    limp: 0,
    kink: 1,
    bang: 0,
    whip: 0,
    stiff: 0,
    lead: 0,
    flip: 0,
    roll: 99,
    load: 0,
    rat: 0,
    fly: 0,
    loose: 1,
    out: 0,
    px: 0,
    py: CUPY,
    pz: SPOT,
    pa: PI / 2,
    pb: 0,
    sq: 0,
    poke: 0,
    hang: 0,
    hangL: 1,
    swx: 0,
    swz: 0,
    stuck: 0,
    fx: 0.68,
    fy: 1.4,
    fa: 0,
    fb: 0,
    sag: 0,
    wave: 0,
    waves: 2,
    wavep: 0,
    loop: 0,
    hook: 0,
    off: 0,
    droop: 0,
    away: null,
    run: 0,
    fall: 1,
    dropY: 0,
    well: 0,
    wx: 0,
    wz: 3.9,
    kx: 0,
    ky: 0.1,
    kz: 3.9,
    ka: 0,
    kb: 0,
    kc: 0,
    dizzy: 0,
  });
  let P = Object.assign(fresh(), { F: {}, on: {}, fl: [], t: 0, calm: 1 }),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    fade = 0.12,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    winks = 0,
    heard = {};
  const G = {
    rx: spring(11, 0.25, 0.25, 0.16),
    rz: spring(11, 0.22, 0.25, 0.16),
    y: spring(17, 0.3, 0.2, 0.14),
    hx: spring(15, 0.18, 0.22, 0.3),
    hy: spring(14, 0.3, 0.12, 0.3),
    hz: spring(13, 0.16, 0.2, 0.25),
    tw: spring(11, 0.13, 0.2, 0.45),
    ts: spring(7, 0.12, 0, 1.2),
    tn: spring(8.5, 0.1, 0, 1.2),
    cup: spring(24, 0.12, 0.3, 0.45),
    swing: spring(6.5, 0.08, 0, 1.1),
    sway: spring(5.8, 0.08, 0, 1.0),
  };
  const flat = () => {
    const o = {};
    for (const k in G) o[k] = G[k].x;
    return o;
  };

  // ---- wishes
  const put = (i, z, y = 0, pitch = 0, x = 0, yaw = sides[i] * 0.18, roll = 0) => {
    P['x' + i] = x;
    P['y' + i] = max(0, y);
    P['z' + i] = z;
    P['p' + i] = pitch;
    P['w' + i] = yaw;
    P['r' + i] = roll;
  };
  const both = (z, y = 0, pitch = 0, wide = 0, yaw = 0.18) => {
    for (const i of [0, 1]) put(i, z, y, pitch, sides[i] * wide, sides[i] * yaw);
  };
  const dangle = (i, x, y, z, p) => {
    P['ax' + i] = x;
    P['ay' + i] = y;
    P['az' + i] = z;
    P['ap' + i] = p;
  };
  const cue = (name, when = true) => {
    if (when) P.on[name] = true;
  };
  const fling = (n, t, to, lie, up = 14, spin = [1, 0, 0], turns = 1) => {
    if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns });
  };
  const seat = (w, z = 0, kick = 0) => {
    P.sit = w;
    for (const i of [0, 1])
      put(
        i,
        mix(P['z' + i], z + 1.05 * LEG, w),
        mix(P['y' + i], 0.12 + 0.2 * max(0, kick * sides[i]), w) + 1.2 * w * (1 - w),
        mix(P['p' + i], -1.05 + 0.16 * kick * sides[i], w),
        sides[i] * 0.3 * w,
        sides[i] * mix(0.18, 0.5, w),
      );
  };
  const target = (x, y, z, pa = PI / 2, pb = 0) => {
    P.px = x;
    P.py = y;
    P.pz = z;
    P.pa = pa;
    P.pb = pb;
  };

  // Tiptoe: high knees, toes first, the head floats level and the tail beats time.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      a = min(0.85, (v * STAND) / PACE / 2),
      up = min(1, m * 1.4);
    // Step, dead stop, step, dead stop: with both boots down (first HOLD of every half round) the whole of him stands still over them, then one quick swing.
    const half = t * PACE * 2,
      n = floor(half),
      h = half - n,
      HOLD = 0.36,
      go = ease((h - HOLD) / (1 - HOLD)),
      gait = (n + go) / 2;
    for (const i of [0, 1]) {
      const u = (((t * PACE + i / 2) % 1) + 1) % 1;
      if (u < STAND) {
        const q = u / STAND;
        put(i, a * (1 - 2 * q), 0, up * (0.3 * (1 - ease(q * 3)) + 0.5 * ease((q - 0.7) / 0.3)));
      } else {
        const q = (u - STAND) / (1 - STAND),
          s = ease(q);
        put(i, mix(-a, a, s), 0.95 * up * sin(PI * q) ** 0.8, up * mix(0.5, 0.3, s) + 0.35 * up * sin(PI * q));
      }
    }
    P.z += (v / PACE / 2) * (0.5 * HOLD - min(h, HOLD) + HOLD * go);
    const q = (gait - 0.25) * 2 * PI;
    P.x = sides[0] * 0.17 * up * cos(q);
    P.rz += -sides[0] * 0.09 * up * cos(q - 0.35);
    P.y += up * (0.04 + 0.2 * abs(cos(q)));
    P.rx += 0.16 * up;
    P.hx += -0.14 * up + 0.05 * up * cos(2 * q);
    P.hz = sides[0] * 0.08 * up * cos(q);
    P.hy = 0.22 * up * sin(q / 2);
    P.loose = 1 - 0.8 * up;
    P.wind += up * (0.2 + 0.05 * sin(2 * q));
    P.wag = 0.05 * up;
    P.wagf = PACE * 2 * PI;
    P.poke = 0.05 * up * abs(cos(q));
    cue('step' + (((n % 2) + 2) % 2 ? 'b' : 'a'), up > 0.5);
  }

  function rest(t, m, F) {
    const w = 1 - min(1, m * 2);
    P.y = 0.03 * sin(2.2 * t) * w;
    P.x = -0.09 * sin(1.1 * t) * w;
    P.rz = 0.045 * sin(1.1 * t) * w;
    P.hz = -0.05 * sin(1.1 * t - 0.4) * w;
    P.wind = 0.1 * sin(2.2 * t) * w;
    P.wag = 0.5 * w;
    P.wagf = 2.2;
    const g = sin(1.3 * t) + 0.6 * sin(2.9 * t + 1);
    F.look = (abs(g) > 0.75 ? 0.85 * sign(g) : 0) * w;
    P.hy = 0.1 * F.look;
  }
  const blank = () => {
    P = fresh();
    P.F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 };
    P.on = {};
    P.fl = [];
  };
  function aim({ time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false, extra = NONE }) {
    blank();
    if (!Number.isFinite(p)) p = 0;
    extra = extra ?? NONE;
    p = clamp01(p);
    const F = P.F,
      calm = (P.calm = reduce ? 0.35 : 1),
      bare = lost !== null;
    P.t = t;
    // Never still: he breathes with the spring, shifts his weight, and his eyes go everywhere but to you.
    if (k === 'idle' || k === 'notice') rest(t, m, F);
    if (k === 'idle') walk(t, m);
    if (k === 'notice') {
      const s = p * 0.8,
        a = beat(s, 0.03, 0.12, 0.3, 0.45),
        b = ease((s - 0.42) / 0.2);
      P.wind = -0.5 * a + 0.12 * b;
      P.y += 0.25 * a - 0.22 * b;
      P.rx = 0.06 - 0.1 * a + 0.2 * b;
      P.hx = -0.06 - 0.1 * a - 0.12 * b;
      F.look = 0;
      F.mood = s < 0.42 ? 'shock' : 'smug';
      F.brow = s < 0.42 ? 0.6 : -0.7;
      both(0, 0, 0.35 * a + 0.3 * b);
      cue('ping', s > 0.03);
    } else if (bare && (k === 'wind' || k === 'strike' || k === 'recover'))
      tailOnly(
        k === 'wind' ? p * T_WIND : k === 'strike' ? T_WIND + p * T_STRIKE : T_WIND + T_STRIKE + p * T_REC,
        t,
        F,
        calm,
      );
    else if (k === 'wind') wind(p * T_WIND, t, F, calm);
    else if (k === 'strike') strike(p * T_STRIKE, t, F, calm);
    else if (k === 'recover') recover(p * T_REC, t, F, calm);
    else if (k === 'laugh') laugh(p * 2.6, t, F, calm);
    else if (k === 'gasp') {
      // His jaw drops: the plunger falls out of its dock and swings on the cable. The tail stands up like an exclamation mark.
      const s = p * 1.1,
        d = snap(s, 0.08, 0.2),
        tail = ease((s - 0.05) / 0.12),
        late = ease((s - 0.09) / 0.17),
        curl = beat(s, 0, 0.04, 0.05, 0.13),
        back = ease((s - 0.86) / 0.2),
        w = d * (1 - back);
      P.wind = 0.4 * curl + (-0.92 + 0.12 * sin((s - 0.17) * 26) * exp(-max(0, s - 0.17) * 7)) * tail * (1 - back);
      P.whip = 1.1 * (tail - late) + 0.5 * (1 - tail) * curl;
      P.ta = mix(0.3 - 0.12 * curl, 0.95, tail * (1 - back));
      P.y = 0.3 * w;
      P.rx = -0.12 * w;
      P.hx = -0.06 - 0.1 * w;
      both(0, 0, 0.42 * ease(s / 0.08) * (1 - back));
      P.hang = ease(s / 0.05) * (1 - ease((s - 0.98) / 0.1));
      P.hangL = 1.55 * min(1, (s / 0.2) ** 2) * (1 - back) + 0.09 * abs(sin(s * 22)) * exp(-s * 7);
      P.sq = 0.12 * sin(s * 30) * exp(-s * 5);
      F.mood = 'shock';
      F.brow = 0.9;
      cue('drop', s > 0.2);
      cue('dock', s > 1.02);
    } else if (k === 'panic') {
      const s = t * 24;
      P.rz = 0.09 * sin(s) * calm;
      P.x = 0.3 * sin(t * 6.1);
      P.ry = 0.35 * sin(t * 6.1);
      P.hy = 0.5 * sin(t * 8.7);
      P.y = 0.12;
      P.wind = -0.55;
      P.ta = 0.3;
      P.ty0 = -0.7;
      P.tr = -0.2;
      P.wag = 0.8 * calm;
      P.wagf = 15;
      P.poke = 0.75 * max(0, sin(t * 19)) ** 2 * calm;
      P.sq = 0.2 * sin(t * 19 + 1);
      for (const i of [0, 1]) {
        const q = sin(s + i * PI),
          a = calm * ease((q - 0.2) / 0.6);
        put(i, 0.32 * a, 0.5 * calm * sqrt(max(0, q)), 0.4 * a);
      }
      F.mood = 'shock';
      F.brow = 1;
      F.look = sin(t * 8.7);
      cue('pop' + floor(t * 3.02), true);
    } else if (k === 'ouch') {
      const s = p * 0.55,
        r = snap(s, 0.05, 0) * (1 - ease((s - 0.14) / 0.36)),
        a = extra.from ?? 0,
        e = sin(a) >= 0 ? 1 : -1;
      P.rx = 0.06 - 0.28 * r;
      P.z = -0.25 * r;
      P.rz = 0.15 * r * e;
      P.hx = -0.06 - 0.4 * r * abs(cos(s * 17));
      P.hy = 0.4 * r * e;
      P.hz = 0.2 * r * e;
      P.wind = -0.75 * r * cos(s * 12);
      P.poke = 0.7 * beat(s, 0, 0.06, 0.12, 0.3);
      P.sq = 0.25 * r * sin(s * 50);
      P.y = 0.06 * r;
      F.mood = s < 0.32 ? 'stun' : 'dazed';
    } else if (k === 'stun') dizzy(p * 2.4, t, F, calm);
    else if (k === 'sleep') {
      const b = 0.5 + 0.5 * sin(t * 1.6);
      seat(1);
      P.rx = 0.12;
      P.hx = 0.25 + 0.06 * b;
      P.wind = 0.4 + 0.3 * b;
      P.poke = 0.18 * b;
      F.mood = 'sleepy';
    } else if (k === 'fume') {
      const s = p * 3,
        i = floor(s),
        q = s - i;
      P.y = 0.1 * sin(PI * q);
      if (p < 1) put(i % 2, 0, 0.55 * sin(PI * min(1, q * 1.3)), 0.2 * sin(PI * q));
      P.wind = 0.6 + 0.3 * sin(t * 25);
      F.mood = 'rage';
      cue('stamp' + i, q > 0.75);
    } else if (k === 'held' || k === 'thrown') {
      P.y = 0.5;
      P.air = 1;
      for (const i of [0, 1]) {
        const q = sin(t * 15 + i * PI);
        dangle(i, 0, -1.5, 0.6 * q, 0.5 * q);
      }
      P.wind = 0.4 * sin(t * 13);
      P.wag = 1.2;
      P.hang = 1;
      P.hangL = 0.6;
      if (k === 'thrown') P.turn = p * 6;
      F.mood = 'shock';
    } else if (k === 'die') die(p * T_DIE, t, F, calm);
    else if (k === 'act')
      (({ boing, fidget, disarmed, surrender, helps })[extra.act] ?? (() => {}))(
        p * ({ boing: T_BOING, fidget: T_FID, disarmed: T_DIS, surrender: T_SUR, helps: T_HELP }[extra.act] ?? 1),
        t,
        F,
        calm,
      );
    else if (k === 'idle' && extra.calm && m < 0.01) {
      const u = (t % 17) - 7;
      if (u > 0 && u < T_FID) fidget(u, t, F, calm);
    }
    // The pin is gone (kit/burst.js took it): the drum hangs, falls and stays on the floor, whatever he does. Nothing shoots, bulges or clicks into a dock.
    if (bare && extra.act !== 'helps') {
      if (!P.off && k !== 'die') falling(lost, 0.3);
      for (const n of [
        'fire',
        'slap',
        'whirr',
        'drop',
        'dock',
        'plop',
        'face',
        'chin',
        'letgo',
        'slip1',
        'slip2',
        'pin',
      ])
        delete P.on[n];
      for (const n in P.on) if (/^(pop|tug)/.test(n)) delete P.on[n];
      P.poke = P.hang = P.stuck = P.hook = 0;
    }
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') {
      P.hx -= 0.2 * clamp01(flash);
      P.rx -= 0.08 * clamp01(flash);
    }
  }

  // ---- GOT YOU!  Sneak, sneak ... who, me? ... sneak. Then the tail gives him away, click by click.
  const CLICK = [1.24, 1.44, 1.64, 1.84, 2.04],
    SNAP = 2.52,
    HIGH = 0.8,
    SIDE = -1.75,
    WOUND = 0.84,
    L1 = 0.8,
    R1 = 1.5;
  function wind(u, t, F, calm) {
    const stop = beat(u, 0.6, 0.7, 0.98, 1.1),
      l = clamp01((u - 0.06) / 0.36),
      r = u < 0.66 ? 0.55 * ease((u - 0.45) / 0.21) : u < 1.0 ? 0.55 : 0.55 + 0.45 * ease((u - 1.0) / 0.2),
      tip = ease(u / 0.1) * (1 - ease((u - 1.22) / 0.14));
    let g = 0,
      jolt = 0;
    CLICK.forEach((c, i) => {
      g += snap(u - c, 0.06, 0.35) / CLICK.length;
      jolt += beat(u, c, c + 0.04, c + 0.05, c + 0.14);
      cue('click' + i, u > c);
    });
    const load = g,
      hang = ease((u - 2.14) / 0.1),
      grow = ease((u - 2.08) / 0.34),
      quiet = 1 - ease((u - SNAP + 0.1) / 0.03),
      out = ease((u - 1.22) / 0.35),
      go =
        u < 0.45
          ? 0.42 * ease((u - 0.1) / 0.34)
          : u < 1.0
            ? 0.42 + 0.3 * ease((u - 0.45) / 0.22)
            : 0.72 + 0.28 * ease((u - 1.0) / 0.24);
    put(1, L1 * ease(l), 0.85 * sin(PI * l), 0.48 * tip * (1 - 0.5 * ease(l)) + 0.4 * sin(PI * l));
    put(0, R1 * r, 1.05 * sin(PI * min(1, r)) ** 0.7 * (u > 0.45 ? 1 : 0), 0.45 * tip + 0.15 * sin(PI * r));
    P.z = AHEAD * go - 0.8 * load;
    P.y = (0.12 + 0.1 * sin(PI * l)) * tip - 0.74 * load + 0.07 * jolt;
    P.rx = 0.06 + 0.22 * tip * (1 - stop) - 0.6 * load;
    P.knees = 0.3 * load;
    P.rz = 0.1 * sin(PI * l) - 0.12 * (r > 0 && r < 1 ? sin(PI * r) : 0);
    P.x = 0.12 * sin(PI * l) * -1 + 0.2 * (r > 0 && r < 1 ? 1 : 0) * sin(PI * r);
    P.hx =
      -0.06 -
      0.2 * tip * (1 - stop) -
      0.3 * stop +
      0.24 * load -
      0.08 * jolt -
      0.16 * beat(u, SNAP, SNAP + 0.05, SNAP + 0.08, 2.7);
    P.ry = 0.16 * load;
    P.hy = -0.16 * load - 0.35 * sin(PI * l) * (u < 0.5 ? 1 : 0) + 0.8 * stop;
    P.hz = -0.16 * stop;
    {
      // Hidden first: low behind him, let out as far as his place on the round floor allows. Then it rolls up from its end, click by click, till a wheel as big as his head stands over him.
      const hide = ease((u - 0.05) / 0.5);
      P.stiff = 0.75 * hide;
      P.lead = 1.3 * g;
      P.wind = mix(0.15 * hide, WOUND, g) + 0.1 * grow;
      P.ta = mix(mix(0.3, -0.25, hide), HIGH, g);
      P.ty0 = mix(mix(TY, -0.1, hide), SIDE, out);
      P.tr = mix(mix(TR, -1.35, hide), 0, out);
      P.wag = 0.12 * hide * (1 - out) * (1 - stop) + 0.3 * grow * quiet * calm;
      P.wagf = out > 0.5 ? 62 : 9;
    }
    if (u > SNAP) crack(u - SNAP);
    const off = ease((u - SNAP) / 0.07);
    P.y -= 0.16 * grow * (1 - off) + 0.12 * off;
    P.shake = (0.3 * hang + 2 * grow ** 2) * quiet * calm;
    P.poke = 0.1 * jolt - 0.16 * load - 0.14 * off;
    P.sq = -0.25 * load - 0.2 * off;
    cue('crack', u > SNAP);
    F.mood = u < 0.56 ? 'smug' : u < 1.04 ? 'sniff' : u < 1.5 ? 'smug' : u < 2.14 ? 'grit' : 'manic';
    F.look = stop > 0.3 ? 0.8 : u < 0.5 ? 0.7 : 0;
    F.up = stop > 0.3 ? 0.9 : 0;
    F.brow = stop > 0.3 ? 0.9 : -0.8;
    F.glow = 0.25 * load + 0.5 * hang;
    for (const i of [0, 1]) cue('stamp' + i, u > (i ? 0.42 : 1.2));
    cue('freeze', u > 0.6);
  }
  // First the tail, then the tongue: at SNAP it goes off over his head and hits him in the back, all of him is pressed flat for a moment, and only then it comes out in front.
  function crack(v) {
    const r = ease(v / 0.1);
    P.wind = mix(WOUND + 0.1, -0.85 - 0.14 * sin((v - 0.05) * 24) * exp(-max(0, v - 0.05) * 6), r);
    P.ta = mix(HIGH, 0.75, r);
    P.ty0 = mix(SIDE, -0.66, r);
    P.tr = 0;
    P.lead = 1.3 * (1 - r);
    P.stiff = 1;
  }
  const planted = (k = 1) => {
    put(1, L1 * k);
    put(0, R1 * k);
  };
  function strike(u, t, F, calm) {
    const REL = 0.06,
      HIT = 0.25,
      k = clamp01((u - REL) / (HIT - REL)),
      s = u - HIT,
      lunge = snap(u - REL, 0.08, 0.15, 30, 9),
      pre = ease(u / 0.05) * (1 - ease((u - REL) / 0.05));
    planted();
    P.z = AHEAD - 0.8 - 0.08 * pre + 1.06 * lunge;
    P.y = -0.86 - 0.05 * pre + 1.07 * lunge;
    P.poke = -0.3 * (1 - lunge);
    P.sq = -0.45 * (1 - lunge);
    P.rx = -0.54 - 0.05 * pre + 0.96 * lunge;
    P.hx = 0.18 - 0.48 * lunge;
    P.ry = 0.16 * (1 - lunge);
    P.hy = -0.16 * (1 - lunge);
    P.knees = 0.3 * (1 - lunge);
    for (const i of [0, 1]) P['p' + i] = 0.4 * lunge * (1 - ease((u - 0.5) / 0.2)) * (i ? 1 : 0.4);
    crack(u + T_WIND - SNAP);
    if (u > REL) {
      P.out = ease((u - REL + 0.012) / 0.07);
      const e = 1 - (1 - k) ** 1.4;
      target(0, mix(2.55, CUPY, e) + 1.5 * hop(k), mix(3.2, SPOT, e), mix(-0.25, PI / 2, k ** 1.6));
      P.sag = 0;
      P.wave = s < 0 ? 0.55 * k : 0.9 * exp(-s * 5.5) * calm;
      P.waves = 2.6;
      P.wavep = u * 34;
      P.sq = s < 0 ? 0.25 * k : -0.55 * snap(s, 0.03, 0.9, 38, 9);
      P.py += s > 0 ? 0.12 * sin(s * 38) * exp(-s * 9) : 0;
      P.sag = s > 0 ? 0.6 * ease(s / 0.4) : 0;
    }
    F.mood = u < 0.5 ? 'bellow' : 'manic';
    F.glow = 1 - ease(u / 0.5);
    F.brow = -1;
    cue('fire', u > REL);
    cue('slap', s > 0);
  }
  // It holds. It really holds. Then the tail curls up again, the winch turns with it, and only one end of the cable can move.
  const SEAT = 4.0,
    HOOK = 3.02,
    OVER = 4.36,
    FACEHIT = 5.2,
    PLOP = 5.82,
    HOME = 7.0,
    LATER = 0.36;
  function recover(u, t, F, calm) {
    P.out = 1;
    P.stiff = 1 - ease(u / 1.2);
    target(0, CUPY, SPOT);
    planted();
    const heave = (v) => beat(v, 1.0, 1.09, 1.24, 1.36) + 1.5 * beat(v, 1.49, 1.59, 1.78, 1.9),
      tug = heave(u),
      after = heave(u - 0.07),
      lean = beat(u, 0.88, 0.98, 1.0, 1.09) + 1.3 * beat(u, 1.36, 1.46, 1.49, 1.59);
    if (u < HOOK) {
      const sit = ease(u / 0.3),
        proud = beat(u, 0.05, 0.25, 0.75, 0.95),
        see = beat(u, 1.88, 1.98, 2.12, 2.25),
        pull = clamp01((u - 2.25) / 0.72),
        dz = 2.7 * pull ** 1.8,
        on = ease((u - 2.16) / 0.12);
      P.z = AHEAD + mix(0.26, -0.15, sit) - 0.75 * tug + 0.3 * lean - 0.45 * on + dz;
      P.y = mix(0.21, 0.02, sit) + 0.14 * proud * abs(sin(u * 11)) - 0.42 * tug - 0.08 * lean - 0.3 * on;
      P.rx = mix(0.42, 0.02, sit) - 0.1 * proud - 0.5 * tug + 0.26 * lean + 0.16 * see - 0.5 * on;
      P.knees = 0.25 * tug;
      P.loose = 0.3;
      for (const i of [0, 1]) P['p' + i] = -0.26 * min(1.3, tug);
      P.hx = -0.06 - 0.22 * proud - 0.1 * lean + 0.5 * tug + 0.5 * see + 0.28 * on;
      P.hz = 0.13 * sin(u * 11) * proud;
      P.shake = 0.8 * tug + 0.7 * on;
      P.sq = -0.5 + 0.75 * tug + 0.55 * on;
      P.py = CUPY + 0.42 * tug + 0.3 * on;
      P.pa = PI / 2 - 0.3 * tug - 0.45 * on;
      P.sag = 0.6 * (1 - ease((u - 0.88) / 0.14));
      {
        const k = ease((u - 1.9) / 0.7);
        P.ty0 = mix(-0.66, TY, k);
        P.tr = TR * k;
      }
      P.wind = mix(-0.85, -0.5, ease((u - 1.8) / 0.3)) + 0.16 * sin(u * 11) * proud + 0.14 * after + 1.35 * pull;
      P.ta = mix(0.75, 0.3, ease((u - 1.8) / 0.8)) + 0.45 * after;
      if (on > 0) {
        const e = clamp01((u - 2.12) / 0.14);
        for (const i of [0, 1])
          put(
            i,
            mix(i ? L1 : R1, 1.95 - 0.22 * i, ease(e)) + dz,
            0.045 + 0.3 * sin(PI * e) + 0.4 * ease((pull - 0.72) / 0.28),
            -0.36 * on,
            sides[i] * 0.12 * on,
          );
        for (let i = 0; i < 9; i++) cue('skid' + i, pull > i / 9);
      }
      F.mood =
        u < 0.95 ? 'haha' : u < 0.98 ? 'idle' : u < 1.36 ? 'grit' : u < 1.48 ? 'idle' : u < 1.88 ? 'grit' : 'shock';
      F.brow = u > 1.8 ? 1 : u > 0.95 ? 0.4 : -0.4;
      F.up = see > 0.3 ? -1 : 0;
      cue('tug1', u > 1.06);
      cue('tug2', u > 1.56);
      cue('whirr', u > 2.2);
      for (let i = 0; i < 3; i++) cue('click' + i, u > 1.8 + i * 0.12);
    } else if (u < FACEHIT) {
      // Off his feet, chin onto the cup: nose down, tail end up, boots scrabbling for the floor behind him. The pin stands open to the side.
      const a = clamp01((u - HOOK) / 0.26),
        s = u - HOOK - 0.26,
        back = ease((u - OVER) / 0.34),
        th = -0.46 * (1 - a) + 0.96 * ease(a) + (s > 0 ? 0.3 * sin(min(PI, s * 11)) * exp(-s * 4) : 0),
        k = 1 - back;
      P.z = mix(AHEAD - 0.6 + 2.7, SEAT, max(back, a));
      P.y = -0.3 * (1 - a) + 0.9 * hop(back);
      P.rx = mix(th, -0.32, back);
      P.hx = (mix(0.2, -0.62, ease(a)) + 0.05 * sin(s * 15) * a) * k + 0.25 * back;
      P.hz = 0.05 * sin(s * 9) * a * k;
      P.rz = 0.06 * sin(max(0, s) * 6.3) * k;
      P.hook = ease(a) * k;
      P.air = ease(a * 1.3) * (1 - ease((u - OVER - 0.2) / 0.14));
      P.sq = -0.3 - 0.25 * beat(s, 0, 0.05, 0.08, 0.3) + 0.1 * sin(s * 12);
      P.py = mix(CUPY + 0.3, 0.6, ease(a * 1.6)) - 0.06 * beat(s, 0, 0.05, 0.08, 0.3);
      P.pa = PI / 2 - 0.45 * (1 - ease(a * 1.6));
      P.pz = SPOT;
      for (const i of [0, 1]) put(i, 1.95 - 0.22 * i + 2.7, 0.445, -0.36, 0, sides[i] * 0.3); // the boots leave from where they skidded to
      for (const i of [0, 1]) {
        const q = sin(u * 17 + i * PI);
        dangle(
          i,
          0.1,
          -1.15 + 0.2 * q * k + 0.45 * back + 0.5 * hop(back) + 0.45 * (1 - ease(a)),
          -1.2 + 0.45 * q * k + 1.9 * back,
          0.25 - 0.45 * q * k - 0.25 * back,
        );
      }
      if (back > 0) seat(ease((u - OVER - 0.12) / 0.2), SEAT);
      if (back > 0 && back < 1) for (const i of [0, 1]) P['y' + i] += 0.55 * (1 - ease((u - OVER - 0.24) / 0.2));
      P.wind = 0.85 + 0.12 * sin(u * 14) * k;
      {
        const e = ease(a) * k;
        P.ta = 0.3 + 0.15 * e;
        P.ty0 = mix(TY, 0.1, e);
        P.tr = mix(TR, 0, e);
      }
      // The floor lets go of the plunger only now.
      const f = clamp01((u - OVER - 0.12) / (FACEHIT - OVER - 0.12)),
        gaze = ease((u - OVER - 0.28) / 0.22);
      if (f > 0) {
        // up in front of him, higher than his hood, a moment of hanging there while he looks up after it, then down on his eye at once
        const rise = clamp01((u - OVER - 0.12) / 0.5),
          tip = clamp01((u - FACEHIT + 0.12) / 0.05),
          drop = clamp01((u - FACEHIT + 0.075) / 0.075);
        target(
          0.45 * rise,
          0.6 + 7.0 * (1 - (1 - rise) ** 2.2) + 0.12 * sin(tip * PI),
          mix(SPOT, 7.9, 1 - (1 - rise) ** 2),
          PI / 2 + 0.5 * ease(rise) + 0.5 * tip,
        );
        P.stuck = drop ** 1.5;
        P.sq = 0.4 * (1 - f) + 0.2 * drop;
        P.loop = 0;
        P.sag = 0.6 * hop(rise);
        P.hx -= 0.3 * gaze;
      }
      F.mood = back > 0.4 && u < OVER + 0.44 ? 'stun' : 'shock';
      F.up = u > OVER + 0.44 ? 1 : 0;
      F.brow = 1;
      cue('chin', a >= 1);
      cue('letgo', f > 0);
      cue('seat', u > OVER + 0.32);
    } else {
      // Right on one eye. The other one and the mouth can say what they think of it. One good pull, plop.
      const s = u - FACEHIT,
        d = u - PLOP;
      u += LATER;
      const up = ease((u - 6.3) / 0.36),
        hit = beat(s, -0.03, 0.03, 0.07, 0.3),
        pull = 1.3 * beat(d, -0.3, -0.14, -0.04, 0),
        rec = beat(d, 0, 0.04, 0.08, 0.3),
        base = SEAT,
        who = beat(u, 6.55, 6.7, 6.9, 7.05);
      P.z = base;
      both(base);
      seat(1 - up, base);
      P.y = 0.5 * hop(up) * (up < 1 ? 1 : 0);
      P.stuck = d < 0 ? 1 : 1 - ease(d / 0.05);
      P.out = 0;
      P.sq = d < 0 ? -0.3 * snap(s, 0.04, 0.6, 34, 7) + 0.62 * pull : 0.5 * sin(d * 40) * exp(-d * 12);
      P.fb = -0.12;
      P.fa = -0.05 + 0.3 * pull + 0.1 * sin(s * 13) * exp(-s * 3);
      P.loop = d < 0 ? 1.0 - 0.75 * pull : 0;
      P.poke = d > 0 ? 0.6 * (1 - ease(d / 0.1)) : 0;
      P.rx = -0.32 * (1 - up) + 0.06 * up - 0.12 * hit - 0.14 * pull - 0.16 * rec;
      P.hx = 0.25 * (1 - up) - 0.06 * up - 0.46 * hit - 0.3 * (1 - ease(s / 0.12)) + 0.06 * pull - 0.5 * rec;
      P.hz = 0.1 * sin(s * 7) * exp(-s * 2) - 0.1 * pull;
      P.hy = 0.12 * sin(u * 30) * pull;
      P.shake = pull;
      P.wind = 0.45 + 0.5 * pull - 0.9 * rec * up;
      P.dizzy = 0.8 * beat(s, 0.05, 0.15, 0.5, 0.7);
      F.mood =
        s < 0.1 ? 'stun' : d < 0 ? (pull > 0.2 ? 'grit' : 'shock') : d < 0.2 ? 'stun' : u < 6.6 ? 'dazed' : 'sniff';
      F.look = d < 0 && s > 0.1 ? 0.8 : 0;
      F.up = 0;
      F.brow = 0.8;
      cue('face');
      cue('plop', d > 0);
      cue('dock', d > 0.1);
      if (up >= 1) {
        // Did anybody see that? Nobody saw that. Backwards on tiptoe, whistling.
        P.hy = 0.8 * (beat(u, 6.67, 6.75, 6.82, 6.9) - beat(u, 6.86, 6.95, 7.0, 7.1));
        P.hx = -0.06 - 0.3 * ease((u - 7) / 0.1) * (1 - ease((u - 8.36) / 0.14));
        F.up = u > 7 && u < 8.4 ? 1 : 0;
        F.look = u > 7 ? (u < 8.4 ? 0.8 * sin((u - 7) * 5) : 0) : P.hy;
        P.hz = 0.1 * sin((u - 7) * 12) * ease((u - 7) / 0.1) * (1 - ease((u - 8.3) / 0.14));
        P.wind = mix(0.45, 0.15 * sin(u * 12), ease((u - 6.66) / 0.3));
        // Three long steps, each one a quick swing, a stop, the weight over the boot that has just come down; the last one only closes up.
        const GO = [
            [0, 7.02, SEAT, 2.75, 0.26],
            [1, 7.4, SEAT, 1.35, 0.28],
            [0, 7.8, 2.75, 0, 0.28],
            [1, 8.16, 1.35, 0, 0.2],
          ],
          at = [SEAT, SEAT],
          tip = ease((u - 6.72) / 0.12) * (1 - ease((u - 8.36) / 0.14));
        let sway = 0,
          dip = 0,
          lean = 0;
        GO.forEach(([i, from, a, b, long], n) => {
          const e = clamp01((u - from) / long),
            s = ease(e),
            land = u - from - long;
          if (u >= from) at[i] = mix(a, b, s);
          if (e > 0 && e < 1) {
            P['y' + i] = (n < 3 ? 0.75 : 0.4) * sin(PI * e);
            P['p' + i] = 0.35 * sin(PI * e);
          }
          sway -= sides[i] * (n < 3 ? 1 : 0.4) * sin(PI * e) * (e < 1 ? 1 : 0);
          lean += hop(e) * (e < 1 ? 1 : 0);
          dip += beat(land, 0, 0.05, 0.07, 0.17);
          cue('step' + n, land > 0);
        });
        for (const i of [0, 1]) {
          P['z' + i] = at[i];
          P['p' + i] += 0.42 * tip;
        }
        P.z = (at[0] + at[1]) / 2;
        P.x = 0.24 * sway;
        P.rz = -0.1 * sway;
        P.y = 0.1 * tip + 0.12 * lean - 0.14 * dip;
        P.rx = 0.06 - 0.12 * lean + 0.06 * dip;
        const done = beat(u, 8.36, 8.46, 9, 9.2);
        P.hy += 0.35 * done;
        P.hz -= 0.12 * done;
        P.hx -= 0.04 * done;
        F.look -= 0.7 * done;
        if (done > 0.3) F.mood = 'smug';
      }
    }
  }

  // ---- second trick: he sits down on his own spring. Getting off again is another matter.
  function boing(u, t, F, calm) {
    // [start of contact, deepest, take-off, height of the flight after it]
    const J_ = [
      [0.55, 0.72, 0.86, 0.5],
      [1.27, 1.46, 1.6, 1.3],
      [2.16, 2.62, 2.7, 4.2],
      [3.5, 3.6, 3.72, 1.5],
      [4.14, 4.22, 4.31, 0.55],
      [4.56, 4.62, 4.7, 0],
    ];
    const sitOn = ease(u / 0.4),
      end = ease((u - 4.72) / 0.36),
      k = sitOn * (1 - end);
    const H = 3.3;
    let h = H,
      air = 0,
      press = 0,
      n = 0;
    J_.forEach(([a, b, c, up], i) => {
      const next = J_[i + 1]?.[0] ?? 9;
      if (u >= a) n = i;
      if (u >= a && u < c) {
        const deep = [0.4, 0.9, 1.5, 1.35, 0.7, 0.35][i];
        press =
          u < b
            ? sin((PI / 2) * clamp01((u - a) / (i === 2 ? 0.2 : b - a)))
            : cos((PI / 2) * clamp01((u - b) / (c - b))) ** 0.7;
        h = H - deep * press;
      } else if (u >= c && u < next && up) {
        const e = (u - c) / (next - c);
        air = up * hop(e);
      }
    });
    P.sit4 = k;
    P.coil = mix(2.4, h, k);
    const body = 0.65 + h + air;
    P.y = mix(0.4 * hop(sitOn) - 0.25 * beat(u, 4.75, 4.95, 5.0, 5.2), body - BODY[1], k);
    P.air = k;
    both(0, 0.9 * k);
    P.z = -0.1 * k;
    P.wind = 0.3 * (1 - k);
    const top = air > 2 ? ease((air - 2) / 2) : 0,
      flap = sin(u * 21);
    for (const i of [0, 1])
      dangle(
        i,
        0.5 + 0.2 * top,
        -1.05 + 0.75 * press - 0.4 * top,
        1.0 + 0.2 * press + (n > 2 ? 0.3 * flap * sides[i] : 0) - 0.5 * top,
        -0.45 + 0.6 * top,
      );
    P.hx = -0.06 + 0.22 * press - 0.15 * top + (air > 0.1 && u > 2.7 && u < 3.5 ? 0.35 * ease((u - 3.05) / 0.2) : 0);
    P.rx = 0.06 * (1 - k) - 0.06 * k + 0.12 * press;
    P.rz = n > 2 ? 0.1 * flap * k * calm : 0.05 * sin(u * 5) * k;
    P.shake = n === 2 && u > 2.36 && u < 2.63 ? 1 : 0;
    P.poke = 0.3 * beat(u, 2.7, 2.8, 3.1, 3.4);
    P.sq = -0.2 * press;
    F.mood =
      u < 1.27 ? 'smug' : u < 2.16 ? 'manic' : u < 2.66 ? 'grit' : u < 3.05 ? 'haha' : u < 4.6 ? 'shock' : 'dazed';
    F.brow = n === 2 && u < 2.7 ? -1 : n > 2 ? 1 : 0;
    F.up = u > 3.0 && u < 3.5 ? -1 : 0;
    F.glow = n === 2 && u < 2.7 ? 0.6 : 0;
    J_.forEach(([a, , c], i) => {
      cue('coil' + i, u > a);
      cue('jump' + i, u > c);
    });
  }

  // ---- two gags while nobody fights: who tapped me? And: he knows something.
  function fidget(u, t, F, calm) {
    if (u < 3.85) {
      const tapping = (at) => beat(u, at, at + 0.06, at + 0.07, at + 0.14),
        taps = [0.62, 0.8].reduce((s, a) => s + tapping(a), 0) + [1.72, 1.88].reduce((s, a) => s + tapping(a), 0),
        on = clamp01((u - 0.1) / 0.44) * (1 - clamp01((u - 3.1) / 0.44)),
        front = ease((u - 2.55) / 0.3) * (1 - ease((u - 2.96) / 0.16)),
        clearing = beat(u, 0.1, 0.4, 0.48, 0.6) + beat(u, 2.94, 3.12, 3.4, 3.54);
      P.tap = on;
      P.ty = 1.3 * clearing + (0.55 - 0.97 * min(1, taps)) * (1 - front) - 1.25 * front;
      P.tx = 0.35 * front;
      P.tz = -0.3 * (1 - min(1, taps)) + 2.9 * front;
      P.tx += 0.3 * sin(u * 17) * ease((front - 0.6) / 0.4);
      const a = beat(u, 0.95, 1.08, 1.42, 1.56),
        b = beat(u, 1.98, 2.08, 2.34, 2.46),
        look = beat(u, 2.56, 2.72, 3.1, 3.3),
        sad = beat(u, 3.45, 3.56, 3.68, 3.82);
      P.hy = 0.85 * a + 0.95 * b - 0.3 * look;
      P.ry = 0.2 * (a + b) - 0.1 * look;
      P.hx = -0.06 + 0.1 * min(1, taps) - 0.12 * look + 0.1 * sad;
      P.rz = 0.06 * (a + b);
      P.y = 0.1 * b - 0.1 * look;
      P.hz = 0.1 * look - 0.2 * sad;
      P.y += 0.16 * sad;
      P.x = 0.1 * (a + b);
      P.wind = 0.3 * sad;
      F.mood =
        u < 0.66
          ? 'idle'
          : u < 0.95
            ? 'sniff'
            : u < 1.72
              ? 'idle'
              : u < 2.55
                ? 'angry'
                : u < 3.2
                  ? 'shock'
                  : u < 3.8
                    ? 'sniff'
                    : 'idle';
      F.look = u < 0.95 ? 0 : a > 0.3 || b > 0.3 ? 1 : look > 0.3 ? -0.8 : 0;
      F.up = look > 0.3 ? 0.7 : 0;
      F.brow = look > 0.3 ? 1 : u > 1.7 && u < 2.5 ? -0.8 : 0;
      [0.62, 0.8, 1.72, 1.88].forEach((a, i) => cue('tap' + i, u > a + 0.06));
      if (b > 0.1) put(1, 0, 0.2 * b, 0.3 * b);
    } else {
      // It wants out. He holds it in, the spring winds itself tighter and tighter; a look right, a look left ... psst.
      const c = u - 3.85,
        s = c - 0.75,
        CL = [0.3, 0.72, 1.14],
        out_ = 1 - ease((s - 2.0) / 0.3),
        hold = (CL.reduce((g, a) => g + snap(c - a, 0.07, 0.3), 0) / 3) * out_,
        loose = ease(c / 0.24) * (1 - ease((c - 0.3) / 0.9)),
        jolt = CL.reduce((g, a) => g + beat(c, a, a + 0.05, a + 0.07, a + 0.2), 0),
        lr = beat(s, 1.0, 1.1, 1.3, 1.42) - beat(s, 1.42, 1.54, 1.72, 1.86),
        hand = clamp01((s - 1.76) / 0.46) * (1 - clamp01((s - 3.5) / 0.46)),
        say = span(s, 2.25, 3.2, 0.1),
        hee = beat(s, 3.2, 3.3, 3.8, 4.2),
        q = s * 38;
      P.wind = 1.0 * hold - 0.5 * loose + 0.35 * hee * abs(sin(s * 14));
      P.ta = 0.3 + 0.25 * hold;
      P.knees = -0.5 * hold;
      P.shake = 1.1 * max(0, hold) ** 2;
      P.y = 0.42 * hold - 0.34 * loose - 0.16 * jolt - 0.12 * say + 0.05 * hee * abs(sin(s * 14));
      both(0, 0, 0.6 * hold, -0.06 * hold, 0.18 - 0.2 * hold);
      P.poke = 0.3 * hold ** 2 * (0.7 + 0.3 * sin(q));
      P.sq = -0.3 * hold;
      P.hy = 0.8 * lr - 0.22 * say;
      P.hand = hand;
      P.ty = 0.1 * sin(s * 5) * say;
      P.tx = 0.05 * sin(s * 7) * say;
      P.rx = 0.06 + 0.26 * say - 0.1 * hee;
      P.hx = -0.06 - 0.12 * jolt - 0.12 * say + 0.04 * sin(s * 25) * say;
      P.z = 0.25 * say;
      P.hz = -0.18 * say + 0.05 * sin(s * 28) * hee;
      P.x = 0.2 * say;
      P.rz = -0.05 * say;
      F.mood =
        c < 0.3
          ? 'smug'
          : s < 1.85
            ? 'grit'
            : say > 0.2
              ? floor(s * 9) % 2
                ? 'chuckle'
                : 'idle'
              : hee > 0.2
                ? 'chuckle'
                : 'idle';
      F.look = abs(lr) > 0.2 ? sign(lr) : say > 0.2 ? 0.3 : 0;
      F.brow = s < 1.85 ? 0.7 * hold : 0;
      F.glow = 0.4 * hold;
      CL.forEach((a, i) => cue('click' + i, c > a));
    }
  }

  // Not a sound: shoulders, spring, plunger. Every fourth one gets out.
  function laugh(s, t, F, calm) {
    const on = ease(s / 0.15) * (1 - ease((s - 2.35) / 0.25)),
      q = s * 8.2,
      c = abs(sin(((q * PI) / 2) * 1.0)),
      slip = beat(s, 0.92, 0.97, 1.02, 1.14) + beat(s, 1.86, 1.91, 1.98, 2.12),
      look = beat(s, 1.1, 1.18, 1.4, 1.5);
    P.y = (-0.26 + 0.16 * c) * on + 0.16 * slip;
    P.rx = 0.06 + (0.2 + 0.05 * c) * on - 0.2 * slip;
    P.hx = -0.06 + (0.2 - 0.12 * c) * on - 0.45 * slip - 0.12 * look;
    P.hz = 0.11 * sin((q * PI) / 2) * on * calm;
    P.rz = -0.05 * sin((q * PI) / 2) * on;
    P.wind = (0.75 - 0.75 * c) * on - 0.9 * slip;
    P.ta = 0.3 + 0.12 * on;
    P.poke = 0.75 * slip + 0.06 * c * on;
    P.sq = 0.2 * slip - 0.1 * c * on;
    P.hy = 0.3 * on * sin(s * 2.2) - 0.6 * look;
    P.knees = 0.3 * on;
    F.mood = slip > 0.2 ? 'haha' : look > 0.3 ? 'shock' : 'chuckle';
    F.up = slip > 0.2 ? 0.5 : -0.5 * on * (look > 0.3 ? 0 : 1);
    F.look = look > 0.3 ? -1 : 0;
    cue('slip1', s > 0.94);
    cue('slip2', s > 1.88);
    const i = floor(s * 8.2) % 2;
    put(i, 0, 0, 0.18 * c * on);
  }

  function dizzy(u, t, F, calm) {
    // He sits, the plunger hangs out and goes round, and the tail draws circles in the air.
    const down = ease(u / 0.24),
      up = ease((u - 2.02) / 0.3),
      w = down * (1 - up),
      q = u * 6.6;
    P.z = -0.5 * w;
    seat(w, P.z, sin(t * 7) * exp(-u));
    P.y = 0.5 * hop(clamp01(u / 0.24)) * (1 - up) + 0.3 * hop(up);
    P.rx = w * (-0.05 + 0.1 * cos(q) * calm) + 0.06 * (1 - w);
    P.rz = 0.13 * w * sin(q) * calm;
    P.hx = 0.12 * w + 0.16 * w * cos(q - 0.7);
    P.hz = 0.26 * w * sin(q - 0.7);
    P.hang = w;
    P.hangL = 0.62;
    P.swx = 0.75 * w * sin(q - 1.4);
    P.swz = 0.5 * w * cos(q - 1.4) + 0.3;
    P.wind = w * (0.05 + 0.22 * sin(q));
    P.ty0 = TY + w * (0.12 + 0.2 * sin(q + 0.6));
    P.tr = TR + w * (-0.22 + 0.14 * cos(q + 0.6));
    P.ta = 0.3 + 0.25 * w;
    P.sad = w;
    P.crook = w * (0.8 + 0.2 * sin(q));
    P.dizzy = w;
    F.mood = u < 0.5 ? 'stun' : 'dazed';
    F.look = sin(q) * w;
    F.up = cos(q) * w;
    cue('seat', u > 0.24 && w > 0.5);
  }

  // ---- broken: pin, drum and plunger lie where they came to rest
  const PIN = { to: V(3.3, 0, 1.2), lie: turn(0, 0.6, 0) },
    PLUG = { to: me.lies.plug, lie: turn(-0.62, -0.6, 0) };
  const gone = (drum = 9, pin = 9) => {
    P.off = 2;
    const [h, , n] = thrown(drum, 1.98, 4);
    P.dropY = drum > 5 ? 0 : h;
    P.fall = drum > 5 ? 1 : ease(drum / 0.22);
    P.run = ease((drum - 0.16) / 1.5);
    P.fly = 1 - ease((drum - 0.1) / 0.3);
    if (lost === null) fling('pin', pin, PIN.to, PIN.lie, 15, [0, 1, 0], 3);
    fling('plug', drum, PLUG.to, PLUG.lie, 5, [1, 0, 0], 0);
    for (let i = 1; i < 3; i++) cue('clang' + i, n >= i && drum < 3);
  };
  // The pin has just gone: for `wait` seconds the drum sags on its other bearing and rattles, then it drops out and rolls away. `age` = seconds since.
  const falling = (age, wait) => {
    if (age >= wait) gone(age - wait, age);
    else if (lost === null) fling('pin', age, PIN.to, PIN.lie, 15, [0, 1, 0], 3);
    P.droop = 0.3 * snap(age, 0.07, 0.35, 34, 9) * (age < wait + 0.6 ? 1 : 0);
    cue('pin', lost === null && age < 3);
    cue('drumdrop', age > wait && age < 3);
  };
  // What is left to attack with: a look at the drum, then the tail over his head, three clicks, sproing. The same story as in the second half of Disarmed. Then he has to pick it up again.
  function tailOnly(u, t, F, calm) {
    const v = u + 0.76,
      END = 6.05,
      s = v - END;
    disarmed(min(v, END), t, F, calm);
    if (s <= 0) return;
    const a = P,
      k = ease((s - 0.85) / 0.45),
      look = beat(s, 2.2, 2.4, 3.3, 3.55);
    a.roll = mix(14.4, 3.6, ease(s / 0.85));
    a.y -= 0.1 * abs(sin(s * 11)) * (1 - k);
    a.hy = 0.5 * ease(s / 0.2);
    a.hx += 0.1 * ease(s / 0.2);
    blank();
    P.t = t;
    P.calm = calm;
    rest(t, 0, P.F);
    for (const n in a) if (typeof a[n] === 'number' && !SOLID.has(n)) P[n] = mix(a[n], P[n], k);
    P.roll = a.roll;
    P.sad = k < 0.5 ? 1 : 0;
    for (const n of ['off', 'run', 'fall', 'fly', 'dropY', 'droop']) P[n] = a[n];
    P.fl = a.fl;
    P.on = a.on;
    P.hy -= 0.75 * look;
    P.hx += 0.16 * look;
    P.ry -= 0.15 * look;
    if (k < 0.5) Object.assign(P.F, a.F, { mood: 'grit', look: 0.7 });
    else if (look > 0.3) Object.assign(P.F, { mood: 'dazed', look: -0.8, up: -0.6, brow: 1 });
    for (let i = 0; i < 3; i++) cue('click' + (i + 5), s > 0.2 + 0.25 * i);
  }
  function disarmed(u, t, F, calm) {
    // The pin flies. The drum hangs by one bearing ... and is off, unrolling everything he has.
    const DROP = 0.5,
      WHIP = 3.46,
      hit = snap(u, 0.05, 0) * (1 - ease((u - 0.14) / 0.4));
    falling(lost === null ? u : max(lost, u), DROP);
    if (u < DROP) P.poke = 0.1 * abs(sin(u * 40));
    P.rz = 0.16 * hit;
    P.hx = -0.06 - 0.3 * hit;
    P.hz = 0.2 * hit;
    P.wind = -0.6 * hit * cos(u * 14);
    P.y = 0;
    F.mood = 'stun';
    if (u > DROP) {
      const look = beat(u, 0.72, 0.9, 1.9, 2.1),
        k = ease((u - 0.9) / 1.0),
        th = clamp01((u - 2.02) / 0.42) * (1 - ease((u - WHIP) / 0.1)),
        lo = ease((u - 5.15) / 0.4);
      P.hy = mix(-0.2, -0.75, k) * look;
      P.ry = -0.22 * k * look;
      P.hx = -0.06 + 0.2 * look;
      P.rx = 0.06 + 0.1 * look;
      P.hz = 0.1 * look;
      F.look = -0.8 * look;
      F.up = -0.8 * look;
      F.mood = u < 1.6 ? 'shock' : u < 2.1 ? 'dazed' : 'rage';
      F.brow = u < 2.1 ? 1 : -1;
      // Then the tail has to do it. Up over his head, wound to the last click ...
      let g = 0,
        jolt = 0,
        tilt = 0;
      [
        [2.52, 0.18],
        [2.78, 0.3],
        [3.04, 0.52],
      ].forEach(([c, w], i) => {
        g += w * snap(u - c, 0.07, 0.22);
        jolt += (0.6 + 0.3 * i) * beat(u, c, c + 0.05, c + 0.06, c + 0.17);
        tilt +=
          (i % 2 ? -1 : 1) *
          (0.1 + 0.07 * i) *
          ease((u - c) / 0.07) *
          (1 - ease((u - c - 0.24) / 0.07) * (i < 2 ? 1 : 0));
        cue('click' + i, u > c);
      });
      if (u > 2.02) {
        const last = ease((u - 3.2) / 0.08);
        P.claw = th;
        P.load = g;
        P.wind = 0.6 * th;
        P.y = (0.18 - 0.85 * g - 0.12 * jolt) * th;
        P.rx = 0.06 + (0.3 - 0.5 * g) * th;
        P.hx = -0.06 + (-0.3 + 0.42 * g - 0.1 * jolt) * th;
        P.hz = tilt * th;
        P.rz = -0.4 * tilt * th;
        P.knees = 0.3 * g * th;
        P.shake = 1.5 * last * th;
        F.glow = 0.7 * g * th;
        F.mood = u < 2.5 ? 'rage' : u < 3.2 ? 'grit' : 'manic';
        both(0, 0, 0.3 * th * (1 - g), 0.0);
      }
      // ... SPROING. It has never been the same since.
      // It stands there a moment, quivering, then it topples from the root; the middle hits first, the end slaps down after it.
      if (u > WHIP) {
        const loaded = { ...P },
          s = u - WHIP,
          r = exp(-s * 5),
          still = ease((s - 0.4) / 0.12),
          FALL = 0.6,
          HIT = FALL + 0.52,
          f = clamp01((s - FALL) / 0.52) ** 2.1,
          slap = s - HIT - 0.06,
          bump = beat(s, HIT - 0.01, HIT + 0.04, HIT + 0.06, HIT + 0.24);
        P.wind =
          -0.92 + 0.12 * still + 0.14 * f + 0.8 * sin(s * 34) * r * (1 - still) + 0.05 * sin(s * 70) * still * (1 - f);
        P.ta = mix(mix(0.8, 1.2, still), 0.25, f);
        P.ty0 = -0.4 * (1 - still) + 0.4 * sin(s * 17) * r * (1 - still);
        P.tr = -1.8 * f;
        P.wag = 0.9 * r;
        P.wagf = 17;
        P.limp = clamp01((s - HIT + 0.02) / 0.2);
        P.flip = 0.5 * hop(clamp01(slap / 0.17));
        P.kink = 1 + 0.35 * sin(slap * 25) * exp(-max(0, slap) * 6) * (slap > 0 ? 1 : 0);
        P.y = 0.3 * beat(s, 0, 0.06, 0.1, 0.3) - 0.22 * lo - 0.22 * bump;
        const see = beat(s, 1.26, 1.42, 1.9, 2.12),
          hear_ = ease((s - FALL) / 0.1) * (1 - ease((s - 1.2) / 0.1));
        P.rx = -0.14 * beat(s, 0, 0.06, 0.2, 0.5) + 0.06 + 0.12 * lo - 0.2 * bump;
        P.z = -0.12 * bump;
        P.hy = 0.95 * see;
        P.ry = 0.25 * see;
        P.hx = -0.06 - 0.1 * see + 0.2 * lo * (1 - see) + 0.12 * bump;
        P.hz = -0.12 * see + 0.08 * lo;
        F.mood = s < HIT ? 'shock' : s < 1.95 ? 'stun' : 'sleepy';
        P.sad = lo;
        F.look = 0.9 * max(see, 0.7 * hear_);
        F.up = see > 0.3 ? -0.4 : -0.7 * lo;
        F.brow = 1;
        F.glow = 0;
        if (s < 0.1)
          for (const n of ['y', 'z', 'rx', 'hx', 'hy', 'hz', 'rz']) P[n] = mix(loaded[n], P[n], ease(s / 0.1));
        cue('sproing');
        cue('flop', s > HIT);
        cue('tipslap', slap > 0);
      }
    }
  }

  // Nothing left to fight with. The one thing he still has is his own tail: he folds it before his face and hides behind it.
  function surrender(u, t, F, calm) {
    // Out of a fight the drum falls first and he looks after it. After Disarmed all of it lies there already, the tail as well: that he drags in and rolls up from its end.
    // Then the roll goes round him, close by, and leaves the tail behind it before his face. The last bit is pulled tight.
    if (sur.age) gone();
    else falling(lost ?? u, 0.3);
    const A = sur.limp ? 0.38 : sur.age ? 0.15 : 0.5,
      B = A + 0.88,
      look = sur.age ? 0 : beat(u, 0.2, 0.32, 0.5, 0.72),
      tight = beat(u, B - 0.04, B + 0.03, B + 0.06, B + 0.2);
    const fold = clamp01((u - A) / 0.8),
      peek = beat(u, 1.9, 2.06, 2.42, 2.56),
      low = ease((u - 3.05) / 0.75),
      w = fold * (1 - low);
    P.limp = sur.limp ? 1 - clamp01((u - A) / 0.2) : 0;
    P.wrap = clamp01((u - A) / 0.3);
    P.roll = sur.limp && u < A + 0.1 ? mix(14.4, 3.6, ease(u / A)) : mix(3.6, 14.4, ease((u - A - 0.12) / 0.76));
    const rest = sur.limp ? 1 - ease(u / 0.22) : 0;
    // Three short shivers. Between them he holds his breath, and each time he sinks a little and pulls the tail tighter.
    const down = ease(fold),
      bout = (v) => (span(v, 1.46, 1.78, 0.07) + 0.8 * span(v, 2.68, 2.98, 0.07)) * w * calm,
      sh = (v) => bout(v) * sin(v * 2 * PI * 10),
      deep = (ease((u - B) / 0.1) + 0.7 * ease((u - 2.52) / 0.12)) * w;
    P.peek = peek;
    P.rat = 0.075 * sh(u - 0.04);
    P.tdrop = -0.05 * deep - 2.0 * low;
    P.y = -0.22 * rest - 0.86 * down + 0.08 * peek + 0.4 * low - 0.2 * deep - 0.16 * tight;
    P.rx = 0.06 + 0.12 * rest + 0.03 * w + 0.03 * deep + 0.1 * look;
    P.hx = -0.06 + 0.2 * rest - 0.13 * w - 0.2 * peek * w + 0.03 * deep - 0.02 * low + 0.2 * look + 0.08 * tight;
    P.ry = -0.12 * look;
    P.hz = 0.08 * rest - 0.09 * w * (1 - peek) + 0.08 * peek - 0.03 * sh(u - 0.02);
    P.hy = 0.05 * sin(u * 2) * w + 0.08 * low - 0.45 * look + 0.3 * peek * sin((u - 1.98) * 14);
    P.rz = 0.03 * sh(u);
    P.x = 0.03 * sh(u);
    P.knees = -0.42 * down * (1 - 0.6 * low);
    for (const i of [0, 1]) {
      const a = clamp01((u - 0.02 - 0.07 * i) / 0.22);
      put(i, -0.1 * ease(a), 0.25 * sin(PI * a), 0, -sides[i] * 0.2 * ease(a), sides[i] * mix(0.18, -0.24, ease(a)));
    }
    F.mood = u < 1.7 ? 'shock' : 'shock';
    F.brow = 1;
    F.up = look > 0.3 ? -0.8 : peek > 0.3 ? 0.2 : low > 0.1 ? 0.3 * (1 - low) : -0.4;
    F.look = look > 0.3 ? -0.8 : peek > 0.3 ? 0.9 * sin((u - 1.98) * 14) : low > 0.6 ? 0.3 * sin(u * 2.3) : 0;
    cue('fold', u > B - 0.04);
    F.k = 1 - 0.5 * low;
  }

  // Again! Again! There is a little one who has found out that falling in is worth it.
  function helps(u, t, F, calm) {
    // Down it goes; just above the well he stops and aims. It grips, the load pulls his chin down, and he straightens in three heaves, the tail clicking along.
    const WZ = 3.75,
      H0 = 0.5,
      GRIP = 1.12,
      HEAVE = [1.34, 1.66, 1.98],
      OFF = 3.34,
      JUMP = 4.4,
      IN = 4.9,
      grip = u > GRIP,
      let_ = u > OFF,
      down = 0.7 * ease((u - 0.12) / 0.5) + 0.3 * ease((u - 0.86) / 0.2);
    let lift = 0,
      heave = 0;
    HEAVE.forEach((c, i) => {
      lift += snap(u - c, 0.15, 0.12, 26, 11) / 3;
      heave += beat(u, c - 0.08, c + 0.03, c + 0.08, c + 0.24);
      cue('click' + i, u > c);
    });
    const over = ease((u - 2.3) / 0.6),
      set = ease((u - 2.86) / 0.4),
      away = ease((u - OFF - 0.06) / 0.4),
      look = beat(u, 3.45, 3.65, 4.4, 4.6),
      jump = clamp01((u - JUMP) / (IN - JUMP)),
      gasp = beat(u, JUMP + 0.02, JUMP + 0.16, IN, IN + 0.2),
      sigh = beat(u, 4.98, 5.14, 5.5, 5.8),
      back = ease((u - 5.45) / 0.5),
      load = snap(u - GRIP, 0.07, 0.3) * (1 - lift) * (1 - set),
      turned = over * (1 - ease((u - 4.5) / 0.45)),
      bend = down * (1 - 0.75 * lift) * (1 - set);
    P.well = 1;
    P.wz = WZ;
    P.wx = -0.1;
    P.wind = -0.2 + 0.2 * (1 - down) + 0.2 * back + 0.9 * lift * (1 - set) + 0.12 * heave;
    P.z = 0.55 + 0.25 * bend + 0.1 * load - 0.25 * heave - 0.2 * gasp;
    P.y = 0.12 - 0.3 * bend - 0.22 * load - 0.12 * heave + 0.12 * lift * (1 - away);
    P.rx = 0.2 + 0.2 * bend + 0.1 * load - 0.26 * heave - 0.16 * gasp;
    P.hx =
      -0.08 +
      0.16 * bend +
      0.22 * load -
      0.12 * heave +
      0.08 * set * (1 - away) +
      0.1 * look -
      0.28 * gasp -
      0.3 * sigh;
    P.hz = 0.07 * heave * (u < 1.8 ? 1 : -1);
    P.ry = 0.42 * turned;
    P.hy = 0.42 * turned - 0.05 * look;
    P.shake = 0.6 * heave;
    P.p0 = P.p1 = -0.14 * heave; // on his heels
    // The plunger hangs straight down from his chin; the little one, once it holds, hangs from the plunger. Before the little one jumps it is back in its dock, out of the way.
    const px = mix(-0.1, 2.35, over),
      pz = mix(WZ, 3.35, over),
      swing = 0.16 * sin((u - GRIP) * 6.2) * lift * (1 - set) * calm,
      py = u < GRIP ? mix(2.95, 2.0, down) : mix(mix(2.0, 3.05, lift), 1.54, set) - 0.0 * load;
    P.out = u < 5 ? 1 - away : back;
    if (u < 5) target(px + swing * 0.8, mix(py, 2.9, away), pz);
    else target(-0.1, 2.95, WZ);
    P.sq =
      u < GRIP
        ? 0
        : let_
          ? 0.3 * sin((u - OFF) * 34) * exp(-(u - OFF) * 8)
          : -0.2 * snap(u - GRIP, 0.05, 0.6) + 0.22 * lift * (1 - set) + 0.16 * heave;
    P.kx = -0.1;
    P.kz = WZ;
    P.ky = H0 + 0.04 * abs(sin(u * 9)) * (1 - down);
    if (grip && !let_) {
      P.kx = P.px;
      P.kz = P.pz;
      P.ky = max(H0 * (1 - over) + 0.05 * over, P.py - 1.49 - 0.4 * P.sq);
      P.kc = 0.22 * sin((u - GRIP) * 6.2 - 0.9) * lift * (1 - set);
      P.kb = 1.6 * lift;
    }
    if (let_) {
      const a = jump,
        g = floor(u * 4) % 2,
        n = u - OFF - 0.3;
      P.kb = 1.6 - 1.9 * ease(n / 0.3);
      P.kx = mix(2.35, -0.1, a);
      P.kz = mix(3.35, WZ + 0.1 * hop(a), a);
      P.ky = a < 1 ? mix(0.04, H0, a) + 1.95 * hop(a) ** 0.8 : H0 + 0.1 * abs(sin((u - IN) * 12)) * exp(-(u - IN) * 4);
      if (n > 0 && u < JUMP) P.ky += 0.28 * abs(sin((n / (JUMP - OFF - 0.3)) * 3 * PI));
      P.kc = a > 0 ? 0 : 0.1 * (g ? 1 : -1);
      P.ka = a < 1 ? 2 * PI * ease(a) : 0;
    }
    F.mood =
      u < GRIP
        ? 'sniff'
        : u < 2.25
          ? 'grit'
          : u < 2.9
            ? 'sniff'
            : u < JUMP
              ? 'chuckle'
              : u < 4.98
                ? 'shock'
                : u < 5.5
                  ? 'blink'
                  : 'sniff';
    F.up = sigh > 0.3 ? 0 : -0.9;
    F.look = 0.7 * over * (1 - ease((u - 4.5) / 0.3));
    F.brow = 0.9;
    cue('grip', grip);
    cue('plop', let_);
    cue('in', jump >= 1);
    for (let i = 3; i < 6; i++) cue('click' + i, u > HEAVE[i - 3] + 0.1);
  }

  // The mainspring winds itself up, faster and faster, and there is no more room in it.
  function die(u, t, F, calm) {
    // Click by click the spring presses him down, the drum runs backwards, light comes through his seams. Then, for one moment, nothing at all.
    const B = 1.62,
      HUSH = 1.4,
      k = clamp01(u / HUSH),
      s = u - B,
      hush = ease((u - HUSH) / 0.06),
      q = k * k;
    let g = 0,
      jolt = 0,
      side = 0;
    for (let i = 0; i < 8; i++) {
      const c = 0.16 + (HUSH - 0.2) * (1 - (1 - i / 8) ** 1.6),
        big = (i + 1) / 8;
      g += (big * snap(u - c, 0.05, 0.3)) / 4.5;
      jolt += (0.4 + big) * beat(u, c, c + 0.03, c + 0.04, c + 0.12);
      side = mix(side, (i % 2 ? -1 : 1) * (0.35 + 0.9 * big), ease((u - c) / 0.06));
      cue('click' + i, u > c);
    }
    const blow = beat(u, 0, 0.05, 0.1, 0.35);
    P.wind = -0.5 * beat(u, 0, 0.05, 0.06, 0.14) + 1.05 * g;
    P.ta = 0.3 + 0.15 * k;
    P.ty0 = mix(TY, -1.35, k);
    P.dspin = -2 * PI * 8 * g;
    P.seam = k * (0.6 + 0.5 * jolt) + 0.6 * hush;
    P.shake = (0.3 + 1.8 * q) * (1 - hush) * calm;
    P.y = -1.1 * g - 0.13 * jolt + 0.12 * hush;
    P.rx = 0.06 - 0.22 * blow + 0.26 * g;
    P.rz = 0.09 * side * (1 - hush);
    P.x = 0.1 * side * (1 - hush);
    P.hx = -0.06 - 0.3 * blow - 0.05 * k + 0.16 * jolt - 0.25 * hush;
    P.hz = -0.29 * side * (1 - hush);
    P.hy = 0.16 * side * (1 - hush);
    P.knees = 0.7 * g;
    P.poke = -0.12 * k + 0.35 * jolt * k;
    P.sq = -0.25 * k;
    if (lost !== null) falling(lost, 0.3);
    F.mood = k < 0.22 ? 'stun' : hush < 0.5 ? 'grit' : 'shock';
    F.look = P.hy;
    F.glow = q;
    F.brow = 1;
    if (s <= 0) return;
    P.seam = 0;
    P.sad = 1;
    P.dspin = 0;
    cue('burst');
    P.shake = 0;
    F.glow = 0;
    F.mood = 'ko';
    F.look = 0;
    P.poke = 0;
    P.bang = s;
    if (lost === null) {
      P.off = 2;
      P.run = ease((s - 0.05) / 0.62);
      P.fly = 1 - ease((s - 0.28) / 0.38);
      P.fall = 0;
    }
    P.hy = 0;
    const e = (x, y, z) => turn(x, y, z),
      v = (x, z) => V(x, 0, z);
    fling('body', s, v(-0.4, -1.3), e(1.35, 0.5, 0), 12, [1, 0, 0], 1);
    fling('head', s, v(0.5, 1.2), e(-0.16, 0.25, 0), 19, [0.2, 0, 1], 1);
    if (lost === null) {
      fling('drum', s, me.lies.drum, e(0.3, 0.7, 0), 16, [1, 0, 0], 2);
      fling('plug', s, v(1.4, 4.3), e(PI / 2 + 0, 0, 0), 21, [1, 0, 0], 2);
      fling('pin', s, v(4.4, 1.4), e(0, 0.5, 0), 18, [0, 1, 0], 2);
    }
    fling('footL', s, v(3.0, 2.6), e(0, 0.6, 0), 16, [1, 0, 0], 2);
    fling('footR', s, v(-1.9, 4.6), e(0, 0.3, PI / 2), 19, [1, 0, 0], 1);
    fling('thighL', s, v(3.6, 0.0), e(PI / 2, 0.4, 0), 20, [1, 0, 0], 2);
    fling('thighR', s, v(-2.6, -1.0), e(PI / 2, 2, 0), 15, [1, 0, 0], 2);
    fling('shinL', s, v(2.2, -1.0), e(PI / 2, 2.2, 0), 17, [1, 0, 0], 2);
    fling('shinR', s, v(-4.2, 0.2), e(PI / 2, 1, 0), 21, [1, 0, 0], 2);
    cue('rain1', s > 0.5);
    cue('rain2', s > 0.72);
    cue('rain3', s > 0.9);
  }

  const face = (F) => {
    const f = me.face;
    f.express(F.mood, F.k ?? 1);
    f.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    f.brow = F.brow;
    f.glow = F.glow;
    f.flash = clamp01(S.flash ?? 0);
    f.reduce = !!S.reduce;
    const w = me.paint?.shared?.uFlash;
    if (w) w.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
    live.dizzy = P.dizzy;
  };
  // Numbers that may not fade across a seam: switches, and places in the world.
  let lost = null,
    lostAt = 0,
    sur = { age: 0, limp: false };
  const fell = { x: 0, z: 0, yaw: 0 }; // seconds since the pin was knocked off, or null; how Surrender began; where he stood then
  const SOLID = new Set([
    't',
    'calm',
    'off',
    'run',
    'fall',
    'dropY',
    'bang',
    'well',
    'wx',
    'wz',
    'kx',
    'ky',
    'kz',
    'ka',
    'kb',
    'kc',
    'px',
    'py',
    'pz',
    'pa',
    'pb',
    'waves',
    'wavep',
    'wagf',
    'dspin',
    'sad',
    'crook',
    'ap0',
    'ap1',
    'fly',
    'load',
    'roll',
    'droop',
  ]);
  // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows (gravitydrop/seam.js): first the weight, a moment later boots and hands (names that end in a figure).
  let downed = false;
  const LIMB = /\d$/,
    seam = makeSeam(me, 'body>head body>jaw head>pin body>thigh*>shin*>foot*', 'drum');
  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      id = k + (s.extra?.act ?? '') + (k === 'idle' && (s.move ?? 0) >= 0.01 ? 'walk' : ''),
      old = P,
      next = t >= wasT && t - wasT < 0.5,
      size = me.root.scale.x || 1,
      at = me.root.position;
    if (!J.pin.userData.off) lost = null;
    else {
      if (lost === null) {
        lostAt = next ? t : t - 99;
        fell.x = at.x / size;
        fell.z = at.z / size;
        fell.yaw = me.root.rotation.y;
      }
      if (t < lostAt) lostAt = t - 99;
      lost = t - lostAt;
    }
    if (id === 'actsurrender' && (id !== wasK || t < wasT))
      sur = {
        age: lost !== null ? (lost > 2 ? 9 : 0) : (next && old.off === 2) || (s.p ?? 0) > 0.15 ? 9 : 0,
        limp: next && old.limp > 0.5,
      };
    aim(s);
    if (lost !== null && P.off === 2) {
      const x = fell.x - at.x / size,
        z = fell.z - at.z / size,
        r = me.root.rotation.y,
        k = ease(lost / 0.5);
      if (abs(x) + abs(z) + abs(fell.yaw - r) > 1e-3)
        P.away = { x: k * (x * cos(r) - z * sin(r)), z: k * (x * sin(r) + z * cos(r)), yaw: k * (fell.yaw - r) };
    }
    if (id !== wasK || t < wasT) {
      downed = seam.next(s, wasK, wasT);
      from = t >= wasT && t - wasT < 0.12 && !old.bang && !P.bang ? old : null;
      start = t;
      heard = {};
      fade =
        id.startsWith('idle') && wasK.startsWith('idle')
          ? 0.22
          : from && max(from.tap, from.hand, from.claw) > 0.3 && !['ouch', 'stun', 'die'].includes(k)
            ? 0.26
            : 0.12;
      if (!from) rig.forget();
    }
    wasK = id;
    wasT = t;
    const left = from ? (downed ? seam.k(t) : 1 - ease((t - start) / fade)) : 0,
      lag = from && downed ? seam.lag(t) : left;
    const want = [P.x0, P.z0, P.x1, P.z1],
      wag = P.wag;
    if (left > 0)
      for (const n in from)
        if (typeof P[n] === 'number' && typeof from[n] === 'number' && !SOLID.has(n)) {
          if ((n === 'out' || n === 'hook') && P[n] === 1) continue;
          P[n] = mix(P[n], from[n], LIMB.test(n) ? lag : left);
        }
    if (left > 0) {
      P.wag = wag * (1 - left);
      P.wag2 = from.wag * left;
      P.wagf2 = from.wagf;
    } // two beats of the tail cross over, each in its own time
    // A boot that has to stand somewhere else now is lifted there.
    if (left > 0 && left < 1)
      for (const i of [0, 1])
        P['y' + i] += min(0.4, 0.6 * hypot(want[i * 2] - from['x' + i], want[i * 2 + 1] - from['z' + i])) * hop(left);
    seam.free();
    rig.apply(P, flat());
    seam.mend(t);
    face(P.F);
  }

  // ---- what is seen the moment something happens
  const emit = (n, o) => me.fx?.emit(n, o),
    at = (n, x, y, z, o = {}) => ({ on: J[n], x, y, z, ...o }),
    low = (x, z, o = {}) => ({ on: me.root, x, y: 0.05, z, ...o }),
    R = me.reach;
  const dust = (x, z, n = 5, r = 0.2) => emit('puff', low(x, z, { n, r, speed: 1.6 }));
  const DO = {
    ping: () => {
      G.tw.v -= 6;
    },
    freeze: () => {
      G.tw.v -= 5;
      G.tn.v += 4;
    },
    fire: () => {
      for (const i of sides)
        emit(
          'puff',
          at('head', i * 1.0, -0.75, 1.7, { kind: 'steam', n: 2, r: 0.2, speed: 6, dir: [i * 0.7, -0.35, 1] }),
        );
    },
    crack: () => {
      emit('slash', {
        on: J.body,
        x: 0,
        y: 1.4,
        z: -2.4,
        axis: [1, 0, 0],
        dir: [0, 1, -0.4],
        r: 1.3,
        sweep: -2.2,
        color: 'cream',
      });
      emit('sparks', { on: J.body, x: 0, y: 0.3, z: -1.6, dir: [0, 1, -0.5], n: 14, speed: 5 });
      dust(0, P.z - 1, 6, 0.22);
    },
    slap: () => {
      emit('slam', low(0, SPOT, { r: 0.85, cracks: false, star: true }));
      dust(0, SPOT, 9, 0.24);
      G.hx.v += 3;
    },
    whirr: () => {
      emit('sparks', at('drum', 0, 0.5, 0.2, { dir: [0, 0.6, 1], n: 14, speed: 3 }));
    },
    chin: () => {
      emit('clink', { on: J.plug, x: 0, y: 0, z: 0, dir: [0, 1, 0], r: 0.6 });
      dust(0, SPOT, 6, 0.2);
      G.tn.v += 2;
    },
    letgo: () => {
      dust(0, SPOT, 5, 0.18);
    },
    seat: () => {
      dust(0, P.z - 0.4, 10, 0.28);
      emit('slam', low(0, P.z - 0.4, { r: 1.1, cracks: false, star: false }));
      G.tw.v -= 7;
      G.hx.v += 4;
    },
    face: () => {
      emit('clink', at('head', 0.42, 1.62, 1.8, { dir: [0, 0, 1], r: 0.6 }));
      G.tw.v -= 8;
    },
    plop: () => {
      emit('puff', { on: J.plug, x: 0, y: 0, z: 1.2, n: 4, kind: 'steam', r: 0.16, speed: 1.6, dir: [0, 0, 1] });
      G.tw.v += 5;
    },
    dock: () => {
      G.cup.v -= 9;
      G.hx.v += 2;
    },
    drop: () => {
      G.cup.v += 7;
      G.swing.v += 5;
    },
    pin: () => {
      emit('clink', at('head', 1.5, -0.44, 1, { dir: [1, 0.2, 0.4], r: 0.7 }));
      emit('sparks', at('head', 1.3, -0.44, 1, { dir: [1, 0.5, 0], n: 14, speed: 5 }));
    },
    drumdrop: () => {
      G.hx.v -= 3;
    },
    sproing: () => {
      emit('sparks', { on: J.body, x: 0, y: 0.3, z: -1.6, dir: [0, 1, -0.5], n: 18, speed: 6 });
      emit('puff', { on: J.body, x: 0, y: 0.3, z: -1.6, n: 5, r: 0.24, speed: 2 });
      G.hx.v += 5;
    },
    flop: () => {
      dust(0, -4.5, 8, 0.24);
    },
    tipslap: () => {
      dust(R.tip.x, R.tip.z, 8, 0.22);
      G.hx.v += 2;
    },
    fold: () => dust(0, 1.4, 3, 0.15),
    grip: () => {
      G.cup.v -= 4;
    },
    in: () => {
      emit('puff', low(P.wx, P.wz, { y: 1.3, n: 5, r: 0.16, speed: 1.4, dir: [0, 1, 0] }));
      G.hx.v -= 3;
    },
    burst: () => {
      emit('blast', at('body', 0, 0.8, 0.2, { r: 1.5, colors: ['red', 'blue', 'yellow', 'brass'] }));
      emit('puff', at('body', 0, 0.8, 0.2, { n: 12, r: 0.45, speed: 4 }));
      emit('chips', at('body', 0, 1.2, 0.5, { n: 16, speed: 6, colors: ['red', 'blue', 'yellow'] }));
    },
    rain1: () => dust(1.6, 1.6, 7),
    rain2: () => dust(-2.2, 1, 7),
    rain3: () => dust(1.4, -2.6, 7),
  };
  function hear(n) {
    if (DO[n]) return DO[n]();
    const k = n.replace(/\d+[ab]?$|[ab]$/, ''),
      i = +(n.match(/\d+/)?.[0] ?? 0);
    if (k === 'click') {
      G.tw.v -= 2.5;
      emit('sparks', { on: J.body, x: 0, y: 0.4, z: -1.5, dir: [0, 1, -0.3], n: 3, speed: 2 });
    } else if (k === 'stamp') dust(sides[i % 2], P['z' + (i % 2)] + 0.4, 4, 0.16);
    else if (k === 'step') {
      G.cup.v -= 1.5;
      G.tw.v += 1.2;
      dust(P.x, P.z + 0.5, 1, 0.1);
    } else if (k === 'tug') {
      G.tw.v -= 1.2;
      emit('sparks', at('drum', 0, 0.5, 0.2, { dir: [0, 1, 0.4], n: 6, speed: 2.5 }));
    } else if (k === 'skid') {
      for (const j of [0, 1]) emit('puff', low(sides[j], P['z' + j] - 0.3, { n: 2, r: 0.2, speed: 1.4 }));
    } else if (k === 'coil') {
      const w = [3, 5, 6, 9, 5, 3][i];
      dust(0, -0.4, w, 0.22);
      if (i === 3) emit('slam', low(0, -0.4, { r: 1.5, cracks: true, star: false }));
      G.hx.v += w;
    } else if (k === 'jump') {
      if (i === 2) {
        emit('slash', {
          on: me.root,
          x: 0,
          y: 3,
          z: -0.6,
          axis: [0, 0, 1],
          dir: [1, 0, 0],
          r: 1.5,
          sweep: 2,
          color: 'cream',
        });
        dust(0, -0.4, 10, 0.26);
      }
    } else if (k === 'tap') emit('sparks', { on: J.tip, x: 0, y: 0.7, z: 0, n: 3, speed: 1.4 });
    else if (k === 'clang') {
      emit('sparks', { on: J.drum, x: 0, y: -0.5, z: 0, n: 9 - 2 * i, speed: 3 });
      dust(0, 2.6, 4, 0.18);
    } else if (k === 'slip' || k === 'pop') {
      G.cup.v += 6;
      if (k === 'slip')
        emit('puff', at('head', 0, -0.44, 2.6, { kind: 'steam', n: 2, r: 0.14, speed: 2, dir: [0, 0, 1] }));
    }
  }

  // No mood has a mouth turned down: here the drawn mouth is flipped after the face has written it (P.sad), and set crooked (P.crook).
  let frown = 0,
    bent = 0,
    raw = [],
    mine = [];
  function mouth(dt) {
    const u = me.face?.uniforms,
      L = u?.uP?.value;
    if (!L) return;
    frown += (P.sad - frown) * (1 - exp(-dt * 40));
    bent += (P.crook - bent) * (1 - exp(-dt * 20));
    if (abs(P.sad - frown) < 0.02) frown = P.sad;
    const A = u.uL.value[2].x,
      n = u.uL.value[2].y,
      B = u.uB.value[2];
    if (mine.length !== n || mine.some((y, i) => y !== L[A + i].y))
      raw = Array.from({ length: n }, (_, i) => L[A + i].y);
    let lo = 1e9,
      hi = -1e9,
      a = 1e9,
      b = -1e9;
    for (const y of raw) {
      lo = min(lo, y);
      hi = max(hi, y);
    }
    mine = raw.map((y, i) => {
      const x = L[A + i].x;
      y = L[A + i].y = mix(y, lo + hi - y, frown > 0.5 ? 1 : 0) + bent * (0.16 * x + 0.035 * sin(x * 17));
      a = min(a, y);
      b = max(b, y);
      return y;
    });
    B.y = a;
    B.w = b;
  }
  // ---- time passes
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    turned = new T.Quaternion(),
    root = V(),
    rootWas = V(),
    v = V();
  let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1;
      J.body.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size);
      J.body.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        v.copy(top).sub(was).divideScalar(dt);
        acc
          .copy(v)
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 200);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      acc.applyQuaternion(turned);
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      const a = P.bang ? acc.set(0, 0, 0) : acc.multiplyScalar(P.calm),
        busy = P.sit > 0.5 || P.hook > 0 || P.air > 0.5;
      run(G.rx, dt, busy ? 0 : P.rx, busy ? 0 : -a.z * 0.05);
      run(G.rz, dt, busy ? 0 : P.rz, busy ? 0 : a.x * 0.05);
      run(G.y, dt, busy ? 0 : P.y, busy ? 0 : -a.y * 0.04);
      run(G.hx, dt, P.hx, a.y * 0.05 - a.z * 0.05);
      run(G.hy, dt, P.hy);
      run(G.hz, dt, P.hz, a.x * 0.06);
      run(G.tw, dt, P.wind, (-a.y * 0.1 + a.z * 0.08) * P.loose);
      run(G.ts, dt, P.ty0 + P.ry, a.x * 0.35 * P.loose);
      run(G.tn, dt, P.rx, a.y * 0.16 + a.z * 0.1);
      run(G.cup, dt, P.poke, -a.z * 0.1);
      run(G.swing, dt, 0, P.hang > 0.2 ? -a.z * 0.35 : 0);
      run(G.sway, dt, 0, P.hang > 0.2 ? -a.x * 0.35 : 0);
      const b = floor(((S.time ?? 0) + 1.1) / 2.7);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face?.blink?.();
      }
      for (const n in P.on) if (!heard[n]) hear(n);
      for (const n in heard) if (!P.on[n]) delete heard[n];
      for (const n in P.on) heard[n] = true;
      rig.settle(dt);
      seam.free();
      rig.apply(P, flat());
      seam.mend(S.time ?? 0);
    }
    me.face?.tick?.(dt);
    mouth(dt);
  }
  pose(S);
  // `punch(dir, power)`: a blow knocks at everything loose, whatever he is doing. `dir` in his own space.
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 2.2 * z * power;
      G.rz.v -= 2.2 * x * power;
      G.hx.v -= 4 * power;
      G.hz.v -= 3 * x * power;
      G.tw.v += 7 * power;
      G.ts.v += 5 * x * power;
      G.cup.v += 6 * power;
    },
  };
}
