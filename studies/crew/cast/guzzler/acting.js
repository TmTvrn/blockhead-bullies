// How guzzler moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// He walks like a boat on crutches: both fins plant, the hull swings through and lands on its runners, the fins come after.
import * as T from 'three';
import { ease, clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, pulse, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { ARM, C, CORNERS, FIN, SHOULDER, STUB, TIP, TIPS } from './model.js';
import { V, mix, reach, stand, flight, slide, inAll, putInAll, pieces } from '../../kit/acting/pieces.js';
import { springOf as spring, run } from '../../kit/springs.js';
import { weld } from '../../kit/weld.js';
const { floor, hypot, PI: pi } = Math,
  NONE = Object.freeze({}),
  hash = (n) => {
    const v = sin(n * 91.7 + 3.1) * 43758.5;
    return v - floor(v);
  },
  sm = (a, b, x) => ease((x - a) / (b - a));
const BELLYUP = 1.0; // how long the empty glutton lies on his back
const LEAVE = 0.1,
  AIR = 1.15; // his lamp leaves the maw so long after the burp began and is in the air so long
const STEP = 0.86,
  SPEED = 2.3,
  BELLY = 0.42,
  UP = V(0, 1, 0),
  SOLE = 0.015;

export const CARD = {
  name: 'Guzzler',
  line: 'A bottomless glutton who would swallow the room, and once swallowed his own lamp.',
  weapon: 'Lures you with his lamp, sucks everything into his maw, then burps it all back out',
  tool: 'Prop his maw open with the big bolt; knock the brass latches at the corners of his mouth and both rims of his hatch fall off',
  helps: 'His lamp lights the dark way and the little ones ride in his clean, empty maw',
  size: [1.75, 3.2, 12.5],
};
const ACT = (what, s, o) => [['act', s, { extra: { act: what }, ...o }]];
export const REEL = {
  'Gulp!': [
    ['notice', 0.6],
    ['wind', 3.4],
    ['strike', 0.95],
    ['recover', 2.2 + BELLYUP],
  ],
  'Big bite': [
    ['wind', 0.9, { mode: 'bite' }],
    ['strike', 0.45, { mode: 'bite' }],
    ['recover', 1.9, { mode: 'bite' }],
  ],
  Walk: [['idle', STEP * 4, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 2.2]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.6]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 2.4, { hit: 1 }]],
  Disarmed: ACT('disarmed', 5.6),
  Surrender: ACT('surrender', 4),
  Helps: ACT('helps', 4),
  Waves: ACT('waves', 4),
  'Knocked out': [['die', 1.9]],
};

export function makeActing(me) {
  weld(me);
  me.reel = REEL;
  const J = me.joints,
    all = J.all,
    live = (me.live = { lamp: 0, beam: 0, dizzy: 0, steam: 0 }),
    KEEP = [
      't',
      'calm',
      'p',
      'blow',
      'blowT',
      'burst',
      'ru',
      'rd',
      'wedge',
      'wedgeT',
      'chums',
      'bare',
      'alone',
      'toss',
    ];
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    up: 0,
    dn: 0,
    swell: 0,
    level: 0.16,
    suck: 0,
    green: 0,
    warm: 0,
    lit: 0.75,
    swx: 0,
    swz: 0,
    eat: 0,
    arm: 0,
    tail: 0,
    ripple: 0,
    shake: 0,
    steam: 0,
    dizzy: 0,
    beam: 0,
    sink: 0,
    cs: 0,
    point: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    w0: 0,
    c0: 0,
    k0: 0,
    x1: 0,
    y1: 0,
    z1: 0,
    w1: 0,
    c1: 0,
    k1: 0,
    blow: -1,
    blowT: 0,
    burst: -1,
    ru: -1,
    rd: -1,
    wedge: 0,
    wedgeT: -1,
    chums: 0,
    bare: 0,
    alone: 0,
    toss: -1,
    clean: 0,
  });
  let P = fresh(),
    S = { time: 0, phase: 'idle', p: 0 },
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    speed = null,
    whirl = 0,
    winks = 0,
    gapWas = 0,
    wasBlow = -1,
    wasToss = -1,
    wasBurst = -1,
    wasR = [-1, -1],
    wasY = 0,
    handle = null,
    turnNow = 0;
  const G = {
      rx: spring(8, 0.22, 0.3, 0.25),
      rz: spring(8, 0.22, 0.3, 0.25),
      up: spring(26, 0.2, 0.35, 0.3),
      dn: spring(23, 0.18, 0.4, 0.35),
      swell: spring(19, 0.13, 0.5, 0.5),
      arm: spring(11, 0.12, 0.25, 0.4),
      lx: spring(5.6, 0.08, 0, 1.1),
      lz: spring(5.6, 0.08, 0, 1.1),
      tail: spring(10, 0.15, 0.5, 0.8),
      sx: spring(7, 0.09, 0, 0.5),
      sz: spring(7, 0.09, 0, 0.5),
    },
    rattle = [0, 1, 2, 3, 4, 5, 6].map((i) => spring(48 + ((i * 17) % 23), 0.09, 0, 0.7));
  const fins = (o) => {
    for (const i of [0, 1]) for (const n in o) P[n + i] = typeof o[n] === 'function' ? o[n](i ? 1 : -1, i) : o[n];
  }; // fin 0 is his right (-x)

  // The gait. While the runners stand on the floor the hull goes back exactly as fast as he goes forward; so do the fins while they stand.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * SPEED,
      u = (((t / STEP) % 1) + 1) % 1,
      n = floor(t / STEP),
      side = n % 2 ? 1 : -1,
      k = min(1, v / 1.2),
      A = min(0.5, (v * STEP * BELLY) / 2),
      B = min(0.72, (v * STEP * (1 - BELLY)) / 2);
    if (u < BELLY) {
      const s = u / BELLY;
      P.z = A * (1 - 2 * s);
      for (let i = 0; i < 2; i++) {
        const q = ease(s * 1.18 - (i ? 1 : -1) * side * 0.06);
        P['z' + i] = mix(-B, B, q);
        P['y' + i] = 0.55 * k * sin(PI * clamp01(s));
      }
      P.rx = 0.05 * k * sin(PI * s * 2) * (1 - s);
    } else {
      const s = (u - BELLY) / (1 - BELLY);
      P.z = mix(-A, A, ease(s));
      P.z0 = P.z1 = mix(B, -B, s);
      P.y = 0.42 * k * sin(PI * s) ** 0.9;
      P.rx = (0.16 * sin(PI * s) - 0.13 * sin(PI * s * s)) * k;
      P.rz = side * 0.13 * k * sin(PI * s);
      P.ry = -side * 0.12 * k * sin(PI * s);
      P.dn = 0.1 * k * sin(PI * s);
    }
    P.tail += 0.35 * k * sin((t / STEP) * PI);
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
    // At rest he sits on his runners and breathes through his seams; the lamp drifts.
    P.swell = 0.06 + 0.06 * sin(t * 2.1) * calm;
    P.rz = 0.012 * sin(t * 1.05) * calm;
    P.tail = 0.16 * sin(t * 1.3) * calm;
    P.swx = 0.05 * sin(t * 1.7) * calm;
    P.lit += 0.06 * sin(t * 5.1) * sin(t * 1.9);
    walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 10);
    if (f.mood) {
      F.mood = f.mood;
      P.rx -= f.lean * 0.6;
      P.rz += f.roll * 0.6;
      P.ry += f.look * 0.5;
      F.look = f.look;
    }
    if (k === 'notice') {
      const a = beat(p, 0.02, 0.2, 0.5, 0.95);
      P.rx = -0.14 * a;
      P.lit = 0.75 + 0.5 * a;
      F.mood = p < 0.35 ? 'shock' : 'smug';
      P.dn = 0.12 * a;
    } else if (k === 'laugh') laugh(t, p, F, calm);
    else if (k === 'gasp') {
      const a = beat(p, 0.02, 0.2, 0.55, 1);
      P.up = 0.12 * a;
      P.dn = 0.35 * a;
      P.eat = 0.34 * a;
      P.suck = 0.25 * a;
      P.swell += 0.4 * a;
      P.rx = -0.12 * a;
      F.mood = 'shock';
      F.up = 0.6 * a;
    } else if (k === 'panic') panic(t, p, F, calm);
    else if (k === 'fume') {
      P.shake = 0.6;
      P.green = 0.3;
      P.ripple = 0.5;
      fins({ y: (s) => 0.5 * max(0, sin(t * 11 + s)) });
      F.mood = 'angry';
    } else if (k === 'wind') (mode === 'bite' ? rear : gulp)(t, p, F, calm);
    else if (k === 'strike') (mode === 'bite' ? bite : burp)(t, p, F, calm);
    else if (k === 'recover') (mode === 'bite' ? tug : settle)(t, p, F, calm);
    else if (k === 'ouch') {
      const h = beat(p, -0.02, 0.06, 0.24, 1),
        a = extra.from || 0;
      P.rx = -0.2 * h * cos(a);
      P.rz = -0.16 * h * sin(a);
      P.z = -0.3 * h * cos(a);
      P.dn = 0.3 * beat(p, 0.02, 0.12, 0.2, 0.6);
      F.mood = 'stun';
      P.lit = 0.5;
    } else if (k === 'stun') dizzy(t, p, F, calm);
    else if (k === 'act') (({ disarmed, surrender, helps, waves })[extra.act] ?? nothing)(t, p, F, calm, extra);
    else if (k === 'die') die(t, p, F, calm);
    else if (k === 'sleep') {
      P.lit = 0.12;
      P.arm = 0.25;
      P.dn = 0.12 + 0.1 * sin(t * 1.5);
      P.swell = 0.2 + 0.2 * sin(t * 1.5);
      F.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      fins({ y: (s) => 0.9 + 0.4 * sin(t * 14 + s), z: (s) => 0.4 * sin(t * 14 + s * 2) });
      P.y = 0.6;
      P.dn = 0.3;
      F.mood = f.mood || 'shock';
    } else if (k === 'idle' && extra.calm && m < 0.01) fidget(t, F, calm);
    if (k === 'idle') {
      P.rx -= 0.1 * clamp01(flash);
      if (flash > 0.42) F.mood = 'stun';
    }
  }
  const nothing = () => {};

  // 1 the lamp swings and the eyes go with it. 2 the maw opens and pulls. 3 the lamp goes in too, clap. 4 he holds it, round and glowing.
  function gulp(t, p, F, calm) {
    const w = p * 3.4,
      s = w < 0.95 ? (w * 1.35) / 0.95 : w + 0.4,
      lure = sm(0, 0.22, w) * (1 - sm(0.9, 1.15, w)),
      swing = sin((w - 0.08) * 8.8) * (1 - 0.92 * sm(0.52, 0.66, w)),
      rumble = beat(w, 0.62, 0.68, 0.7, 0.8) + 1.4 * beat(w, 0.8, 0.86, 0.88, 0.98),
      open = sm(1.36, 1.62, s) * (1 - sm(2.92, 3.0, s)),
      pull = sm(1.5, 2.3, s) * (1 - sm(2.9, 3.0, s)),
      hold = sm(2.95, 3.05, s),
      late = clamp01((s - 3.0) / 0.8);
    P.swx = 0.85 * swing * lure;
    P.lit = 0.8 + 0.5 * lure;
    P.rz = -0.05 * swing * lure;
    P.ry = 0.1 * swing * lure;
    P.x = 0.12 * swing * lure;
    P.arm = 0.16 * lure;
    P.rx = 0.07 * lure;
    F.look = 0.9 * swing * lure;
    F.up = 0.5 * lure;
    P.tail = 0.5 * swing * lure;
    P.dn = 0.08 * lure;
    P.swell += 0.3 * rumble;
    P.ripple = 0.35 * rumble;
    P.shake = 0.8 * rumble;
    F.mood = s < 0.2 ? 'smug' : s < 1.3 ? 'chuckle' : s < 1.6 ? 'manic' : s < 2.9 ? 'bellow' : 'shock';
    // The pull. He leans in, braced on fins that stand far forward.
    P.up = 0.36 * open + 0.03 * open * sin(t * 37) * pull * calm;
    P.dn += 0.88 * open + 0.04 * open * sin(t * 31) * pull * calm;
    P.suck = pull;
    P.rx += (0.13 + 0.12 * pull) * open - 0.05 * hold;
    P.shake += 0.8 * pull;
    P.tail += 0.6 * sin(t * 19) * pull * calm;
    P.level = 0.16 + 0.14 * pull;
    const fed = clamp01((s - 1.6) / 1.35),
      step = fed ** 1.4;
    P.swell += 0.8 * step * (0.92 + 0.08 * sin(t * 23)) + 0.3 * hold;
    P.green = 0.55 * step * (1 - 0.3 * hold);
    P.z = -0.12 * lure + (0.2 + 0.6 * sm(1.6, 2.7, s) + 0.05 * sin(t * 13) * pull * calm) * open;
    fins({ z: 0.35 * open, x: (d) => d * 0.12 * open, w: 0.15 * open });
    // His own lamp: it streams towards the maw, holds, holds, and is gone.
    P.eat = s < 2.45 ? 0.38 * sm(1.6, 2.2, s) + 0.03 * pull * sin(t * 26) : s < 3 ? mix(0.38, 1, sm(2.45, 2.88, s)) : 1;
    P.arm += 0.3 * sm(1.7, 2.8, s) * (1 - 0.4 * hold);
    if (s > 2.3 && s < 3) {
      F.mood = 'bellow';
      F.up = 0.8;
    }
    P.lit += 0.3 * pull;
    if (hold > 0) {
      // Clap. Then he notices what it was that he swallowed: light between all his plates, and a hiccup.
      const hic =
          0.3 * beat(s, 3.14, 3.19, 3.21, 3.32) +
          0.62 * beat(s, 3.4, 3.45, 3.47, 3.6) +
          1.1 * beat(s, 3.64, 3.69, 3.72, 3.86),
        wob = sin(late * 15) * (1 - late);
      P.warm = hold * (0.55 + 0.45 * sin(t * 9) * sin(t * 3.7) + 0.8 * hic + 0.6 * late * late);
      P.level = 0.8;
      P.swell += 0.2 * hic + 0.18 * late * late;
      P.y = 0.12 * hold + 0.4 * hic;
      P.rz += (0.07 * wob + (s < 3.35 || s > 3.62 ? 0.07 : -0.07) * hic) * calm;
      P.shake = 0.3 + 1.8 * late * late + hic;
      P.ripple = 0.9 * hic;
      P.tail = 0.5 * hic;
      P.rx += -0.15 * hic - 0.16 * late * late;
      P.z -= 0.35 * late * late;
      F.mood = hic > 0.2 && s < 3.6 ? 'stun' : s < 3.64 ? 'shock' : 'grit';
      F.brow = s < 3.64 ? 1 : -0.4;
      F.glow = 0.5 * hold + 0.5 * late;
      F.look = s < 3.33 ? 0.5 * sin(s * 20) : 0;
      F.up = s < 3.33 ? -1 : 0;
      P.dn += 0.05 * hic;
    }
  }
  // The burp: everything he had, his lamp last.
  function burp(t, p, F, calm) {
    const duck = beat(p, -0.03, 0.05, 0.05, 0.12),
      out = sm(0.05, 0.1, p) * (1 - sm(0.72, 1, p)),
      left = 1 - sm(0.07, 0.55, p),
      back = sm(0.05, 0.22, p);
    P.blow = p;
    P.blowT = p * 0.95;
    P.up = 0.5 * out + 0.05 * sin(t * 47) * out * calm;
    P.dn = 1.0 * out + 0.06 * sin(t * 39) * out * calm;
    P.swell = 0.1 + 1.25 * left + 0.12 * sin(p * 50) * left;
    P.level = 0.12 + 0.6 * left ** 7;
    P.green = 0.5 * left;
    P.warm = 1.4 * (1 - sm(0.1, 0.3, p));
    P.rx = 0.12 * duck - 0.24 * back * (1 - sm(0.6, 1, p));
    P.z = -0.35 - 0.75 * back + 0.35 * sm(0.75, 1, p);
    P.shake = 1.6 * out;
    P.y = 0.14 * out * abs(sin(p * 28));
    P.eat = P.blowT < LEAVE ? 1 : 0;
    P.toss = P.blowT - LEAVE;
    P.swz = 1.15 * sm(0.18, 0.32, p) * (1 - sm(0.45, 0.9, p));
    P.arm = 0.35 * (1 - sm(0.1, 0.2, p)) - 0.35 * beat(p, 0.14, 0.3, 0.4, 0.9);
    P.lit = 1.2;
    P.steam = 0.8 * sm(0.55, 0.75, p);
    fins({ z: 0.35 - 0.2 * back, x: (d) => d * 0.12, w: 0.15 });
    F.mood = p < 0.05 ? 'grit' : p < 0.74 ? 'bellow' : 'dazed';
    F.glow = out;
    F.brow = -1;
    if (p > 0.74) {
      F.up = 1;
      F.look = 0.3 * sin(p * 16);
    }
  }
  // The plates rattle home, the lamp comes back in three flickers. One more little one gets out. He looks round: that was not him.
  function settle(t, p, F, calm) {
    const raw = p * (2.2 + BELLYUP),
      s = raw < 1.0 ? raw : max(1.0, raw - BELLYUP),
      over = ease((raw - 0.42) / 0.3) * (1 - ease((raw - 0.92 - BELLYUP) / 0.22)),
      clack = LEAVE + AIR - 0.95,
      land = beat(s, clack, clack + 0.05, clack + 0.07, clack + 0.24),
      burpAt = beat(s, 1.18, 1.25, 1.3, 1.5),
      pant = (1 - sm(0.6, 1.1, s)) * abs(sin(s * 7));
    P.blow = 1 + s / 2.2;
    P.blowT = 0.95 + s;
    P.z = -0.75 * (1 - sm(0, 0.5, s)) + 0;
    fins({ z: 0.15 * (1 - sm(0.5, 0.8, s)), y: (d) => 0.25 * beat(s, 0.5, 0.6, 0.65, 0.8) });
    P.dn = 0.28 * pant * calm + 0.3 * burpAt;
    P.up = 0.05 * pant + 0.1 * burpAt;
    P.swell = 0.1 + 0.2 * pant * 0.5 + 0.35 * beat(s, 0.95, 1.16, 1.18, 1.28);
    P.steam = 0.6 * (1 - sm(0, 0.7, s));
    P.swz = 0;
    P.toss = P.blowT - LEAVE;
    P.lit =
      s < clack
        ? 1.2
        : s < 0.5
          ? 0.04
          : s < 0.55
            ? 0.6
            : s < 0.7
              ? 0.04
              : s < 0.78
                ? 0.7
                : s < 0.9
                  ? 0.06
                  : s < 1.0
                    ? 0.8
                    : s < 1.06
                      ? 0.2
                      : 0.75;
    P.rx = 0.07 * pant - 0.1 * burpAt + 0.1 * land;
    P.dn += 0.16 * land;
    P.sink = land;
    F.mood = s < 0.7 ? 'dazed' : s < 1.16 ? 'stun' : s < 1.42 ? 'shock' : 'smug';
    F.look = s > 1.42 ? sin((s - 1.42) * 9) * 0.9 : 0;
    F.up = s > 1.42 ? 0.7 : s < clack ? 1 : 0;
    if (s < clack) F.mood = 'shock';
    else if (s < clack + 0.3) F.mood = 'stun';
    P.steam += 0.5 * burpAt;
    // Nothing left in him. The burp has pushed him over backwards: maw open and empty, fins in the air, stars. That is where you get at him.
    if (over > 0) {
      const q = 0.5 + 0.5 * sin(raw * 9);
      P.rx = mix(P.rx, -0.47 + 0.02 * q, over);
      P.y += 0.1 * over;
      P.z -= 0.5 * over;
      P.up = mix(P.up, 0.42, over);
      P.dn = mix(P.dn, 0.8 + 0.12 * q * calm, over);
      P.level = mix(P.level, 0.02, over);
      P.swx = 0.7 * cos(raw * 5) * over;
      P.swz = 0.7 * sin(raw * 5) * over;
      P.dizzy = over;
      P.lit = mix(P.lit, 0.3, over);
      fins({ y: (d) => (0.95 + 0.16 * sin(raw * 11 + d)) * over, x: (d) => d * 0.35 * over, z: -0.3 * over });
      if (over > 0.5) {
        F.mood = 'dazed';
        F.look = cos(raw * 5);
        F.up = -sin(raw * 5);
      }
    }
  }

  // The bite: he rears on his tail, throws himself forward and bites the floor. Then he is stuck in it.
  function rear(t, p, F, calm) {
    const a = sm(0, 0.6, p),
      q = p * p;
    P.rx = -0.28 * a - 0.04 * q;
    P.z = -0.5 * a;
    P.y = 0.1 * a;
    P.up = 0.34 * a;
    P.dn = 0.55 * a + 0.05 * sin(t * 30) * q * calm;
    P.shake = q;
    P.arm = -0.3 * a;
    P.tail = 0.4 * sin(t * 13) * a;
    F.mood = p < 0.25 ? 'angry' : 'manic';
    F.glow = 0.6 * q;
    fins({ z: -0.1 * a, w: 0.1 * a });
  }
  const BOW = 0.86;
  function bite(t, p, F) {
    const go = sm(0, 0.42, p),
      shut = sm(0.36, 0.46, p);
    P.rx = mix(-0.32, BOW, go ** 1.3);
    P.z = mix(-0.5, 0.9, go);
    P.y = 0.1 + 0.95 * sin(PI * clamp01(p / 0.45)) * (p < 0.45 ? 1 : 0);
    P.up = 0.34 * (1 - shut) + 0.12 * go * (1 - shut);
    P.dn = mix(0.55, 0.9, go) * (1 - shut);
    P.shake = 1 - shut;
    P.arm = 0.5 * shut * (1 - sm(0.5, 0.9, p));
    F.mood = p < 0.4 ? 'bellow' : 'grit';
    F.brow = -1;
    fins({ z: 0.5 * go, y: 0.5 * sin(PI * clamp01(p / 0.45)), x: (s) => s * 0.25 * go });
  }
  function tug(t, p, F, calm) {
    const s = p * 1.9,
      a = beat(s, 0.35, 0.5, 0.55, 0.68),
      b = beat(s, 0.78, 0.92, 0.97, 1.08),
      pop = sm(1.2, 1.28, s),
      home = sm(1.45, 1.85, s);
    P.rx = (BOW - 0.12 * a - 0.17 * b) * (1 - pop) + -0.3 * beat(s, 1.2, 1.32, 1.36, 1.7);
    P.z = 0.9 * (1 - home) - 0.25 * (a + b) * 0 - 0.5 * beat(s, 1.2, 1.32, 1.4, 1.8);
    P.y = 0.5 * beat(s, 1.2, 1.3, 1.32, 1.44);
    P.dn = 0.03 * (a + b) + 0.35 * beat(s, 1.22, 1.3, 1.36, 1.6);
    P.shake = 0.9 * (a + b);
    P.tail = 0.9 * sin(t * 21) * (a + b) * calm;
    P.ripple = 0;
    P.swell += 0.3 * (a + b);
    fins({
      z: (d) => 0.5 * (1 - home) + 0.25 * (a + b),
      x: (d) => d * 0.25 * (1 - home),
      y: (d, i) => 0.3 * beat(s, 1.45 + i * 0.12, 1.55 + i * 0.12, 1.6 + i * 0.12, 1.75 + i * 0.12),
    });
    F.mood = s < 0.32 ? 'smug' : s < 1.2 ? (a + b > 0.3 ? 'grit' : 'stun') : s < 1.6 ? 'shock' : 'dazed';
    F.up = s < 1.2 ? 0.8 : 0;
  }

  // He laughs with his mouth shut, so it comes out between the plates: a wave from the brow to the tail with every "ha".
  function laugh(t, p, F, calm) {
    const on = sm(0, 0.08, p),
      ha = max(0, sin(t * 10)) * on;
    P.ripple = 1.1 * on;
    P.green = 0.25 * ha + 0.05;
    P.y = 0.2 * ha;
    P.rx = -0.16 * on - 0.05 * ha;
    P.rz = 0.07 * sin(t * 3.3) * on * calm;
    P.dn = 0.05 + 0.16 * beat(p, 0.45, 0.52, 0.74, 0.85) * ha;
    P.tail = 0.6 * sin(t * 10 - 2.2) * on;
    P.level = 0.3;
    P.swx = 0.3 * sin(t * 5) * on;
    // One fin points at you, the other one slaps the floor.
    const sl = abs(sin(t * 5));
    P.y0 = 0.9 * sl * on;
    P.z0 = 0.15 * on;
    P.x1 = -0.2 * on;
    P.y1 = (2.4 + 0.12 * ha) * on;
    P.z1 = 2.6 * on;
    P.w1 = 0.5 * on;
    F.mood = sin(t * 20) > -0.2 ? 'haha' : 'chuckle';
    F.up = 0.3;
  }
  // Mouth shut tight, lamp flickering, teeth rattling, fins that run without getting anywhere.
  function panic(t, p, F, calm) {
    const on = span(p, 0.04, 0.95, 0.08);
    fins({
      y: (s) => 0.7 * max(0, sin(t * 19 + (s > 0 ? PI : 0))) * on * calm,
      z: (s) => 0.4 * cos(t * 19 + (s > 0 ? PI : 0)) * on * calm,
    });
    P.dn = 0.13 * abs(sin(t * 26)) * on;
    P.lit = 0.5 + 0.5 * (hash(floor(t * 13)) - 0.5) * 2 * on;
    P.rz = 0.05 * sin(t * 19) * on;
    P.tail = 0.7 * sin(t * 17) * on;
    P.shake = 0.5 * on;
    P.swell = 0;
    P.arm = 0.25 * on;
  }
  // Hit on the head he falls for his own trick: the lamp goes round and round, and his eyes with it.
  function dizzy(t, p, F, calm) {
    const on = sm(0, 0.08, p) * (1 - sm(0.86, 1, p)),
      a = t * 5.6;
    P.swx = 0.8 * cos(a) * on;
    P.swz = 0.8 * sin(a) * on;
    F.look = cos(a - 0.5) * on;
    F.up = -sin(a - 0.5) * 0.9 * on;
    P.rz = 0.13 * cos(a - 1.1) * on * calm;
    P.rx = 0.1 * sin(a - 1.1) * on * calm;
    P.dn = 0.2 * on + 0.06 * sin(a);
    P.dizzy = on;
    P.lit = 0.9;
    F.mood = p < 0.2 ? 'stun' : 'dazed';
    P.tail = 0.4 * sin(a - 2);
  }

  // The bolt stands between his jaws; he strains, and the latches of his upper teeth give way. He looks tough with what is left. Then that goes as well.
  function disarmed(t, p, F, calm) {
    const s = p * 5.6,
      stuck = s < 1.72 ? 1 : 0,
      bang = beat(s, 0.28, 0.32, 0.36, 0.6),
      strain = beat(s, 0.75, 0.95, 1.05, 1.15) + 1.25 * beat(s, 1.25, 1.5, 1.68, 1.76),
      gape = sm(0, 0.16, s) * stuck,
      tough = sm(2.25, 2.45, s) * (1 - sm(3.35, 3.45, s)),
      snap = beat(s, 2.62, 2.7, 2.72, 2.79) + beat(s, 2.95, 3.03, 3.05, 3.12),
      bare = sm(4.1, 4.6, s);
    P.wedge = s < 0.3 ? 0 : 1;
    P.wedgeT = s < 1.72 ? -1 : s - 1.72;
    P.alone = s;
    P.ru = s < 1.72 ? -1 : s - 1.72;
    P.rd = s < 3.4 ? -1 : s - 3.4;
    P.up = 0.36 * gape - 0.035 * strain;
    P.dn = 0.74 * gape - 0.05 * strain;
    P.rx = -0.2 * bang + 0.06 * strain;
    P.shake = 1.5 * strain + bang;
    P.swell += 0.25 * strain;
    P.z = -0.3 * bang;
    F.mood =
      s < 0.3
        ? 'manic'
        : s < 0.75
          ? 'shock'
          : s < 1.72
            ? 'grit'
            : s < 2.25
              ? 'shock'
              : s < 3.4
                ? 'angry'
                : s < 4.15
                  ? 'shock'
                  : 'dazed';
    F.up = s < 0.75 && s > 0.3 ? -1 : 0;
    F.brow = s > 0.4 && s < 0.75 ? 1 : 0;
    if (s > 1.72) {
      const hop1 = beat(s, 1.72, 1.8, 1.82, 1.95),
        hop2 = beat(s, 3.4, 3.47, 3.5, 3.64);
      P.y = 0.35 * hop1 + 0.3 * hop2;
      P.dn = 0.5 * beat(s, 1.72, 1.76, 1.8, 2.0) + 0.5 * tough - 0.5 * snap * tough + 0.4 * hop2 + 0.12 * bare;
      P.up = 0.2 * beat(s, 1.72, 1.76, 1.8, 2.0) + 0.22 * tough - 0.22 * snap * tough;
      P.rx = 0.13 * tough - 0.1 * snap - 0.12 * hop2;
      P.lit = 0.75 + 0.4 * tough - 0.35 * bare;
      F.look = s > 1.95 && s < 2.25 ? 0 : 0;
      F.up = (s > 1.9 && s < 2.25) || (s > 3.6 && s < 4.4) ? -1 : 0;
      F.glow = 0.5 * tough;
      fins({
        w: 0.1 * tough,
        z: 0.25 * tough,
        y: (d, i) => 0.6 * beat(s, 2.3 + 0.1 * i, 2.36 + 0.1 * i, 2.4 + 0.1 * i, 2.47 + 0.1 * i),
      });
      P.rx += 0.16 * bare;
      P.arm = 0.3 * bare;
      F.brow = bare || F.brow;
    }
    P.level = 0.14;
  }
  // The fins fold over his face, the lamp goes down. He waits for the blow. Nothing. One fin sinks a little, one eye; then slowly both.
  function surrender(t, p, F, calm) {
    const s = p * 4,
      on = sm(0, 0.42, s),
      one = sm(1.55, 1.95, s) - sm(2.15, 2.3, s) * 0.85 + 0.85 * sm(2.6, 2.95, s),
      low = sm(3.05, 3.85, s),
      tremble = beat(s, 0.36, 0.46, 0.8, 0.9) + beat(s, 1.12, 1.2, 1.5, 1.62) + 0.7 * beat(s, 2.2, 2.28, 2.45, 2.6),
      shiver = (d) => sin((t - d) * 60) * tremble * calm;
    P.c0 = P.c1 = on * (1 - low);
    P.k0 = one;
    P.k1 = 0.12 * one + 0.6 * sm(2.9, 3.2, s);
    P.ru = 9;
    P.rd = 9;
    P.wedge = 1;
    P.wedgeT = 9;
    P.alone = 9;
    P.rx = 0.18 * on - 0.12 * low;
    P.z = -0.35 * on * (1 - 0.6 * low);
    P.lit = mix(0.75, 0.1, on) + 0.35 * low;
    P.arm = -0.5 * on + 0.5 * low;
    P.swell = 0.03 * sin(t * 6) * tremble;
    P.rz = 0.022 * shiver(0);
    P.ry = 0.012 * shiver(0.03);
    P.tail = 0.16 * shiver(0.05);
    P.swx = 0.03 * sin(t * 2.4) + 0.09 * shiver(0.04);
    P.dn = 0.05 * tremble * abs(sin(t * 60));
    P.cs = 0.05 * shiver(0.04);
    F.mood = s < 0.12 ? 'shock' : s < 1.62 || (s > 2.13 && s < 2.62) ? 'blink' : s < 3.3 ? 'shock' : 'sniff';
    F.brow = 1;
    F.up = low * 0.4 - 0.2;
    F.look = s > 2.6 && s < 3.4 ? -0.5 * sin((s - 2.6) * 5) : 0;
    P.level = 0.1;
    P.steam = 0;
  }
  // Later: no teeth, a clean mouth, two little ones in it. He walks softly and holds the light ahead of them.
  function helps(t, p, F, calm) {
    // a step every half second; see = there is something over there
    const a = p * 2 * PI,
      b = a * 4,
      st = sin(b),
      see = beat(p, 0.42, 0.5, 0.72, 0.8);
    P.ru = P.rd = -2;
    P.chums = 1;
    P.bare = 1;
    P.level = 0;
    P.up = 0.24 + 0.03 * sin(a);
    P.dn = 0.5 + 0.03 * sin(a + 1);
    P.rx = -0.06 + 0.03 * cos(b * 2);
    P.rz = 0.09 * st * calm;
    P.ry = 0.05 * cos(b) * calm + 0.2 * see;
    P.x = -0.16 * st * calm;
    P.y = 0.1 * abs(st);
    P.lit = 1.25;
    P.beam = 0.75;
    P.arm = 0.1;
    P.swz = 0.12 * sin(a) + 0.08 * cos(b * 2) - 0.25 * see;
    P.swx = 0.2 * sin(a) * (1 - see) + 0.75 * see - 0.12 * sin(b - 0.6);
    P.tail = 0.4 * sin(b - 0.7);
    P.swell = 0.05;
    P.point = see;
    P.y0 = 0.5 * max(0, st);
    P.y1 = 0.5 * max(0, -st);
    P.z0 = 0.2 * cos(b);
    P.z1 = -0.2 * cos(b);
    F.up = 0.2 * see;
    F.look = 0.4 * sin(a) * (1 - see) + 0.95 * see;
    F.mood = see > 0.4 ? 'chuckle' : p > 0.86 && p < 0.9 ? 'blink' : 'smug';
    F.brow = 0.8;
  }
  // From far away, in the evening: one paddle goes up as high as a mast, his mouth stands wide open with joy, he rolls like a boat and the lamp swings the other way. Then the
  // lamp goes out. He looks up at it. One knock with the paddle, another one: there it is again, and much too bright.
  function waves(t, p, F, calm, extra) {
    const s = p * 4,
      reduce = calm < 1,
      gone = (n) => (extra.bare || J[n].userData.off ? -2 : -1),
      big = mix(1, calm, 0.5);
    P.ru = gone('ringU');
    P.rd = gone('ringD');
    P.clean = 1;
    P.level = 0;
    const press = beat(s, 0.02, 0.16, 0.2, 0.34),
      up = beat(s, 0.22, 0.48, 3.4, 3.76),
      hello = beat(s, 0.26, 0.5, 1.66, 1.84) + 0.6 * beat(s, 2.98, 3.12, 3.36, 3.6),
      a = ((s - 0.46) * PI) / 0.42,
      st = sin(a) * beat(s, 0.42, 0.6, 1.62, 1.84) * big,
      late = sin(a - 0.9) * beat(s, 0.5, 0.7, 1.72, 1.96) * big,
      dark = s > 1.72 && s < 2.62 ? 1 : 0,
      wonder = beat(s, 1.78, 1.94, 2.6, 2.74),
      knock = beat(s, 2.22, 2.32, 2.33, 2.43) + 1.1 * beat(s, 2.48, 2.6, 2.61, 2.73),
      hit = beat(s, 2.31, 2.35, 2.36, 2.52) + 1.3 * beat(s, 2.59, 2.63, 2.64, 2.84),
      reachUp = beat(s, 2.08, 2.26, 2.64, 2.84),
      flash = s > 2.62 ? Math.exp(-(s - 2.62) * 4) : 0,
      c = ((s - 2.96) * PI) / 0.17,
      small = sin(c) * beat(s, 2.94, 3.06, 3.3, 3.44) * big;
    P.swell = 0.07 + 0.05 * sin(s * 2 * PI) + 0.25 * press + 0.2 * flash;
    P.rz = 0.15 * st + 0.05 * reachUp * (1 - 1.5 * knock) + 0.05 * small;
    P.x = -0.2 * st;
    P.rx = -0.13 * hello - 0.13 * wonder + 0.07 * press;
    P.ry = 0.1 * late;
    P.y = 0;
    P.z = 0;
    P.tail = 0.75 * late + 0.6 * sin(c - 1) * beat(s, 2.94, 3.06, 3.3, 3.5) * big;
    P.up = 0.34 * hello + 0.05 * abs(late) * hello + 0.1 * wonder;
    P.dn = 0.72 * hello + 0.1 * abs(late) * hello + 0.12 * wonder + 0.1 * flash;
    P.arm = 0.12 * hello - 0.12 * wonder;
    P.swx =
      0.07 * sin(p * 4 * PI) * calm - 0.55 * late + 0.25 * reachUp - 0.5 * hit + 0.35 * flash * sin((s - 2.62) * 16);
    P.swz = 0;
    P.lit = dark
      ? reduce
        ? 0.03
        : s < 1.8
          ? 0.8
          : s < 1.86
            ? 0.05
            : s < 1.92
              ? 0.6
              : s > 2.33 && s < 2.38
                ? 0.7
                : 0.03
      : 1.05 + 1.1 * flash * calm;
    P.beam = 0.5 * up * (s > 1.62 && s < 2.62 ? 0 : 1); // the cone dies a little before the lens
    // His left paddle: the mast. The other one holds the deck.
    const tilt = 0.6 - 0.56 * st + 0.3 * small;
    P.x1 = (3.55 * sin(tilt) - 0.7) * up;
    P.y1 = (3.1 + 3.55 * cos(tilt)) * up;
    P.z1 = 0.35 * up;
    P.w1 = 0.86 * up;
    P.x1 += 7 * up * (1 - up);
    P.x1 = mix(P.x1, -0.65 - 0.66 * knock, reachUp);
    P.y1 = mix(P.y1, 6.15, reachUp);
    P.z1 = mix(P.z1, -0.5, reachUp); /* beside the lamp, on its own depth: the edge meets the housing */
    P.x0 = -0.15 * up;
    P.y0 = 0.5 * max(0, st);
    P.w0 = 0.1 * up;
    P.ripple = 0.25 * beat(s, 3.0, 3.1, 3.3, 3.5);
    F.mood =
      s < 0.2 ? 'chuckle' : s < 1.8 ? 'haha' : s < 2.62 ? 'shock' : s < 2.82 ? 'blink' : s < 3.5 ? 'haha' : 'chuckle';
    F.brow = 0.8;
    F.up = wonder;
    F.look = 0.4 * st + 0.4 * reachUp - 0.2 * small;
  }
  // Cracks of light, one last gulp of air, and he goes to pieces. The lamp is the last to stop.
  function die(t, p, F, calm) {
    const s = p * 1.9,
      c = sm(0, 0.5, s);
    P.shake = 2.2 * c;
    P.swell = 0.1 + 0.9 * c * c;
    P.warm = 1.6 * c * (0.7 + 0.3 * sin(t * 40));
    P.green = 0.6 * c;
    P.y = 0.25 * c * c;
    P.rz = 0.1 * sin(s * 22) * c * calm;
    P.dn = 0.3 * c;
    P.up = 0.12 * c;
    P.level = 0.2;
    F.mood = s < 0.2 ? 'shock' : 'ko';
    F.glow = c;
    P.lit = 0.8;
    if (s > 0.55) {
      P.burst = s - 0.55;
      P.lit = s < 1.3 ? 0.9 : s < 1.5 ? (hash(floor(s * 22)) > 0.5 ? 0.7 : 0.05) : 0.0;
    }
  }

  // Three small stories, eight seconds: he takes his lamp for a snack, twice; then a hiccup, and it was not him.
  function fidget(t, F, calm) {
    const a = now(t, 8, 3.0, 1.0),
      h = now(t, 8, 2.2, 5.1),
      k = now(t, 8, 1.5, 7.35);
    if (k >= 0) {
      // Somebody he swallowed knocks from inside: knock, knock. He looks down. Knock! He swallows once more, and it is quiet.
      const s = k * 1.5,
        kn = beat(s, 0.12, 0.16, 0.17, 0.27) + beat(s, 0.32, 0.36, 0.37, 0.47) + 1.5 * beat(s, 0.8, 0.84, 0.86, 0.98),
        gulp = beat(s, 1.08, 1.2, 1.24, 1.42),
        eye = sm(0.4, 0.5, s) * (1 - sm(1.2, 1.4, s));
      P.swell += 0.5 * kn - 0.05 * gulp;
      P.ripple = 1.1 * kn;
      P.y += 0.1 * kn * calm;
      P.rz += 0.035 * kn * calm;
      P.z += 0.05 * kn;
      P.dn += 0.05 * kn + 0.2 * gulp;
      P.up += 0.08 * gulp;
      P.rx += 0.05 * eye - 0.1 * gulp;
      F.up = -0.9 * eye;
      F.mood = kn > 0.4 ? 'stun' : gulp > 0.3 ? 'grit' : eye > 0.4 ? 'sniff' : 'smug';
      return;
    }
    if (a >= 0) {
      const s = a * 3,
        eye = sm(0.05, 0.25, s) * (1 - sm(2.5, 2.8, s)),
        g1 = beat(s, 0.85, 1.0, 1.02, 1.1),
        g2 = beat(s, 1.45, 1.62, 1.64, 1.74),
        leap = g1 + 1.2 * g2,
        away = sm(1.0, 1.08, s) * (1 - sm(1.25, 1.45, s)) + sm(1.62, 1.7, s) * (1 - sm(1.95, 2.3, s)),
        sulk = beat(s, 2.0, 2.2, 2.6, 2.95);
      F.up = eye;
      F.look = 0.75 * eye * (1 - sulk);
      P.rx = (-0.13 * eye - 0.22 * leap) * calm + 0.16 * sulk;
      P.y = 0.5 * leap * calm;
      P.ry = 0.14 * eye * (1 - sulk);
      P.up = 0.36 * leap;
      P.dn = 0.75 * leap;
      P.arm = -0.34 * away + 0.25 * sulk;
      P.swz = 0.6 * away * sin(s * 11);
      P.lit = 0.8 + 0.3 * eye;
      fins({ y: 0.35 * leap * 0 });
      F.mood = sulk > 0.3 ? 'sleepy' : leap > 0.1 ? 'manic' : s < 0.85 ? 'smug' : away > 0.3 ? 'shock' : 'grit';
    } else if (h >= 0) {
      const s = h * 2.2,
        hic = beat(s, 0.3, 0.35, 0.37, 0.5) + 1.3 * beat(s, 0.95, 1.0, 1.03, 1.2);
      P.swell += 0.55 * hic + 0.15 * sm(0.6, 0.95, s) * (s < 1 ? 1 : 0);
      P.y = 0.22 * hic * calm;
      P.green = 0.5 * hic;
      P.dn = 0.14 * hic;
      P.steam = 0.5 * hic;
      const oh = sm(1.2, 1.35, s) * (1 - sm(2.0, 2.2, s));
      P.c1 = 0;
      P.y1 = 1.9 * oh;
      P.z1 = 1.5 * oh;
      P.x1 = -0.75 * oh;
      P.w1 = 0.6 * oh;
      F.look = oh * sin(s * 9);
      F.up = 0.5 * oh;
      F.mood = hic > 0.2 ? 'shock' : oh > 0.3 ? 'smug' : s < 0.9 ? 'stun' : 'idle';
    }
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    q = new T.Quaternion(),
    v = V(),
    w = V(),
    M = new T.Matrix4(),
    M2 = new T.Matrix4(),
    S0 = V(),
    Q0 = V(),
    E0 = V(),
    pole = V(),
    fwd = V(),
    A = V(),
    one = V(1, 1, 1),
    low = V();
  const PLATES = [
      ['cheekL', 1, 0],
      ['cheekR', -1, 0],
      ['sideL', 1, 0],
      ['sideR', -1, 0],
      ['back0', 0, 127],
      ['back1', 0, 177],
      ['back2', 0, 227],
    ],
    WAVE = [0.4, 0.4, 1.6, 1.6, 1.2, 2.2, 2.6];
  const tipOf = (i, out) => out.set((i ? 1 : -1) * TIP[0] + P['x' + i], P['y' + i], TIP[2] + P['z' + i]);
  const eaten = (x) => clamp01((x - 0.42) / 0.58);
  function apply() {
    const t = P.t,
      body = J.body,
      wob = P.shake * P.calm,
      burst = P.burst >= 0;
    body.quaternion.setFromEuler(
      e.set(
        P.rx + G.rx.x * 0.6 + 0.008 * wob * sin(t * 91),
        P.ry + 0.006 * wob * sin(t * 71),
        P.rz + G.rz.x * 0.6 + 0.009 * wob * sin(t * 83),
      ),
    );
    let lo = 0;
    for (const p of CORNERS) lo = min(lo, v.copy(p).applyQuaternion(body.quaternion).y);
    body.position.set(P.x, max(-lo, C + P.y + (P.y > 0 ? 0 : 0)), P.z);
    if (P.y > 0) body.position.y = -lo + P.y;
    const shut = (s) => (s === -1 ? 0 : 0.1 * ease((s === -2 ? 1 : s) * 3)),
      up = max(-0.02, P.up + G.up.x) - shut(P.ru),
      dn = max(-0.02, P.dn + G.dn.x) - shut(P.rd),
      sw = max(0, P.swell + G.swell.x);
    J.jawU.rotation.x = -up;
    J.jawD.rotation.x = min(1.02, dn);
    PLATES.forEach(([n, s, a], i) => {
      const r = max(
          0,
          0.3 * sw +
            0.13 * rattle[i].x +
            0.24 * P.ripple * max(0, sin(t * 10 - WAVE[i])) +
            0.012 * wob * sin(t * (88 + i * 5) + i * 2),
        ),
        j = J[n];
      if (s) {
        j.position.set(s * r, 0, 0);
        j.rotation.set(0, 0, -s * r * 0.0);
      } else j.position.set(0, sin((a * pi) / 180) * r * (a > 200 ? 0.45 : 1), cos((a * pi) / 180) * r);
    });
    J.tail.rotation.y = max(-0.95, min(0.95, P.tail + G.tail.x));
    {
      const pull = eaten(P.eat) > 0 ? 0 : P.eat;
      J.arm0.rotation.set(
        0.7 * P.arm + 0.5 * G.arm.x + 0.45 * (P.swz + G.lz.x) + 2 * pull,
        0,
        -0.85 * (P.swx + 0.5 * G.lx.x),
      );
    }

    // The fins. They stand on their middle rib, or fold over the face; the elbow bends outwards.
    inAll(J.jawU, all, M);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        n = i ? 'L' : 'R',
        cov = P['c' + i],
        k = ease(cov),
        arm = J['arm' + n],
        fan = J['fin' + n];
      S0.set(s * (SHOULDER[0] + J['cheek' + n].position.x * s), SHOULDER[1], SHOULDER[2]).applyMatrix4(M);
      tipOf(i, Q0);
      const lift = Q0.y;
      const yaw = 0.62 + P['w' + i];
      pole.set(s, 0.55, 0.05);
      fwd.set(s * sin(yaw), 0, cos(yaw));
      if (k > 0) {
        const pk = P['k' + i];
        A.set(
          s * (0.7 * pk - 0.7) + P.cs,
          2.1 + (i ? 0.42 : -0.42) - 1.5 * pk + 0.5 * P.cs,
          2.78 + (i ? 0.85 : 0),
        ).applyMatrix4(M);
        v.set(s * 3.5, 2.7, 3.2).lerp(A, k);
        Q0.lerp(v, ease(k * 1.7));
        pole.lerp(w.set(s, 0.15, 0.95), k);
        fwd.lerp(w.set(0, 1, 0.1), ease(k * 1.25));
      }
      const plant = k < 0.02;
      const y = lift + SOLE;
      if (plant) Q0.y = y;
      for (let r = 0; r < (plant ? 4 : 1); r++) {
        reach(S0, Q0, ARM, FIN, pole, E0);
        stand(fan, v.subVectors(E0, Q0), fwd);
        fan.position.copy(E0);
        if (plant) {
          let l = 9;
          for (const c of TIPS) l = min(l, low.copy(c).applyQuaternion(fan.quaternion).y + E0.y);
          tipOf(i, A);
          Q0.set(A.x, Q0.y + (lift + SOLE - l), A.z);
        }
      }
      if (!plant) {
        let l = SOLE;
        for (const c of TIPS) l = min(l, low.copy(c).applyQuaternion(fan.quaternion).y + E0.y);
        if (l < SOLE) {
          Q0.y += SOLE - l;
          reach(S0, Q0, ARM, FIN, pole, E0);
          stand(fan, v.subVectors(E0, Q0), fwd);
          fan.position.copy(E0);
        }
      }
      arm.position.copy(S0);
      stand(arm, v.subVectors(E0, S0), fwd);
    }
    // The lamp sits on its stub, or it is on the way into his own mouth: round the side, never across the face.
    const eat = eaten(P.eat);
    inAll(J.arm0, all, M);
    M.decompose(J.lamp.position, J.lamp.quaternion, sc);
    J.lamp.position.add(v.set(0, STUB, 0).applyQuaternion(J.lamp.quaternion));
    if (eat > 0) {
      inAll(body, all, M2);
      const a = ease(eat / 0.8),
        b2 = ease((eat - 0.72) / 0.28);
      J.lamp.position
        .multiplyScalar((1 - a) ** 3)
        .addScaledVector(A.set(3.4, 5.0, 2.4).applyMatrix4(M2), 3 * a * (1 - a) ** 2)
        .addScaledVector(A.set(3.0, 0.2, 4.6).applyMatrix4(M2), 3 * a * a * (1 - a))
        .addScaledVector(A.set(0.3, -0.75, 2.7).applyMatrix4(M2), a ** 3)
        .lerp(A.set(0, -0.8, 0.3).applyMatrix4(M2), b2);
      J.lamp.quaternion.multiply(q.setFromEuler(e.set(5.2 * a, 0, -2.2 * a * (1 - a))));
    }
    // Out with the slime, up in an arc of its own, turning over twice, and down on its stub.
    J.lamp.position.y -= 0.12 * P.sink;
    if (P.toss >= 0 && P.toss < AIR) {
      const u = P.toss / AIR;
      inAll(body, all, M2);
      A.set(0, 0.1, 3.0 + 1.6 * u * (1 - u)).applyMatrix4(M2);
      v.copy(J.lamp.position);
      J.lamp.position.lerpVectors(A, v, u ** 1.3);
      J.lamp.position.z += 5 * u * (1 - u) ** 2;
      J.lamp.position.y += 15 * u * (1 - u);
      J.lamp.quaternion.multiply(q.setFromAxisAngle(axis.set(1, 0, 0), -4 * PI * (1 - u)));
    }
    // Light and slime.
    const flick = 0.88 + 0.08 * sin(t * 41) + 0.06 * sin(t * 67 + 1),
      lit = max(0, P.lit),
      g = P.green * flick,
      h = P.warm * flick;
    me.bulb.material.color.setRGB(0.1 + 2.6 * lit, 0.06 + 1.65 * lit, 0.03 + 0.55 * lit);
    live.lamp = clamp01(lit * 0.8) * (eat > 0.8 ? 0 : 1);
    live.beam = P.beam;
    me.glow.hull.material.color.setRGB(
      0.012 + 0.3 * g + 2.4 * h,
      0.03 + 1.5 * g + 1.35 * h,
      0.004 + 0.05 * g + 0.25 * h,
    );
    me.flow.uTurn.value = whirl;
    me.flow.uPull.value = min(1, P.suck + (P.blow >= 0 && P.blow < 0.7 ? 0.8 : 0));
    me.flow.uClean.value = max(P.chums, P.clean);
    me.flow.uHot.value = eat > 0.8 ? 1.2 * min(1.4, lit) : 0;
    me.gut.set(P.level, G.sx.x - P.rx * 0, G.sz.x, 1 + 2 * P.suck);
    const open = up > 0.03 || dn > 0.03;
    me.gut.visible = open && !burst && P.level > 0.03;
    me.throat.visible = open && !burst;
    J.den.visible = !burst;
    me.glow.hull.visible = me.glow.jaw.visible = !burst;
    me.clock.value = t;
    live.dizzy = P.dizzy;
    live.steam = P.steam;
    loose(t);
    slime(t);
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
  // What came off him: teeth above, teeth below, the bolt. In the space of `all`.
  const spin = new T.Quaternion(),
    axis = V(),
    at0 = V(),
    rot0 = new T.Quaternion(),
    sc = V();
  function lie(j, s, end, turn, vy, rest) {
    inAll(j, all, M).decompose(at0, rot0, sc);
    const y = flight(at0.y, vy, s, rest)[0],
      far = slide(at0.y, vy, 9, rest),
      k = min(1, slide(at0.y, vy, s, rest) / far);
    at0.set(mix(at0.x, end[0], k), y, mix(at0.z, end[1], k));
    rot0.slerp(spin.setFromEuler(e.set(...turn)), ease(k * 1.15));
    putInAll(j, all, M.compose(at0, rot0, one));
  }
  function loose() {
    for (const [n, s, end, turn, rest] of [
      ['ringU', P.ru, [-0.5, 2.7], [0, 0.22, 0], 0.76],
      ['ringD', P.rd, [1.5, 6.6], [0.0, 2.7, 0], 0.33],
    ]) {
      const j = J[n];
      j.visible = s > -1.5;
      j.position.set(0, 0, 0);
      j.quaternion.identity();
      j.scale.setScalar(1);
      if (s >= 0) lie(j, s, end, turn, 3.2, rest);
    }
    const b = J.wedge;
    b.visible = P.wedge > 0;
    if (b.visible) {
      const s = min(1, (P.alone - 0.3) / 0.0001);
      void s;
      inAll(J.body, all, M);
      b.position.set(0.32, -0.18, 1.74).applyMatrix4(M);
      b.quaternion.copy(J.body.quaternion).multiply(spin.setFromAxisAngle(axis.set(1, 0, 0), 0.3));
      b.scale.setScalar(1);
      if (P.wedgeT >= 0) lie(b, P.wedgeT, [-4.5, 2.4], [0, 0.6, PI / 2 - 0.02], 5, 0.44);
    }
    me.chums.forEach((m, i) => {
      const j = J['chum' + i];
      j.visible = P.chums > 0;
      if (!j.visible) return;
      inAll(J.jawD, all, M);
      const a = P.p * 8 * PI - 1.0 - i * 0.5,
        up = i ? P.point : 0,
        h = 0.16 * abs(sin(a)) * (1 - 0.5 * up) + 0.42 * up;
      j.position.set((i ? 0.62 : -0.48) + 0.1 * up, -0.42 + h, 1.42 - (i ? 0.14 : 0) + 0.3 * up);
      j.position.applyAxisAngle(axis.set(1, 0, 0), -J.jawD.rotation.x * 0.62).applyMatrix4(M);
      j.quaternion.setFromEuler(
        e.set(0, (i ? -0.35 : 0.3) + 0.12 * sin(a / 2) + (i ? 0.95 : 0.6) * P.point, 0.12 * sin(a) - 0.16 * up),
      );
      {
        const sq = 0.06 * cos(a * 2) * (1 - up);
        j.scale.set(1 + sq - 0.05 * up, 1 - sq + 0.1 * up, 1);
      }
    });
  }
  // Slime in the air: sucked in on a spiral, thrown out in a gush, lying in puddles that dry up.
  function slime(t) {
    const m = me.blobs,
      on = P.suck,
      b = P.blow;
    let any = false;
    const mouth = A.set(0, 0, 1.6).applyMatrix4(inAll(J.body, all, M));
    for (let i = 0; i < 34; i++) {
      const h = hash(i),
        h2 = hash(i + 40),
        size = 0.1 + 0.13 * h * h;
      let k = 0,
        sy = 1;
      v.set(0, -5, 0);
      if (on > 0.02) {
        const u = (((t * (0.75 + 0.3 * h2) + i * 0.618) % 1) + 1) % 1,
          r = 2.1 * (1 - u) ** 0.8 + 0.12,
          a = i * 2.4 + u * u * 9 + t * 1.5;
        v.set(cos(a) * r, mix(0.9, mouth.y, u ** 0.7) + sin(a) * r * 0.85, mix(7.0, mouth.z - 0.2, u ** 1.35));
        v.y = max(v.y, size);
        k = size * min(1, on * 1.6) * ease(u / 0.12) * (1 - ease((u - 0.93) / 0.07));
      } else if (b >= 0 || P.burst >= 0) {
        const out = P.burst >= 0,
          s = out ? P.burst : P.blowT - 0.09 - 0.36 * (i / 34),
          big = size * (out ? 1.1 : 1.8);
        if (s > 0) {
          const vy = out ? 6 + 5 * h : 1.5 + 6.5 * h2,
            a = i * 2.4,
            fly = flight(mouth.y, vy, s, 0, 26, 0),
            land = (vy + Math.sqrt(vy * vy + 52 * mouth.y)) / 26,
            on2 = min(s, land),
            vx = out ? cos(a) * (2 + 3 * h2) : (h - 0.5) * 5,
            vz = out ? sin(a) * (2 + 3 * h2) : 3.2 + 4.4 * hash(i + 9);
          v.set(mouth.x + vx * on2, max(0.03, fly[0]), mouth.z + vz * on2);
          const flat = s > land ? ease((s - land) / 0.09) : 0,
            dry = out ? 1 - ease((s - 0.9) / 0.4) : 1 - ease((P.blowT - 1.5 - h * 0.5) / 0.75);
          k = big * dry * (1 + 1.1 * flat);
          sy = 1 - 0.9 * flat;
        }
      }
      if (k > 0.001) any = true;
      v.y = max(v.y, k * sy * 0.95);
      m.setMatrixAt(i, M.compose(v, q.identity(), w.set(max(k, 1e-4), max(k * sy, 1e-4), max(k, 1e-4))));
    }
    m.visible = any;
    m.instanceMatrix.needsUpdate = true;
    const J1 = me.jet,
      a = clamp01((b - 0.06) / 0.2),
      z = clamp01((b - 0.3) / 0.28);
    J1.mesh.visible = b > 0.06 && z < 1;
    if (J1.mesh.visible) {
      inAll(J.body, all, M);
      const head = 0.4 + 5.4 * ease(a),
        tail = 5.6 * z * z;
      J1.set(
        (u, o) => {
          const s = mix(tail, head, u);
          o.set(
            0.09 * sin(s * 3 - t * 30) * s * 0.3,
            C + 0.05 + 0.14 * s - 0.052 * s * s * (0.7 + 0.3 * a) + 0.05 * sin(s * 5 - t * 37),
            0.7 + s + P.z,
          );
        },
        (u) =>
          (0.85 + 1.15 * u + 0.12 * sin(u * 17 - t * 41)) *
          ease(0.15 + u / 0.12) *
          Math.sqrt(1 - clamp01((u - 0.84) / 0.165) ** 2) *
          (1 - 0.6 * z),
      );
    }
  }
  // The end: every joint becomes a piece of its own. [joint, its middle, radius it comes to rest at, speed]
  const BITS = [
    ['body', [0, -1.6, -0.2], 0.75, [0, 3, -0.6], [0.5, 0, 0.2]],
    ['back0', [0, 1.6, -1.4], 0.35, [0.8, 9, -3.6], [2.6, 0.5, 0]],
    ['back1', [0, 0.1, -2.5], 0.5, [-0.8, 6, -5.2], [1.2, 0.4, 1.4]],
    ['back2', [0, -1.4, -1.4], 0.3, [0.5, 5, -3], [1.8, 1, 0]],
    ['sideL', [2, 0, -0.6], 0.42, [4.6, 7, -1], [0.3, 0.4, -4.1]],
    ['sideR', [-2, 0, -0.6], 0.42, [-4.6, 7.4, -0.8], [0.2, -0.4, 4.1]],
    ['jawU', [0, 1.9, 1.6], 1.4, [-0.5, 10, 2.2], [-0.55, 0.25, 0.12]],
    ['cheekL', [1.9, 1.0, 0.9], 0.4, [4, 8, 2.8], [0, 1, -3.4]],
    ['cheekR', [-1.9, 1.0, 0.9], 0.4, [-3.8, 8.4, 2.6], [0.2, -1, 3.4]],
    ['ringU', [0, 0, 1.6], 0.5, [0.4, 6.5, 4.4], [0.1, 0.5, 0.05]],
    ['arm0', [0, 0.2, 0], 0.27, [-1.6, 12, -1.6], [0.4, 1, 1.6]],
    ['jawD', [0, -1.0, 1.2], 0.6, [0.4, 4, 3.4], [0.4, 0.3, 0.3]],
    ['ringD', [0, 0, 1.3], 0.3, [-2.3, 7, 5.2], [0, 1.6, 3.1]],
    ['armL', [0, 0.8, 0], 0.32, [5, 6, 0.8], [1.4, 0, 1]],
    ['armR', [0, 0.8, 0], 0.32, [-5, 6.4, 0.6], [1.5, 0, -1]],
    ['finL', [0, -1.2, 0], 0.12, [5.6, 9, 3.4], [0, 1.3, 1.4]],
    ['finR', [0, -1.2, 0], 0.12, [-5.2, 9.5, 3.8], [0, -1.3, -1.4]],
    ['lamp', [0, 0.56, 0], 0.55, [2.2, 13, 3.4], [0.2, 0.3, 5.76]],
  ];
  const fly = pieces(J, all, BITS);

  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      tag = k + (s.extra?.act ?? '') + (s.mode ?? '');
    aim(s);
    if (tag !== wasK || t < wasT) {
      from = k !== 'strike' && k !== 'die' && t >= wasT && t - wasT < 0.12 && old.burst < 0 ? old : null;
      start = t;
    }
    wasK = tag;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0)
      for (const n in P) if (typeof P[n] === 'number' && !KEEP.includes(n)) P[n] = mix(P[n], from[n] ?? P[n], left);
    for (const [n] of BITS) J[n].scale.setScalar(1);
    J.cheekL.rotation.set(0, 0, 0);
    J.back0.rotation.set(0, 0, 0);
    J.back1.rotation.set(0, 0, 0);
    J.back2.rotation.set(0, 0, 0);
    J.sideL.rotation.set(0, 0, 0);
    J.sideR.rotation.set(0, 0, 0);
    J.arm0.position.copy(rest.arm0);
    J.jawU.position.set(0, 0, 0);
    J.jawU.rotation.set(0, 0, 0);
    J.jawD.position.set(0, 0, 0);
    J.jawD.rotation.set(0, 0, 0);
    apply();
  }
  const rest = { arm0: J.arm0.position.clone() };

  // ---- time passes
  const was = V(),
    vel = V(),
    acc = V(),
    here = V(),
    turned = new T.Quaternion(),
    root = V(),
    rootWas = V();
  let seen = 0;
  const shudder = (n) =>
    rattle.forEach((r, i) => {
      r.v += n * (0.6 + 0.4 * sin(i * 2.4 + P.t * 9)) * P.calm;
    });
  function tick(dt, camera) {
    void camera;
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        fx = me.fx;
      J.arm0.updateWorldMatrix(true, false);
      here.setFromMatrixPosition(J.arm0.matrixWorld).divideScalar(size);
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
      const c = P.calm,
        a = acc.multiplyScalar(c);
      run(G.rx, dt, P.rx, -a.z * 0.03);
      run(G.rz, dt, P.rz, a.x * 0.03);
      run(G.up, dt, P.up);
      run(G.dn, dt, P.dn, a.y * 0.12 * (P.dn > 0.05 ? 1 : 0));
      run(G.swell, dt, P.swell);
      run(G.arm, dt, P.arm, -a.z * 0.09 + a.y * 0.07);
      run(G.tail, dt, P.tail, a.x * 0.2);
      run(G.lx, dt, 0, -a.x * 0.35);
      run(G.lz, dt, 0, -a.z * 0.35);
      run(G.sx, dt, 0, a.x * 0.35);
      run(G.sz, dt, 0, -a.z * 0.35);
      for (const r of rattle) run(r, dt, 0);
      if (P.up + G.up.x < -0.015) {
        G.up.x = -P.up - 0.01;
        if (G.up.v < 0) G.up.v *= -0.3;
      }
      if (P.dn + G.dn.x < -0.015) {
        G.dn.x = -P.dn - 0.01;
        if (G.dn.v < 0) G.dn.v *= -0.3;
      }
      whirl += dt * (P.blow >= 0 && P.blow < 0.7 ? -16 : 0.7 + 17 * P.suck);
      // Jaws that meet hard ring through the whole hull.
      const gap = P.up + P.dn;
      if (gap < 0.12 && gapWas > 0.6 && P.burst < 0 && !P.clean) {
        shudder(11);
        fx?.emit('clink', { on: J.body, at: [0.9, 0, 2.5], dir: [0, 0, 1], r: 0.42 });
        fx?.emit('sparks', { on: J.body, at: [0, 0, 2.4], dir: [0, 0.3, 1], n: 16, speed: 4 });
      }
      gapWas = gapWas > 0.6 && gap >= 0.12 ? max(gap, 0.61) : gap;
      if (P.blow >= 0.07 && P.blow < 0.5 && (wasBlow < 0.07 || wasBlow > 0.9)) {
        shudder(14);
        fx?.emit('slash', {
          on: J.body,
          at: [0, 0, 2.2],
          axis: [1, 0, 0],
          dir: [0, 0, 1],
          r: 1.5,
          sweep: 2.6,
          life: 0.3,
          color: 'cream',
        });
        fx?.emit('puff', {
          on: J.body,
          at: [0, 0.2, 2.6],
          dir: [0, 0.25, 1],
          kind: 'steam',
          n: 8,
          r: 0.34,
          speed: 2.4,
        });
      }
      wasBlow = P.blow;
      if (P.toss >= AIR && P.toss < AIR + 0.3 && wasToss < AIR && wasToss >= 0) {
        shudder(7);
        fx?.emit('clink', { on: J.lamp, at: [0, 0.05, 0.5], dir: [0, 0, 1], r: 0.36 });
      }
      wasToss = P.toss;
      if (P.y < 0.02 && wasY > 0.12) {
        shudder(3);
        fx?.emit('puff', { on: all, at: [0, 0.05, P.z + 0.4], n: 6, r: 0.26, speed: 1.6 });
      }
      wasY = P.y > 0.12 ? P.y : P.y < 0.02 ? 0 : wasY;
      if (P.burst >= 0 && wasBurst < 0) {
        fx?.emit('blast', { on: J.body, at: [0, 0, 0], r: 1.5, colors: ['red', 'blue', 'brass', 'yellow'] });
      }
      wasBurst = P.burst;
      [P.ru, P.rd].forEach((s, i) => {
        if (s >= 0 && s < 1 && wasR[i] < 0) {
          shudder(12);
          fx?.emit('sparks', { on: J.jawU, at: [2.5, 0, 1], dir: [1, 0.4, 0], n: 10, speed: 4 });
          fx?.emit('sparks', { on: J.jawU, at: [-2.5, 0, 1], dir: [-1, 0.4, 0], n: 10, speed: 4 });
        }
        const l = i ? 0.55 : 0.62;
        if (s > l && s < 1 && wasR[i] <= l)
          fx?.emit('puff', { on: J[i ? 'ringD' : 'ringU'], at: [0, 0, 1.5], n: 6, r: 0.25 });
        wasR[i] = s;
      });
      // The whirl of air, drawn with the pen: rings that turn, shrink and rush in. Hung on a handle of our own, for strokes live one frame.
      if (fx && !handle) {
        handle = fx.attach('dash', all, {});
        handle.tick = strokes;
      }
      const b = floor(((S.time ?? 0) + 1.1) / 3.3);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink();
      }
      apply();
    }
    me.face.tick(dt);
  }
  const cream = new T.Color('#fff3d6'),
    leaf = new T.Color('#a6ec3a'),
    c0 = V(),
    u0 = V(),
    v0 = V(),
    cen = V(),
    way = V();
  function strokes() {
    const on = P.suck,
      fx = me.fx,
      k = me.root.scale.x;
    if (on < 0.04 || P.burst >= 0) return;
    inAll(J.body, all, M);
    cen.set(0, 0, 2.2).applyMatrix4(M);
    all.updateWorldMatrix(true, false);
    for (let i = 0; i < 15; i++) {
      const h = hash(i + 7),
        u = (((P.t * (0.85 + 0.4 * h) + i * 0.618) % 1) + 1) % 1,
        r = (0.55 + 2.3 * (1 - u) ** 1.2) * (0.8 + 0.35 * h),
        a = i * 2.4 + P.t * (7 + 5 * u);
      c0.set(cen.x, mix(1.9, cen.y, u), mix(6.6, cen.z + 0.1, u ** 1.2));
      way.set(0, 0.1 * (1 - u), 1).normalize();
      u0.set(1, 0, 0);
      v0.crossVectors(way, u0);
      c0.applyMatrix4(all.matrixWorld);
      u0.transformDirection(all.matrixWorld).multiplyScalar(r * k);
      v0.transformDirection(all.matrixWorld).multiplyScalar(min(r, max(0.3, c0.y / k - 0.1)) * k);
      const long = 1.1 + 1.5 * h;
      fx.strokes.arc(
        c0,
        u0,
        v0,
        a,
        long,
        (i % 4 === 0 ? 0.075 : 0.03) * k * (1.6 - u),
        i % 3 === 1 ? leaf : cream,
        on * 0.92 * ease(u / 0.15) * (1 - ease((u - 0.88) / 0.12)),
        i % 4 === 0 ? 1 : 0.6,
        0.4,
        i * 3.1,
        0,
        -0.32,
        0.6,
      );
    }
  }
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 2 * z * power;
      G.rz.v -= 2 * x * power;
      G.lx.v += 3 * x * power;
      G.lz.v += 3 * z * power;
      G.arm.v += 2 * z * power;
      shudder(9 * power);
    },
  };
}
