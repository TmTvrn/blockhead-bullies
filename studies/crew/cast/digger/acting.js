// How digger moves: he rattles. `P.jit` is how much (1 = always), and the face plate, hung on springs, takes none of it; so when the rattling stops, that is an event.
// `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `ground()` moves the floor, `tick()` lets the springs run.
// NOTE for whoever puts him in the game: `me.lid` is a block that writes depth only (no colour), 15 x 9 x 15 units under the floor round him, drawn first. It hides him while he is below the floor.
// It is on while P.under is set (Quake, Tack tack tack, laugh, panic) and hides EVERYTHING drawn later below floor level there: pits, water, ramps going down. On real ground that covers him itself, switch it off.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { weld } from '../../kit/weld.js';
import { ANKLE, FEET, HIP, NUTS, SHIN, SLABS, THIGH, TIP, TREE, WAIST } from './model.js';
import { V, mix, reach, stand, putInAll, pieces } from '../../kit/acting/pieces.js';
import { springOf as spring, run } from '../../kit/springs.js';
const { floor, hypot } = Math,
  TAU = 2 * PI,
  NONE = Object.freeze({}),
  sm = (a, b, x) => ease((x - a) / (b - a)),
  snap = (s, t, d = 0.1) => ease((s - t) / d);
const STEP = 0.13,
  SPEED = 1.5,
  DOWN = -7.3,
  HALF = 1.45;

export const CARD = {
  name: 'Digger',
  line: 'He has been shaking since the day he was switched on, and he would so like to hold still for once.',
  weapon: 'Pogos on his chisel, drills himself into the floor, and comes up again behind you',
  tool: 'He comes up with a floor plate stuck on his chisel and cannot drill: knock the brass lever at his waist, and chisel and plate stay behind',
  helps: 'He leans on a tree, and his shaking brings down the ripe golden nuts',
  needs: ['soft floor'],
  size: [2.1, 2.75, 14],
  digs: [
    'welded',
    'chisel',
    'sole',
    'boot',
    'shin',
    'thigh',
    'knee',
    'collar',
    'lever',
    'socket',
    'wedge',
    'pump',
    'rivet',
    'screw',
    'screw slot',
    'grime',
    'gland',
    'rod',
    'cap',
    'arm',
    'face plate',
    'gasket',
    'key',
    'slabs',
    'floor plate',
    'lid',
    'face',
    'key flange',
    'key stem',
    'key socket',
    'key plate',
  ],
};
const GO = 0.64,
  POP = 1.8,
  DRILL = 2.65; // in the strike: gone at GO, out again behind you at POP
const ACT = (what, s) => [['act', s, { extra: { act: what } }]];
export const REEL = {
  Quake: [
    ['notice', 0.55],
    ['wind', 1.55],
    ['strike', DRILL],
    ['recover', 3.2],
  ],
  'Tack tack tack': [
    ['wind', 0.7, { mode: 'tack' }],
    ['strike', 1.1, { mode: 'tack' }],
    ['recover', 1.9, { mode: 'tack' }],
  ],
  Walk: [['idle', STEP * 24, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 2.2]],
  Gasp: [['gasp', 1.0]],
  Panic: [['panic', 1.7]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 2.6, { hit: 1 }]],
  Disarmed: ACT('disarmed', 6),
  Surrender: ACT('surrender', 4),
  Helps: ACT('helps', 4),
  'Knocked out': [['die', 1.9]],
};
// Where the bump runs under the floor: round the outside, and up in front, behind whoever ran away from him.
const OUT = [0.6, 3.1],
  TRACK = new T.CatmullRomCurve3(
    [[0, 0], [-2.6, 1.6], [-4.8, -0.6], [-3.2, -4.0], [0.6, -4.7], [4.0, -2.8], [4.6, 0.9], [2.6, 3.5], OUT].map(
      ([x, z]) => V(x, 0, z),
    ),
    false,
    'centripetal',
  );
TRACK.arcLengthDivisions = 400;

export function makeActing(me) {
  weld(me);
  me.reel = REEL;
  const J = me.joints,
    all = J.all,
    live = (me.live = { dizzy: 0 }),
    KEEP = ['t', 'calm', 'p', 'burst', 'lost', 'yaw', 'plate', 'bump', 'orchard', 'under', 'px', 'py', 'pz'];
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    shove: 0,
    tx: 0,
    tz: 0,
    by: 0,
    bx: 0,
    bz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    jit: 1,
    ch: 0,
    lever: 0,
    dizzy: 0,
    burst: -1,
    lost: 0,
    under: 0,
    plate: 0,
    px: 0,
    py: 0,
    pz: 0,
    bump: -1,
    orchard: 0,
    fx: 0,
    fy: 0,
    frx: 0,
    r0: 0,
    sw0: 0,
    tl0: 0,
    r1: 0,
    sw1: 0,
    tl1: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    a0: 0,
    w0: 0.22,
    x1: 0,
    y1: 0,
    z1: 0,
    a1: 0,
    w1: 0.22,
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
    tipWas = 1,
    lostWas = 0,
    underWas = 0;
  const G = {
    by: spring(19, 0.18, 0.3, 0.35),
    rx: spring(11, 0.2, 0.3, 0.22),
    rz: spring(11, 0.2, 0.3, 0.22),
    t0: spring(12, 0.16, 0.4, 0.4),
    t1: spring(12.6, 0.16, 0.4, 0.4),
    fx: spring(9, 0.3, 0.3, 0.1),
    fy: spring(9, 0.3, 0.3, 0.1),
  };
  const feet = (o) => {
      for (const i of [0, 1]) for (const n in o) P[n + i] = typeof o[n] === 'function' ? o[n](i ? 1 : -1, i) : o[n];
    },
    pumps = (k, r0, r1) => {
      P.r0 = mix(P.r0, r0, k);
      P.r1 = mix(P.r1, r1, k);
    },
    tips = (k, a) => {
      P.tl0 = mix(P.tl0, a, k);
      P.tl1 = mix(P.tl1, a, k);
    };
  const hopUp = (s, t, h, d = 0.28) => {
    const u = (s - t) / d;
    if (u > 0 && u < 1) P.y += 4 * h * u * (1 - u);
  };
  // Boots up off the floor, kicking.
  const dangle = (k, t, amp = 1) => {
    for (const [i, s] of [
      [0, -1],
      [1, 1],
    ]) {
      P['y' + i] = mix(P['y' + i], 0.95 + 0.25 * amp * sin(t * 13 + s), k);
      P['z' + i] = mix(P['z' + i], 0.35 * amp * sin(t * 13 + s * 1.6), k);
      P['a' + i] = mix(P['a' + i], 0.3 + 0.35 * amp * sin(t * 13 + s * 2), k);
      P['x' + i] = mix(P['x' + i], 0.12 * s, k);
    }
  };

  // The boots skitter; the rest of him just happens to go along.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * SPEED,
      k = min(1, v / 1),
      u = t / (2 * STEP),
      A = (v * STEP) / 2;
    for (const i of [0, 1]) {
      const q = (((u + i / 2) % 1) + 1) % 1;
      if (q < 0.5) P['z' + i] = A * (1 - 4 * q);
      else {
        const s = (q - 0.5) * 2;
        P['z' + i] = mix(-A, A, ease(s));
        P['y' + i] = 0.2 * sin(PI * s) * k;
      }
    }
    P.bx = 0.16 * k * sin(t * 2.6);
    P.rz = -0.07 * k * sin(t * 2.6);
    P.rx = 0.05 * k;
    P.by = 0.1 * k;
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
    // Squats over his chisel. The pumps go left, right, left, right; every now and then one of them skips.
    P.by = -0.16;
    const w = t * 9.2,
      miss = beat(((t % 5.3) + 5.3) % 5.3, 3.0, 3.1, 3.3, 3.5);
    P.r0 = 0.5 + 0.5 * sin(w);
    P.r1 = 0.5 - 0.5 * sin(w + miss * 2.4);
    P.jit = 1 + 1.6 * miss;
    F.look = 0.3 * sin(t * 0.8);
    if (miss > 0.4) F.mood = 'stun';
    walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 6);
    if (f.mood) {
      F.mood = f.mood;
      P.rx -= f.lean * 0.5;
      P.rz += f.roll * 0.5;
      P.ry += f.look * 0.4;
      F.look = f.look;
    }
    if (k === 'notice') {
      const h = beat(p, 0.02, 0.14, 0.4, 0.8);
      hopUp(p, 0.04, 0.5, 0.42);
      pumps(h, 1, 1);
      P.jit = 1 - h + 1.8 * sm(0.5, 1, p);
      F.mood = p < 0.45 ? 'shock' : 'angry';
    } else if (k === 'laugh') laugh(t, p, F, calm);
    else if (k === 'gasp') {
      const a = beat(p, 0, 0.09, 0.62, 0.72);
      P.jit = (1 - a) * (1 + 2.5 * beat(p, 0.68, 0.76, 0.86, 1));
      hopUp(p, 0.01, 0.6, 0.3);
      pumps(a, 1, 1);
      tips(a, -0.35);
      P.by = 0.1 * a;
      F.mood = p < 0.7 ? 'shock' : 'chatter';
      F.brow = 0.9;
    } else if (k === 'panic') panic(t, p, F, calm);
    else if (k === 'fume') {
      P.jit = 2.6;
      pumps(1, 0.5 + 0.5 * sin(t * 26), 0.5 - 0.5 * sin(t * 26));
      F.mood = 'grit';
    } else if (k === 'wind') (mode === 'tack' ? aimIt : pogo)(t, p, F, calm);
    else if (k === 'strike') (mode === 'tack' ? tack : drill)(t, p, F, calm);
    else if (k === 'recover') (mode === 'tack' ? stuck : skewered)(t, p, F, calm);
    else if (k === 'ouch') {
      const h = beat(p, -0.02, 0.06, 0.24, 1),
        a = extra.from || 0;
      P.rx = -0.24 * h * cos(a);
      P.rz = -0.2 * h * sin(a);
      P.bz = -0.2 * h;
      tips(h, -0.5);
      pumps(h, 1, 1);
      P.jit = 1 + 2 * h;
      F.mood = 'stun';
    } else if (k === 'stun') dizzy(t, p, F, calm);
    else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? (() => {}))(t, p, F, calm);
    else if (k === 'die') die(t, p, F, calm);
    else if (k === 'sleep') {
      P.jit = 0.45;
      P.by = -0.25 + 0.05 * sin(t * 1.5);
      pumps(1, 0.2 + 0.2 * sin(t * 1.5), 0.2 - 0.2 * sin(t * 1.5));
      F.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      P.y = 0.6;
      dangle(1, t);
      tips(1, -0.5);
      F.mood = f.mood || 'shock';
    } else if (k === 'idle' && extra.calm && m < 0.01) fidget(t, F, calm);
    if (k === 'idle') {
      P.rx -= 0.12 * clamp01(flash);
      if (flash > 0.42) F.mood = 'stun';
    }
  }

  // ---- quake. Three hops on the chisel, each a good deal higher; then up, up, and he hangs there with a grin.
  function pogo(t, p, F, calm) {
    const s = p * 2.0,
      rev = sm(0, 0.3, s),
      fold = sm(0.25, 0.42, s);
    P.jit = 1 + 1.6 * rev;
    const w = t * 9.2 + 30 * s * s;
    pumps(rev, 0.5 + 0.5 * sin(w), 0.5 - 0.5 * sin(w));
    P.by = -0.35 * beat(s, 0.05, 0.25, 0.32, 0.42);
    dangle(fold, t, 0.5);
    for (const [a, h, d] of [
      [0.42, 0.55, 0.3],
      [0.74, 1.1, 0.42],
    ]) {
      hopUp(s, a, h, d);
      P.ch += 0.6 * beat(s, a + d - 0.05, a + d, a + d + 0.02, a + d + 0.09);
    }
    const up = clamp01((s - 1.2) / 0.8);
    P.y += 2.7 * (1 - (1 - up) ** 2.4);
    P.ch += 0.55 * beat(s, 1.13, 1.18, 1.2, 1.32);
    P.by -= P.ch * 0.6;
    P.rz = 0.05 * sin(s * 9) * fold * calm;
    P.yaw = 0.5 * up;
    P.under = 1;
    F.mood = s < 0.4 ? 'angry' : s < 1.2 ? 'manic' : 'smug';
    F.up = up > 0.5 ? -0.8 : 0;
    F.glow = 0.5 * up;
  }
  // Down he goes, turning; gone. A bump runs through the floor. And out, with something on his nose.
  function drill(t, p, F, calm) {
    const s = p * DRILL,
      w = t * 30;
    P.under = 1;
    P.jit = 2.4;
    pumps(1, 0.5 + 0.5 * sin(w), 0.5 - 0.5 * sin(w));
    dangle(1, t, 0.4);
    if (s < GO) {
      P.y = s < 0.14 ? mix(2.7, 0, (s / 0.14) ** 2) : mix(0, DOWN, ((s - 0.14) / (GO - 0.14)) ** 1.5);
      P.yaw = 0.5 + 12 * max(0, s - 0.14) ** 1.3;
      F.mood = 'bellow';
      F.brow = -1;
      F.glow = 1;
    } else if (s < POP) {
      P.y = DOWN;
      P.x = OUT[0] * 0;
      F.mood = 'manic';
      P.bump = (s - GO) / (POP - 0.18 - GO);
    } else {
      const a = s - POP,
        up = clamp01(a / 0.26),
        fall = clamp01((a - 0.26) / 0.34);
      P.plate = 1;
      P.x = OUT[0];
      P.z = OUT[1];
      P.y = up < 1 ? mix(DOWN, 1.9, 1 - (1 - up) ** 1.6) : mix(1.9, 0.02, fall ** 2);
      P.yaw = TAU - 3.6 * (1 - ease(clamp01(a / 0.34)));
      P.tz = 0.1 * sin(a * 9) * calm;
      F.mood = a < 0.62 ? 'bellow' : 'manic';
      P.bump = 1 + a;
      tips(up, -0.3);
    }
  }
  // He has a plate of the floor on his chisel, like an olive. His boots do not reach. He looks down at it, looks at you, wobbles, and shakes himself free.
  function skewered(t, p, F, calm) {
    const q = p * 3.2,
      s = q < 1.4 ? q : q + 0.6,
      wob = sm(0, 0.1, s) * (1 - sm(2.3, 2.5, s)),
      a = q * 5.6,
      hop = clamp01((s - 2.75) / 0.5),
      free = hop > 0;
    P.under = 1;
    P.bump = 2 + s;
    P.plate = 1;
    P.x = mix(OUT[0], 0, ease(hop));
    P.z = mix(OUT[1], 0, ease(hop));
    P.yaw = TAU;
    P.tx = 0.13 * cos(a) * wob * calm;
    P.tz = 0.15 * sin(a) * wob * calm;
    dangle(1 - sm(0.4, 0.95, hop), t, 1.1);
    P.jit = 1 + 2.6 * beat(s, 2.25, 2.45, 2.72, 2.8);
    P.by = -0.3 * beat(s, 2.4, 2.65, 2.72, 2.8) - 0.4 * beat(s, 3.24, 3.29, 3.33, 3.5);
    if (free) {
      P.plate = 2;
      P.px = OUT[0];
      P.pz = OUT[1];
      P.py = 0.2 - 0.62 * sm(3.1, 3.6, s) + 0.02;
      P.y = 1.7 * 4 * hop * (1 - hop);
    }
    const look = beat(s, 0.12, 0.26, 0.72, 0.84) + beat(s, 2.1, 2.2, 2.4, 2.5),
      you = beat(s, 0.8, 0.92, 1.3, 1.42);
    tips(wob, -0.35 + 0.15 * sin(a));
    F.mood =
      s < 0.2
        ? 'manic'
        : s < 0.82
          ? 'shock'
          : s < 0.92
            ? 'blink'
            : s < 1.3
              ? 'stun'
              : s < 2.25
                ? 'shock'
                : s < 3.2
                  ? 'grit'
                  : 'sniff';
    F.up = -1 * look;
    F.brow = look;
    P.rx = 0.2 * look - 0.05 * you;
    P.by += 0.06 * you;
  }

  // ---- tack tack tack: three stitches with the chisel, each further forward. The third one sits. The chisel stands still; now ALL the rattling is his.
  function aimIt(t, p, F, calm) {
    const a = sm(0, 0.5, p);
    P.rx = -0.16 * a;
    P.by = 0.28 * a;
    P.ch = 0.55 * a;
    P.jit = 1 + 1.5 * a;
    pumps(a, 1, 1);
    F.mood = p < 0.4 ? 'angry' : 'grit';
    F.up = -0.7 * a;
    void t;
    void calm;
  }
  const STITCH = [0.9, 1.9, 2.9];
  function tack(t, p, F) {
    const s = p * 1.1,
      n = max(0, min(2, floor(s / 0.34))),
      u = clamp01((s - n * 0.34) / 0.34),
      hit = beat(u, 0.5, 0.6, 0.72, 0.98),
      go = ease(clamp01(u / 0.55));
    P.z = mix(n ? STITCH[n - 1] : 0, STITCH[n], go);
    P.y = 0.7 * 4 * clamp01(u / 0.58) * (1 - clamp01(u / 0.58));
    P.under = 1;
    P.ch = 0.55 * (1 - clamp01(u / 0.5)) * (n || u > 0 ? 1 : 1) - 0.32 * (n === 2 && u > 0.55 ? 1 : hit);
    if (n < 2 && u > 0.72) P.ch = mix(P.ch, 0.55, sm(0.74, 1, u));
    P.by = -0.3 * (n === 2 && u > 0.55 ? 1 : hit);
    P.rx = 0.12 * hit;
    P.jit = 2;
    pumps(1, 1 - hit, 1 - hit);
    dangle(4 * clamp01(u / 0.58) * (1 - clamp01(u / 0.58)) * 0.6, t, 0.4);
    F.mood = 'bellow';
    F.brow = -1;
    F.glow = 0.5;
  }
  function stuck(t, p, F, calm) {
    const s = p * 1.9,
      on = 1 - snap(s, 1.05, 0.08),
      tug = beat(s, 0.35, 0.45, 0.55, 0.65) + beat(s, 0.75, 0.95, 1.02, 1.08),
      back = clamp01((s - 1.05) / 0.45);
    P.under = 1;
    P.z = mix(STITCH[2], 0, ease(back));
    P.y = 1.3 * 4 * back * (1 - back);
    P.ch = -0.32 * on - 0.42 * tug * on;
    P.by = (-0.3 + 0.42 * tug) * on - 0.4 * beat(s, 1.48, 1.53, 1.57, 1.8);
    P.jit = 1 + 3.4 * on * (1 - 0.5 * tug);
    P.rz = 0.09 * sin(t * 31) * on * (1 - tug) * calm;
    pumps(on, 0.5 + 0.5 * sin(t * 40), 0.5 - 0.5 * sin(t * 40));
    dangle(sin(PI * back), t);
    F.mood = s < 0.3 ? 'shock' : on ? (tug > 0.3 ? 'grit' : 'chatter') : s < 1.55 ? 'shock' : 'sniff';
    F.up = on && tug < 0.3 ? -0.8 : 0;
  }

  // When he laughs, he hops: on the chisel, tok, tok, tok, and the pumps clap along.
  function laugh(t, p, F, calm) {
    const on = sm(0, 0.08, p) * (1 - sm(0.92, 1, p)),
      u = (((t / 0.3) % 1) + 1) % 1,
      up = 4 * u * (1 - u);
    P.y = 0.42 * up * on;
    P.ch = 0.4 * (1 - up) * on * 0.8;
    P.by = -0.3 * (1 - up) * on;
    dangle(on, t, 0.6);
    P.rx = -0.12 * on;
    P.rz = 0.09 * sin((t / 0.3) * PI) * on * calm;
    pumps(on, 1 - up, 1 - up);
    tips(on, -0.25 * up);
    F.mood = 'haha';
    F.up = 0.3;
    P.under = 1;
  }
  // He runs, but the chisel is in the way: round and round it.
  function panic(t, p, F, calm) {
    const on = span(p, 0.03, 0.96, 0.05),
      a = t * 22;
    P.yaw = -TAU * ease(clamp01((p - 0.04) / 0.9)) * 2;
    P.ch = -0.1 * on;
    P.rx = 0.14 * on;
    P.rz = 0.12 * sin(t * 7) * on * calm;
    P.jit = 1 + 2 * on;
    feet({ y: (s) => 0.5 * max(0, sin(a + (s > 0 ? PI : 0))) * on, z: (s) => 0.4 * cos(a + (s > 0 ? PI : 0)) * on });
    P.by = 0.15 * on;
    tips(on, -0.55);
    pumps(on, 0.5 + 0.5 * sin(a), 0.5 - 0.5 * sin(a));
    F.mood = 'shock';
    F.look = sin(t * 9);
    F.brow = 1;
    P.under = 1;
  }
  // The rattle has lost its beat: long, slow swings round his chisel, the pumps hanging outwards, one coughs now and then.
  function dizzy(t, p, F, calm) {
    const on = sm(0, 0.07, p) * (1 - sm(0.88, 1, p)),
      a = t * 4.4;
    P.jit = 1 - 0.75 * on;
    P.rx = 0.2 * cos(a) * on * calm;
    P.rz = -0.2 * sin(a) * on * calm;
    P.bx = 0.3 * sin(a) * on;
    P.bz = 0.24 * cos(a) * on;
    P.ch = 0.35 * on;
    P.by = -0.12 * on;
    P.tl0 = mix(0, -0.75 + 0.25 * sin(a), on);
    P.tl1 = mix(0, -0.75 - 0.25 * sin(a), on);
    const c = beat((t * 1.3) % 1, 0.1, 0.2, 0.25, 0.5);
    pumps(on, 0.15 + 0.85 * c, 0.1);
    P.dizzy = on;
    F.mood = p < 0.15 ? 'stun' : 'dazed';
    F.look = sin(a) * on;
    F.up = cos(a) * on;
  }

  // ---- he wobbles on his plate. The lever. He slides off sideways and sits down; and for the first time in his life nothing rattles.
  const OFF = -1.7,
    SIT = 1.35;
  function disarmed(t, p, F, calm) {
    const s = p * 6,
      a = s * 5.6,
      on = 1 - sm(0.85, 0.95, s),
      hit = beat(s, 0.82, 0.88, 0.92, 1.1),
      fly = clamp01((s - 1.0) / 0.5),
      sit = snap(s, 1.44, 0.1),
      up = sm(4.75, 5.3, s),
      pf = beat(s, 2.85, 2.93, 3.0, 3.25),
      pf2 = beat(s, 3.3, 3.38, 3.45, 3.7),
      both = beat(s, 3.95, 4.05, 4.1, 4.3);
    P.plate = 3;
    P.px = OFF;
    P.pz = 0;
    P.py = 0.2;
    P.lost = s < 0.98 ? 0 : 1;
    P.lever = snap(s, 0.86, 0.1);
    tips(1, -0.35 + 0.15 * sin(a));
    if (s < 0.98) {
      P.plate = 1;
      P.x = OFF;
      P.tx = 0.13 * cos(a) * on * calm;
      P.tz = (0.15 * sin(a) * on + 0.1 * hit) * calm;
      dangle(1, t, 1.1);
      P.dizzy = on;
    } else {
      P.x = mix(OFF, SIT, ease(fly));
      P.y = 0.9 * 4 * fly * (1 - fly);
      dangle(1 - fly, t, 1.1);
      const low = -2.45 * sit * (1 - up);
      P.by = mix(low, 0, 0) + 0.22 * beat(s, 1.5, 1.6, 1.62, 1.74) + 0.18 * both;
      {
        const q = sit * (1 - up);
        for (const [i, d] of [
          [0, -1],
          [1, 1],
        ]) {
          P['z' + i] += 0.95 * q;
          P['a' + i] -= 0.75 * q;
          P['y' + i] += 0.05 * q;
          P['x' + i] += 0.25 * d * q;
          P['w' + i] += 0.25 * q;
        }
      }
      P.rz = -0.35 * sin(PI * fly) * calm;
      P.rx = -0.12 * sit * (1 - up) + 0.05 * up;
    }
    const hush = sm(1.45, 1.8, s) * (1 - 0.75 * sm(3.95, 4.15, s));
    P.jit = 1 + 1.5 * hit - hush * (1 + 0) + 2.2 * both + 0.25 * sm(5.4, 6, s);
    if (s >= 0.98) {
      const w = t * 9.2;
      P.r0 = mix(0.5 + 0.5 * sin(w), 0.02, hush);
      P.r1 = mix(0.5 - 0.5 * sin(w), 0.02, hush);
      P.r0 += 0.9 * pf + 0.8 * both;
      P.r1 += 0.9 * pf2 + 0.8 * both;
      tips(sm(1.45, 1.6, s), -0.18 - 0.15 * sm(4.3, 4.7, s));
      const tic = beat(s, 2.3, 2.35, 2.36, 2.44) + 0.8 * beat(s, 2.55, 2.6, 2.61, 2.69);
      P.by += 0.2 * tic;
      P.r0 += 0.35 * tic;
      P.r1 += 0.35 * tic; /* his seat still hops in the old beat, with nothing under it */
    }
    F.mood =
      s < 0.82
        ? 'dazed'
        : s < 1.8
          ? 'shock'
          : s < 2.7
            ? s < 2.2
              ? 'blink'
              : 'shock'
            : s < 3.9
              ? 'grit'
              : s < 4.35
                ? 'shock'
                : 'sniff';
    F.look =
      s < 0.82
        ? sin(a)
        : pf > 0.2
          ? -0.8
          : pf2 > 0.2
            ? 0.8
            : s > 4.35 && s < 5.3
              ? -1
              : s > 2.2 && s < 2.7
                ? 0.5 * sin(s * 12)
                : 0;
    F.up = s > 1.9 && s < 2.7 ? -0.9 : 0;
    F.brow = s > 1 ? 0.8 : 0;
    if (s > 4.4) P.ry = -0.45 * sm(4.4, 4.7, s);
  }
  // Quite still. One pump across his eyes, one across his mouth; they part by a hand, tremble, and go back up.
  function surrender(t, p, F, calm) {
    const s = p * 4,
      on = sm(0.12, 0.5, s),
      open = sm(1.5, 1.8, s) * (1 - snap(s, 2.1, 0.1)) + sm(2.45, 2.75, s),
      away = sm(3.0, 3.8, s),
      k = on * (1 - away),
      bouts = (x) =>
        (beat(x, 0.55, 0.62, 0.92, 1.0) +
          beat(x, 1.22, 1.28, 1.44, 1.5) +
          0.8 * beat(x, 2.14, 2.2, 2.42, 2.48) +
          0.5 * beat(x, 2.85, 2.9, 3.0, 3.06)) *
        (1 - away) *
        calm,
      bout = bouts(s),
      tr = bouts(s - 0.04);
    P.plate = 3;
    P.px = OFF;
    P.pz = 0;
    P.py = 0.2;
    P.lost = 1;
    P.lever = 1;
    P.x = SIT;
    P.jit = 0;
    pumps(1, 0.02, 0.02);
    P.sw0 = k;
    P.sw1 = k;
    P.tl0 = 1.86 * k;
    P.tl1 = (1.2 - 0.62 * open) * k;
    P.tl0 += 0.2 * open * k;
    P.r0 = 0.55 * k;
    P.r1 = 0.55 * k;
    for (const i of [0, 1]) P['tl' + i] += 0.04 * sin(t * 63 + i * 2) * tr;
    P.r0 += 0.1 * abs(sin(t * 31)) * tr;
    P.r1 += 0.1 * abs(cos(t * 31)) * tr;
    P.rz = 0.024 * sin(t * 63) * bout;
    P.by = -0.32 * k;
    P.rx = 0.06 * k;
    feet({ w: 0.22 - 0.3 * k, x: (d) => -0.18 * d * k });
    F.mood = s < 0.45 ? 'shock' : s < 1.5 ? 'blink' : away > 0.6 ? 'sniff' : 'shock';
    F.brow = 1;
    F.look = open > 0.5 && away < 0.3 ? 0.8 * sin(s * 8) : 0;
    F.up = 0.2 * open;
  }
  // Later, in the orchard. He leans, he rattles, it rains golden nuts. He has never been so useful just by being himself.
  function helps(t, p, F, calm) {
    const a = p * TAU;
    P.orchard = 1;
    P.x = -0.55;
    const u = (p * 8) % 1,
      big = floor(p * 8) % 4 === 3 ? 1.5 : 1,
      back = beat(u, 0.5, 0.82, 0.9, 1) * (floor(p * 8 + 1) % 4 === 3 ? 1.5 : 1),
      shove = beat(u, 0, 0.16, 0.24, 0.6) * big;
    P.shove = beat(u, 0.14, 0.24, 0.3, 0.85) * big; // a shove with the shoulder for every nut
    P.rz = 0.17 + 0.07 * shove - 0.09 * back;
    P.bx = -0.3 - 0.16 * shove + 0.22 * back;
    P.by -= 0.1 * back;
    P.a1 = 0.32 * shove;
    P.r1 = 0;
    tips(shove, -0.22);
    P.jit = 1.5 + 0.7 * sin(a * 2);
    const w = p * TAU * 6;
    pumps(1, 0.5 + 0.5 * sin(w), 0.5 - 0.5 * sin(w));
    P.ry = 0.12;
    P.z0 = 0.25;
    P.x1 = 0.25;
    F.mood = p > 0.4 && p < 0.55 ? 'haha' : p > 0.8 && p < 0.84 ? 'blink' : 'chuckle';
    F.look = 0.7 * sin(a);
    F.up = 0.8 * cos(a);
    F.brow = 0.6;
    void t;
    void calm;
  }
  function die(t, p, F, calm) {
    const s = p * 1.9,
      c = sm(0, 0.52, s);
    P.jit = 1 + 5 * c;
    pumps(1, abs(sin(s * 30)), abs(cos(s * 34)));
    tips(c, -0.4 * abs(sin(s * 11)));
    P.by = 0.2 * c;
    P.rz = 0.1 * sin(s * 24) * c * calm;
    F.mood = s < 0.2 ? 'shock' : 'ko';
    F.glow = c;
    void t;
    if (s > 0.55) {
      P.burst = s - 0.55;
      P.jit = 0;
      P.rz = 0;
      P.by = 0;
      P.under = 0;
    }
  }

  // Two small stories: he wants to hold still, just once, and does it; one second; then it all comes out at once. And both pumps come up together, which is wrong, and he sorts them out with his eyes.
  function fidget(t, F, calm) {
    const a = now(t, 8, 3.9, 0.3),
      h = now(t, 8, 3.0, 4.6);
    if (a >= 0) {
      const s = a * 3.9,
        still = sm(0.2, 0.9, s) * (1 - snap(s, 2.35, 0.05)),
        boom = beat(s, 2.35, 2.42, 2.75, 3.3);
      P.jit = (1 - still) * (1 + 4.5 * boom);
      pumps(still, 0.03, 0.03);
      if (boom > 0) pumps(boom, abs(sin(s * 33)), abs(cos(s * 33)));
      hopUp(s, 2.36, 0.75, 0.34);
      {
        const a1 = beat(s, 1.0, 1.24, 1.36, 1.42),
          a0 = beat(s, 1.56, 1.84, 1.98, 2.04);
        P.r1 += 0.75 * a1;
        P.r0 += 0.85 * a0;
        F.look = 0.9 * (sm(1.2, 1.26, s) - sm(1.5, 1.56, s)) - 0.9 * (sm(1.82, 1.88, s) - sm(2.1, 2.16, s));
      }
      /* he stands still; one pump creeps up behind his back, a look and it ducks; then the other */ P.by =
        0.1 * still - 0.3 * beat(s, 2.68, 2.72, 2.78, 3.0);
      P.rz = 0.12 * sin(s * 27) * boom * calm;
      F.mood =
        s < 0.9
          ? 'grit'
          : s < 1.2
            ? 'blink'
            : s < 1.5
              ? 'angry'
              : s < 1.82
                ? 'smug'
                : s < 2.1
                  ? 'angry'
                  : s < 2.36
                    ? 'stun'
                    : s < 3.2
                      ? 'chatter'
                      : 'sniff';
      F.up = s > 2.1 && s < 2.36 ? -0.6 : 0;
    } else if (h >= 0) {
      const s = h * 3.0,
        on = span(h, 0, 1, 0.05),
        both = 0.5 + 0.5 * sin(s * 11),
        q = s < 1.2 ? both : 0;
      pumps(
        on,
        s < 1.2 ? both : s < 1.75 ? 1 : mix(1, 0.5 + 0.5 * sin(t * 9.2), sm(1.75, 2.0, s)),
        s < 1.2 ? both : s < 1.75 ? 1 - sm(1.3, 1.7, s) : mix(0, 0.5 - 0.5 * sin(t * 9.2), sm(1.75, 2.0, s)),
      );
      P.by = 0.14 * q * on;
      P.jit = 1 - 0.8 * beat(s, 1.2, 1.25, 1.7, 1.8);
      F.mood = s < 0.4 ? 'idle' : s < 1.2 ? 'stun' : s < 1.8 ? 'angry' : 'smug';
      F.look = s > 0.4 && s < 1.2 ? (s % 0.5 < 0.25 ? -0.9 : 0.9) : s > 1.2 && s < 1.8 ? 0.9 : 0;
      F.up = 0.5;
    }
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    v = V(),
    w = V(),
    hip = V(),
    ank = V(),
    kn = V(),
    fw = V(),
    M = new T.Matrix4(),
    N = new T.Matrix4(),
    Q = new T.Quaternion(),
    one = V(1, 1, 1),
    Y = V(0, 1, 0),
    rest = Object.fromEntries(Object.entries(J).map(([n, j]) => [n, j.position.clone()])),
    jt = V();
  // Tips over the edge of the plate he stands on.
  function tilt(rx, ry, rz) {
    const px = rz < 0 ? HALF : -HALF,
      pz = rx > 0 ? HALF : -HALF;
    J.stand.quaternion.setFromEuler(e.set(rx, 0, rz, 'XYZ'));
    v.set(-px, 0, -pz).applyQuaternion(J.stand.quaternion);
    v.x += px;
    v.z += pz;
    J.stand.quaternion.premultiply(Q.setFromAxisAngle(Y, ry));
    v.applyAxisAngle(Y, ry);
    J.stand.position.set(v.x + P.x, v.y + P.y, v.z + P.z);
  }
  function apply() {
    const t = P.t,
      burst = P.burst >= 0,
      jit = P.jit * P.calm;
    for (const n in J) {
      J[n].position.copy(rest[n]);
      if (n !== 'key') {
        J[n].quaternion.identity();
        J[n].scale.setScalar(1);
      }
    }
    tilt(P.tx, P.yaw, P.tz);
    if (P.plate === 1) J.stand.position.y += 0.02;
    jt.set(0.026 * sin(t * 71), 0.024 * sin(t * 113 + 1), 0.018 * sin(t * 83 + 2)).multiplyScalar(jit);
    const body = J.body;
    body.position.set(P.bx + jt.x, WAIST + P.by + G.by.x * 0.5 + jt.y, P.bz + jt.z);
    const jr = 0.012 * jit * sin(t * 67 + 0.5);
    body.rotation.set(P.rx + G.rx.x * 0.5, P.ry, P.rz + G.rz.x * 0.5 + jr);
    // the face plate takes no part in it
    J.front.position.x -= jt.x - G.fx.x * 0.4;
    J.front.position.y -= jt.y - G.fy.x * 0.4;
    J.front.rotation.z = -jr;
    J.chisel.position.y = P.ch - P.by * (P.under || P.ch ? 1 : 0.6) - G.by.x * 0.5 * (P.under ? 1 : 0.6);
    J.chisel.position.y = max(-0.75, min(0.7, J.chisel.position.y));
    J.lever.rotation.z = 1.9 * P.lever;
    for (const i of [0, 1]) {
      const s = i ? 1 : -1,
        n = i ? 'L' : 'R',
        sw = P['sw' + i],
        j = J['arm' + n];
      j.rotation.y = (-s * PI * sw) / 2;
      const ti = P['tl' + i] + G['t' + i].x * 0.6 * (1 - sw);
      J['pump' + n].rotation.set(0, 0, s * ti * (1 - sw), 'XYZ');
      if (sw > 0) {
        J['pump' + n].rotation.set(ti * sw, 0, s * ti * (1 - sw));
      }
      J['rod' + n].position.y = 0.6 * max(0, min(1, P['r' + i]));
    }
    body.updateMatrix();
    for (const i of [0, 1]) {
      const s = i ? 1 : -1,
        n = i ? 'L' : 'R',
        foot = J['foot' + n],
        th = J['thigh' + n],
        sh = J['shin' + n],
        a = P['a' + i];
      foot.position.set(s * FEET[0] + P['x' + i], P['y' + i], FEET[1] + P['z' + i]);
      foot.quaternion.setFromEuler(e.set(a, s * P['w' + i], 0, 'YXZ'));
      foot.position.y += max(0, a < 0 ? 0.6 * -sin(a) : 0.97 * sin(a));
      hip.set(s * HIP[0], HIP[1], HIP[2]).applyMatrix4(body.matrix);
      ank.set(0, ANKLE, 0).applyQuaternion(foot.quaternion).add(foot.position);
      v.copy(ank);
      reach(hip, ank, THIGH, SHIN, w.set(s * 0.8, 0.25, 0.7), kn);
      foot.position.add(w.subVectors(ank, v));
      fw.set(s * 0.35, 0, 1);
      th.position.copy(hip);
      stand(th, v.subVectors(hip, kn), fw);
      sh.position.copy(kn);
      stand(sh, v.subVectors(kn, ank), fw);
    }
    J.stand.visible = P.y > DOWN + 0.02;
    // chisel and plate, on him or left behind
    J.slab.visible = P.plate > 0;
    J.stand.updateMatrix();
    if (P.plate === 1) {
      J.slab.position.copy(v.set(0, 0.19, 0).applyMatrix4(J.stand.matrix));
      J.slab.quaternion.copy(J.stand.quaternion);
    } else if (P.plate) {
      J.slab.position.set(P.px, P.py, P.pz);
      J.slab.rotation.y = 0;
    }
    if (P.lost) putInAll(J.chisel, all, M.compose(v.set(P.px, 0.14 - TIP, P.pz), Q.identity(), one));
    ground();
    orchard();
    me.lid.visible = P.under > 0;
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
  // Broken floor: a ring where he went in, a bump that runs, a ring where he comes out. Slabs come up, tilt, and lie down again.
  const p0 = V();
  function ground() {
    const m = me.slabs,
      b = P.bump,
      s = S.phase === 'strike' && !S.mode ? S.p * DRILL : -1,
      go = s >= 0 || b >= 2;
    m.visible = go;
    if (!go) return;
    const hid = (i) => m.setMatrixAt(i, M.makeScale(0.0001, 0.0001, 0.0001).setPosition(0, 0.05, 0));
    const ringAt = (i, n, x, z, r, k, q) => {
      const a = (i / n) * TAU + q,
        up = k;
      v.set(x + cos(a) * r, -0.2 + 0.42 * up, z + sin(a) * r);
      M.compose(v, Q.setFromEuler(e.set(0, -a, 0.62 * up, 'YXZ')), w.setScalar(up > 0.01 ? 1 : 0.0001));
    };
    for (let i = 0; i < 7; i++) {
      const k = s >= 0 ? sm(0.14, 0.3, s) * (1 - sm(1.1, 1.5, s)) : 0;
      ringAt(i, 7, 0, 0, 1.75, k, 0.2);
      m.setMatrixAt(i, M);
    }
    for (let i = 7; i < 14; i++) {
      const tell = s >= 0 ? sm(POP - 0.5, POP - 0.2, s) * (0.16 + 0.12 * sin(s * 58 + i * 2.1)) : 0,
        k = s >= 0 ? max(tell, sm(POP - 0.12, POP + 0.05, s)) : 1 - sm(3.0, 3.5, b - 2);
      ringAt(i - 7, 7, OUT[0], OUT[1], 2.05, k, 0.5);
      m.setMatrixAt(i, M);
    }
    for (let i = 14; i < SLABS; i++) {
      if (s < GO || s > POP) {
        hid(i);
        continue;
      }
      const lag = ((i - 14) >> 1) * 0.035,
        u = b - lag,
        o = (i % 2 ? 1 : -1) * 0.52,
        k = u <= 0 || u > 1 ? 0 : (0.95 + 0.4 * u) * (1 - ((i - 14) >> 1) * 0.22) * (1 - sm(0.97, 1, u));
      TRACK.getPointAt(clamp01(u), p0);
      const d = TRACK.getTangentAt(clamp01(u)),
        a = Math.atan2(d.x, d.z);
      v.set(p0.x + cos(a) * o, -0.16 + 0.95 * k + 0.05 * k * sin(P.t * 60 + i), p0.z - sin(a) * o);
      M.compose(
        v,
        Q.setFromEuler(e.set(((i - 14) >> 1 ? 0.3 : -0.6) * k, a, (o > 0 ? -0.62 : 0.62) * k, 'YXZ')),
        w.setScalar(k > 0.01 ? 1.12 + 0.2 * clamp01(u) : 0.0001),
      );
      m.setMatrixAt(i, M);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  // The tree shakes with him; nuts drop into the two baskets by turns.
  function orchard() {
    const on = P.orchard > 0;
    J.tree.visible = J.chum0.visible = J.chum1.visible = me.nuts.visible = on;
    if (!on) return;
    const t = P.t,
      a = P.p * TAU;
    J.tree.position.y = rest.tree.y + 0.05 * P.shove;
    J.tree.rotation.z = 0.05 + 0.055 * P.shove + 0.012 * sin(t * 47) * P.calm;
    J.tree.rotation.x = 0.01 * sin(t * 41) * P.calm;
    me.chums.forEach((m, i) => {
      const j = J['chum' + i],
        q = (P.p * 4 + (i ? 0.5 : 0)) % 1,
        c = beat(q, 0.56, 0.6, 0.64, 0.85);
      j.position.set(
        TREE[0] + (i ? 0.95 : -0.5),
        0.45 - 0.1 * c + 0.12 * max(0, sin(a * 4 + i * 2)),
        TREE[1] + (i ? 2.4 : 2.7),
      );
      j.rotation.set(0, (i ? 0.25 : -0.1) + 0.12 * sin(a + i), 0.05 * sin(a * 2 + i));
      j.scale.y = 1 - 0.14 * c;
    });
    for (let i = 0; i < NUTS; i++) {
      const k = i % 2,
        q = (P.p * 4 + (k ? 0.5 : 0)) % 1,
        own = floor(i / 2),
        turn = floor(P.p * 4 + (k ? 0.5 : 0)) % 4 === own;
      if (!turn) {
        M.makeScale(0.0001, 0.0001, 0.0001).setPosition(TREE[0], 5.6, TREE[1]);
        me.nuts.setMatrixAt(i, M);
        continue;
      }
      const f = clamp01((q - 0.1) / 0.48),
        c = J['chum' + k].position,
        x0 = TREE[0] + (k ? 1.1 : -0.9),
        y0 = 5.2,
        z0 = TREE[1] + 1.1;
      v.set(mix(x0, c.x, f), f < 1 ? mix(y0, 1.15, f * f) : c.y + 0.72, mix(z0, c.z, f));
      M.compose(
        v,
        Q.setFromEuler(e.set(1.2 + 7 * f, 2 * f, 0.4)),
        w.setScalar(q < 0.1 ? q * 10 : q > 0.88 ? max(0.0001, (1 - q) / 0.12) : 1),
      );
      me.nuts.setMatrixAt(i, M);
    }
    me.nuts.instanceMatrix.needsUpdate = true;
  }
  const fly = pieces(J, all, [
    ['body', [0, 1.6, 0], 1.0, [0, 5, -1.6], [1.57, 0.2, 0]],
    ['front', [0, 0, 0.1], 0.3, [0.6, 9, 4.2], [-1.5, 0, 0.3]],
    ['chisel', [0, -0.9, 0], 0.5, [-1.6, 8, 2.6], [1.45, 0.5, 0]],
    ['lever', [0, 0.2, 0], 0.2, [-3.6, 9, 1], [1, 0, 1]],
    ...[
      [1, 'L'],
      [-1, 'R'],
    ].flatMap(([s, n]) => [
      ['arm' + n, [0, 0, 0], 0.25, [s * 2.2, 8, 2.8], [0.5, 0.5, 0]],
      ['pump' + n, [0, 0.2, 0], 0.45, [s * 4.4, 7 + s, -1.4], [1.57, 0, s * 0.6]],
      ['rod' + n, [0, 1.1, 0], 0.4, [s * 3.6, 10 - s, 1.6], [1.57, 0, -s * 0.9]],
      ['thigh' + n, [0, -0.5, 0], 0.35, [s * 2.4, 6, -3.2], [1.57, s, 0]],
      ['shin' + n, [0, -0.5, 0], 0.35, [s * 3.2, 6 + s, 3.0], [1.57, -0.5 * s, 0]],
      ['foot' + n, [0, 0.35, 0.1], 0.4, [s * 4.6, 4.5 - s, 0.6], [0, s, s > 0 ? 0 : PI]],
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
        !old.plate &&
        !P.plate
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
  let seen = 0,
    rumble = 0;
  function tick(dt, camera) {
    void camera;
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        fx = me.fx;
      J.stand.updateWorldMatrix(true, false);
      here
        .set(P.bx, WAIST + P.by, P.bz)
        .applyMatrix4(J.stand.matrixWorld)
        .divideScalar(size);
      J.stand.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && here.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(here).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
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
      was.copy(here);
      acc.applyQuaternion(turned);
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 12 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      const a = acc.multiplyScalar(P.calm),
        q = P.sw0 > 0 ? 0 : 1;
      run(G.by, dt, P.by);
      run(G.rx, dt, P.rx, -a.z * 0.03);
      run(G.rz, dt, P.rz, a.x * 0.03);
      run(G.t0, dt, P.tl0 * q, a.x * 0.05 + a.y * 0.02);
      run(G.t1, dt, P.tl1 * q, -a.x * 0.05 + a.y * 0.02);
      run(G.fx, dt, 0, -a.x * 0.05);
      run(G.fy, dt, 0, -a.y * 0.05);
      const X = P.x,
        Z = P.z,
        tip = P.y; // the chisel: chips where it bites
      const inIt = P.under && tip < 0.05;
      if (inIt && !tipWas && P.burst < 0) {
        fx?.emit('chips', { on: all, at: [X, 0.1, Z], n: 6, speed: 4 });
        fx?.emit('puff', { on: all, at: [X, 0.08, Z], n: 6, r: 0.24, speed: 2.4 });
        if (S.phase !== 'laugh') fx?.emit('sparks', { on: all, at: [X, 0.1, Z], n: 6, speed: 4 });
        G.by.v -= 1.6;
      }
      tipWas = inIt ? 1 : 0;
      if (S.phase === 'strike' && !S.mode) {
        const s = S.p * DRILL;
        if ((rumble += dt) > 0.07) {
          rumble = 0;
          if (s > 0.14 && s < GO + 0.1) {
            fx?.emit('puff', { on: all, at: [0, 0.1, 0], n: 5, r: 0.4, speed: 4 });
            fx?.emit('chips', { on: all, at: [0, 0.2, 0], n: 3, speed: 5 });
          } else if (P.bump > 0 && P.bump < 1) {
            TRACK.getPointAt(clamp01(P.bump), p0);
            fx?.emit('puff', { on: all, at: [p0.x, 0.15, p0.z], n: 3, r: 0.32, speed: 1.8 });
            fx?.emit('chips', { on: all, at: [p0.x, 0.6, p0.z], n: 1, speed: 3 });
          }
          if (s > POP - 0.5 && s < POP) {
            fx?.emit('puff', { on: all, at: [OUT[0], 0.1, OUT[1]], n: 2, r: 0.24, speed: 2.6 });
            fx?.emit('chips', { on: all, at: [OUT[0], 0.25, OUT[1]], n: 2, speed: 3 });
          }
        }
      }
      const under = P.y < -3;
      if (!under && underWas && S.phase === 'strike') {
        fx?.emit('slam', { on: all, at: [OUT[0], 0.03, OUT[1]], r: 2.3 });
        fx?.emit('chips', { on: all, at: [OUT[0], 0.3, OUT[1]], n: 12, speed: 8 });
        fx?.emit('puff', { on: all, at: [OUT[0], 0.2, OUT[1]], n: 9, r: 0.45, speed: 4.5 });
      }
      underWas = under;
      const high = P.y > 0.15;
      if (!high && airWas && !under && !P.under) {
        G.by.v -= 2.4;
        fx?.emit('puff', { on: all, at: [X, 0.05, Z], n: 5, r: 0.22, speed: 1.6 });
      }
      airWas = high;
      if (P.lost && !lostWas && S.p < 0.3) {
        fx?.emit('sparks', { on: all, at: [OFF - 0.9, 2.2, 0.3], n: 14, speed: 5 });
        fx?.emit('clink', { on: all, at: [OFF - 1, 2.2, 0.4], dir: [-1, 0, 0.4], r: 0.5 });
      }
      lostWas = P.lost;
      if (P.burst >= 0 && burstWas < 0)
        fx?.emit('blast', { on: J.stand, at: [0, 3.6, 0], r: 1.6, colors: ['red', 'blue', 'brass', 'yellow'] });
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
      G.rx.v += 2.2 * z * power;
      G.rz.v -= 2.2 * x * power;
      G.t0.v += 4 * power;
      G.t1.v -= 4 * power;
    },
  };
}
