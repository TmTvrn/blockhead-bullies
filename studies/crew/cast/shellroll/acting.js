// How shellroll moves: a snail with nerves. Two states: a cube under a shell (feet on the floor), and a wheel (`P.tuck`
// 1: legs folded into the hollow, all knuckles at one seventh of a turn).
// `stand` turns about the middle of the wheel, so rolling is honest: as far as he turns, so far he goes.
// `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs
// run.
import * as T from 'three';
import { ease, clamp01, mix } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { weld } from '../../kit/weld.js';
import { ANKLE, APO, FACE as DEEP, FEET, H, HIP, LINK, MID, RIM, SIDE } from './model.js';
import { V, stand, flight, slide, putInAll, pieces, ramp } from '../../kit/acting/pieces.js';
import { matrixIn } from '../../kit/joints.js';
import { springOf as spring, run } from '../../kit/springs.js';
const { floor, hypot } = Math,
  TAU = 2 * PI,
  NONE = Object.freeze({}),
  snap = (s, t, d = 0.1) => ease((s - t) / d);
const STEP = 0.3,
  SPEED = 1.7,
  HUB = LINK - DEEP,
  UP = RIM - MID; // HUB: where the wheel's middle is, behind his feet; UP: how much higher it lies when he rolls

export const CARD = {
  name: 'Shellroll',
  line: 'So shy that hiding is his attack: he rolls himself up, shuts his eyes and hopes for the best.',
  weapon:
    'Rolls himself into a wheel and thunders once round the floor. His face comes by at every turn, and likes it less every time',
  tool: 'When he unrolls and peeks out, hit the square head of the brass pin at his nape from the side: the shell rolls off without him',
  helps: 'His shell on its back is a cradle, and he rocks it with one boot',
  pace: 0.73,
  size: [2.0, 2.8, 15],
};
const ACT = (what, s) => [['act', s, { extra: { act: what } }]];
export const REEL = {
  'Roll up': [
    ['notice', 0.6],
    ['wind', 2.2],
    ['strike', 3.6],
    ['recover', 4.4],
  ],
  'Cold shoulder': [
    ['wind', 1.0, { mode: 'turn' }],
    ['strike', 0.5, { mode: 'turn' }],
    ['recover', 1.8, { mode: 'turn' }],
  ],
  Walk: [['idle', STEP * 12, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 2.4]],
  Gasp: [['gasp', 0.9]],
  Panic: [['panic', 1.8]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 2.4, { hit: 1 }]],
  Disarmed: ACT('disarmed', 6),
  Surrender: ACT('surrender', 4),
  Helps: ACT('helps', 4),
  'Knocked out': [['die', 1.9]],
};
// The six knuckles in degrees, nape first. At rest the hood is wide open, like the crest of a wave: only rolled up is
// it a ring.
const K0 = 63.78,
  K = 46.49,
  SHELL = {
    hood: [20, 45, 35, 35, 28, 26],
    shut: [K0, K, K, K, K, K],
    tight: [14, 52, 44, 42, 38, 34],
    proud: [24, 36, 32, 30, 26, 22],
    stretch: [36, 32, 28, 26, 24, 22],
    slack: [28, 44, 36, 34, 30, 26],
    lid: [K0, K, K, K, K, 64],
    cradle: [K0, K, K, K, K, K],
  };

// Once round the floor, starting where he stands, ending in front of the middle. Then as many turns as that is long,
// and a quarter: nose down.
const TRACK = (() => {
    const c = new T.CatmullRomCurve3(
      [
        [0, HUB],
        [0, 1.6],
        [2.1, 3.9],
        [4.2, 2.0],
        [4.1, -1.5],
        [1.7, -4.0],
        [-1.7, -4.1],
        [-4.1, -1.6],
        [-3.9, 1.8],
        [-1.6, 3.0],
        [0.2, 1.5],
      ].map(([x, z]) => V(x, 0, z)),
      false,
      'centripetal',
    );
    c.arcLengthDivisions = 600;
    return c;
  })(),
  LONG = TRACK.getLength(),
  TURNS = Math.round((LONG / RIM - PI / 2) / TAU) * TAU + PI / 2;
const YAWS = (() => {
    const l = [];
    let a = 0;
    for (let i = 0; i <= 200; i++) {
      const t = TRACK.getTangentAt(i / 200),
        n = Math.atan2(t.x, t.z);
      a += ((((n - a + PI) % TAU) + TAU) % TAU) - PI;
      l.push(a);
    }
    return l;
  })(),
  yawAt = (u) => {
    const x = clamp01(u) * 200,
      i = min(199, floor(x));
    return mix(YAWS[i], YAWS[i + 1], x - i);
  };

export function makeActing(me) {
  weld(me);
  me.reel = REEL;
  const J = me.joints,
    all = J.all,
    live = (me.live = { dizzy: 0 }),
    KEEP = ['t', 'calm', 'p', 'burst', 'lost', 'clear', 'chums', 'yaw', 'spin'];
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    spin: 0,
    lean: 0,
    by: 0,
    bz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    tuck: 0,
    shake: 0,
    kick0: 0,
    kick1: 0,
    dizzy: 0,
    burst: -1,
    lost: 0,
    clear: 0,
    chums: 0,
    pin: -1,
    sx: 0,
    sy: 0,
    sz: 0,
    sr: 0,
    sw: 0,
    sl: 0,
    k0: 0,
    k1: 0,
    k2: 0,
    k3: 0,
    k4: 0,
    k5: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    a0: 0,
    w0: 0.3,
    x1: 0,
    y1: 0,
    z1: 0,
    a1: 0,
    w1: 0.3,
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
    pinWas = -1,
    rollWas = 0;
  const kWas = [0, 0, 0, 0, 0, 0];
  const G = { by: spring(18, 0.2, 0.3, 0.3), rx: spring(11, 0.22, 0.3, 0.22), rz: spring(11, 0.22, 0.3, 0.22) },
    KS = [0, 1, 2, 3, 4, 5].map((i) => spring(26 - i * 1.8, 0.16, 0.4, 0.3));
  // The shell goes into a shape, k of the way. `wave`: plate after plate, from the tail to the nape: click, click,
  // click.
  const shell = (name, k = 1, wave = 0) => {
      SHELL[name].forEach((v, i) => {
        const q = wave ? clamp01(k * (1 + 5 * wave) - (5 - i) * wave) : clamp01(k);
        P['k' + i] = mix(P['k' + i], (v * PI) / 180, wave ? ease(q) : q);
      });
    },
    feet = (o) => {
      for (const i of [0, 1]) for (const n in o) P[n + i] = typeof o[n] === 'function' ? o[n](i ? 1 : -1, i) : o[n];
    };
  const hopUp = (s, t, h, d = 0.28) => {
    const u = (s - t) / d;
    if (u > 0 && u < 1) P.y += 4 * h * u * (1 - u);
  };
  const wheel = (k = 1) => {
    P.tuck = max(P.tuck, k);
    P.y += UP * k;
    shell('shut', k);
  };

  // Tiptoe: heels up, tiny quick steps; the last plate clicks behind him.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * SPEED,
      k = min(1, v / 1),
      u = t / (2 * STEP),
      A = min(0.42, (v * STEP) / 2);
    for (const i of [0, 1]) {
      const q = (((u + i / 2) % 1) + 1) % 1;
      if (q < 0.5) P['z' + i] = A * (1 - 4 * q);
      else {
        const s = (q - 0.5) * 2;
        P['z' + i] = mix(-A, A, ease(s));
        P['y' + i] = 0.3 * sin(PI * s) * k;
      }
      P['a' + i] = 0.42 * k;
    }
    P.by = 0.16 * k + 0.05 * k * abs(sin(TAU * u));
    P.rx = 0.08 * k;
    P.rz = 0.05 * k * sin(TAU * u);
    P.k5 += 0.1 * k * abs(sin(TAU * u));
    P.k0 -= 0.12 * k;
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
    const F = { mood: 'idle', look: 0, up: 0, brow: 0.6, glow: 0 },
      calm = reduce ? 0.35 : 1;
    P.calm = calm;
    P.t = t;
    P.p = p;
    P.F = F;
    shell('hood');
    // Every few seconds he hears something: click, one notch tighter, eyes left, eyes right. Then nothing was there.
    const u = ((t % 4.6) + 4.6) % 4.6,
      ear = snap(u, 2.0, 0.08) * (1 - ramp(3.6, 4.1, u));
    shell('tight', ear);
    P.by = 0.025 * sin(t * 2.4) * calm - 0.12 * ear;
    feet({ w: 0.3 + 0.12 * ear });
    F.look = ear > 0.4 ? (u < 2.7 ? -0.9 : u < 3.4 ? 0.9 : 0) : 0.25 * sin(t * 0.7);
    F.mood = ear > 0.4 ? 'blink' : 'idle';
    if (ear > 0.4) F.mood = u < 2.25 ? 'shock' : 'sniff';
    walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 7);
    if (f.mood) {
      F.mood = f.mood;
      P.rx -= f.lean * 0.5;
      P.rz += f.roll * 0.5;
      P.ry += f.look * 0.3;
      F.look = f.look;
    }
    if (k === 'notice') {
      const h = beat(p, 0.0, 0.1, 0.5, 0.9);
      hopUp(p, 0.03, 0.55, 0.4);
      shell('tight', h);
      P.k5 += 0.25 * h;
      feet({ w: 0.3 + 0.25 * h });
      F.mood = 'shock';
      F.brow = 1;
      P.shake = h;
    } else if (k === 'laugh') laugh(t, p, F, calm);
    else if (k === 'gasp') {
      const a = beat(p, 0, 0.1, 0.65, 1);
      hopUp(p, 0.02, 0.7, 0.4);
      shell('tight', a, 0.12);
      P.by = -0.2 * a * (p > 0.42 ? 1 : 0.2);
      feet({ w: 0.3 + 0.35 * a, x: (s) => -0.16 * s * a });
      F.mood = p < 0.45 ? 'shock' : 'blink';
      F.brow = 1;
      P.shake = a * 0.8;
    } else if (k === 'panic') panic(t, p, F, calm);
    else if (k === 'fume') {
      shell('tight');
      P.shake = 1;
      for (let i = 0; i < 6; i++) P['k' + i] += 0.07 * sin(t * 40 + i * 2);
      F.mood = 'grit';
    } else if (k === 'wind') (mode === 'turn' ? sulk : rollUp)(t, p, F, calm);
    else if (k === 'strike') (mode === 'turn' ? whip : roll)(t, p, F, calm);
    else if (k === 'recover') (mode === 'turn' ? sorry : peek)(t, p, F, calm);
    else if (k === 'ouch') {
      const h = beat(p, -0.02, 0.06, 0.24, 1),
        a = extra.from || 0;
      P.rx = -0.24 * h * cos(a);
      P.rz = -0.2 * h * sin(a);
      P.by = -0.14 * h;
      shell('proud', h);
      F.mood = 'stun';
    } else if (k === 'stun') dizzy(t, p, F, calm);
    else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? (() => {}))(t, p, F, calm);
    else if (k === 'die') die(t, p, F, calm);
    else if (k === 'sleep') {
      shell('tight');
      P.by = -0.2 + 0.03 * sin(t * 1.5);
      F.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      wheel();
      P.y += 0.4;
      P.spin = 0.2 * sin(t * 9);
      F.mood = f.mood || 'shock';
    } else if (k === 'idle' && extra.calm && m < 0.01) fidget(t, F, calm);
    if (k === 'idle') {
      P.rx -= 0.12 * clamp01(flash);
      if (flash > 0.42) F.mood = 'stun';
    }
  }

  // ---- the wheel. Plate after plate shuts, his legs are gone; he takes a little run-up backwards, trembling. Eyes
  // shut.
  function rollUp(t, p, F, calm) {
    const s = p * 2.2,
      shut = clamp01((s - 0.1) / 0.75),
      hop = clamp01((s - 0.72) / 0.36),
      back = ramp(1.2, 1.9, s),
      rock = sin((s - 1.15) * 17) * ramp(1.1, 1.2, s) * (1 - ramp(1.35, 1.6, s)) * 0.08;
    shell('tight', shut, 0.7);
    shell('shut', ramp(0.15, 0.6, hop));
    P.by = -0.2 * ramp(0.4, 0.7, s) * (1 - ramp(0.72, 0.8, s));
    P.tuck = ramp(0.05, 0.6, hop);
    P.y = UP * ramp(0, 1, hop) + 0.75 * 4 * hop * (1 - hop);
    P.spin = -0.62 * back + rock + 0.015 * sin(t * 47) * back * calm;
    P.z = RIM * P.spin;
    P.shake = back;
    F.mood = s < 0.35 ? 'shock' : s < 1.15 ? 'sniff' : s < 1.7 ? 'grit' : 'blink';
    F.brow = 1;
    F.look = s < 0.7 ? sin(s * 14) * 0.8 : 0;
  }
  // Once round the floor. Every time the face comes over the top it likes the journey less.
  const PATH = (p) => {
      const x = clamp01(p);
      return x < 0.14
        ? 0.5 * (x / 0.14) ** 2 * 0.128
        : x < 0.8
          ? 0.064 + ((x - 0.14) / 0.66) * 0.76
          : 1 - 0.176 * (1 - (x - 0.8) / 0.2) ** 1.31;
    },
    q0 = V();
  function roll(t, p, F, calm) {
    const run0 = ramp(0, 0.09, p),
      u = PATH(p);
    TRACK.getPointAt(u, q0);
    const here = yawAt(u),
      bend = (yawAt(u + 0.02) - yawAt(u - 0.02)) / 0.04 / LONG;
    wheel();
    P.x = q0.x;
    P.z = q0.z - HUB + RIM * -0.62 * (1 - run0);
    P.yaw = here;
    P.spin = TURNS * u - 0.62 * (1 - run0);
    P.lean = -1.9 * bend * span(p, 0.05, 0.95, 0.12) * calm;
    P.y += 0.05 * abs(sin(P.spin * 3.5)) * span(p, 0.1, 0.9, 0.1);
    P.shake = 0.6;
    const n = P.spin / TAU;
    F.mood = n < 0.7 ? 'blink' : n < 1.25 ? 'bellow' : n < 1.75 ? 'shock' : 'dazed';
    F.brow = 1;
    F.glow = n < 1.25 ? 0.6 : 0;
  }
  // He has stopped nose down. Mmpf. Up with a jerk; and then he peeks out from under his hood, quite dizzy, to see
  // whether it is over.
  const END = TRACK.getPointAt(1),
    ENDYAW = yawAt(1),
    FACE = Math.round(ENDYAW / TAU) * TAU;
  function peek(t, p, F, calm) {
    const s = p * 4.4,
      OFF = 1.72,
      r = Math.exp(-3.0 * s) * sin(s * 11) * 0.42,
      mm = beat(s, 0.26, 0.31, 0.35, 0.47) + beat(s, 0.5, 0.56, 0.6, 0.75),
      air = clamp01((s - OFF) / 0.5),
      on = (s - OFF - 0.5) * 1.22,
      tired = ramp(0.62, 0.74, s) * (1 - ramp(0.9, 1.0, s)),
      heave = beat(s, 1.38, 1.52, 1.62, OFF),
      kicks = (1 - tired) * (1 - heave) * (1 + 0.35 * ramp(0.9, 1.0, s)),
      stuck = 1 - ramp(0, 0.2, air);
    if (air < 1) {
      P.clear = 1;
      const a = ease(air);
      wheel(1 - ramp(0.35, 0.75, air));
      P.kick0 = -((0.55 + 0.5 * sin(s * 25)) * kicks + 1.15 * heave + 0.25 * tired) * stuck * calm;
      P.kick1 = -((0.55 - 0.5 * sin(s * 25 + 0.5)) * kicks + 1.15 * heave + 0.45 * tired) * stuck * calm;
      const clat =
        (beat(s, 0.08, 0.14, 0.15, 0.2) + 0.7 * beat(s, 0.24, 0.3, 0.31, 0.36) + 0.4 * beat(s, 0.4, 0.44, 0.45, 0.5)) *
        stuck;
      P.k5 -= 0.42 * clat;
      P.k4 -= 0.12 * clat;
      // boots in the air, his last plate clatters
      P.y = UP * (1 - a) + 1.9 * 4 * air * (1 - air) + 0.12 * mm * (air > 0 ? 0 : 1);
      P.x = mix(END.x, 0, a);
      P.z = mix(END.z - HUB, 0, a) + RIM * r * cos(ENDYAW) * (1 - a);
      P.yaw = mix(ENDYAW, FACE, a);
      P.spin =
        (PI / 2) * (1 - a) +
        r * (1 - a) +
        0.05 * mm +
        (0.09 * sin(s * 13.5) * kicks - 0.05 * tired + 0.2 * heave) * stuck * calm;
      // kicks, hangs there quite worn out, kicks harder, and then one great heave
      if (air > 0) shell('proud', ramp(0.4, 0.75, air), 0.3);
      feet({ a: 0.5 * beat(air, 0.5, 0.7, 0.85, 1) });
      P.shake = mm;
      F.mood = s < 0.3 || tired > 0.5 ? 'ko' : air < 0.4 ? 'grit' : 'shock';
      return;
    }
    const sway = ramp(0.1, 0.3, on) * (1 - ramp(1.7, 1.95, on)),
      up = ramp(0.35, 0.7, on) * (1 - ramp(1.75, 1.95, on)),
      a = t * 5.5,
      shy = snap(on, 1.95, 0.09);
    shell('proud');
    shell('slack', ramp(0, 0.25, on));
    P.k0 += (0.05 + 0.06 * sin(a - 1)) * sway;
    shell('hood', ramp(1.7, 2.0, on));
    shell('tight', shy * (1 - ramp(2.35, 2.6, on)));
    P.by = -0.4 * beat(on, -0.02, 0.05, 0.1, 0.3) - 0.1 * shy * (1 - ramp(2.3, 2.6, on)) - 0.12 * up;
    P.bz = 0.2 * up;
    P.rx = 0.16 * up;
    P.rz = 0.14 * sin(a) * sway * calm;
    P.ry = 0.16 * cos(a) * sway * calm;
    P.dizzy = sway;
    F.mood = on < 0.25 ? 'stun' : on < 1.75 ? 'dazed' : on < 2.35 ? 'shock' : 'sniff';
    F.look = on < 1.75 ? cos(a) * sway : 0;
    F.up = sin(a) * sway;
  }

  // ---- cold shoulder: he turns his back on you, creeps up backwards, and whips round with the whole shell. Then he
  // sees what he has done.
  function sulk(t, p, F, calm) {
    const a = ramp(0, 0.35, p),
      q = (p - 0.35) / 0.65,
      st = q > 0 ? q * 3 : 0;
    P.yaw = PI * a;
    shell('tight', a);
    hopUp(p, 0.02, 0.3, 0.3);
    if (q > 0) {
      P.x = 0;
      P.z = 0;
      for (const i of [0, 1]) {
        P['y' + i] = 0.26 * max(0, sin(PI * (st + i)));
        P['a' + i] = 0.35;
      }
      P.by = 0.14;
      P.ry = 0.22 * sin(PI * st) * calm;
    }
    F.mood = p < 0.5 ? 'angry' : 'manic';
    F.look = 0.9 * a;
  }
  function whip(t, p, F) {
    const k = ease(p / 0.55);
    P.yaw = PI + PI * k;
    shell('tight');
    shell('proud', beat(p, 0.02, 0.25, 0.55, 0.85));
    P.rz = -0.2 * beat(p, 0, 0.25, 0.5, 0.8);
    P.by = -0.2 * beat(p, 0.0, 0.2, 0.55, 1);
    feet({ x: (s) => 0.2 * s * beat(p, 0, 0.2, 0.6, 1), a: 0.3 * beat(p, 0, 0.2, 0.5, 0.7) });
    F.mood = 'bellow';
    F.brow = -1;
    F.glow = 1 - p;
  }
  function sorry(t, p, F, calm) {
    const s = p * 1.8,
      oh = ramp(0.25, 0.35, s),
      hide = oh * (1 - ramp(1.35, 1.7, s));
    shell('tight', hide);
    P.by = -0.3 * hide;
    feet({ w: 0.3 + 0.35 * hide, x: (d) => -0.14 * d * hide });
    P.ry = 0.3 * sin((s - 0.6) * 7) * beat(s, 0.6, 0.7, 1.1, 1.3) * calm;
    F.mood = s < 0.25 ? 'grit' : s < 0.6 ? 'shock' : 'sniff';
    F.brow = 1;
    F.up = -0.5 * hide;
  }

  // Shy people laugh into their collar: he shuts, giggles, and the whole wheel rocks with it. Opens a slit to see who
  // is looking: again.
  function laugh(t, p, F, calm) {
    const on = ramp(0, 0.12, p) * (1 - ramp(0.9, 1, p)),
      see = beat(p, 0.45, 0.5, 0.58, 0.63);
    wheel(on);
    P.y += 0.25 * beat(p, 0, 0.06, 0.07, 0.13) + 0.3 * beat(p, 0.88, 0.94, 0.95, 1);
    P.spin = 0.27 * sin(t * 10.5) * on * (1 - see) * calm;
    P.z = RIM * P.spin;
    F.mood = see > 0.3 ? 'blink' : 'haha';
    if (see > 0.3) F.mood = 'shock';
    F.look = see * 0.9;
    P.shake = on * (1 - see);
  }
  // Up! No, out! No, up! And always a bit further off to the wrong side.
  function panic(t, p, F, calm) {
    const q = (p * 1.8) / 0.45,
      n = floor(q),
      u = q - n,
      on = span(p, 0.02, 0.97, 0.05),
      shut = (n % 2 ? 1 - ramp(0.05, 0.4, u) : ramp(0.05, 0.4, u)) * on;
    wheel(shut);
    P.y += 0.55 * 4 * clamp01(u / 0.5) * (1 - clamp01(u / 0.5)) * on;
    const sp = n % 2 ? 0 : 0.5 * sin(PI * clamp01((u - 0.4) / 0.6)) * (n % 4 ? -1 : 1);
    P.spin = sp * on;
    P.z = RIM * P.spin;
    P.yaw = 0.5 * sin(p * TAU) * on * calm;
    feet({ y: (s) => (shut < 0.3 ? 0.3 * max(0, sin(t * 26 + (s > 0 ? PI : 0))) * on : 0) });
    F.mood = 'shock';
    F.look = sin(t * 9);
    F.brow = 1;
  }
  // The shell sways one way, he sways the other, and the last plate knocks him on the back.
  function dizzy(t, p, F, calm) {
    const on = ramp(0, 0.07, p) * (1 - ramp(0.88, 1, p)),
      a = t * 5;
    shell('slack', on);
    P.k0 += 0.16 * sin(a - 1.3) * on;
    P.k1 += 0.06 * sin(a - 2) * on;
    P.k5 += 0.3 * max(0, sin(a - 2.4)) * on;
    P.rz = 0.17 * sin(a) * on * calm;
    P.rx = 0.1 * cos(a) * on * calm;
    P.ry = 0.22 * sin(a - 0.6) * on * calm;
    P.by = -0.24 * on;
    P.dizzy = on;
    feet({ w: 0.3 + 0.2 * on });
    F.mood = p < 0.18 ? 'stun' : 'dazed';
    F.look = cos(a) * on;
    F.up = sin(a) * on;
  }

  // ---- the shell goes for a roll without him. He rolls himself up too; but a cube is not a wheel.
  const LAIR = [2.5, -1.5],
    SEAT = -1.3; // where the shell comes to rest, window to the front; and where he sits then
  function away(k, s) {
    const a = ease(k);
    P.lost = 1;
    P.sx = mix(0, LAIR[0], ramp(0.25, 1, k));
    P.sz = mix(HUB, LAIR[1], ramp(0.5, 1, k)) - 2.6 * sin(PI * clamp01(k));
    P.sy = RIM - UP * (1 - ramp(0, 0.12, k)) + 0.9 * sin(PI * clamp01(k / 0.3));
    shell('cradle', ramp(0, 0.15, k));
    P.sw = PI * ramp(0.1, 0.95, k);
    P.sr = -PI * a;
    P.sl = 0.24 * sin(PI * clamp01(k));
    if (s > 0) {
      const e = Math.exp(-3 * s) * sin(s * 9) * 0.22;
      P.sr += e;
    }
  }
  function disarmed(t, p, F, calm) {
    const s = p * 6,
      a = t * 5.5,
      pre = 1 - ramp(0.6, 0.72, s),
      hit = beat(s, 0.62, 0.68, 0.72, 1.0),
      gone = clamp01((s - 0.85) / 1.15);
    shell('slack', pre);
    P.k0 += 0.05 * sin(a) * pre;
    shell('tight', snap(s, 0.66, 0.1));
    P.pin = s < 0.65 ? -1 : s - 0.65;
    P.rz = 0.14 * sin(a) * pre * calm + 0.1 * hit;
    P.dizzy = pre;
    if (s > 0.85) away(gone, s - 2.0);
    const feelIt = beat(s, 1.7, 1.85, 2.2, 2.35),
      look = beat(s, 1.15, 1.3, 1.6, 1.75),
      crouch = beat(s, 2.6, 2.8, 2.85, 3.0),
      fly = clamp01((s - 2.9) / 0.6),
      sit = snap(s, 3.44, 0.1),
      slump = ramp(4.4, 4.9, s);
    P.x = SEAT * ramp(2.9, 3.5, s);
    P.yaw = 0.75 * look;
    P.by = -0.35 * crouch - 0.1 * hit;
    P.rx = -0.2 * feelIt;
    P.rz += 0.1 * sin(s * 20) * feelIt * calm;
    if (fly > 0 && fly < 1) {
      P.rx = TAU * ease(fly);
      P.y = 1.55 * 4 * fly * (1 - fly);
    }
    P.tuck = max(ramp(0, 0.25, fly) * (1 - ramp(0.8, 1, fly)), 0);
    // down on his seat, legs out in front
    P.by -= 0.76 * sit;
    feet({ z: 0.75 * sit, y: 0.1 * sit, a: -0.95 * sit, w: 0.3 + 0.1 * sit });
    P.rx += (0.1 * beat(s, 3.5, 3.56, 3.6, 3.8) - 0.1 + 0.14 * slump) * sit;
    P.rz += 0.09 * sin(s * 8) * beat(s, 3.6, 3.7, 4.1, 4.3) * calm;
    P.z = -0.1 * sit;
    P.ry = 0.55 * ramp(4.9, 5.2, s);
    {
      const u = beat(s, 5.3, 5.37, 5.42, 5.52) + beat(s, 5.6, 5.67, 5.72, 5.84);
      P.rx += 0.09 * u;
      P.by -= 0.06 * u;
    } // click? click? Nothing left on his back that could
    F.mood =
      s < 0.6
        ? 'dazed'
        : s < 0.95
          ? 'stun'
          : s < 2.45
            ? 'shock'
            : s < 3.4
              ? 'grit'
              : s < 3.65
                ? 'stun'
                : s < 4.4
                  ? 'dazed'
                  : 'sniff';
    F.look = s < 0.6 ? cos(a) : s > 4.9 ? 0.9 : look * 0.9;
    F.up = feelIt * 1 - 0.7 * slump * (s < 4.9 ? 1 : 0);
    F.brow = 1;
  }
  // Face first into his own lost shell. Clack: shut. After a while the last plate lifts, one eye; clack; it lifts
  // again, and he comes out, slowly.
  function surrender(t, p, F, calm) {
    const s = p * 4,
      go = ramp(0.15, 0.6, s),
      dive = clamp01((s - 0.6) / 0.36),
      turn = ramp(0.98, 1.2, s),
      lift =
        0.3 * ramp(1.75, 2.0, s) * (1 - snap(s, 2.2, 0.08)) + 0.36 * ramp(2.5, 2.75, s) + 0.75 * ramp(2.95, 3.2, s),
      out = ramp(3.15, 3.8, s),
      clap = snap(s, 0.93, 0.09),
      front = LAIR[1] + 4.6,
      fear = (x) => beat(x, 1.12, 1.18, 1.46, 1.54) + 0.8 * beat(x, 2.24, 2.28, 2.44, 2.5);
    P.lost = 1;
    P.pin = 9;
    P.sx = LAIR[0];
    P.sy = RIM;
    P.sz = LAIR[1];
    P.sw = PI;
    P.sr =
      -PI -
      0.78 * clap * (1 - ramp(0, 0.6, out)) +
      0.05 * beat(s, 0.88, 0.96, 1.0, 1.2) +
      0.02 * sin(t * 63) * fear(s) * calm;
    shell('cradle');
    shell('lid', clap);
    P.k5 += 0.07 * sin(t * 63 - 1) * fear(s - 0.04) * calm;
    P.k4 += 0.03 * sin(t * 63) * fear(s - 0.04) * calm;
    P.k5 -= lift * 0.6;
    P.k4 -= lift * 0.5;
    P.k3 -= lift * 0.35;
    P.x = mix(SEAT, LAIR[0], go);
    P.z = mix(mix(0, front, go), LAIR[1] - 0.15, ease(dive)) + 2.75 * out;
    P.y =
      0.5 * (abs(sin(go * PI * 2)) * (go < 1 ? 1 : 0)) +
      1.0 * sin(PI * dive) +
      0.52 * ease(dive) * (1 - ramp(0.2, 0.75, out));
    P.yaw = mix(0.4, PI, go) * (1 - turn) + 0;
    P.rx = 0.5 * sin(PI * dive);
    P.tuck = 0.8 * beat(dive, 0.05, 0.3, 0.7, 1);
    P.by = -0.55 * ramp(0.5, 1, dive) * (1 - out) + 0.25 * lift * (1 - out) - 0.12 * out;
    P.shake = 0.8 * (1 - out) * clap;
    feet({
      x: (d) => -0.12 * d,
      w: 0.5,
      y: (d) => 0.2 * max(0, sin(out * PI * 5 + (d > 0 ? PI : 0))) * (out < 1 ? 1 : 0),
    });
    F.mood = s < 1.2 ? 'shock' : lift > 0.15 && s < 3.6 ? 'shock' : s > 3.6 ? 'sniff' : 'blink';
    F.brow = 1;
    F.up = 0.5 * lift;
    F.look = lift > 0.2 && s < 3.1 ? 0.8 * sin(s * 6) : 0;
  }
  // Later. The shell lies on its back and is a cradle; three are asleep in it. One boot rocks it. Shh.
  function helps(t, p, F, calm) {
    const a = p * TAU,
      r = 0.2 * sin(a);
    P.lost = 1;
    P.pin = 9;
    P.chums = 1;
    for (let i = 0; i < 6; i++) P['k' + i] = ([0, 38, 30, 30, 38, 26][i] * PI) / 180;
    P.x = -0.3;
    P.z = -2.7;
    P.sx = 0.15;
    P.sz = 0.9;
    P.cr = r;
    P.rz = 0.09 * sin(a - 0.5) * calm;
    P.bz = 0.12 * cos(a);
    P.by = -0.04 + 0.04 * sin(a * 2);
    P.rx = 0.08;
    feet({ x: (d) => (d < 0 ? 0 : 0.1), w: 0.15 });
    P.z0 = 1.15 + 0.1 * cos(a);
    P.y0 = 0.5 + 0.18 * sin(a);
    P.a0 = -0.25 - 0.2 * sin(a);
    const shh = beat(p, 0.55, 0.6, 0.8, 0.85);
    F.look = shh > 0.3 ? 0 : 0.3 * sin(a);
    F.up = shh > 0.3 ? 0.2 : -0.9;
    F.mood = shh > 0.3 ? 'smug' : p > 0.3 && p < 0.34 ? 'blink' : 'sleepy';
    if (shh <= 0.3 && !(p > 0.3 && p < 0.34)) F.mood = 'chuckle';
    F.brow = 0.8;
  }
  function die(t, p, F, calm) {
    const s = p * 1.9,
      c = ramp(0, 0.52, s);
    shell('stretch', abs(sin(s * 9)) * c);
    P.shake = 2.6 * c;
    P.rz = 0.1 * sin(s * 24) * c * calm;
    P.by = 0.15 * c;
    F.mood = s < 0.2 ? 'shock' : 'ko';
    F.glow = c;
    if (s > 0.55) {
      P.burst = s - 0.55;
      P.rz = 0;
      P.shake = 0;
      P.by = 0;
    }
  }

  // Two small stories: something taps him on the back. He whirls round: nobody. Again. (It is his own last plate.) And
  // he airs the shell, plate by plate, until one of them clicks.
  function fidget(t, F, calm) {
    const a = now(t, 8, 3.7, 0.4),
      h = now(t, 8, 3.2, 4.5),
      tell = max(now(t, 8, 0.6, 7.75), now(t, 8, 0.4, 4.1));
    // his last plate does not lie still: that will be the one
    if (tell >= 0) P.k5 += 0.16 * beat(tell, 0.05, 0.2, 0.25, 0.4) + 0.28 * beat(tell, 0.5, 0.65, 0.7, 0.82);
    if (a >= 0) {
      const s = a * 3.7,
        tap = beat(s, 0.3, 0.38, 0.4, 0.5) + beat(s, 0.55, 0.63, 0.65, 0.75) + beat(s, 1.9, 1.98, 2.0, 2.1),
        r1 = ramp(0.8, 1.0, s),
        r2 = ramp(1.45, 1.65, s),
        on = span(a, 0, 1, 0.04);
      shell('hood', on);
      shell('tight', 0.7 * tap);
      P.k5 += 0.5 * tap;
      P.rx = 0.07 * tap;
      P.yaw = PI * r1 + PI * r2;
      hopUp(s, 0.78, 0.35, 0.24);
      hopUp(s, 1.43, 0.35, 0.24);
      hopUp(s, 2.08, 0.6, 0.3);
      const sus = ramp(2.4, 2.6, s) * (1 - ramp(3.3, 3.6, s));
      P.ry = -0.6 * sus * calm;
      P.rz = 0.07 * sus;
      F.mood = s < 0.35 ? 'idle' : s < 0.8 ? 'stun' : s < 1.9 ? 'angry' : s < 2.4 ? 'shock' : 'angry';
      F.look = s > 0.35 && s < 0.8 ? 0.9 : s > 2.4 ? -0.9 * sus : 0;
      P.shake = 0.8 * beat(s, 2.08, 2.12, 2.3, 2.5);
    } else if (h >= 0) {
      const s = h * 3.2,
        o = ramp(0.15, 1.3, s) * (1 - snap(s, 2.0, 0.12));
      shell('proud', o, 0.4);
      P.by = 0.14 * o - 0.36 * beat(s, 2.0, 2.08, 2.5, 3.0);
      P.rx = -0.12 * o;
      P.k0 += 0.03 * sin(s * 40) * beat(s, 1.0, 1.2, 1.7, 1.9);
      shell('tight', beat(s, 2.0, 2.1, 2.45, 2.9));
      hopUp(s, 1.98, 0.4, 0.22);
      feet({ w: (d) => 0.3 + 0.3 * beat(s, 2.0, 2.1, 2.5, 3.0) + 0 * d });
      F.mood = s < 1.9 ? 'yawn' : s < 2.5 ? 'shock' : 'sniff';
      F.brow = 1;
      F.look = s > 2.1 ? sin(s * 9) * 0.8 : 0;
    }
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    v = V(),
    w = V(),
    hip = V(),
    ank = V(),
    alt = V(),
    M = new T.Matrix4(),
    N = new T.Matrix4(),
    Q = new T.Quaternion(),
    q1 = new T.Quaternion(),
    one = V(1, 1, 1),
    X = V(1, 0, 0),
    rest = Object.fromEntries(Object.entries(J).map(([n, j]) => [n, j.position.clone()])),
    C = V(0, MID, HUB),
    A0 = new T.Matrix4(),
    L0 = new T.Matrix4(),
    l0 = V(),
    lq = new T.Quaternion(),
    ls = V();
  // Turning round himself he turns about his feet; rolling, about the middle of the wheel.
  function turn() {
    const st = J.stand;
    Q.setFromEuler(e.set(P.spin, P.yaw, P.lean, 'YZX'));
    st.quaternion.copy(Q);
    v.copy(C).negate().applyQuaternion(Q);
    const roll = P.tuck,
      r = -HUB * (1 - roll);
    w.set(-r * sin(P.yaw), 0, r - r * cos(P.yaw));
    st.position.set(C.x + P.x + v.x + w.x, C.y + P.y + v.y + 1.4 * abs(sin(P.lean)), C.z + P.z + v.z + w.z);
  }
  function apply() {
    const t = P.t,
      wob = P.shake * P.calm,
      burst = P.burst >= 0,
      g = 1 - P.tuck;
    for (const n in J) {
      J[n].position.copy(rest[n]);
      if (n !== 'key') {
        J[n].quaternion.identity();
        J[n].scale.setScalar(1);
      }
    }
    turn();
    const body = J.body;
    body.position.set(0, MID + (P.by + G.by.x * 0.5) * g, LINK + P.bz * g);
    body.rotation.set(
      P.rx + G.rx.x * 0.5 * g + 0.006 * wob * sin(t * 91),
      P.ry,
      P.rz + G.rz.x * 0.5 * g + 0.008 * wob * sin(t * 83),
    );
    if (abs(P.rx) > 0.7) {
      w.set(0, 0, -0.48).applyQuaternion(body.quaternion);
      body.position.x -= w.x;
      body.position.y -= w.y;
      body.position.z -= 0.48 + w.z;
    }
    for (let i = 0; i < 6; i++)
      J['p' + (i + 1)].rotation.x = -(P['k' + i] + (P.lost ? 0 : KS[i].x * (1 - 0.8 * P.tuck)));
    body.updateMatrix();
    for (const i of [0, 1]) {
      const s = i ? 1 : -1,
        n = i ? 'L' : 'R',
        foot = J['foot' + n],
        leg = J['leg' + n],
        a = P['a' + i],
        k = P.tuck;
      foot.position.set(s * FEET[0] + P['x' + i], P['y' + i], FEET[1] + P['z' + i]);
      foot.quaternion.setFromEuler(e.set(a, -s * P['w' + i], 0, 'YXZ'));
      foot.position.y += max(0, a < 0 ? 0.54 * -sin(a) : 0.86 * sin(a));
      hip.set(s * HIP[0], HIP[1], HIP[2]).applyMatrix4(body.matrix);
      ank.set(0, ANKLE, 0).applyQuaternion(foot.quaternion).add(foot.position);
      if (k > 0) {
        q1.setFromAxisAngle(X, 2.45 * k + P['kick' + i]);
        alt
          .set(0, mix(-0.75, -0.5, k), 0)
          .applyQuaternion(q1)
          .add(v.set(s * mix(HIP[0], 0.55, k), HIP[1] + 0.1 * k, HIP[2] + 0.15 * k))
          .applyMatrix4(body.matrix);
        q1.premultiply(body.quaternion);
        const m = min(1, k * 2.5);
        ank.lerp(alt, m);
        foot.quaternion.slerp(q1, m);
        foot.position.copy(ank).sub(v.set(0, ANKLE, 0).applyQuaternion(foot.quaternion));
      }
      leg.position.copy(ank);
      stand(leg, v.subVectors(hip, ank), w.set(0, 0, 1).applyQuaternion(foot.quaternion));
    }
    // The shell drags on the floor; it never goes through it.
    if (!P.lost && !burst && !P.clear)
      for (let n = 0; n < 4; n++) {
        const d = 0.04 - lowest(true);
        if (d <= 0) break;
        J.p1.rotation.x += d / 3.2;
      }
    if (P.clear) J.stand.position.y += max(0, -lowest());
    if (P.lost) {
      if (P.cr !== undefined) cradle();
      else {
        M.compose(v.set(P.sx, P.sy + 1.4 * abs(sin(P.sl)), P.sz), Q.setFromEuler(e.set(P.sr, P.sw, P.sl, 'YZX')), one);
        M.multiply(N.makeTranslation(0, H, LINK - HUB)).multiply(N.makeRotationX(-P.k0));
        putInAll(J.p1, all, M);
      }
    }
    if (P.pin >= 0) {
      matrixIn(all, J.pin, L0).decompose(l0, lq, ls);
      const s = P.pin > 8 ? 9 : P.pin,
        y = flight(l0.y, 6, s, 0.29)[0],
        far = slide(l0.y, 6, 9, 0.29),
        k = min(1, slide(l0.y, 6, s, 0.29) / far);
      if (P.pin > 8) l0.set(0, 0, 0);
      l0.set(mix(l0.x, -3.6, k), P.pin > 8 ? 0.29 : y, mix(l0.z, 2.6, k));
      lq.slerp(q1.setFromEuler(e.set(0, 0.7, 0)), min(1, k * 1.15));
      if (k < 1) lq.multiply(q1.setFromAxisAngle(X, ((9 * PI) / 2) * k));
      putInAll(J.pin, all, A0.compose(l0, lq, one));
    }
    me.chums.forEach((m, i) => {
      const j = J['chum' + i];
      j.visible = P.chums > 0;
      if (!j.visible) return;
      const a = P.p * TAU,
        x = (i - 1) * 0.95;
      v.set(x, 0.62 + 0.16 * abs(i - 1), i === 1 ? 0.35 : 0.2).applyMatrix4(CR);
      j.position.copy(v);
      j.rotation.set(-0.25, 0.1 * (1 - i), P.cr + 0.28 * (1 - i) + 0.03 * sin(a + i));
      j.scale.set(1, 1 + 0.04 * sin(a * 2 + i), 1);
    });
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
  // The shell on its back, seen from the open side: `P.cr` is how far it has rocked. The chain runs from his left over
  // the floor to his right. CR: the cradle's own frame, origin on the floor.
  const CR = new T.Matrix4(),
    RC = 3.1;
  function cradle() {
    CR.compose(v.set(P.sx - RC * P.cr, 0, P.sz), q1.identity(), one)
      .multiply(N.makeTranslation(0, RC, 0))
      .multiply(N.makeRotationZ(P.cr))
      .multiply(N.makeTranslation(0, -RC, 0));
    let a = 0;
    const pts = [[0, 0]];
    for (let i = 1; i < 6; i++) a += P['k' + i];
    const first = -a / 2;
    let d = first;
    for (let i = 0; i < 6; i++) {
      if (i) d += P['k' + i];
      const l = pts[i];
      pts.push([l[0] + SIDE * cos(d), l[1] + SIDE * sin(d)]);
    }
    const cx = pts[6][0] / 2,
      low = min(...pts.map((q) => q[1]));
    // plate y runs along the chain, plate +z (its back) points down and outwards, plate x is the rocking axis
    M.makeBasis(v.set(0, 0, 1), w.set(cos(first), sin(first), 0), l0.set(sin(first), -cos(first), 0)).setPosition(
      -cx,
      -low + 0.5,
      0,
    );
    M.elements[0] = 0;
    M.elements[1] = 0;
    M.elements[2] = -1;
    putInAll(J.p1, all, M.premultiply(CR));
  }
  // The lowest corner of cube and boots while he tumbles.
  const box = (x0, x1, y0, y1, z0, z1) =>
      [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => V(x, y, z)))),
    CORNERS = {
      body: box(-1.36, 1.36, -1.28, 1.14, -1.3, 0.5),
      footL: box(-0.5, 0.5, 0, 0.7, -0.54, 0.86),
      footR: box(-0.5, 0.5, 0, 0.7, -0.54, 0.86),
      ...Object.fromEntries(
        [1, 2, 3, 4, 5, 6].map((i) => [
          'p' + i,
          [0.1, 0.45, 0.85, 1.25, 1.62].flatMap((y) =>
            [-1.56, 1.56].map((x) => V(x, y, Math.sqrt(RIM * RIM - (y - SIDE / 2) ** 2) - APO)),
          ),
        ]),
      ),
    },
    inv = new T.Matrix4();
  function lowest(only = false) {
    let y = 9;
    J.stand.updateMatrixWorld(true);
    inv.copy(all.matrixWorld).invert();
    for (const n in CORNERS) {
      if (only && n[0] !== 'p') continue;
      M.multiplyMatrices(inv, J[n].matrixWorld);
      for (const c of CORNERS[n]) y = min(y, w.copy(c).applyMatrix4(M).y);
    }
    return y;
  }
  const fly = pieces(J, all, [
    ['body', [0, -0.05, -0.45], 1.05, [0, 6, 1.2], [0.2, 0.3, 0.1]],
    ['pin', [0, 0, 0], 0.3, [-2.6, 10, 2.4], [0.4, 2, 0]],
    ...[1, 2, 3, 4, 5, 6].map((i) => {
      const a = i * 1.05 + 0.5;
      return [
        'p' + i,
        [0, SIDE / 2, 0.2],
        0.4,
        [cos(a) * (3.2 + (i % 3)), 7 + (i % 3) * 1.6, sin(a) * (3 + (i % 2)) - 0.6],
        [1.57 * (i % 2 ? 1 : -1), 0, 0.25 * ((i % 3) - 1)],
      ];
    }),
    ...[
      [1, 'L'],
      [-1, 'R'],
    ].flatMap(([s, n]) => [
      ['leg' + n, [0, 0.3, 0], 0.35, [s * 2.4, 6 + s, 3.2], [1.57, 0.6 * s, 0]],
      ['foot' + n, [0, 0.35, 0.1], 0.4, [s * 3.8, 5 - s, 2.0], [0, s, s > 0 ? 0 : PI]],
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
        !old.lost &&
        !P.lost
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
      const a = acc.multiplyScalar(P.calm * (1 - P.tuck));
      run(G.by, dt, P.by);
      run(G.rx, dt, P.rx > 0.7 ? 0 : P.rx, -a.z * 0.03);
      run(G.rz, dt, P.rz, a.x * 0.03);
      KS.forEach((s, i) => run(s, dt, P['k' + i], a.y * 0.035 + a.z * 0.03));
      // Every plate that shuts fast rings: two sparks at its knuckle.
      for (let i = 1; i < 6; i++) {
        const r = (P['k' + i] - kWas[i]) / dt;
        if (abs(r) > 3.2 && !P.lost && P.burst < 0 && (floor(P.t * 30) + i) % 3 === 0)
          fx?.emit('sparks', {
            on: J['p' + (i + 1)],
            at: [i % 2 ? 1.3 : -1.3, 0, 0.3],
            dir: [0, 0, 1],
            n: 2,
            speed: 2.4,
          });
        kWas[i] = P['k' + i];
      }
      const rolling = S.phase === 'strike' && !S.mode;
      if (rolling) {
        const n = floor(S.p * 22);
        if (n !== rollWas && S.p > 0.03 && S.p < 0.97) {
          const c = cos(P.yaw),
            s = sin(P.yaw);
          fx?.emit('puff', {
            on: all,
            at: [P.x - s * 1.2, 0.1, P.z + HUB - c * 1.2],
            dir: [-s, 0.4, -c],
            n: 3,
            r: 0.28,
            speed: 2.4,
          });
        }
        rollWas = n;
      }
      const high = P.y > 0.12 + UP * P.tuck;
      if (!high && airWas) {
        G.by.v -= 2.4;
        KS.forEach((s) => {
          s.v += 1.6;
        });
        fx?.emit('puff', { on: all, at: [P.x, 0.05, P.z], n: 5, r: 0.22, speed: 1.6 });
      }
      airWas = high;
      if (P.pin >= 0 && P.pin < 0.4 && pinWas < 0) {
        fx?.emit('sparks', { on: J.body, at: [1.7, H, 0], n: 14, speed: 5 });
        fx?.emit('clink', { on: J.body, at: [1.8, H, 0.2], dir: [1, 0, 0.4], r: 0.5 });
      }
      pinWas = P.pin;
      if (S.phase === 'strike' && S.mode === 'turn' && S.p > 0.15 && S.p < 0.15 + dt / 0.5 + 0.001)
        fx?.emit('slash', {
          on: all,
          at: [0, 2.6, 0],
          axis: [0, 1, 0],
          dir: [-0.6, 0, 1],
          r: 4.1,
          sweep: 3.0,
          life: 0.26,
          color: 'cream',
        });
      if (P.burst >= 0 && burstWas < 0)
        fx?.emit('blast', { on: J.body, at: [0, 0, -0.45], r: 1.6, colors: ['red', 'blue', 'brass', 'yellow'] });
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
      KS.forEach((s, i) => {
        s.v += (i % 2 ? 2.5 : -2.5) * power;
      });
    },
  };
}
