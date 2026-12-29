// How foldfrost moves. He never slides from one shape to the next: he SNAPS, plate after plate, and the hinges ring. A
// shape is four angles for each wing (`SHAPES`).
// `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs
// run.
import * as T from 'three';
import { ease, clamp01, mix } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { ANKLE, CREASE, FEET, HIP, MID, SHIN, THIGH, TOP } from './model.js';
import { weld } from '../../kit/weld.js';
import { V, reach, stand, frame, hash, pieces, ramp } from '../../kit/acting/pieces.js';
import { matrixIn } from '../../kit/joints.js';
import { springOf as spring, run } from '../../kit/springs.js';
const { floor, hypot } = Math,
  TAU = 2 * PI,
  NONE = Object.freeze({}),
  snap = (s, t, d = 0.09) => ease((s - t) / d);
const HOP = 0.8,
  SPEED = 2.2,
  LAND = 0.42,
  FAR = 3.9,
  STUCK = [0, MID, 0]; // FAR: where the dart goes in

export const CARD = {
  name: 'Foldfrost',
  line: 'A house that can fold itself into anything, and has never decided what he is.',
  weapon: 'Leaps up, folds into a dart and dives point first',
  tool: 'When he sticks in the floor upside down, knock the steel latch on his collar: he falls out and the point stays behind',
  helps: 'His wings make a roof in the rain, and for once he is proud to keep one shape',
  size: [1.95, 2.8, 13],
  digs: ['tip', 'roof'],
};
const ACT = (what, s) => [['act', s, { extra: { act: what } }]];
export const REEL = {
  Dart: [
    ['notice', 0.55],
    ['wind', 3.0],
    ['strike', 1.1],
    ['recover', 4.6],
  ],
  'Wing clap': [
    ['wind', 0.8, { mode: 'clap' }],
    ['strike', 0.5, { mode: 'clap' }],
    ['recover', 1.7, { mode: 'clap' }],
  ],
  Walk: [['idle', HOP * 4, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 2.2]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.6]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 2.4, { hit: 1 }]],
  Disarmed: ACT('disarmed', 5.6),
  Surrender: ACT('surrender', 4),
  Helps: ACT('helps', 4),
  'Knocked out': [['die', 1.9]],
};
// [lift: 0 hangs, 90 straight out, 180 up · forward · twist · crease], degrees. The crease only folds towards the red
// side.
const SHAPES = {
    open: [78, 8, -80, 18],
    shut: [46, 14, -62, 74],
    star: [97, 0, -90, 0],
    house: [112, 6, 0, 46],
    dart: [4, 0, 0, 0],
    parcel: [76, 93, -90, 91],
    wide: [84, -14, -90, 6],
    arrow: [172, 0, -90, 0],
    limp: [22, 4, -10, 30],
    push: [96, 0, 0, 0],
  },
  N = ['f', 'w', 't', 'c'];

export function makeActing(me) {
  weld(me);
  me.reel = REEL;
  const J = me.joints,
    all = J.all,
    live = (me.live = { dizzy: 0 }),
    KEEP = ['t', 'clear', 'calm', 'p', 'burst', 'off', 'rain', 'air', 'spin', 'lost'];
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    sx: 0,
    sy: 0,
    sz: 0,
    spin: 0,
    air: 0,
    by: 0,
    bz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    shake: 0,
    dizzy: 0,
    burst: -1,
    off: -1,
    lost: 0,
    rain: 0,
    clear: 0,
    f0: 0,
    w0: 0,
    t0: 0,
    c0: 0,
    f1: 0,
    w1: 0,
    t1: 0,
    c1: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    a0: 0,
    x1: 0,
    y1: 0,
    z1: 0,
    a1: 0,
  });
  let P = fresh(),
    S = { time: 0, phase: 'idle', p: 0 },
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    speed = null,
    winks = 0,
    burstWas = -1,
    airWas = 0,
    offWas = -1,
    stuckWas = false,
    clapWas = 0;
  const rate = [0, 0];
  const G = {
    by: spring(17, 0.2, 0.3, 0.35),
    rx: spring(10, 0.22, 0.3, 0.25),
    rz: spring(10, 0.22, 0.3, 0.25),
    f0: spring(24, 0.16, 0.45, 0.6),
    f1: spring(22, 0.16, 0.45, 0.6),
    c0: spring(30, 0.13, 0.5, 0.7),
    c1: spring(28, 0.13, 0.5, 0.7),
    w0: spring(26, 0.18, 0.35, 0.4),
    w1: spring(24, 0.18, 0.35, 0.4),
  };
  // Fold wing i (0 his right, 1 his left, 2 both) into a shape, k of the way.
  const fold = (name, k = 1, i = 2) => {
      if (k <= 0) return;
      SHAPES[name].forEach((v, n) => {
        for (const j of i > 1 ? [0, 1] : [i]) P[N[n] + j] = mix(P[N[n] + j], (v * PI) / 180, min(1, k));
      });
    },
    feet = (o) => {
      for (const i of [0, 1]) for (const n in o) P[n + i] = typeof o[n] === 'function' ? o[n](i ? 1 : -1, i) : o[n];
    };
  const hopUp = (s, t, h, d = 0.3) => {
    const u = (s - t) / d;
    if (u <= 0 || u >= 1) return 0;
    P.y += 4 * h * u * (1 - u);
    return 1;
  };

  // Frog hops: the plates of his legs fold, snap straight, and he comes down with a clack. On the floor he goes back
  // exactly as fast as he goes forward.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * SPEED,
      k = min(1, v / 1.4),
      n = floor(t / HOP),
      u = t / HOP - n,
      A = min(0.6, (v * HOP * LAND) / 2);
    if (u < LAND) {
      const s = u / LAND;
      P.z = A * (1 - 2 * s);
      P.by = k * (-0.55 * beat(s, -0.05, 0.3, 0.62, 0.98) + 0.2 * ramp(0.75, 1, s));
      P.rx = 0.12 * k * sin(PI * s);
      fold(n % 2 ? 'shut' : 'open', k * ramp(0, 0.3, s), 1);
      fold(n % 2 ? 'open' : 'shut', k * ramp(0, 0.3, s), 0);
    } else {
      const s = (u - LAND) / (1 - LAND),
        up = sin(PI * s);
      P.z = mix(-A, A, s);
      P.y = 1.0 * k * up;
      P.by = 0.2 * k * (1 - s) - 0.1 * k * up;
      P.rx = k * (0.12 - 0.26 * s);
      feet({ y: 0.28 * k * up, z: -0.2 * k * up, a: 0.5 * k * up * (1 - s) });
      fold('star', 0.8 * k * beat(s, 0, 0.2, 0.6, 1));
    }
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
    P.calm = calm;
    P.t = t;
    P.p = p;
    P.F = F;
    // Undecided: one wing half open, the other half closed; every few seconds they change their mind.
    const u = ((t % 5.2) + 5.2) % 5.2,
      turn = snap(u, 2.5, 0.12) * (1 - snap(u, 5.05, 0.12));
    fold('open', 1, 1);
    fold('shut', 1, 0);
    fold('shut', turn, 1);
    fold('open', turn, 0);
    P.by = 0.03 * sin(t * 2.2) * calm;
    P.rz = 0.03 * (turn * 2 - 1) * calm;
    F.look = 0.55 * (1 - 2 * turn) * span(clamp01(((u % 2.6) - 0.5) / 1.4), 0, 1, 0.15);
    walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 10);
    if (f.mood) {
      F.mood = f.mood;
      P.rx -= f.lean * 0.5;
      P.rz += f.roll * 0.5;
      P.ry += f.look * 0.4;
      F.look = f.look;
    }
    if (k === 'notice') {
      fold('open');
      fold('shut', snap(p, 0.12, 0.12));
      fold('open', snap(p, 0.4, 0.12));
      P.by = 0.2 * beat(p, 0.05, 0.2, 0.3, 0.55);
      P.rx = 0.1 * ramp(0.5, 1, p);
      F.mood = p < 0.5 ? 'shock' : 'angry';
      F.look = p < 0.5 ? sin(p * 22) : 0;
    } else if (k === 'laugh') laugh(t, p, F, calm);
    else if (k === 'gasp') {
      const a = beat(p, 0.0, 0.12, 0.6, 1);
      fold('star', a);
      P.by = 0.4 * a;
      P.rx = -0.12 * a;
      hopUp(p, 0.04, 0.5, 0.3);
      feet({ x: (s) => s * 0.3 * a });
      F.mood = 'shock';
      F.brow = 0.8;
    } else if (k === 'panic') panic(t, p, F, calm);
    else if (k === 'fume') {
      fold('shut');
      P.shake = 0.7;
      for (const i of [0, 1]) P['c' + i] += 0.25 * sin(t * 30 + i * 2);
      F.mood = 'angry';
    } else if (k === 'wind') (mode === 'clap' ? spread : decide)(t, p, F, calm);
    else if (k === 'strike') (mode === 'clap' ? clap : dive)(t, p, F, calm);
    else if (k === 'recover') (mode === 'clap' ? caught : seed)(t, p, F, calm);
    else if (k === 'ouch') {
      const h = beat(p, -0.02, 0.06, 0.24, 1),
        a = extra.from || 0;
      P.rx = -0.24 * h * cos(a);
      P.rz = -0.2 * h * sin(a);
      P.bz = -0.22 * h;
      P.by = -0.12 * h;
      fold('star', 0.55 * h);
      F.mood = 'stun';
    } else if (k === 'stun') dizzy(t, p, F, calm);
    else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? (() => {}))(t, p, F, calm);
    else if (k === 'die') die(t, p, F, calm);
    else if (k === 'sleep') {
      fold('parcel', 0.96);
      P.by = -0.5 + 0.05 * sin(t * 1.5);
      F.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      P.y = 0.5;
      for (const i of [0, 1]) {
        P['f' + i] = 1.4 + 0.5 * sin(t * 17 + i);
        P['c' + i] = 0.3;
      }
      feet({ z: (s) => 0.4 * sin(t * 15 + s), y: 0.3 });
      F.mood = f.mood || 'shock';
    } else if (k === 'idle' && extra.calm && m < 0.01) fidget(t, F, calm);
    if (k === 'idle') {
      P.rx -= 0.12 * clamp01(flash);
      if (flash > 0.42) F.mood = 'stun';
    }
  }

  // ---- the dart. A star? A house? A parcel? Half this, half that? THEN he knows: he folds everything flat and presses
  // his legs together.
  function decide(t, p, F, calm) {
    const s = p * 3.0,
      last = snap(s, 1.95, 0.12),
      down = ramp(2.1, 2.5, s),
      hold = ramp(2.4, 2.9, s);
    fold('star', snap(s, 0.12));
    fold('house', snap(s, 0.62));
    fold('parcel', snap(s, 1.05, 0.13));
    fold('star', snap(s, 1.45), 1);
    fold('house', snap(s, 1.45), 0);
    fold('dart', last);
    for (const [at, h] of [
      [0.08, 0.35],
      [0.58, 0.3],
      [1.0, 0.2],
      [1.42, 0.3],
      [1.92, 0.22],
    ])
      hopUp(s, at, h, 0.24);
    P.by =
      0.22 * beat(s, 0.12, 0.24, 0.45, 0.6) -
      0.25 * beat(s, 1.05, 1.2, 1.35, 1.45) -
      0.68 * down * (1 - 0.15 * sin(t * 27) * hold * calm);
    P.rx = 0.1 * down;
    P.shake = 1.6 * hold * hold;
    {
      const g = hold * hold * calm;
      for (const i of [0, 1]) {
        P['c' + i] += 0.3 * abs(sin(t * 31 + i * 1.5)) * g;
        P['f' + i] += 0.12 * abs(sin(t * 31 + i * 1.5 + 0.4)) * g;
      }
      feet({ a: 0.22 * g });
    }
    // all his creases chatter, more and more
    P.rz = 0.13 * beat(s, 1.45, 1.55, 1.8, 1.93) * calm;
    feet({ x: (d) => d * (0.32 * beat(s, 0.12, 0.22, 0.5, 0.62) - 0.2 * last) });
    F.mood = s < 0.6 ? 'manic' : s < 1.05 ? 'smug' : s < 1.45 ? 'blink' : s < 1.95 ? 'stun' : 'grit';
    F.look = s > 1.5 && s < 1.9 ? sin((s - 1.5) * 15) : 0;
    F.up = 0.7 * down;
    F.glow = 0.6 * hold;
  }
  // Up he goes, over on his head, and down. All turning is about his middle.
  const IN = -(2 * MID - TOP) - 0.62; // how far his middle comes down when the point is in the floor
  function dive(t, p, F) {
    const up = ramp(0, 0.42, p),
      down = clamp01((p - 0.5) / 0.22) ** 2,
      hit = clamp01((p - 0.72) / 0.28),
      q = hit > 0 ? Math.exp(-5 * hit) * sin(hit * 38) : 0;
    P.air = 1;
    P.y = mix(3.3 * Math.sqrt(up) * (p < 0.5 ? 1 : 1), IN, down);
    P.z = FAR * mix(up * 0.9, 1, down);
    P.sz = PI * ramp(0.1, 0.46, p) + 0.09 * q;
    P.sx = 0.05 * q;
    fold('dart');
    fold('limp', 0.35 * hit);
    P.by = 0.2 * ramp(0, 0.12, p);
    tuck(ramp(0.02, 0.16, p), 0.3 * abs(q));
    F.mood = p < 0.72 ? 'bellow' : 'stun';
    F.glow = 1 - hit;
  }
  const tuck = (k, kick = 0) =>
    feet({
      y: (s) => (0.35 + kick * s) * k,
      z: (s) => (-0.15 + kick * s) * k,
      x: (s) => -s * 0.3 * k,
      a: (s) => 0.9 * k + kick * s,
    });
  // He sticks. Legs kick, wings push. Out he pops and folds in the hurry into the wrong thing: a star, which comes down
  // turning like a winged seed.
  function seed(t, p, F, calm) {
    const s = p * 4.6,
      out = 1.9,
      kick = ramp(0.25, 0.5, s) * (1 - ramp(1.75, 1.88, s)),
      push = beat(s, 0.75, 0.95, 1.05, 1.2) + 1.2 * beat(s, 1.4, 1.68, 1.78, 1.9),
      air = clamp01((s - out) / 1.65);
    if (s < out) {
      P.air = 1;
      P.y = IN + 0.12 * push;
      P.z = FAR;
      P.sz = PI + 0.05 * sin(s * 13) * kick * calm;
      P.sx = 0.05 * sin(s * 9) * kick * calm;
      fold('dart');
      fold('limp', 0.35);
      {
        const one = beat(s, 0.75, 0.95, 1.05, 1.2),
          two = beat(s, 1.4, 1.68, 1.78, 1.9);
        fold('push', 0.72 * one, 1);
        fold('push', min(1, 1.2 * two));
        P.sz += 0.15 * one * calm;
        P.y -= 0.08 * one;
        P.x += 0.25 * one;
      }
      // first one wing: he only tips over. Then both
      P.by = 0.1;
      tuck(1);
      feet({
        y: (d) => 0.35 + 0.42 * sin(s * 15 + d * 1.6) * kick,
        z: (d) => -0.1 + 0.5 * cos(s * 15 + d * 1.6) * kick,
        a: (d) => 0.5 + 0.5 * sin(s * 15 + d) * kick,
      });
      P.shake = push;
      F.mood = s < 0.3 ? 'stun' : push > 0.3 ? 'grit' : 'shock';
      F.look = push > 0.3 ? 0 : sin(s * 6);
      F.brow = 0.6;
    } else if (air < 1) {
      P.clear = 1;
      const wrong = ramp(2.12, 2.32, s),
        sink = clamp01((s - 2.3) / 1.25);
      P.air = 1;
      P.y = mix(IN + 3.4 * ramp(1.9, 2.25, s), 0, sink ** 1.15);
      P.z = FAR * (1 - ramp(2.0, 3.5, s));
      P.sz = PI + PI * ramp(1.9, 2.15, s);
      P.spin = TAU * 3 * ease(sink * 0.5 + 0.5 * sink * sink);
      P.sx = 0.12 * sin(s * 7) * (1 - sink) * calm * wrong;
      fold('dart');
      fold('star', wrong);
      tuck(1 - wrong);
      feet({ x: (d) => d * 0.4 * wrong * (1 - ramp(0.85, 1, sink)), y: 0.2 * (1 - sink) });
      for (const i of [0, 1]) P['t' + i] += (i ? 0.45 : -0.45) * wrong * (1 - ramp(0.8, 1, sink));
      P.by = 0.2 * (1 - sink);
      F.mood = s < 2.2 ? 'manic' : 'shock';
      F.brow = wrong;
      F.up = -1 * wrong;
    } else {
      const a = s - 3.55,
        on = 1 - ramp(0.35, 0.7, a),
        q = Math.exp(-4 * a);
      fold('star');
      fold('limp', 0.5 * ramp(0.02, 0.2, a));
      fold('house', snap(a, 0.62, 0.1));
      P.by = -0.45 * beat(a, 0, 0.07, 0.12, 0.35);
      P.ry = 0.3 * sin(a * 11) * q;
      P.rz = 0.14 * sin(a * 9) * on * calm;
      hopUp(a, 0.58, 0.25, 0.22);
      F.mood = a < 0.5 ? 'dazed' : 'smug';
      F.look = a > 0.6 ? 0.7 * sin((a - 0.6) * 9) : 0;
    }
  }

  // ---- wing clap: both broad sides at once; and then his creases have caught each other.
  function spread(t, p, F, calm) {
    const a = ramp(0, 0.35, p);
    fold('wide', a);
    P.w0 -= 0.16 * a * p;
    P.w1 -= 0.16 * a * p;
    P.rx = -0.16 * a;
    P.by = -0.35 * a + 0.05 * sin(t * 23) * p * calm;
    P.shake = p;
    F.mood = p < 0.3 ? 'angry' : 'manic';
    F.glow = 0.5 * p;
  }
  const FLATCLAP = [80, 90, -90, 0];
  function clap(t, p, F) {
    const go = ramp(0.05, 0.42, p),
      k = ease((p - 0.18) / 0.26);
    fold('wide');
    FLATCLAP.forEach((v, n) => {
      for (const i of [0, 1]) P[N[n] + i] = mix(P[N[n] + i], (v * PI) / 180, k);
    });
    inwards(0.5 * k);
    P.z = 1.3 * go;
    P.y = 0.5 * sin(PI * clamp01(p / 0.44)) * (p < 0.44 ? 1 : 0);
    P.by = -0.35 * (1 - go) - 0.2 * beat(p, 0.42, 0.5, 0.6, 1);
    P.rx = mix(-0.16, 0.14, go);
    F.mood = 'bellow';
    F.brow = -1;
    F.glow = 1 - p;
  }
  const inwards = (k) => {
    P.w0 += 0.42 * k;
    P.w1 += 0.42 * k;
  };
  function caught(t, p, F, calm) {
    const s = p * 1.7,
      tug = beat(s, 0.3, 0.42, 0.48, 0.6) + 1.3 * beat(s, 0.7, 0.88, 0.94, 1.0),
      free = snap(s, 1.0, 0.1);
    FLATCLAP.forEach((v, n) => {
      for (const i of [0, 1]) P[N[n] + i] = (v * PI) / 180;
    });
    inwards(0.5);
    P.shake = 1.2 * tug;
    P.rx = 0.14 - 0.24 * tug * (1 - free) - 0.2 * beat(s, 1.0, 1.08, 1.12, 1.4);
    fold('star', free);
    fold('open', ramp(1.35, 1.6, s), 1);
    fold('shut', ramp(1.35, 1.6, s), 0);
    const back = clamp01((s - 1.0) / 0.4);
    P.z = 1.3 * (1 - back);
    P.y = 0.6 * sin(PI * back) * (back < 1 ? 1 : 0);
    feet({ y: 0.2 * sin(PI * back) });
    P.by = -0.15 * tug - 0.25 * beat(s, 1.4, 1.45, 1.5, 1.68);
    P.rz = 0.08 * sin(s * 24) * tug * calm;
    F.mood = s < 0.28 ? 'smug' : s < 1.0 ? (tug > 0.25 ? 'grit' : 'stun') : s < 1.4 ? 'shock' : 'grit';
    F.up = -0.6 * (1 - free);
  }

  // He laughs with his creases: the outer plates clack against the inner ones, left, right, left, and his legs fold
  // with it.
  function laugh(t, p, F, calm) {
    const on = ramp(0, 0.06, p) * (1 - ramp(0.93, 1, p)),
      a = t * 10.5;
    for (const i of [0, 1]) {
      P['f' + i] = mix(P['f' + i], 1.75, on);
      P['w' + i] = mix(P['w' + i], 0.25, on);
      P['t' + i] = mix(P['t' + i], -1.4, on);
      P['c' + i] = mix(P['c' + i], 1.35 + 1.25 * sin(a + i * PI), on);
    }
    P.by = (-0.22 + 0.2 * sin(a * 2)) * on * calm;
    P.rx = -0.12 * on;
    P.rz = 0.07 * sin(a) * on * calm;
    F.mood = sin(a * 2) > -0.2 ? 'haha' : 'chuckle';
    F.up = 0.3;
  }
  // Which shape is safe? This one? This one?
  function panic(t, p, F, calm) {
    const on = span(p, 0.03, 0.96, 0.06),
      L = ['parcel', 'star', 'dart', 'house', 'wide', 'shut'],
      q = t / 0.19,
      n = floor(q),
      k = ease((q - n) / 0.55),
      a = t * 23;
    for (const i of [0, 1]) {
      fold(L[(((n - 1 + 2 * i) % 6) + 6) % 6], on, i);
      fold(L[(((n + 2 * i) % 6) + 6) % 6], on * k, i);
    }
    P.by = (-0.1 + 0.1 * abs(sin(a))) * on;
    P.ry = 0.25 * sin(t * 8) * on * calm;
    P.shake = 0.6 * on;
    feet({ y: (s) => 0.35 * max(0, sin(a + (s > 0 ? PI : 0))) * on * calm });
    F.mood = 'shock';
    F.look = sin(t * 8);
    F.brow = 1;
  }
  // Struck: all his hinges go loose, and the wings swing after him.
  function dizzy(t, p, F, calm) {
    const on = ramp(0, 0.07, p) * (1 - ramp(0.88, 1, p)),
      a = t * 5;
    fold('limp', on);
    for (const i of [0, 1]) {
      P['f' + i] += (0.35 + 0.35 * sin(a - 0.8 + i * PI)) * on;
      P['c' + i] += 0.4 * sin(a - 1.6 + i) * on;
    }
    P.rz = 0.17 * sin(a) * on * calm;
    P.rx = 0.1 * cos(a) * on * calm;
    P.ry = 0.2 * sin(a - 0.6) * on * calm;
    P.by = -0.3 * on + 0.07 * sin(a * 2);
    P.dizzy = on;
    F.mood = p < 0.18 ? 'stun' : 'dazed';
    F.look = cos(a) * on;
    F.up = sin(a) * on;
  }

  // He hangs with his point in the floor. The latch opens and he falls out on his back; the point stays. He feels for
  // it, makes himself a new one out of two wings, and it folds over.
  const OUTX = -2.1,
    OUTZ = 2.3;
  function disarmed(t, p, F) {
    const s = p * 5.6,
      fall = clamp01((s - 1.1) / 0.42) ** 2,
      lie0 = 1 - ramp(2.15, 2.5, s),
      up = ramp(2.15, 2.5, s),
      hit = beat(s, 0.9, 0.96, 1.0, 1.2);
    P.off = s < 1.1 ? -1 : s - 1.1;
    P.lost = 1;
    if (s < 2.5) {
      P.air = 1;
      const rest = -MID + 1.05;
      P.x = mix(OUTX, mix(OUTX, 0, up), 1);
      P.z = OUTZ + mix(0, mix(-1.7, -OUTZ, up), fall);
      P.y = s < 1.1 ? IN : mix(mix(IN, rest, fall), 0, up) + 0.9 * sin(PI * up) + 0.25 * beat(s, 1.52, 1.6, 1.62, 1.74);
      P.clear = s >= 1.1 ? 1 : 0;
      P.sz = s < 1.55 ? PI : 0;
      P.spin = s < 1.55 ? 0 : PI * (1 - up);
      P.sx = s < 1.1 ? 0.12 * hit : (-PI / 2) * fall * (s < 1.55 ? 1 : 1 - up);
      fold('dart');
      fold('limp', 0.35);
      fold('push', 0.8 * ramp(1.3, 1.55, s));
      fold('open', up);
      if (s < 1.1)
        feet({
          y: (d) => 0.35 + 0.42 * sin(s * 15 + d * 1.6),
          z: (d) => -0.1 + 0.5 * cos(s * 15 + d * 1.6),
          x: (d) => -d * 0.2,
          a: 0.5,
        });
      else feet({ y: (d) => 0.4 * lie0 * (1 + 0.5 * sin(s * 20 + d)), z: 0.35 * lie0, a: -0.4 * lie0 });
      P.shake = hit;
      F.mood = s < 0.9 ? 'grit' : s < 1.5 ? 'shock' : 'dazed';
      F.brow = s > 0.9 ? 1 : 0;
      return;
    }
    const feelIt = ramp(2.65, 2.85, s) * (1 - ramp(3.3, 3.45, s)),
      nose = snap(s, 3.5, 0.13),
      flop1 = snap(s, 4.25, 0.12),
      flop2 = snap(s, 4.62, 0.12);
    fold('open');
    for (const i of [0, 1]) {
      P['f' + i] = mix(P['f' + i], 2.45, feelIt);
      P['t' + i] = mix(P['t' + i], -1.57, feelIt);
      P['w' + i] = mix(P['w' + i], 0.1, feelIt);
      P['c' + i] = mix(P['c' + i], 1.35 + 0.25 * sin(s * 17 + i * 2), feelIt);
    }
    fold('arrow', nose);
    for (const [i, k] of [
      [1, flop1],
      [0, flop2],
    ])
      P['c' + i] = mix(P['c' + i], 2.3, k);
    fold('limp', ramp(4.9, 5.35, s));
    hopUp(s, 3.46, 0.35, 0.24);
    P.by = 0.15 * nose * (1 - flop1) - 0.3 * ramp(4.8, 5.3, s) - 0.15 * beat(s, 2.5, 2.56, 2.6, 2.75);
    P.rx = 0.12 * ramp(4.8, 5.3, s);
    P.shake = nose * (1 - flop1) * 0.7;
    F.up = feelIt || (flop1 && s < 4.95) ? 1 : s > 4.95 ? -0.7 : 0;
    F.mood = s < 2.65 ? 'dazed' : s < 3.35 ? 'shock' : s < 4.25 ? 'angry' : s < 4.9 ? 'shock' : 'sniff';
    F.brow = s < 3.35 || s > 4.25 ? 0.9 : -0.5;
    F.look = s > 4.25 && s < 4.9 ? (flop2 ? -0.8 : 0.8) : 0;
    F.glow = 0.4 * nose * (1 - flop1);
  }
  // A closed parcel. Nothing happens. One corner bends down and an eye looks over it; shut again; then he unfolds, one
  // flat plate at a time.
  function surrender(t, p, F, calm) {
    const s = p * 4,
      shutR = snap(s, 0.08, 0.2),
      shutL = snap(s, 0.24, 0.2),
      look = ramp(1.5, 1.85, s) * (1 - ramp(2.1, 2.2, s)) + ramp(2.5, 2.8, s) * (1 - ramp(2.9, 3.05, s)),
      bouts = (x) =>
        (beat(x, 0.5, 0.57, 0.86, 0.94) + beat(x, 1.14, 1.2, 1.4, 1.48) + 0.8 * beat(x, 2.2, 2.25, 2.4, 2.46)) * calm,
      bout = bouts(s),
      late = bouts(s - 0.04);
    P.off = 9;
    P.lost = 1;
    fold('limp');
    fold('parcel', shutR, 0);
    fold('parcel', shutL, 1);
    P.f1 -= 0.62 * look;
    P.t1 += 0.16 * look;
    P.c1 -= 0.1 * look;
    const o1 = ramp(2.9, 3.15, s),
      o2 = ramp(3.1, 3.4, s),
      o3 = ramp(3.3, 3.6, s),
      o4 = ramp(3.5, 3.9, s);
    P.c1 = mix(P.c1, 0.1, o1);
    P.c0 = mix(P.c0, 0.1, o2);
    for (const [i, k] of [
      [1, o3],
      [0, o4],
    ])
      for (const [n, v] of [
        ['f', SHAPES.limp[0]],
        ['w', SHAPES.limp[1]],
        ['t', SHAPES.limp[2]],
      ])
        P[n + i] = mix(P[n + i], (v * PI) / 180, k);
    P.by = -0.55 * ramp(0.05, 0.4, s) * (1 - 0.55 * o4) + 0.05 * look;
    P.rx = 0.08 * (1 - o4);
    P.rz = 0.024 * sin(t * 63) * bout - 0.05 * look;
    for (const i of [0, 1]) {
      P['c' + i] -= 0.09 * abs(sin(t * 31 + i)) * late;
      P['f' + i] += 0.03 * sin(t * 63 + i * 2) * late;
    }
    F.mood = s < 0.12 ? 'shock' : look > 0.25 || (s > 2.9 && s < 3.45) ? 'shock' : s < 2.9 ? 'blink' : 'sniff';
    F.brow = 1;
    F.up = 0.4 * look;
    F.look = 0.5 * look * sin(s * 7);
  }
  // Later, in the rain. One shape, and he keeps it. A drop too many: he shakes one wing, and looks whether they are
  // dry.
  function helps(t, p, F, calm) {
    const a = p * TAU;
    for (const i of [0, 1]) {
      P['f' + i] = 1.86 + 0.02 * sin(a * 2 + i);
      P['w' + i] = 0.22;
      P['t' + i] = 0;
      P['c' + i] = 0.42;
    }
    const s = p * 4,
      heavy = ramp(0.9, 1.9, s) * (1 - ramp(2.12, 2.32, s)),
      dip = beat(s, 1.92, 2.08, 2.12, 2.22),
      heave = beat(s, 2.12, 2.32, 2.4, 2.75),
      sh = beat(s, 3.0, 3.08, 3.3, 3.4);
    // The water gathers on his left wing: it sinks, lower and lower, down to the little one. He bends his knees, and
    // heaves it off.
    P.f1 += -0.42 * heavy - 0.12 * dip + 0.42 * heave + 0.1 * sh * sin(s * 40);
    P.c1 += 0.3 * heavy - 0.4 * heave;
    P.f0 += 0.1 * heavy - 0.1 * heave;
    P.by = -0.42 + 0.03 * sin(a) - 0.3 * dip + 0.34 * heave;
    P.rz = 0.02 * sin(a) * calm - 0.09 * heavy + 0.12 * heave;
    P.rain = 1;
    if (heave > 0) feet({ a: 0.3 * heave });
    P.shake = 1.2 * heavy;
    const l = beat(s, 1.0, 1.25, 2.6, 2.8) + 0.9 * beat(p, 0.72, 0.77, 0.84, 0.89) - beat(p, 0.05, 0.1, 0.18, 0.23);
    P.ry = 0.2 * l;
    F.look = l;
    F.up = -0.8 * abs(l);
    F.mood =
      heave > 0.3
        ? 'bellow'
        : heavy > 0.7
          ? 'grit'
          : heavy > 0.25
            ? 'stun'
            : abs(l) > 0.4
              ? 'chuckle'
              : p > 0.86 && p < 0.9
                ? 'blink'
                : 'smug';
    F.brow = 0.8;
  }
  function die(t, p, F, calm) {
    const s = p * 1.9,
      c = ramp(0, 0.52, s),
      L = ['star', 'house', 'parcel', 'dart', 'star'],
      n = max(0, min(4, floor(s / 0.11)));
    fold(L[max(0, n - 1)]);
    fold(L[n], ease((s / 0.11 - n) / 0.7));
    P.shake = 2.4 * c;
    P.by = 0.3 * c;
    P.rz = 0.09 * sin(s * 25) * c * calm;
    F.mood = s < 0.2 ? 'shock' : 'ko';
    F.glow = c;
    if (s > 0.55) {
      P.burst = s - 0.55;
      P.by = 0.3;
      P.rz = 0;
      P.shake = 0;
    }
  }

  // Two small stories: he tells his left wing to open, and the right one does it. And he is a house, a proud house, but
  // one side of the roof will not stay up.
  function fidget(t, F, calm) {
    const a = now(t, 8, 3.1, 0.7),
      h = now(t, 8, 3.0, 4.6);
    if (a >= 0) {
      const s = a * 3.1,
        on = ramp(0, 0.1, s) * (1 - ramp(2.85, 3.1, s));
      fold('shut', on);
      for (const [t0, i] of [
        [0.5, 0],
        [1.1, 0],
        [1.75, 0],
      ])
        fold('star', 0.85 * snap(s, t0) * (1 - snap(s, t0 + 0.32)), i);
      fold('star', snap(s, 2.35) * (1 - snap(s, 2.7, 0.14)));
      F.look = s < 2.3 ? (s % 0.62 < 0.3 ? 0.9 : -0.9) * on : 0;
      P.rz = -0.05 * F.look * calm;
      F.mood = s < 0.8 ? 'idle' : s < 1.4 ? 'stun' : s < 2.3 ? 'angry' : 'shock';
      P.by = 0.06 * beat(s, 2.35, 2.42, 2.6, 2.75);
    } else if (h >= 0) {
      const s = h * 3.0,
        on = snap(s, 0.1, 0.12) * (1 - ramp(2.7, 3.0, s));
      fold('house', on);
      const d1 = ramp(0.75, 0.9, s) * (1 - snap(s, 1.25)),
        d2 = ramp(1.7, 1.78, s) * (1 - snap(s, 2.05));
      P.c1 += (1.6 * d1 + 1.7 * d2) * on;
      P.f1 -= 0.5 * d2 * on;
      hopUp(s, 0.06, 0.25, 0.22);
      hopUp(s, 1.22, 0.18, 0.18);
      hopUp(s, 2.02, 0.45, 0.24);
      P.by = -0.1 * d1 - 0.12 * d2;
      F.mood = d1 > 0.3 || (s > 0.95 && s < 1.25) ? 'stun' : d2 > 0.3 ? 'angry' : 'smug';
      F.look = d1 || d2 ? 0.9 : 0;
      F.up = d1 || d2 ? 0.6 : 0;
    }
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    v = V(),
    w = V(),
    M = new T.Matrix4(),
    Q = new T.Quaternion(),
    rest = Object.fromEntries(Object.entries(J).map(([n, j]) => [n, j.position.clone()])),
    hip = V(),
    ank = V(),
    kn = V(),
    fw = V(),
    sc = V();
  function apply() {
    const t = P.t,
      wob = P.shake * P.calm,
      burst = P.burst >= 0;
    for (const n in J) {
      J[n].position.copy(rest[n]);
      J[n].quaternion.identity();
      J[n].scale.setScalar(1);
    }
    frame(J.stand, STUCK, P.x, P.y, P.z, P.sx, P.spin, P.sz);
    const body = J.body;
    body.position.set(0, MID + P.by + G.by.x * 0.6 * (1 - P.air), P.bz);
    body.rotation.set(
      P.rx + G.rx.x * 0.5 + 0.005 * wob * sin(t * 91),
      P.ry,
      P.rz + G.rz.x * 0.5 + 0.007 * wob * sin(t * 83),
    );
    const wings = () => {
      for (const i of [0, 1]) {
        const s = i ? 1 : -1,
          n = i ? 'L' : 'R',
          f = max(0, min(3.15, P['f' + i] + G['f' + i].x)),
          c = max(0, min(2.95, P['c' + i] + G['c' + i].x));
        J['wing' + n].rotation.set(P['t' + i], -s * (P['w' + i] + G['w' + i].x), s * (f - PI / 2), 'YZX');
        J['tip' + n].rotation.z = -s * c;
      }
    };
    wings();
    // Legs: the foot is where it is told to be, the plates fold between it and the hip.
    body.updateMatrix();
    for (const i of [0, 1]) {
      const s = i ? 1 : -1,
        n = i ? 'L' : 'R',
        foot = J['foot' + n],
        th = J['thigh' + n],
        sh = J['shin' + n],
        a = P['a' + i];
      foot.position.set(s * FEET[0] + P['x' + i], P['y' + i], FEET[1] + P['z' + i]);
      foot.rotation.x = a;
      if (!P.air) foot.position.y += max(0, a < 0 ? 0.64 * -sin(a) : 1.02 * sin(a));
      hip.set(s * HIP[0], HIP[1] - MID, HIP[2]).applyMatrix4(body.matrix);
      ank.set(0, ANKLE, 0).applyQuaternion(foot.quaternion).add(foot.position);
      v.copy(ank);
      reach(hip, ank, THIGH, SHIN, w.set(0, 0.05, 1), kn);
      foot.position.add(w.subVectors(ank, v));
      fw.set(0, 0, 1).applyQuaternion(body.quaternion);
      th.position.copy(hip);
      stand(th, v.subVectors(hip, kn), fw);
      sh.position.copy(kn);
      stand(sh, v.subVectors(kn, ank), fw);
    }
    if (P.clear) J.stand.position.y += max(0, -lowest());
    // The point: on his roof, or in the floor where he left it.
    J.point.visible = true;
    if (P.lost && P.off >= 0) {
      J.stand.updateMatrix();
      v.set(P.off > 8 ? OUTX : OUTX, 0, OUTZ);
      M.compose(
        w.set(v.x, IN + 2 * MID - rest.point.y - MID, v.z),
        Q.setFromEuler(e.set(0.1 * Math.exp(-3 * P.off) * sin(P.off * 30), 0, PI + 0.06)),
        sc.set(1, 1, 1),
      );
      putWorld(J.point, M);
    }
    me.chums.forEach((m, i) => {
      const j = J['chum' + i];
      j.visible = P.rain > 0;
      if (!j.visible) return;
      const a = P.p * TAU,
        h = 0.12 * abs(sin(a * 2 + i));
      j.position.set((i ? 1 : -1) * 2.55, 0.43 + h, 0.75);
      j.rotation.set(0, (i ? -0.35 : 0.35) + 0.2 * sin(a + i), 0.08 * sin(a * 2 + i));
    });
    rain(t);
    me.clock.value = t;
    live.dizzy = P.dizzy;
    if (burst) fly(P.burst);
    const F = P.F,
      face = me.face;
    face.express(F.mood, F.much ?? 1);
    face.look(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const fl = me.paint?.shared?.uFlash;
    if (fl) fl.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  // The lowest corner of him while he tumbles: he lies on whatever he falls on.
  const box = (x0, x1, y0, y1, z0, z1) =>
      [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => V(x, y, z)))),
    CORNERS = {
      body: box(-1.45, 1.45, -1.36, 1.5, -1.05, 1.2),
      footL: box(-0.62, 0.62, 0, 0.66, -0.64, 1.02),
      footR: box(-0.62, 0.62, 0, 0.66, -0.64, 1.02),
      shinL: box(-0.6, 0.6, -0.95, 0.1, -0.3, 0.3),
      shinR: box(-0.6, 0.6, -0.95, 0.1, -0.3, 0.3),
      tipL: box(0, 1.5, -0.03, 0.36, -0.75, 0.75),
      tipR: box(-1.5, 0, -0.03, 0.36, -0.75, 0.75),
    };
  function lowest() {
    let y = 9;
    J.stand.updateMatrixWorld(true);
    inv.copy(all.matrixWorld).invert();
    for (const n in CORNERS) {
      M.multiplyMatrices(inv, J[n].matrixWorld);
      for (const c of CORNERS[n]) y = min(y, w.copy(c).applyMatrix4(M).y);
    }
    return y;
  }
  const inv = new T.Matrix4();
  function putWorld(j, m) {
    matrixIn(all, j.parent, inv);
    inv.invert().multiply(m).decompose(j.position, j.quaternion, j.scale);
  }
  // Drops fall on the roof and run off it, or fall beside it.
  function rain() {
    const m = me.rain;
    m.visible = P.rain > 0;
    if (!m.visible) return;
    for (let i = 0; i < 44; i++) {
      const x = (hash(i) - 0.5) * 11,
        z = (hash(i + 60) - 0.5) * 7,
        u = (P.p * 5 + hash(i + 9)) % 1,
        on = abs(x) < 4.1 && abs(z) < 0.95,
        roof = abs(x) < 1.3 ? 6 : 4.75 - 0.28 * (abs(x) - 1.3),
        floorY = on ? roof : 0.25,
        y = 9 - u * 11;
      v.set(x, max(floorY, y), z);
      const down = y < floorY,
        k = down ? max(0, 1 - (floorY - y) / 0.9) : 1;
      w.set(down ? 0.12 * k + 0.02 : 0.05, down ? 0.03 * k : 0.24, down ? 0.12 * k + 0.02 : 0.05).multiplyScalar(
        k > 0 ? 1 : 0.001,
      );
      const h = P.p * 4 - 2.18;
      if (i < 16 && h > 0 && h < 0.75) {
        const g = h * h * 13;
        v.set(
          2.6 + 1.7 * hash(i + 3) + (1.5 + 3.5 * hash(i + 21)) * h,
          4.4 + (7 + 5 * hash(i + 33)) * h - g,
          (hash(i + 45) - 0.5) * (1.6 + 6 * h),
        );
        w.setScalar(v.y > 0.1 ? 0.1 + 0.09 * hash(i + 51) : 0.001);
      }
      // what he heaves off his wing
      m.setMatrixAt(i, M.compose(v, Q.identity(), w));
    }
    m.instanceMatrix.needsUpdate = true;
  }
  const fly = pieces(J, all, [
    ['body', [0, 0, 0], 1.2, [0, 6, 0.6], [0.1, 0.25, 0.08]],
    ['point', [0, 0.4, 0], 0.6, [-3.4, 13, 2.6], [0.4, 1, 1.9], [0, 0.61, 0.54], true],
    ...[
      [1, 'L'],
      [-1, 'R'],
    ].flatMap(([s, n]) => [
      ['wing' + n, [s * 0.9, 0, 0], 0.4, [s * 4.2, 8 + s, -0.8], [0.4, 1, -s * 1.57], [0, 1, 0]],
      ['tip' + n, [s * 0.8, 0.17, 0], 0.3, [s * 5.4, 10 - s, 2.2], [1, 2, s * 1.57], [0, 1, 0]],
      ['thigh' + n, [0, -0.5, 0], 0.3, [s * 2.6, 7, 2.6], [1.57, 0.8, 0], [0, 0, 1]],
      ['shin' + n, [0, -0.5, 0], 0.3, [s * 1.8, 6, -3], [1.57, -0.6, 0], [0, 0, 1]],
      ['foot' + n, [0, 0.35, 0], 0.35, [s * 3.4, 5 + s, 3.2], [0, s, s > 0 ? 0 : PI]],
    ]),
  ]);

  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      tag = k + (s.extra?.act ?? '') + (s.mode ?? '');
    aim(s);
    if (tag !== wasK || t < wasT) {
      from =
        k !== 'strike' &&
        k !== 'die' &&
        k !== 'recover' &&
        t >= wasT &&
        t - wasT < 0.12 &&
        old.burst < 0 &&
        !old.air &&
        !P.air
          ? old
          : null;
      start = t;
    }
    wasK = tag;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0)
      for (const n in P) if (typeof P[n] === 'number' && !KEEP.includes(n)) P[n] = mix(P[n], from[n] ?? P[n], left);
    apply();
  }

  // ---- time passes
  const was = V(),
    vel = V(),
    acc = V(),
    here = V(),
    turned = new T.Quaternion(),
    root = V(),
    rootWas = V();
  let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        fx = me.fx;
      J.body.updateWorldMatrix(true, false);
      here.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size);
      J.body.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && here.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(here).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 220);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(here);
      acc.applyQuaternion(turned);
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 12 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      const a = acc.multiplyScalar(P.calm);
      run(G.by, dt, P.by);
      run(G.rx, dt, P.rx, -a.z * 0.03);
      run(G.rz, dt, P.rz, a.x * 0.03);
      for (const i of [0, 1]) {
        run(G['f' + i], dt, P['f' + i], -a.y * 0.22 * sin(P['f' + i]));
        run(G['c' + i], dt, P['c' + i], a.y * 0.12);
        run(G['w' + i], dt, P['w' + i], a.z * 0.05);
      }
      // A plate that snaps into place throws two sparks at its crease.
      for (const i of [0, 1]) {
        const r = abs(P['c' + i] - (rate[i] ?? 0)) / dt;
        if (
          r > 7 &&
          !P.air &&
          P.burst < 0 &&
          S.phase !== 'panic' &&
          S.phase !== 'laugh' &&
          hash(floor(P.t * 40) + i) > 0.55
        )
          fx?.emit('sparks', {
            on: J[i ? 'wingL' : 'wingR'],
            at: [(i ? 1 : -1) * CREASE, 0, 0],
            dir: [0, 1, 0],
            n: 2,
            speed: 2.5,
          });
        rate[i] = P['c' + i];
      }
      const high = P.y > 0.12;
      if (!high && airWas && !P.air) {
        G.by.v -= 2.2;
        fx?.emit('puff', { on: all, at: [P.x, 0.05, P.z], n: 5, r: 0.22, speed: 1.5 });
      }
      airWas = high;
      const stuck = P.air && P.y < IN + 0.05;
      if (stuck && !stuckWas && S.phase === 'strike') {
        fx?.emit('slam', { on: all, at: [0, 0.02, FAR], r: 1.7 });
        fx?.emit('sparks', { on: all, at: [0, 0.1, FAR], n: 16, speed: 5 });
      }
      if (!stuck && stuckWas && S.phase === 'recover')
        fx?.emit('puff', { on: all, at: [0, 0.1, FAR], n: 8, r: 0.3, speed: 2.4 });
      stuckWas = stuck;
      const cl = S.phase === 'strike' && S.mode === 'clap' ? S.p : 0;
      if (cl >= 0.4 && clapWas < 0.4) {
        fx?.emit('slash', {
          on: J.body,
          at: [0, 0.3, 2.4],
          axis: [0, 1, 0],
          dir: [0, 0, 1],
          r: 1.4,
          sweep: 2.6,
          life: 0.28,
          color: 'cream',
        });
        fx?.emit('clink', { on: J.body, at: [0, 0.3, 3.6], dir: [0, 0, 1], r: 0.6 });
        fx?.emit('puff', { on: J.body, at: [0, 0.2, 3.2], dir: [0, 0.1, 1], n: 7, r: 0.32, speed: 4 });
        G.c0.v += 6;
        G.c1.v += 6;
      }
      clapWas = cl;
      if (P.lost && P.off >= 0 && P.off < 0.5 && offWas < 0) {
        fx?.emit('sparks', { on: all, at: [OUTX, 1.2, OUTZ + 0.8], dir: [0, 0.3, 1], n: 14, speed: 5 });
        fx?.emit('clink', { on: all, at: [OUTX, 1.2, OUTZ + 0.9], dir: [0, 0, 1], r: 0.5 });
      }
      offWas = P.off;
      if (P.burst >= 0 && burstWas < 0)
        fx?.emit('blast', { on: J.body, at: [0, 0, 0], r: 1.5, colors: ['red', 'blue', 'brass', 'yellow'] });
      burstWas = P.burst;
      const k = floor(((S.time ?? 0) + 0.7) / 3.1);
      if (k !== winks) {
        winks = k;
        if (S.phase === 'idle') me.face.blink();
      }
    }
    me.face.tick(dt);
  }
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 2.4 * z * power;
      G.rz.v -= 2.4 * x * power;
      for (const i of [0, 1]) {
        G['f' + i].v += 3 * power;
        G['c' + i].v += 5 * power;
      }
    },
  };
}
