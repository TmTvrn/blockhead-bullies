// What the slinger does. aim() turns a state into plain numbers (P), apply() turns numbers and springs into joints: body, two legs with planted
// soles, the arm, the rope that follows it, the winch the rope turns, the key the winch turns. The block in play has a life of its own (P.load).
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { V, mix, keys, ring, leg, world, burst, rehang } from '../../kit/acting/limbs.js';
import { springOf as spring, settle as run } from '../../kit/springs.js';
import { MID, HIP, THIGH, SHIN, ANKLE, STAND, PIVOT, TIP, SEAT, HOOK, LOAD, GEARS, TRAY, KEY, CUBE } from './model.js';
import { weld } from '../../kit/weld.js';
import { shiver } from '../../kit/first.js';
const { exp, floor, hypot } = Math,
  NONE = Object.freeze({});
export const CARD = {
  name: 'Slinger',
  line: 'A proud artilleryman with terrible aim: every shot goes just where he meant it, he says.',
  weapon: 'Scoops a slimy sponge off his back, cranks the arm down click by click and hurls it. Sometimes it sticks.',
  tool: 'Punch the wind-up key off its hub while he cranks: the arm snaps up empty. Knock the pin of the tray out and he has nothing left to throw.',
  helps: 'Lobs parcels across the gap, softly, one after the other.',
  size: [1.4, 4.2, 15],
};
const act = (what, time, extra) => [['act', time, { extra: { act: what, ...extra } }]];
export const WIND = 2.5,
  SHOT = 1.3,
  STUCK = 2.8,
  GONE = 6.6,
  JOY = 3.1;
export const REEL = {
  'Fire!': [
    ['notice', 0.6],
    ['wind', WIND],
    ['strike', SHOT],
    ['recover', JOY],
    ['wind', WIND * 0.8],
    ['strike', STUCK, { mode: 'stuck' }],
    ['recover', 2.2, { mode: 'stuck' }],
  ],
  'It sticks': [
    ['wind', WIND],
    ['strike', STUCK, { mode: 'stuck' }],
    ['recover', 2.2, { mode: 'stuck' }],
  ],
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['idle', 8.4, { calm: true }]],
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.6]],
  Panic: [['panic', 1.4]],
  Fume: [['fume', 1]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 1.9, { hit: 1 }]],
  Disarmed: act('disarmed', GONE),
  Surrender: act('surrender', 4),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  Waves: act('waves', 4),
  'Knocked out': [['die', 2.1]],
};
const REST = 0.38,
  COCK = 0.04,
  PICK = -0.39,
  COVER = 3.88,
  CYCLE = 0.86,
  DUTY = 0.58,
  PACE = 1.55 / SCALE,
  FAR = [1.9, 0.5, 5.6],
  KICKED = [0.8, 0.5, 5.6],
  TWIST = -0.66,
  NEAR = [0.15, 0.5, 4.0],
  STEP = 1.0,
  DROPPED = [-0.95, 0.49, 2.75];
const KEYOFF = {
    v: [4.2, 6, 1.6],
    lie: [-PI / 2, 0, 0.7],
    r: 0.0,
    spin: 2,
    from: [
      [KEY[0], KEY[1] + MID, 0],
      [0, PI / 2, 0],
    ],
  },
  TRAYOFF = { v: [0.4, 3.4, -2.2], lie: [-0.27, 0.12, 0], r: 0.75, spin: 0, from: [TRAY, [-0.1, 0, 0]] };
// n clicks from 0 to 1, each a snap with a tiny ring.
const clicks = (u, n) => {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const i = floor(u * n),
    s = u * n - i,
    k = min(1, s / 0.3);
  return (i + k * k * (3 - 2 * k) + (s > 0.3 ? 0.1 * sin((s - 0.3) * 22) * exp(-(s - 0.3) * 6) : 0)) / n;
};
const arcTo = (a, b, time, t, g, out) => {
  const u = t / time,
    vy = (b[1] - a[1]) / time + (g * time) / 2;
  return out.set(mix(a[0], b[0], u), a[1] + vy * t - (g / 2) * t * t, mix(a[2], b[2], u));
};

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    root = me.root,
    live = (me.live = { dizzy: 0 });
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    a: REST,
    roll: 0,
    pawl: 0,
    tip: 0,
    slack: 0,
    whirl: 0,
    knees: 0.3,
    x0: 0,
    y0: 0,
    z0: 0,
    p0: 0,
    w0: 0,
    t0: 0,
    x1: 0,
    y1: 0,
    z1: 0,
    p1: 0,
    w1: 0,
    t1: 0,
  });
  // Which block is where: `on` tray, bowl or free; `k` how far it has settled there; `at`, `turn` when free; `lift` out of the bowl; `flat` squash.
  const calmLoad = () => ({
    on: 'tray',
    k: 1,
    at: [0, 0, 0],
    turn: [0, 0, 0],
    lift: 0,
    flat: 0,
    size: 1,
    next: 0,
    low: 0,
    string: 0,
    splat: 0,
    spot: FAR,
  });
  let slack = 0,
    P = fresh(),
    L = calmLoad(),
    F = {},
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    off = {},
    helping = false,
    boom = -1,
    prev = { phase: '', p: 0, act: '' },
    speed = null,
    winks = 0,
    since = 0; // since: when what he does now began
  const G = {
    rx: spring(11, 0.22, 0.3, 0.22),
    rz: spring(11, 0.22, 0.3, 0.2),
    arm: spring(26, 0.12, 0, 0.3),
    tray: spring(30, 0.12, 0, 0.12),
    jig: spring(32, 0.12, 0, 0.16),
    key: spring(48, 0.16, 0.5, 0.5),
    roll: spring(24, 0.14, 0.25, 0.5),
  };
  const foot = (i, z, y = 0, pitch = 0, x = 0, yaw = 0, toes = 0) => {
    P['x' + i] = x;
    P['y' + i] = max(0, y);
    P['z' + i] = z;
    P['p' + i] = pitch;
    P['w' + i] = yaw;
    P['t' + i] = toes;
  };

  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * PACE,
      reach = min(1.0, (v * DUTY * CYCLE) / 2),
      up = min(1, m * 1.3);
    for (let i = 0; i < 2; i++) {
      const u = (((t / CYCLE + i / 2) % 1) + 1) % 1;
      if (u < DUTY) {
        const w = u / DUTY;
        foot(i, reach * (1 - 2 * w), 0, -0.24 * (1 - ease(w / 0.14)) * up + 0.5 * ease((w - 0.74) / 0.26) * up);
      } else {
        const s = (u - DUTY) / (1 - DUTY);
        foot(
          i,
          reach * (-1 + 2 * ease(s)),
          0.62 * sin(PI * s) * up,
          (0.5 * (1 - ease(s / 0.5)) - 0.24 * ease((s - 0.6) / 0.4)) * up,
          0,
          0,
          -0.5 * sin(PI * s) * up,
        );
      }
    }
    // Chest out, knees high: this is a parade.
    const q = (t / CYCLE) * 2 * PI - DUTY * PI;
    P.x = -0.26 * up * cos(q);
    P.rz = 0.09 * up * cos(q - 0.4);
    P.ry = -0.13 * up * sin(q);
    P.y += -0.12 * up + 0.1 * up * cos(2 * q);
    P.rx += -0.07 * up + 0.03 * up * cos(2 * q + 0.6);
    P.a += 0.07 * up * sin(2 * q + 0.5);
    P.roll = 0.1 * up * sin(q);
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
    L = calmLoad();
    extra = extra ?? NONE;
    F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 };
    off = extra.broken ? { key: 9, tray: 9 } : {};
    helping = false;
    boom = -1;
    live.dizzy = 0;
    const calm = reduce ? 0.35 : 1,
      b = sin(t * 2.6) * calm;
    P.y = 0.035 * b;
    P.rx = -0.03 + 0.008 * b;
    P.x = 0.05 * sin(t * 1.3) * calm;
    P.rz = -0.012 * sin(t * 1.3) * calm;
    P.a = REST + 0.02 * sin(t * 2.6 - 0.6) * calm;
    walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 9);
    const noKey = !!J.key.userData.off,
      dry = !!J.tray.userData.off; // knocked off in a fight: no key, no crank; no tray, nothing to throw
    if (k === 'wind') load(p * WIND, t, calm, noKey, dry);
    else if (k === 'strike') {
      if (noKey || dry) limp(p, t, calm, noKey);
      else if (mode === 'stuck') stuck(p * STUCK, t, calm);
      else shoot(p * SHOT, t, calm);
      L.low = ease((p - 0.3) / 0.5);
    } else if (k === 'recover') again(p, noKey || dry ? 'limp' : mode, t);
    else if (k === 'act')
      (extra.act === 'surrender'
        ? surrender
        : extra.act === 'helps'
          ? helps
          : extra.act === 'disarmed'
            ? disarmed
            : extra.act === 'waves'
              ? waves
              : strut)(p, t, calm, extra);
    else if (k === 'die') {
      const u = min(p, 0.3) / 0.3;
      boom = p > 0.3 ? (p - 0.3) * 2.1 : -1;
      P.y = -0.35 * ease(u * 1.4) + 0.4 * ease((u - 0.8) / 0.2);
      P.rz = 0.1 * sin(u * 34) * u * calm;
      P.rx = -0.18 * ease(u);
      P.a = mix(REST, 1.5 + 0.9 * sin(u * 21), ease(u * 7));
      P.roll = u * 9;
      P.whirl = 14 * u * u;
      P.knees = 0.3 + 0.8 * u;
      for (let i = 0; i < 2; i++) foot(i, 0, 0, 0, sides[i] * 0.25 * ease(u * 3), 0, -0.6 * u);
      F.mood = u < 0.8 ? 'shock' : 'ko';
      F.glow = u;
    } else if (k === 'stun') dizzy(p, t, f, calm, extra.from || 0);
    else if (f.mood) emote(k, p, t, f, calm);
    else if (k === 'idle' && extra.calm && !extra.broken && m < 0.05) fidget(t, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') {
      P.rx -= 0.16 * clamp01(flash);
      P.a += 0.2 * clamp01(flash);
    }
    if (dry && /wind|strike|recover/.test(k)) {
      L.size = L.splat = L.next = L.string = 0;
    }
    P.t = t;
    P.calm = calm;
  }

  // ---- over his shoulder, clap the bowl on a block, up with it, roll it over, crank, crank, crank
  function load(q, t, calm, noKey, dry) {
    const reach = keys(q, [
        [0, 0],
        [0.32, 1],
        [0.86, 1],
        [1.12, 0],
      ]),
      press = beat(q, 0.4, 0.5, 0.54, 0.74),
      up = keys(q, [
        [0.55, 0],
        [0.88, 1],
      ]),
      slip = noKey
        ? [1.2, 1.5, 1.84, 2.5].reduce(
            (a, x, i, l) =>
              i < 3 && q > x
                ? [0.32, 0.42, 0.55][i] *
                  beat(q, x, x + (l[i + 1] - x) * 0.62, x + (l[i + 1] - x) * 0.68, x + (l[i + 1] - x) * 0.84)
                : a,
            0,
          )
        : 0,
      wound = noKey ? slip : clicks((q - 1.18) / 0.84, 7),
      tw = ease((q - 1.15) / 0.45),
      set = keys(q, [
        [2.02, 0],
        [2.1, 1],
      ]),
      hang = noKey ? 0 : ease((q - 2.1) / 0.2),
      grow = noKey ? 0 : clamp01((q - 2.08) / 0.42),
      lift = noKey ? 0 : ease((q - 1.98) / 0.2);
    P.a =
      q < 1.18
        ? keys(q, [
            [0, REST],
            [0.26, 0.62],
            [0.4, 0.18],
            [0.5, PICK, 'i'],
            [0.58, PICK],
            [0.9, 1.2],
            [1.18, 1.08],
          ])
        : mix(1.08, COCK, wound);
    P.roll =
      PI *
      keys(q, [
        [0.05, 0],
        [0.34, 1],
        [0.86, 1],
        [1.14, 0],
      ]);
    P.ry = -0.42 * reach;
    P.rz += 0.07 * reach;
    P.rx += -0.1 * reach + 0.1 * press - 0.15 * up * (1 - hang);
    P.y += -0.3 * press + 0.14 * up * (1 - wound) - 0.42 * wound;
    P.z = 0.2 * reach - 0.16 * press;
    P.tip = -0.05 * press;
    // Every click goes through him: knees, toes, teeth.
    const jerk = q > 1.18 && q < 2.05 ? 1 - min(1, ((((q - 1.18) / 0.84) * 7) % 1) / 0.35) : 0;
    P.y -= 0.12 * jerk;
    P.rz += 0.035 * jerk * (floor(((q - 1.18) / 0.84) * 7) % 2 ? 1 : -1) * calm;
    P.rx += 0.03 * jerk;
    P.pawl = 0.5 * jerk;
    P.rx -= 0.09 * hang;
    P.z -= 0.22 * hang;
    P.ry += TWIST * tw;
    P.rz += (0.008 + 0.018 * grow) * hang * sin(t * 62) * calm;
    P.a += (0.02 + 0.035 * grow) * hang * sin(t * 62 - 1.5) * calm;
    P.rx -= 0.14 * grow;
    P.x -= 0.34 * lift;
    P.y -= 0.1 * grow;
    if (noKey) P.whirl = -9 * slip;
    P.knees = 0.3 + 0.35 * wound;
    // He takes his stance, one foot after the other. Fully wound he lifts the front one, like a pitcher: there he will step, and there it will go.
    for (let i = 0; i < 2; i++) {
      const c = q - (i ? 1.05 : 1.34),
        w = ease((c - 0.06) / 0.16);
      foot(i, 0, 0.32 * beat(c, 0, 0.12, 0.14, 0.28), 0, sides[i] * 0.18 * w, sides[i] * 0.15 * w, 0.22 * wound);
    }
    if (lift > 0) {
      P.y1 = lift * (0.8 + 0.2 * grow) + 0.05 * grow * sin(t * 62 - 2.5) * calm;
      P.z1 = 0.6 * lift;
      P.x1 -= 0.5 * lift;
      P.p1 = -0.38 * lift;
      P.t1 = -0.2 * lift;
    }
    if (q > 0.5) {
      L.on = 'bowl';
      L.k = ease((q - 0.5) / 0.14);
      L.flat =
        0.24 * beat(q, 0.42, 0.52, 0.55, 0.72) -
        0.08 * beat(q, 0.72, 0.84, 0.86, 1.0) +
        0.14 * beat(q, 1.04, 1.12, 1.14, 1.3);
      L.string = q < 0.86 ? 1 : 0;
    } else L.flat = 0.2 * beat(q, 0.45, 0.5, 0.6, 0.8);
    F.mood =
      q < 0.4 ? 'grit' : q < 1.14 ? (q > 0.6 ? 'smug' : 'grit') : q < 2.05 ? (jerk > 0.3 ? 'grit' : 'angry') : 'wink';
    F.look = -0.7 * reach + 0.3 * hang;
    F.up = 0.5 * reach;
    F.brow = -0.7 * wound;
    F.glow = 0.75 * wound + 0.25 * set;
    P.set = set;
    if (noKey && q > 1.2) {
      F.mood = slip > 0.12 ? 'grit' : 'shock';
      F.look = 0.6;
      F.glow = 0.3 * slip;
    }
    if (dry && q > 0.86 && q < 1.18) F.mood = 'dazed';
  }
  // The arm goes. Weight forward, then the kick back through heels that stay where they are.
  const whip = (s, top, mid) =>
    s < 0.05
      ? COCK
      : s < 0.17
        ? keys(s, [
            [0.05, COCK],
            [0.17, top, 'i'],
          ])
        : mid + (top - mid) * cos((s - 0.17) * 15) * exp(-(s - 0.17) * 4.2);
  function throwBody(s) {
    const go = beat(s, 0.04, 0.15, 0.18, 0.34),
      hard = beat(s, 0.15, 0.19, 0.21, 0.4),
      kick = 0.6 * beat(s, 0.17, 0.32, 0.36, 0.95),
      from = 1 - ease((s - 0.03) / 0.11),
      down = clamp01(s / 0.1);
    P.y = -0.42 * (1 - ease((s - 0.04) / 0.1)) + 0.26 * go - 0.22 * kick;
    P.z = -0.22 + 0.75 * go - 0.34 * kick + 0.22 * ease((s - 0.5) / 0.4);
    P.rx = -0.12 + 0.3 * go - 0.24 * kick;
    P.ry = TWIST * from + 0.24 * (1 - from) * (1 - ease((s - 0.45) / 0.4));
    P.x = -0.34 * from;
    P.z += 0.42 * (1 - from) - 0.34 * hard;
    P.rx -= 0.14 * from + 0.2 * hard;
    P.y -= 0.1 * from + 0.2 * hard;
    P.pawl = 1.2 * beat(s, 0, 0.04, 0.35, 0.6);
    for (let i = 0; i < 2; i++)
      foot(
        i,
        0,
        0,
        0.34 * go * (1 - i) - 0.26 * kick - 0.2 * hard * i,
        sides[i] * 0.18,
        sides[i] * 0.15,
        -0.55 * max(kick, hard),
      );
    P.z1 = mix(0.6, STEP, ease(down));
    P.x1 = 0.18 - 0.5 * (1 - ease(down));
    P.y1 = 1.0 * (1 - down * down);
    if (down < 1) P.p1 = -0.38 * (1 - down);
  }
  function shoot(s, t, calm) {
    P.a = whip(s, 2.1, 1.66);
    throwBody(s);
    const u = s - 0.166;
    if (u < 0) L.on = 'bowl';
    else {
      L.on = 'free';
      fly(L, launch, FAR, 0.74, u, 26, [3 * PI, 0.4, 0]);
      L.string = u < 0.12 ? 1 - u / 0.12 : 0;
    }
    F.mood = s < 0.05 ? 'wink' : s < 0.8 ? 'manic' : 'smug';
    F.look = 0.7 * ease((s - 0.4) / 0.3);
    F.up = 0.7 * beat(s, 0.15, 0.3, 0.5, 0.9);
    F.glow = 0.8 * (1 - ease(s / 0.5));
    P.ry += 0.22 * beat(s, 0.3, 0.6, 0.9, 1.3);
    {
      const hit = beat(s, 0.9, 0.96, 1.0, 1.2);
      P.y += 0.16 * hit;
      P.rx -= 0.1 * hit;
      P.a += 0.18 * hit;
    } // splash: yes!
  }
  // Without a key the arm only nods, and the block falls off the spoon at his feet. Without a tray there is only air in it.
  function limp(p, t, calm, noKey) {
    const s = p * SHOT,
      tip = keys(s, [
        [0, noKey ? 1.08 : COCK],
        [0.1, noKey ? 0.95 : COCK],
        [0.4, 2.35, noKey ? 's' : 'i'],
        [0.62, 2.0],
        [0.9, 2.12],
        [1.3, 1.66],
      ]);
    P.a = tip;
    const see = beat(s, 0.55, 0.75, 1.1, 1.3),
      go = beat(s, 0.1, 0.36, 0.42, 0.7),
      from = 1 - ease(s / 0.3);
    P.ry = TWIST * from;
    P.rx = 0.22 * go - 0.16 * see - 0.12 * from;
    P.y = -0.3 * go - 0.42 * from * (noKey ? 0 : 1);
    P.z = 0.3 * go;
    P.x = noKey ? 0 : -0.34 * from;
    for (let i = 0; i < 2; i++) foot(i, 0, 0, 0.3 * go, sides[i] * 0.18, sides[i] * 0.15, 0);
    if (!noKey) {
      P.y1 = 1.0 * (1 - ease(s / 0.2));
      P.x1 = 0.18 - 0.5 * (1 - ease(s / 0.2));
      P.z1 = 0.6 * (1 - ease(s / 0.2));
    }
    const u = s - 0.42;
    if (u < 0) L.on = 'bowl';
    else {
      L.on = 'free';
      fly(L, [0.03, 7.64, 3.62], NEAR, 0.5, u, 26, [PI, 0.4, 0]);
      L.string = u < 0.12 ? 1 - u / 0.12 : 0;
    }
    F.mood = s < 0.4 ? 'grit' : s < 0.75 ? 'shock' : 'dazed';
    F.up = 0.8 * see;
    F.brow = 0.8 * see;
  }
  const launch = [0.5, 9.25, 2.72]; // where the bowl is when it stops
  // Flight, the splash, two small hops.
  function fly(l, a, b, time, u, g, spin) {
    l.spot = b;
    if (u < time) {
      arcTo(a, b, time, u, g, v);
      l.at = [v.x, v.y, v.z];
      l.turn = spin.map((w) => (w * u) / time);
      l.flat = -0.12 * beat(u, 0, 0.06, 0.1, 0.4);
      return;
    }
    const w = u - time,
      hopUp = w < 0.3 ? 0.9 * 4 * (w / 0.3) * (1 - w / 0.3) : 0;
    l.at = [b[0] + 0.35 * min(1, w / 0.3), b[1] + hopUp, b[2] + 0.6 * min(1, w / 0.3)];
    const e = min(1, w / 0.3);
    l.turn = [0, spin[1], 0];
    l.turn[0] = mix(spin[0] % (2 * PI), PI * 2, e);
    l.flat = 0.34 * beat(w, -0.01, 0.02, 0.03, 0.14) + 0.2 * beat(w, 0.28, 0.32, 0.34, 0.5);
    l.splat = ease(w / 0.1) * (1 + 0.08 * ring(w, 4, 7));
  }
  // It does not leave. He looks for it in the distance, he looks up, he looks in.
  function stuck(s, t, calm) {
    P.a =
      s < 1.35
        ? whip(s, 2.35, 1.9)
        : keys(s, [
            [1.35, 1.9],
            [1.72, 2.72],
            [1.93, 2.66],
            [2.0, 2.95, 'i'],
            [2.12, 2.55],
            [2.8, 1.9],
          ]);
    throwBody(s);
    const scan = beat(s, 0.45, 0.65, 1.05, 1.25),
      wonder = beat(s, 1.3, 1.6, 1.92, 1.98),
      hit = beat(s, 2.1, 2.15, 2.24, 2.75);
    P.y += 0.34 * scan * 0.8 - 0.1 * wonder;
    for (let i = 0; i < 2 && scan > 0; i++) P['p' + i] += 0.42 * scan;
    P.ry += 0.3 * scan * sin((s - 0.5) * 9);
    P.rx += -0.24 * wonder - 0.34 * hit;
    P.z += 0.18 * wonder - 0.4 * hit;
    P.rz += 0.09 * wonder + 0.05 * sin(s * 40) * hit * calm;
    for (let i = 0; i < 2 && hit > 0; i++) {
      P['p' + i] = -0.34 * hit;
      P['t' + i] = -0.5 * hit;
    }
    const drip = beat(s, 0.12, 0.2, 0.21, 0.34);
    seat(ease((s - 2.14) / 0.3), s - 2.44, t, calm);
    if (s < 2.0) {
      L.on = 'bowl';
      L.lift =
        0.95 * drip +
        0.12 * ring(s - 0.34, 5, 5) +
        0.07 * wonder * (1 + sin(s * 31)) +
        0.42 * ease((s - 1.35) / 0.55) * calm;
      /* it begins to give: the slime stretches and trembles */ L.string = drip > 0.05 || wonder > 0.2 ? 1 : 0;
      L.flat = -0.2 * drip + 0.16 * beat(s, 0.32, 0.36, 0.38, 0.55);
    } else {
      L.on = 'free';
      const u = s - 2.0;
      L.spot = [0.5, 0, 3.0];
      if (u < 0.12) {
        const e = u / 0.12;
        L.at = [0, mix(7.0, 4.15, e), mix(3.0, 2.0, e)];
        L.turn = [e * 1.5, 0, 0];
        L.string = 1 - e;
        L.flat = -0.15;
      } else if (u < 0.26) {
        L.at = [0, 4.15 - 0.25 * ((u - 0.12) / 0.14), 2.02 - 0.32 * hit];
        L.turn = [PI / 2 - 0.3 * hit, 0, 0];
        L.flat = 0.46 * beat(u, 0.11, 0.15, 0.2, 0.3);
      } else {
        const e = min(1, (u - 0.26) / 0.3);
        L.at = [0.5 * e, 3.9 - 3.41 * e * e, 1.8 + 1.2 * e];
        L.turn = [PI / 2 + (PI / 2) * e, 0.5 * e, 0];
        L.flat = 0.25 * beat(u, 0.54, 0.58, 0.6, 0.76);
        L.splat = 0.72 * ease((u - 0.54) / 0.1);
      }
    }
    F.mood =
      s < 0.05
        ? 'wink'
        : s < 0.5
          ? 'manic'
          : s < 1.05
            ? 'smug'
            : s < 1.35
              ? 'dazed'
              : s < 1.98
                ? 'idle'
                : s < 2.4
                  ? 'stun'
                  : 'dazed';
    F.look = scan * sin((s - 0.5) * 9);
    F.up = 0.35 * scan + wonder;
    F.brow = 0.9 * wonder;
  }
  // It lands on his own nose: down he sits, feet out, the bowl hangs before his eyes and swings.
  function seat(k, s, t, calm) {
    if (k <= 0) return;
    const bump = exp(-max(0, s) * 6) * sin(max(0, s) * 19) * k,
      w = t * 5;
    P.y += -1.35 * k + 0.2 * bump;
    P.z -= 0.5 * k;
    P.rx += -0.2 * k + 0.05 * sin(w) * k * calm;
    P.rz += 0.09 * cos(w) * k * calm;
    P.a = mix(P.a, 2.5 + 0.12 * sin(w - 1) * calm, k) - 0.15 * bump;
    P.roll = (P.roll ?? 0) + 0.22 * sin(w - 1.4) * k * calm;
    live.dizzy = k;
    for (let i = 0; i < 2; i++) {
      foot(
        i,
        mix(P['z' + i], 0, k),
        0.1 * k + 0.4 * 4 * k * (1 - k) * (i ? 1 : 0.7),
        1.35 * k,
        sides[i] * 0.35 * k,
        sides[i] * 0.25 * k,
        0,
      );
      P['p' + i] = mix(P['p' + i], -0.75 + 0.1 * sin(w + i * 2), k);
      P['t' + i] = mix(P['t' + i] ?? 0, -0.3, k);
    }
  }
  function again(p, mode, t) {
    const bad = mode === 'stuck',
      weak = mode === 'limp',
      s = p * JOY;
    if (!bad && !weak) p = s < 0.87 ? s / 1.5 : 0.58 + 0.42 * clamp01((s - 2.5) / 0.6);
    /* after a good shot: two jumps for joy, and the second one shakes the bowl down on his own nose */ const back =
      1 - ease((p - 0.6) / 0.17);
    P.a = keys(p, [
      [0, bad ? 1.9 : 1.66],
      [0.3, 1.7],
      [0.75, REST],
    ]);
    P.pawl = 0.6 * (1 - ease(p / 0.2));
    for (let i = 0; i < 2; i++)
      foot(
        i,
        0,
        0,
        0,
        sides[i] * 0.18 * (1 - ease((p - 0.75 + 0.15 * i) / 0.2)),
        sides[i] * 0.15 * (1 - ease((p - 0.75 + 0.15 * i) / 0.2)),
      );
    P.z1 = weak ? 0 : STEP * back;
    P.z += weak ? 0 : 0.42 * back;
    P.y1 = 0.42 * beat(p, 0.6, 0.68, 0.7, 0.8);
    P.y0 = 0.25 * beat(p, 0.75, 0.83, 0.85, 0.95);
    if (bad) {
      const shake = beat(p, 0.53, 0.58, 0.66, 0.76);
      seat(1 - ease((p - 0.5) / 0.15), 9, t, 1);
      P.ry = 0.5 * shake * sin(p * 60);
      P.a += 0.3 * shake * sin(p * 60 - 1);
      P.roll = 0.3 * shake * sin(p * 60 - 1.6);
      F.look = sin(t * 5) * (p < 0.5 ? 1 : 0);
      F.up = cos(t * 5) * (p < 0.5 ? 1 : 0);
      F.mood = p < 0.5 ? 'dazed' : p < 0.76 ? 'stun' : p < 0.9 ? 'grit' : 'idle';
    } else if (weak) {
      const sigh = beat(p, 0.08, 0.2, 0.3, 0.45);
      P.y -= 0.2 * sigh;
      P.rx += 0.1 * sigh;
      F.mood = p < 0.45 ? 'dazed' : p < 0.8 ? 'grit' : 'idle';
      F.up = -0.5 * sigh;
    } else {
      const proud = beat(p, 0.02, 0.15, 0.5, 0.7);
      const h = [
          [0.03, 0.22, 0.45],
          [0.26, 0.5, 0.75],
        ].reduce((a, [x, y, k]) => a + (p > x && p < y ? 4 * k * ((p - x) / (y - x)) * (1 - (p - x) / (y - x)) : 0), 0),
        land = beat(p, 0.21, 0.23, 0.235, 0.27) + beat(p, 0.49, 0.515, 0.52, 0.58);
      P.rx -= 0.12 * proud;
      P.y += h - 0.26 * land;
      P.a += 0.4 * h - 0.3 * land + 0.08 * proud * sin(p * 24);
      for (let i = 0; i < 2; i++) {
        P['y' + i] += h * (i ? 1 : 0.8);
        P['p' + i] += 0.3 * h;
      }
      const bonk = beat(s, 0.8, 0.97, 1.02, 1.35);
      P.a += 1.15 * bonk;
      P.rx += 0.16 * bonk;
      P.y -= 0.2 * bonk;
      const sit = ease((s - 1.0) / 0.26) * (1 - ease((s - 2.62) / 0.3));
      seat(sit, s - 1.26, t, 1); // two jumps for joy, the second one higher
      F.mood = s < 0.86 ? (sin(p * 40) > 0 ? 'chuckle' : 'smug') : s < 1.35 ? 'stun' : s < 2.6 ? 'dazed' : 'grit';
      if (sit > 0.5) {
        F.look = sin(t * 5);
        F.up = cos(t * 5);
      }
    }
    L.on = 'free';
    const b = bad ? [0.5, 0.49, 3.0] : (weak ? NEAR : FAR).map((x, i) => x + [0.35, 0, 0.6][i]);
    L.spot = bad ? [0.5, 0, 3.0] : weak ? NEAR : FAR;
    L.at = [b[0], b[1] * (1 - 0.6 * ease((p - 0.25) / 0.2)), b[2]];
    L.turn = bad ? [PI, 0.5, 0] : [2 * PI, 0.4, 0];
    L.size = 1 - ease((p - 0.25) / 0.2);
    L.splat = (bad ? 0.72 : 1) * (1 - ease((p - 0.45) / 0.25));
    L.next = ease((p - 0.5) / 0.12) + 0.1 * ring(max(0, p - 0.6) * 1.5, 3, 5) * (1 - ease((p - 0.85) / 0.12));
    L.low = 1 - L.next;
    P.tip = 0.06 * ring(max(0, p - 0.55) * 1.5, 4, 5);
  }

  // ---- feelings
  function emote(k, p, t, f, calm) {
    F.mood = f.mood;
    P.rx += f.lean * 0.8;
    P.rz += f.roll;
    P.ry += f.look;
    F.look = f.look;
    P.y -= f.squash * 1.6;
    if (k === 'laugh') {
      // He slaps the sponges with the flat of his bowl until they squirt.
      const on = ease(p / 0.1) * (1 - ease((p - 0.92) / 0.08)),
        slap = abs(sin(t * 9));
      P.roll = PI * on;
      P.a = mix(REST, mix(PICK + 0.03, 0.42, slap), on);
      P.y += 0.16 * f.ha * calm;
      P.tip = -0.05 * (1 - slap) ** 3 * on;
      L.flat = 0.24 * (1 - slap) ** 3 * on;
      P.rx -= 0.1 * on;
      foot(0, 0, 0.42 * max(0, sin(t * 9 + 0.6)) * on, -0.2 * max(0, sin(t * 9 + 0.6)) * on, 0, 0, -0.4 * on);
      P.x += 0.16 * on;
      F.up = 0.4 * f.back;
    } else if (k === 'notice') {
      const up = beat(p, 0.03, 0.22, 0.6, 0.98);
      P.a = mix(REST, 1.57, up) + 0.16 * ring(p - 0.22, 5, 6);
      P.y += 0.22 * up;
      P.rx -= 0.08 * up;
      for (let i = 0; i < 2; i++) {
        const w = ease((p - 0.05) / 0.2) * (1 - ease((p - 0.76) / 0.14));
        foot(
          i,
          0,
          0.5 * beat(p, 0.05, 0.16, 0.18, 0.28) + 0.22 * beat(p, 0.74, 0.82, 0.84, 0.92),
          0,
          -sides[i] * 0.22 * w,
          -sides[i] * 0.1 * w,
        );
      }
    } else if (k === 'gasp') {
      const up = beat(p, 0, 0.14, 0.6, 1);
      P.a = mix(REST, 1.75, up) + 0.2 * ring(p - 0.14, 5, 5);
      P.roll = 1.2 * up;
      for (let i = 0; i < 2; i++) foot(i, 0, 0, 0.5 * up);
      P.z = -0.3 * up;
      L.flat = -0.1 * up;
    } else if (k === 'panic') {
      const on = beat(p, 0, 0.08, 0.9, 1);
      P.a = mix(REST, 1.35 + 1.0 * sin(t * 13), on);
      P.roll = on * 0.9 * sin(t * 26);
      for (let i = 0; i < 2; i++) {
        const s = sin(t * 30 + i * PI);
        foot(i, 0, 0.36 * max(0, s) * on * calm, 0.2 * max(0, s) * on, 0, 0, -0.3 * on);
      }
      P.tip = 0.03 * sin(t * 30) * on;
    } else if (k === 'fume') {
      const up = max(0, f.hop) * 2.2;
      P.y += up;
      for (let i = 0; i < 2; i++) foot(i, 0, up, 0.3 * up, sides[i] * 0.15, 0, 0.3 * up);
      P.a = REST + 0.5 * up - 0.5 * f.squash;
      F.brow = -1;
      F.glow = 0.35;
    } else if (k === 'ouch') {
      P.a = REST + 0.5 * beat(p, 0, 0.12, 0.2, 1) + 0.2 * ring(p, 3, 4);
      P.roll = -f.roll * 2;
      P.x -= f.roll * 0.6;
      P.z += f.lean * 0.5 - 0.45 * beat(p, 0, 0.12, 0.2, 0.8);
      const g = beat(p, 0, 0.12, 0.3, 0.8);
      P.y -= 0.18 * g;
      P.p1 = -0.34 * g;
      P.t1 = -0.4 * g;
      P.y0 = 0.22 * beat(p, 0.1, 0.25, 0.3, 0.5);
      P.z0 = -0.5 * ease((p - 0.1) / 0.3) * (1 - ease((p - 0.65) / 0.3));
      P.y0 += 0.2 * beat(p, 0.65, 0.8, 0.82, 0.95);
    }
  }
  // A metronome with a spinning plate on top.
  function dizzy(p, t, f, calm, a) {
    const on = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.14)),
      u = p * 1.9,
      hit = beat(p, 0, 0.04, 0.06, 0.25);
    P.a = mix(REST, 1.55 + 0.62 * sin(u * 5.2) * (1 - 0.45 * p), on);
    P.roll = 2 * PI * 3 * ease(p / 0.9);
    P.rz = 0.15 * sin(u * 5.2 - 0.7) * on * calm;
    P.rx = 0.12 * cos(u * 5.2 - 0.7) * on * calm - 0.3 * hit;
    P.x = -0.34 * sin(u * 5.2 - 0.7) * on;
    P.y -= 0.32 * on + 0.2 * hit;
    P.knees = 0.3 - 0.75 * on;
    for (let i = 0; i < 2; i++)
      foot(i, 0, 0, 0, sides[i] * 0.2 * on, -sides[i] * 0.35 * on, -0.45 * on * max(0, sin(u * 5.2 + i * PI)));
    F.mood = p < 0.32 ? 'stun' : 'dazed';
    F.look = sin(u * 5.2) * on;
    F.up = cos(u * 5.2) * on;
    live.dizzy = on;
  }
  function fidget(t, calm) {
    const toss = now(t - since, 8.4, 3.5, 0.7),
      guard = now(t - since, 8.4, 2.6, 5.2);
    if (toss >= 0) {
      // Up, catch. Higher, catch. And quickly back to its place, nobody has seen it.
      const u = toss * 3.5,
        h1 = clamp01((u - 1.18) / 0.44),
        h2 = clamp01((u - 1.86) / 0.76),
        high = 4 * h1 * (1 - h1) * 0.85 + 4 * h2 * (1 - h2) * 2.5,
        dip =
          beat(u, 1.0, 1.1, 1.12, 1.2) +
          beat(u, 1.6, 1.66, 1.68, 1.76) +
          1.3 * beat(u, 1.7, 1.8, 1.82, 1.9) +
          1.5 * beat(u, 2.6, 2.67, 2.69, 2.85);
      P.a =
        keys(u, [
          [0, REST],
          [0.2, 0.5],
          [0.38, PICK, 'i'],
          [0.46, PICK],
          [0.76, 1.0],
          [0.95, 0.72],
          [2.8, 0.72],
          [3.0, 0.45],
          [3.14, PICK, 'i'],
          [3.22, PICK],
          [3.5, REST],
        ]) -
        0.16 * dip;
      P.roll =
        PI *
        keys(u, [
          [0.04, 0],
          [0.26, 1],
          [0.7, 1],
          [0.95, 0],
          [2.78, 0],
          [3.0, 1],
          [3.24, 1],
          [3.45, 0],
        ]);
      P.y -= 0.12 * dip;
      const up = beat(u, 1.95, 2.15, 2.3, 2.6);
      P.rx -= 0.13 * up;
      F.up = max(up, 0.6 * beat(u, 1.2, 1.3, 1.45, 1.6));
      P.ry =
        -0.3 * beat(u, 0.05, 0.25, 0.6, 0.95) +
        0.26 * beat(u, 2.9, 3.0, 3.05, 3.2) -
        0.26 * beat(u, 3.15, 3.25, 3.3, 3.45);
      P.rz += 0.05 * sin(u * 9) * up;
      F.look = 0.9 * beat(u, 2.9, 3.0, 3.05, 3.2) - 0.9 * beat(u, 3.15, 3.25, 3.3, 3.45);
      if (u > 0.4 && u < 3.18) {
        L.on = 'bowl';
        L.k = ease((u - 0.4) / 0.12) * (1 - ease((u - 3.08) / 0.1));
        L.rise = high;
        L.tumble = h2 * 2 * PI;
      }
      L.flat =
        0.2 * beat(u, 0.34, 0.4, 0.44, 0.6) + 0.14 * dip - 0.08 * (high > 0.1) + 0.2 * beat(u, 3.06, 3.14, 3.2, 3.4);
      F.mood = u > 2.68 ? 'smug' : u > 1.9 ? 'shock' : u > 1 ? 'chuckle' : 'idle';
    } else if (guard >= 0) {
      // On his toes, the bowl for a hat brim: anything out there worth missing?
      const on = span(guard, 0.12, 0.86, 0.16),
        seen = beat(guard, 0.62, 0.66, 0.74, 0.84);
      P.a = mix(REST, 3.42, on) - 0.12 * seen;
      P.y += 0.26 * on + 0.12 * seen;
      P.rx -= 0.05 * on - 0.07 * seen;
      P.ry =
        on *
        keys(guard, [
          [0.15, 0],
          [0.32, -0.55],
          [0.42, -0.55],
          [0.62, 0.5],
          [0.76, 0.5],
          [0.9, 0],
        ]);
      for (let i = 0; i < 2; i++) foot(i, 0, 0, 0.42 * on, -sides[i] * 0.12 * on);
      F.look = P.ry * 1.4;
      F.mood = seen > 0.3 ? 'shock' : guard > 0.8 ? 'smug' : on > 0.4 ? 'grit' : 'idle';
    }
  }
  function strut(p, t) {
    const s = p * 2 * PI;
    for (let i = 0; i < 2; i++) foot(i, 0, 0.7 * max(0, sin(s + i * PI)), 0, 0, 0, -0.4 * max(0, sin(s + i * PI)));
    P.rz = -0.08 * sin(s);
    P.rx -= 0.1;
    P.a = REST + 0.3 * abs(sin(s));
    F.mood = 'smug';
  }

  // ---- the key goes, the arm snaps up with nothing in it. He still has a foot. Then the tray goes too.
  function disarmed(p, t, calm) {
    const q = p * GONE,
      s = q - 0.05,
      jolt = beat(q, 0, 0.05, 0.08, 0.5),
      jolt2 = beat(q, 4.1, 4.16, 4.2, 4.7);
    off.key = max(0.001, q);
    off.tray = q > 4.12 ? q - 4.12 : undefined;
    P.a =
      s < 0
        ? REST
        : s < 0.12
          ? keys(s, [
              [0, REST],
              [0.12, 2.35, 'i'],
            ])
          : 1.62 + 0.75 * cos((s - 0.12) * 13) * exp(-(s - 0.12) * 1.7);
    P.slack = 0.35 * ease(q / 0.2);
    P.pawl = 1.2 * ease(q / 0.05);
    const up = beat(q, 0.2, 0.4, 1.1, 1.4),
      key = beat(q, 1.35, 1.6, 2.0, 2.25),
      tough = beat(q, 2.1, 2.35, 2.55, 2.7),
      back = beat(q, 2.6, 2.86, 2.93, 3.03),
      kick = beat(q, 2.95, 3.05, 3.16, 3.5),
      proud = beat(q, 3.45, 3.7, 4.05, 4.12),
      look = beat(q, 4.7, 4.95, 5.35, 5.65),
      sad = ease((q - 5.5) / 0.5),
      fall = beat(q, 4.14, 4.3, 4.36, 4.75);
    P.rz += 0.24 * jolt - 0.05 * key;
    P.x = -0.3 * jolt + 0.42 * max(back, kick);
    P.rx += -0.17 * up + 0.12 * key - 0.1 * tough + 0.12 * back - 0.2 * kick - 0.12 * proud + 0.3 * fall + 0.1 * sad;
    P.ry += 0.5 * key - 0.35 * back + 0.25 * kick - 0.75 * look;
    P.y += -0.16 * jolt + 0.1 * tough + 0.14 * proud - 0.12 * back - 0.25 * fall - 0.3 * sad;
    P.z = 0.32 * fall - 0.1 * kick;
    P.rz -= 0.07 * max(back, kick);
    const pull = 0.8 * beat(q, 1.5, 1.66, 1.7, 1.76) + 1.2 * beat(q, 1.86, 2.02, 2.06, 2.12),
      sob = beat(q, 5.95, 6.05, 6.07, 6.2) + 0.7 * beat(q, 6.24, 6.32, 6.34, 6.46);
    P.a -= 0.8 * pull;
    P.y -= 0.16 * pull;
    P.rz += 0.05 * pull;
    P.whirl = -5 * pull;
    P.y += 0.1 * sob;
    P.rx -= 0.07 * sob; // he pulls at the arm: without its key it slips back, twice
    P.a += 0.3 * proud + 0.45 * fall * sin(q * 14) * calm;
    P.a = mix(P.a, 2.35, sad) - 0.16 * sob;
    P.knees = 0.3 - 0.6 * sad;
    const b = [-0.62, 0.05, 0.75, -0.2],
      stepR = max(back, kick);
    foot(
      0,
      -1.0 * back + 1.55 * kick,
      0.55 * back + 0.5 * kick,
      0.55 * back - 0.55 * kick,
      0.55 * stepR,
      0,
      0.3 * back - 0.4 * kick,
    );
    void b;
    if (tough > 0 && back === 0) P.y0 = 0.3 * tough * max(0, sin(q * 26));
    for (let i = 0; i < 2; i++) {
      P['t' + i] += 0.32 * sad;
      if (q > 4.1) {
        const c = q - 5.5 - i * 0.26;
        P['x' + i] = -sides[i] * 0.2 * ease(c / 0.24);
        P['y' + i] = max(P['y' + i], 0.2 * beat(c, 0, 0.1, 0.14, 0.24));
      }
    }
    P.y1 = max(P.y1, 0.3 * beat(q, 4.2, 4.3, 4.32, 4.42));
    P.z1 = 0.5 * ease((q - 4.2) / 0.2) * (1 - ease((q - 5.76) / 0.24));
    // One block hops off the pile, over his head and before his feet.
    if (q > 0.1) {
      L.on = 'free';
      const u = q - 0.1;
      if (q < 3.03) {
        L.at =
          u < 0.8
            ? arcTo([0, 5.1, -2.9], DROPPED, 0.8, u, 34, v).toArray()
            : [DROPPED[0], DROPPED[1] + 0.7 * max(0, sin(PI * min(1, (u - 0.8) / 0.32))), DROPPED[2]];
        L.turn = [2 * PI * min(1, u / 0.8), 0.3 * min(1, u / 0.8), 0];
        L.flat = 0.32 * beat(u, 0.79, 0.82, 0.84, 0.98) + 0.2 * beat(u, 1.11, 1.14, 1.16, 1.32);
      } else {
        fly(L, DROPPED, KICKED, 0.62, q - 3.03, 26, [2 * PI, 0.3, 0]);
        L.flat += 0.3 * beat(q, 3.02, 3.04, 3.05, 3.16);
        L.size = 1 - ease((q - 4.6) / 0.4);
        L.splat *= 1 - ease((q - 5.4) / 0.5);
      }
    }
    F.mood =
      q < 0.2
        ? 'stun'
        : q < 1.4
          ? 'shock'
          : q < 2.1
            ? 'dazed'
            : q < 2.6
              ? 'smug'
              : q < 3.0
                ? 'grit'
                : q < 3.5
                  ? 'manic'
                  : q < 4.12
                    ? 'haha'
                    : q < 5.5
                      ? 'shock'
                      : 'sniff';
    F.up = 0.9 * up - 0.7 * sad;
    F.look = 0.8 * key - 0.9 * look;
    F.brow = 0.8 * max(up, look, sad);
  }
  // Nobody has hands here. He pulls his empty bowl down over his eyes.
  function surrender(p, t, calm) {
    const q = p * 4;
    off = { key: 9, tray: 9 };
    L.size = 0;
    P.slack = 0.35;
    P.pawl = 1.2;
    const small = keys(q, [
        [0, 0.3],
        [0.18, 1, 'o'],
        [2.95, 1],
        [3.95, 0.32],
      ]),
      peek = beat(q, 1.55, 1.85, 2.0, 2.09),
      open = ease((q - 2.5) / 0.4),
      low = ease((q - 3.1) / 0.8),
      bouts = [
        [0.32, 0.78],
        [1.02, 1.42, 0.75],
        [2.1, 2.42, 1.25],
      ],
      a = shiver(q, bouts),
      b = shiver(q - 0.04, bouts),
      sigh = beat(q, 3.5, 3.68, 3.7, 3.95);
    P.a =
      keys(q, [
        [0, 2.1],
        [0.2, COVER + 0.05, 'o'],
        [0.32, COVER],
      ]) -
      0.27 * peek -
      0.3 * open -
      0.95 * low;
    P.y = -0.62 * small + 0.1 * peek + 0.08 * open;
    P.rx = 0.15 * small - 0.05 * open;
    P.z = -0.34 * small;
    P.ry = -0.12 * small + 0.16 * peek + open * (1 - low) * 0.24 * sin((q - 2.5) * 5);
    P.rz = 0.05 * small;
    P.x = 0;
    P.knees = 0.3 - 1.25 * small;
    P.x += 0.03 * a * calm;
    P.rz += 0.024 * a * calm;
    P.a += 0.05 * b * calm;
    P.roll = 0.09 * b * calm;
    P.whirl = 0.5 * b * calm;
    P.y -= 0.12 * beat(q, 0.12, 0.2, 0.22, 0.34) + 0.08 * sigh;
    /* in bouts; the bowl knocks on his brow a moment later, the empty drum rattles */ for (let i = 0; i < 2; i++) {
      const c = q - 0.02 - i * 0.12,
        w = ease(c / 0.14);
      foot(
        i,
        -0.1 * i * w,
        0.22 * beat(c, 0, 0.05, 0.08, 0.14),
        0,
        -sides[i] * 0.52 * w,
        -sides[i] * 0.42 * w,
        0.34 * small,
      );
    }
    F.mood = q < 1.5 ? 'blink' : 'shock';
    F.look = 0.8 * peek + open * (1 - low) * sin((q - 2.5) * 5);
    F.up = 0.5 * peek + 0.4 * open;
    F.brow = 1;
  }
  // The same arm, a tenth of the force.
  function helps(p, t, calm) {
    const q = p * 4;
    helping = true;
    P.a = keys(q, [
      [0, 0.9],
      [0.45, 0.45],
      [0.68, PICK, 's'],
      [0.8, PICK],
      [1.25, 1.1],
      [1.75, 0.95],
      [2.15, 0.42],
      [2.45, 0.4],
      [2.95, 1.85, 's'],
      [3.4, 1.35],
      [4, 0.9],
    ]);
    P.roll =
      PI *
      keys(q, [
        [0.05, 0],
        [0.45, 1],
        [1.1, 1],
        [1.55, 0],
      ]);
    const reach = beat(q, 0.05, 0.4, 0.9, 1.4),
      bend = beat(q, 1.75, 2.2, 2.45, 2.75),
      toss = beat(q, 2.5, 2.85, 2.95, 3.4),
      nod = beat(q, 3.45, 3.55, 3.58, 3.7) + beat(q, 3.68, 3.78, 3.8, 3.95);
    P.ry = -0.3 * reach;
    P.y += -0.12 * beat(q, 0.6, 0.72, 0.8, 1.0) - 0.34 * bend + 0.16 * toss;
    P.rx += -0.08 * bend + 0.07 * toss + 0.09 * nod;
    P.z = -0.12 * bend + 0.25 * toss;
    for (let i = 0; i < 2; i++) foot(i, 0, 0, 0.32 * toss);
    const go = 2.8,
      air = 0.88;
    if (q > 0.72 && q < go) {
      L.on = 'bowl';
      L.k = ease((q - 0.72) / 0.2);
    } else if (q >= go) {
      L.on = 'free';
      const u = q - go;
      arcTo([-0.06, 9.76, 0.7], [0, 0.36, 6.6], air, min(u, air), 24, v);
      L.at = v.toArray();
      L.turn = [2 * PI * min(1, u / air), 0, 0];
      L.flat = 0.2 * beat(u, air - 0.01, air + 0.03, air + 0.05, 1.05);
      L.size = 1 - ease((u - 1.03) / 0.09);
    }
    if (q >= 3.99) L = { ...calmLoad() };
    F.mood = q > 2.6 && q < 3.3 ? 'wink' : q > 3.3 ? 'chuckle' : 'smug';
    F.brow = 0.6;
    F.look = -0.5 * reach;
    F.up = 0.6 * toss;
  }

  // A greeting for somebody far away: the arm straight up, the bowl for a hand, and he rocks from boot to boot under it. The third swing has too much in it: the bowl claps down
  // on his own head. He looks out from under it. A hat, of course. He meant that. So he lifts it to you.
  function waves(p, t, calm, extra) {
    const q = p * 4,
      gone = (n) => !!(extra.bare || J[n].userData.off),
      big = mix(1, calm, 0.5);
    off = { key: gone('key') ? 9 : 0, tray: gone('tray') ? 9 : 0 };
    if (off.tray) L.size = 0;
    if (off.key) {
      P.slack = 0.35;
      P.pawl = 1.2;
    }
    const up = beat(q, 0.24, 0.5, 1.6, 1.84),
      a = ((q - 0.46) * PI) / 0.44,
      sway = sin(a) * beat(q, 0.42, 0.62, 1.62, 1.86) * big,
      late = sin(a - 0.8) * beat(q, 0.46, 0.7, 1.7, 1.95) * big,
      crouch = beat(q, 0.02, 0.17, 0.2, 0.36),
      clap = beat(q, 1.9, 1.96, 1.99, 2.2) - 0.35 * beat(q, 2.14, 2.22, 2.24, 2.4),
      dazed = beat(q, 1.92, 2.0, 2.3, 2.5),
      doff = beat(q, 2.62, 2.86, 3.14, 3.34),
      proud = beat(q, 2.4, 2.6, 3.3, 3.6);
    P.a =
      keys(q, [
        [0, REST],
        [0.18, 0.2],
        [0.44, 1.78, 'o'],
        [0.6, 1.57],
        [1.62, 1.52],
        [1.74, 1.36],
        [1.94, 3.52, 'i'],
        [2.02, 3.4],
        [2.26, 3.44],
        [2.36, 3.22, 'o'],
        [2.48, 3.44, 'i'],
        [2.6, 3.42],
        [2.86, 2.3, 'o'],
        [2.99, 2.48],
        [3.12, 2.3],
        [3.34, 2.9],
        [3.72, 0.3],
        [3.86, 0.42],
        [4, REST],
      ]) +
      0.1 * late +
      0.03 * sin(q * 2 * PI - 0.8) * calm;
    P.roll = 0.75 * late * up + 0.3 * doff;
    P.x = -0.5 * sway * up;
    P.rz = 0.27 * sway * up;
    P.y = 0.1 * up - 0.2 * crouch - 0.42 * clap - 0.1 * dazed + 0.1 * proud + 0.045 * sin(q * 2 * PI) * calm;
    P.rx = -0.06 * up + 0.16 * clap + 0.27 * doff - 0.05 * beat(q, 3.4, 3.55, 3.6, 3.85);
    P.ry = 0.14 * doff + 0.1 * dazed * sin(q * 14) * calm;
    P.rz -= 0.08 * doff;
    P.z = 0;
    P.tip = 0.03 * late;
    for (let i = 0; i < 2; i++) {
      const l = max(0, -sides[i] * sway) * up;
      foot(i, 0, 0.42 * l, 0.42 * l, 0, 0, -0.3 * l - 0.3 * max(0, clap));
    }
    P.y0 = max(P.y0, 0);
    P.p1 = max(P.p1, 0);
    P.knees = 0.3 + 0.3 * max(0, clap);
    if (doff > 0) foot(0, -0.42 * doff, 0.25 * beat(q, 2.6, 2.7, 2.72, 2.84), 0.4 * doff, 0, 0, -0.3 * doff);
    if (q > 3.1) P.y0 = max(P.y0, 0.22 * beat(q, 3.12, 3.22, 3.24, 3.36));
    if (!off.tray) L.flat = 0.12 * max(0, clap);
    F.mood =
      q < 0.22
        ? 'chuckle'
        : q < 1.66
          ? 'haha'
          : q < 1.92
            ? 'shock'
            : q < 2.2
              ? 'blink'
              : q < 2.56
                ? 'shock'
                : q < 3.4
                  ? 'haha'
                  : 'chuckle';
    F.brow = 0.8;
    F.look = 0.4 * sway * up + 0.6 * beat(q, 2.2, 2.28, 2.34, 2.42) - 0.6 * beat(q, 2.38, 2.44, 2.5, 2.58);
    F.up = 0.5 * dazed;
  }

  // ---- numbers into joints
  const v = V(),
    w = V(),
    hip = V(),
    ankle = V(),
    pole = V(),
    hook = V(),
    a0 = V(),
    b0 = V(),
    e = new T.Euler(),
    q = new T.Quaternion(),
    q1 = new T.Quaternion(),
    q2 = new T.Quaternion(),
    m = new T.Matrix4(),
    sc = V(),
    ONE = V(1, 1, 1),
    turned = [new T.Quaternion(), new T.Quaternion()],
    ankles = [V(), V()];
  function apply() {
    const body = J.body,
      c = P.calm ?? 1;
    rehang(J, me.nodes);
    e.set(P.rx + G.rx.x * c, P.ry, P.rz + G.rz.x * c, 'YXZ');
    body.quaternion.setFromEuler(e);
    body.position.set(P.x, MID + P.y, P.z);
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        pitch = P['p' + i],
        A = ankles[i],
        Q = turned[i];
      e.set(pitch, s * 0.16 + P['w' + i], 0, 'YXZ');
      Q.setFromEuler(e);
      // Up on the toes he turns about the toe pin, back on the heel about the heel.
      if (pitch > 0) {
        A.set(0, ANKLE - 0.2, -0.62).applyQuaternion(Q);
        v.set(0, 0.2, 0.62);
      } else {
        A.set(0, ANKLE, 0.62).applyQuaternion(Q);
        v.set(0, 0, -0.62);
      }
      v.applyAxisAngle(UP, s * 0.16 + P['w' + i]);
      A.add(v);
      A.x += s * STAND[0] + P['x' + i];
      A.y += P['y' + i];
      A.z += STAND[1] + P['z' + i];
    }
    // Too far for a leg: the body comes down.
    slack = 0;
    for (let n = 0; n < 5; n++) {
      let over = 0;
      for (let i = 0; i < 2; i++) {
        hip
          .set(sides[i] * HIP[0], HIP[1] - MID, 0)
          .applyQuaternion(body.quaternion)
          .add(body.position);
        over = max(over, hip.distanceTo(ankles[i]) - (THIGH + SHIN - 0.03));
      }
      if (over <= 0) break;
      body.position.y -= over * 1.15;
    }
    for (let i = 0; i < 2; i++) {
      const n = i ? 'L' : 'R',
        s = sides[i];
      hip
        .set(s * HIP[0], HIP[1] - MID, 0)
        .applyQuaternion(body.quaternion)
        .add(body.position);
      pole.set(s * P.knees, 0, 1).applyAxisAngle(UP, P.ry * 0.5 + s * 0.16 + P['w' + i]);
      slack = max(
        slack,
        leg(J['thigh' + n], J['shin' + n], J['foot' + n], body, hip, ankles[i], pole, turned[i], THIGH, SHIN),
      );
      const near = 1 - ease(P['y' + i] / 0.4),
        lp = P['p' + i];
      J['toes' + n].rotation.x = mix(P['t' + i], min(-lp, P['t' + i]), near);
    }
    const arm = P.a + G.arm.x * c;
    J.arm.rotation.x = arm;
    J.bowl.rotation.z = P.roll + G.roll.x * c;
    J.tray.position.set(0, TRAY[1] - MID, TRAY[2]);
    J.tray.rotation.set(-0.1 + P.tip + G.tray.x * c, 0, 0);
    J.pawl.rotation.x = -0.5 * P.pawl;
    // The rope follows the arm, the drum follows the rope, the key follows the drum.
    hook
      .set(...HOOK)
      .applyAxisAngle(X, arm)
      .add(v.set(0, PIVOT - MID, 0));
    const turn = me.winch.set(hook, P.slack);
    J.drum.rotation.x = turn + P.whirl;
    J.key.position.set(...KEY);
    J.key.rotation.set(0, PI / 2, -(turn + P.whirl) * (GEARS[1] / GEARS[0]) + 0.06 + G.key.x * c);
    for (const { s, t } of me.springs) {
      const a1 = arm + PI,
        turns = 3 * 2 * PI + (arm - 0.4),
        R = (0.27 * (3 * 2 * PI + 1.2)) / turns;
      t.set((u, o) => {
        const ends = u < 0.08 ? 1 - u / 0.08 : u > 0.92 ? (u - 0.92) / 0.08 : 0,
          k = clamp01((u - 0.08) / 0.84),
          a = a1 - (1 - k) * turns,
          r = R + ends * (u < 0.5 ? 0.12 : 0.05);
        o.set(s * mix(0.84, 0.42, k), PIVOT - MID - sin(a) * r * -1, cos(a) * r);
      });
    }
    // What has come off.
    if (off.key) burst(J, root, [['key', KEYOFF]], off.key);
    if (off.tray) burst(J, root, [['tray', TRAYOFF]], off.tray);
    place(c);
    if (boom >= 0) pieces(boom);
    const f = me.face;
    f.express(F.mood);
    f.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    f.brow = F.brow;
    f.glow = max(F.glow, S.enraged ? 0.35 : 0);
    f.flash = clamp01(S.flash ?? 0) * 0.6;
    f.reduce = !!S.reduce;
    if (me.paint) me.paint.shared.uFlash.value = clamp01(S.flash ?? 0) * 0.12;
  }
  // The block in play, its string of slime and its splash.
  function place(c) {
    const j = J.load,
      bowl = world(J.bowl, root).clone(),
      show = L.size > 0.02;
    me.load[0].visible = show && !helping;
    me.load[1].visible = show && !helping && !(L.on === 'tray' && L.k >= 1 && S.phase === 'idle');
    me.gift.visible = show && helping;
    me.gifts.visible = helping;
    for (const x of me.pile) x.visible = !helping;
    me.next[0].visible = L.next > 0.02 && !helping;
    me.next[1].visible = false;
    J.next.position.set(LOAD[0], LOAD[1] - 0.95 * L.low, LOAD[2]);
    J.next.scale.setScalar(0.86 + 0.14 * min(1, 1 - L.low)); // unseen he waits where the first one lies, and sinks while that one flies
    const tray = () => {
      m.copy(world(J.tray, root));
      a0.set(...LOAD).applyMatrix4(m);
      q1.setFromRotationMatrix(m);
    };
    if (L.on === 'tray') tray();
    else if (L.on === 'bowl') {
      a0.set(SEAT[0] + G.jig.x * c, SEAT[1] + L.lift, SEAT[2]).applyMatrix4(bowl);
      q1.setFromRotationMatrix(bowl).multiply(q2.setFromAxisAngle(Z, PI));
      if (L.k < 1) {
        b0.copy(a0);
        q.copy(q1);
        tray();
        a0.lerp(b0, L.k);
        q1.slerp(q, L.k);
      }
      if (L.rise) {
        a0.y += L.rise;
        q1.premultiply(q2.setFromAxisAngle(X, L.tumble ?? 0));
      }
    } else {
      a0.set(...L.at);
      q1.setFromEuler(e.set(...L.turn, 'XYZ'));
    }
    j.position.copy(a0);
    j.quaternion.copy(q1);
    const k = L.size,
      fl = L.flat;
    j.scale.set(k * (1 + fl * 0.55), k * (1 - fl), k * (1 + fl * 0.55));
    if (L.on === 'free' && L.splat && L.at[1] < 0.6) j.position.y -= (CUBE / 2) * fl * k;
    const st = me.string.mesh;
    st.visible = L.string > 0.02 && L.on !== 'tray' && !helping;
    if (st.visible) {
      b0.set(0, -0.45, SEAT[2]).applyMatrix4(bowl);
      const s = b0.distanceTo(a0);
      me.string.set(
        (u, o) => {
          o.lerpVectors(b0, a0, u);
          o.y -= 0.25 * sin(PI * u) * min(1, 0.4 / s);
          o.x += 0.03 * sin(u * 9 + P.t * 20);
        },
        (u) => (0.35 + 1.5 * (2 * u - 1) ** 2) * min(1.6, 1.0 / max(0.5, s)) * L.string,
      );
    }
    const sp = J.splat;
    sp.visible = L.splat > 0.01;
    if (sp.visible) {
      sp.position.set(L.spot[0], 0.01, L.spot[2]);
      sp.scale.set(1.75 * L.splat, 1.2, 1.75 * L.splat);
    }
  }
  const PIECES = [
    ['body', { v: [0.25, 8.1, -0.37], lie: [-0.1, 0.35, 0], r: 1.47, spin: 1 }],
    ['arm', { v: [-2.79, 11.7, 0.93], lie: [0, 1.1, PI / 2], r: 0.3, spin: 2 }],
    ['bowl', { v: [-0.74, 14.4, 2.6], lie: [0.15, 0.4, PI], r: 0.2, spin: 2 }],
    ['key', { v: [3.72, 9.0, 0.99], lie: [-PI / 2, 0, 0.7], r: 0.0, spin: 2 }],
    ['tray', { v: [0.62, 6.3, -2.11], lie: [-0.27, 0.12, 0], r: 0.75, spin: 0 }],
    ['thighL', { v: [2.73, 7.2, -0.5], lie: [PI / 2, 0, 1.2], r: 0.46, spin: 1 }],
    ['shinL', { v: [2.85, 8.1, 1.61], lie: [PI / 2, 0, -0.6], r: 0.36, spin: 1 }],
    ['footL', { v: [1.36, 5.4, 2.23], lie: [0, 0.9, 0], r: ANKLE, spin: 1 }],
    ['thighR', { v: [-2.85, 8.1, -0.74], lie: [PI / 2, 0, -1.0], r: 0.46, spin: 1 }],
    ['shinR', { v: [-2.23, 7.2, 0.74], lie: [PI / 2, 0, 2.2], r: 0.36, spin: 1 }],
    ['footR', { v: [-0.87, 6.3, 3.1], lie: [PI, -0.5, 0], r: 0.03, spin: 1 }],
  ];
  function pieces(t) {
    burst(J, root, PIECES, t);
    me.winch.mesh.visible = false;
    for (const x of me.springs) x.t.mesh.visible = false;
    m.copy(world(J.tray, root));
    J.load.position.set(...LOAD).applyMatrix4(m);
    J.load.quaternion.setFromRotationMatrix(m);
  }

  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      name = k + (s.extra?.act ?? '') + (s.mode ?? '') + (k === 'idle' && s.move > 0.05 ? 'walk' : ''),
      old = P;
    if (name !== wasK || t < wasT) since = t;
    me.winch.mesh.visible = true;
    for (const x of me.springs) x.t.mesh.visible = true;
    aim(s);
    if (name !== wasK || t < wasT) {
      from = k !== 'strike' && k !== 'die' && t >= wasT && t - wasT < 0.12 ? old : null;
      start = t;
    }
    wasK = name;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0)
      for (const n in P)
        if (typeof P[n] === 'number' && n !== 't' && n !== 'calm' && n !== 'set') {
          let o = from[n] ?? P[n];
          if (n === 'roll') o -= 2 * PI * Math.round((o - P[n]) / (2 * PI));
          P[n] = mix(P[n], o, left);
        }
    apply();
  }
  // ---- time passes
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    rootWas = V();
  let seen = 0;
  const emit = (n, on, o) => me.fx?.emit?.(n, { on: J[on], ...o }),
    slime = (on, at, n = 8, speed = 3, dir = [0, 1, 0]) =>
      emit('chips', on, { at, n, speed, dir, colors: ['#7be314', '#4fb50c'], size: 0.06 });
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const c = P.calm,
        size = root.scale.x || 1;
      top.copy(J.body.position);
      acc.set(0, 0, 0);
      if (seen) {
        v.copy(top).sub(was).divideScalar(dt);
        if (seen > 1)
          acc
            .copy(v)
            .sub(vel)
            .divideScalar(max(dt, 1 / 60))
            .clampLength(0, 140);
        vel.copy(v);
      }
      seen = min(2, seen + 1);
      was.copy(top);
      v.copy(root.position).divideScalar(size);
      const go = hypot(v.x - rootWas.x, v.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(v);
      if ((S.flash ?? 0) > 0.7 && (prev.flash ?? 0) < 0.5) {
        const a = S.extra?.from ?? 0;
        G.rx.v += 1.4 * cos(a);
        G.rz.v -= 1.4 * sin(a);
        G.arm.v += 5;
        G.tray.v -= 2;
        G.roll.v += 6;
      }
      run(G.rx, dt, 0, -acc.z * 0.05);
      run(G.rz, dt, 0, acc.x * 0.05);
      run(G.arm, dt, 0, -acc.y * 0.25);
      run(G.tray, dt, 0, acc.y * 0.22);
      run(G.jig, dt, 0, -acc.x * 0.2 + (P.roll % PI) * 0.0);
      run(G.key, dt, P.a * 0.5);
      run(G.roll, dt, P.roll);
      const b = floor(((S.time ?? 0) + 1.1) / 3.1);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink?.();
      }
      events();
      apply();
    }
    me.face.tick?.(dt);
  }
  function events() {
    const k = S.phase,
      p = S.p ?? 0,
      what = k + (S.extra?.act ?? '') + (S.mode ?? ''),
      old = prev.what === what && p >= prev.p ? prev.p : 0,
      over = (x) => p >= x && old < x;
    prev = { what, p, flash: S.flash ?? 0 };
    const noKey = J.key.userData.off,
      dry = J.tray.userData.off;
    if (dry && /wind|strike|recover/.test(k)) return;
    if (noKey && /wind|strike/.test(k)) {
      if (k === 'wind' && over(0.5 / WIND)) slime('tray', [0, 1.6, -1.3], 14, 3);
      if (k === 'strike' && over(0.92 / SHOT)) slime('all', [NEAR[0], 0.2, NEAR[2]], 18, 3);
      return;
    }
    if (k === 'wind') {
      if (over(0.5 / WIND)) {
        slime('tray', [0, 1.6, -1.3], 14, 3);
        G.tray.v -= 2;
      }
      if (over(1.14 / WIND)) slime('bowl', SEAT, 5, 2);
      for (let i = 0; i < 7; i++)
        if (over((1.2 + 0.12 * i) / WIND)) emit('sparks', 'body', { at: [-0.95, 1.95, 0.5], n: 3, speed: 1.6 });
      if (over(2.08 / WIND)) {
        emit('sparks', 'body', { at: [-0.95, 1.95, 0.5], n: 10, speed: 3 });
        G.arm.v += 1;
      }
    } else if (k === 'strike') {
      const s = S.mode === 'stuck' ? STUCK : SHOT;
      if (over(0.12 / s)) {
        emit('slash', 'body', {
          at: [0, PIVOT - MID, 0],
          axis: [1, 0, 0],
          dir: [0, 1, 0.25],
          r: 1.4,
          sweep: 2.2,
          color: 'cream',
          wide: 0.09,
        });
        slime('bowl', SEAT, 12, 5);
      }
      if (over(0.1 / s))
        emit('puff', 'all', { at: [STAND[0] + 0.2, 0.05, STAND[1] + STEP + 0.8], n: 7, r: 0.3, speed: 2 });
      if (over(0.2 / s)) {
        emit('puff', 'all', { at: [0, 0.1, -1], kind: 'dust', n: 6 });
        G.key.v += 12;
      }
      if (S.mode === 'stuck') {
        if (over(2.12 / s)) {
          emit('clink', 'body', { at: [0, 0.4, 1.9], dir: [0, 0, 1] });
          slime('body', [0, 0.4, 1.9], 22, 4, [0, 0.4, 1]);
        }
        if (over(2.56 / s)) slime('all', [0.5, 0.2, 3], 12, 3);
      } else if (over(0.905 / s)) {
        slime('all', [FAR[0], 0.2, FAR[2]], 26, 4);
        emit('puff', 'all', { at: [FAR[0], 0.1, FAR[2]], n: 4 });
      }
    } else if (k === 'recover') {
      if (over(S.mode ? 0.58 : 0.81)) slime('tray', [0, 1.7, -1.3], 8, 2.4);
      if (!S.mode && over(0.32)) {
        emit('clink', 'all', { at: [0, 4.4, 2.2], dir: [0, 0.4, 1], r: 0.8 });
        emit('puff', 'all', { at: [0, 0.1, 0.4], n: 9, r: 0.3 });
      }
      if (!S.mode)
        [0.107, 0.242].forEach((x) => over(x) && emit('puff', 'all', { at: [0.4, 0.05, 0.8], n: 6, r: 0.26 }));
    } else if (k === 'laugh') {
      const a = floor(((S.time ?? 0) * 9) / PI);
      if (a !== prev0.ha) {
        prev0.ha = a;
        slime('tray', [0, 1.5, -1.3], 7, 2.6);
        G.tray.v -= 1.5;
      }
    } else if (k === 'fume')
      [0.31, 0.61, 0.89].forEach((x) => over(x) && emit('puff', 'all', { at: [0, 0.05, 0.3], n: 5 }));
    else if (k === 'die' && over(0.31)) {
      emit('clink', 'body', { at: [0, 0.2, 1.8], dir: [0, 0.3, 1], r: 1.3 });
      emit('chips', 'body', { at: [0, 0, 0], n: 34, speed: 6, colors: ['red', 'blue', 'yellow', 'brass'], size: 0.09 });
      emit('sparks', 'body', { at: [0, 0, 0], n: 30, speed: 6, spread: 1 });
      emit('puff', 'body', { at: [0, -0.4, 0.6], kind: 'steam', n: 10, r: 0.4, speed: 3 });
      emit('puff', 'all', { at: [0, 0.1, 0], n: 12, r: 0.4, speed: 3 });
      slime('body', [0, 0.5, -1], 26, 5);
    } else if (k === 'act') {
      const g = (x) => over(x / GONE);
      if (what === 'actdisarmed') {
        if (g(0.02)) {
          emit('clink', 'body', { at: [KEY[0] + 0.5, KEY[1], 0], dir: [1, 0, 0], r: 0.6 });
          emit('sparks', 'body', { at: KEY, dir: [1, 0.4, 0], n: 18 });
        }
        if (g(0.92) || g(3.03)) slime('all', [DROPPED[0], 0.2, DROPPED[2]], 10, 3);
        if (g(3.03))
          emit('slash', 'all', {
            at: [-1, 1, 1.5],
            axis: [1, 0, 0],
            dir: [0, 0.2, 1],
            r: 0.7,
            sweep: -1.8,
            color: 'cream',
          });
        if (g(3.65)) slime('all', [KICKED[0], 0.2, KICKED[2]], 24, 4);
        if (g(4.13)) {
          emit('clink', 'body', { at: [-1.6, 0.1, -1.6], dir: [-1, 0, 0], r: 0.6 });
          slime('body', [0, 0.6, -2.4], 16, 4);
        }
        if (g(4.62)) {
          emit('puff', 'all', { at: [0, 0.1, -3], n: 9, r: 0.35 });
          slime('all', [0, 0.6, -3.2], 14, 3);
        }
      } else if (what === 'actwaves' && over(0.485)) {
        emit('clink', 'body', { at: [0, 1.3, 1.2], dir: [0, 0.6, 1], r: 0.45 });
        emit('puff', 'all', { at: [0, 0.05, 0.3], n: 4 });
        G.key.v += 10;
        G.tray.v -= 1;
        G.roll.v += 5;
      } else if (what === 'acthelps' && over(0.92)) emit('puff', 'all', { at: [0, 0.05, 6.6], n: 3 });
    }
    if (S.move > 0.4) {
      const u = floor(((S.time ?? 0) / CYCLE) * 2 + 0.02);
      if (u !== prev0.step) {
        prev0.step = u;
        emit('puff', 'all', { at: [sides[u & 1 ? 1 : 0] * STAND[0], 0.05, 1], n: 2, r: 0.18, speed: 0.7 });
      }
    }
  }
  const prev0 = {};
  pose(S);
  // Where the block leaves the bowl, in the world (for the game's own sponge).
  const mouth = (me.mouth = (target = new T.Vector3()) => {
    J.bowl.updateWorldMatrix(true, false);
    return target.set(...SEAT).applyMatrix4(J.bowl.matrixWorld);
  });
  return {
    pose,
    tick,
    mouth,
    get loaded() {
      return !J.key.userData.off && !J.tray.userData.off;
    },
    springs: G,
    reel: REEL,
    get slack() {
      return slack;
    },
  };
}
const UP = new T.Vector3(0, 1, 0),
  X = new T.Vector3(1, 0, 0),
  Z = new T.Vector3(0, 0, 1);
