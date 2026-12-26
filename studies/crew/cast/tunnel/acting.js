// How Tunnel moves. He is all wheel: it is his weapon, his hands and his laugh. aim() turns a state into plain numbers, apply() turns numbers
// and springs into joints. The wheel's angle `W` is counted against the ROOM, so when it is stuck and he turns, it stands still.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { clickKey } from '../../../bullies-v2/kit/hardware.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { course, makeLoose, rev } from '../../kit/acting/loose.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { AXLE, BELT, HINGE, LIFT, LIP, OUT, PINS, RIM, TRACK, WZ, petal, spoke } from './model.js';
import { weld } from '../../kit/weld.js';
const { exp, floor, hypot } = Math,
  TAU = 2 * PI,
  SIX = [0, 1, 2, 3, 4, 5],
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  RAD = PI / 180;
export const CARD = {
  name: 'Tunnel',
  line: 'The slowest, strongest bully of all, and the most ticklish.',
  weapon: 'Spins up his cutter, closes its petals into a drill and pushes through everything.',
  tool: 'When the wheel bites and sticks, he turns round it and it stands still: knock open the two brass clamps on its rim.',
  helps: 'His bare wheel is the water wheel of the mill by the river, and he never lets it stop.',
  pace: 1.29,
  size: [2.4, 4.6, 19],
  giant: true,
};
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Drill!': [
    ['notice', 0.7],
    ['wind', 2.6],
    ['strike', 1.9],
    ['recover', 5.8],
  ],
  'Rim drop': act('drop', 2.4),
  Roll: [['idle', 3, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 2.2]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.5]],
  Fume: [['fume', 1.1]],
  Punched: [['ouch', 0.6, { hit: 1 }]],
  Dizzy: [['stun', 2.2, { hit: 1 }]],
  Disarmed: act('disarmed', 7),
  Surrender: act('surrender', 4.8),
  Helps: act('helps', 8.4),
  'Knocked out': [['die', 2.2]],
};
const PACE = 3.0,
  BITE = 0.6,
  REACH = 4.2,
  POPS = [0, 3, 1, 5, 2, 4],
  CLAMP = [0.07, 0.54],
  BURST = 0.4,
  DROP = 0.44,
  BACKS = 2.4,
  NOTCH = PI / 6;
const pop = (n) => CLAMP[0] + 0.012 + 0.036 * n,
  fall = (n) => CLAMP[1] + 0.012 + 0.034 * n; // when roller POPS[n] leaves; when blade 1, 3, 5 leaves
const calmTurn = course(
  [
    [0, 0],
    [0.05, 0],
    [0.075, 30],
    [0.52, 30],
    [0.545, 60],
    [0.6, 60],
    [0.8, 420],
    [0.955, 420],
    [0.98, 480],
    [1, 480],
  ].map(([p, a]) => [p, a * RAD]),
);
const turns = {
  wind: rev((p) => 0.02 + ease((p - 0.08) / 0.75) ** 1.7 + 0.12 * beat(p, 0.05, 0.1, 0.12, 0.2), 20, -11.5),
  strike: rev((p) => (p < BITE ? 1 - 0.35 * ease((p - 0.1) / 0.4) : max(0, 1 - (p - BITE) / 0.012) * 0.65), 11.5, 0),
  recover: course([
    [0, 0],
    [0.64, 0],
    [0.72, 0.55],
    [0.8, 0.4],
    [1, 60 * RAD],
  ]),
  drop: course([
    [0, 0],
    [0.3, -0.5],
    [DROP, -0.5],
    [0.6, 0.3],
    [0.8, 0],
    [1, 0],
  ]),
  laugh: (p) => 0.3 * sin(p * 2.2 * 27) * (1 - ease((p - 0.85) / 0.15)),
  ouch: (p) => 0.35 * sin(p * 30) * exp(-p * 5),
  disarmed: course([
    [0, 0],
    [CLAMP[0], 0],
    [0.34, 0],
    [0.4, -0.3],
    [0.52, 11.9],
    [0.545, 4 * PI],
    [0.62, 4 * PI + 0.25],
    [0.68, 4 * PI + 0.1],
    [0.74, 4 * PI + 0.3],
    [1, 4 * PI + NOTCH],
  ]),
  helps: (p) => {
    const u = p * 3,
      n = floor(u);
    return 0.17 + ((n + (u - n) - 0.172 * sin((u - n) * TAU)) * TAU) / 3;
  }, // three petals, three pushes: the water takes one down, and he hangs still until it finds the next
  surrender: () => NOTCH,
  die: course([
    [0, 0],
    [0.09, 0.5],
    [0.14, 0.4],
    [0.2, 1.0],
    [0.24, 0.9],
    [0.3, 1.2],
    [1, 1.2],
  ]),
  calm: calmTurn,
};
// Round the stuck wheel by surprise, over the top, and once more; only halfway this time. There he hangs, belts in the air, and they run and run, until the wheel lets go and drops him.
const TWIRL = course(
  [
    [0, 0],
    [0.03, -9],
    [0.06, -9],
    [0.17, 180],
    [0.24, 380],
    [0.29, 520],
    [0.32, 552],
    [0.345, 532],
    [0.37, 540],
    [0.655, 540],
    [0.67, 530],
    [0.72, 640],
    [0.752, 727],
    [0.77, 716],
    [0.785, 720],
    [1, 720],
  ].map(([p, a]) => [p, -a * RAD]),
);

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { spin: 0, grind: 0, steam: 0, dizzy: 0 }),
    LOOSE = ['drum', 'hub', 'wheel', ...SIX.map((k) => 'blade' + k), ...SIX.map((k) => 'cut' + k), 'key'],
    loose = makeLoose(me, 'all', LOOSE);
  for (const k of SIX) J['blade' + k].rotation.order = J['cut' + k].rotation.order = 'ZYX';
  const fresh = () => ({
    z: 0,
    y: 0,
    ry: 0,
    spin: 0,
    nod: 0,
    roll: 0,
    out: 0.25,
    purr: 0,
    shake: 0,
    jump: 0,
    grind: 0,
    steam: 0,
    dizzy: 0,
    wet: 0,
    twist: 0,
    run: 0,
    b0: 0,
    b1: 0,
    b2: 0,
    b3: 0,
    b4: 0,
    b5: 0,
  });
  let hold = 0,
    P = fresh(),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    wasP = 0,
    S = { time: 0, phase: 'idle', p: 0 },
    W = 0,
    off = 0,
    plain = false,
    way = 0,
    yawed = 0,
    purr = 0,
    twirled = 0,
    winks = 0,
    spinRate = 0,
    wasW = 0;
  const G = {
    nod: spring(11, 0.2, 0.3, 0.1),
    roll: spring(13, 0.2, 0.3, 0.08),
    y: spring(16, 0.25, 0.1, 0.2),
    out: spring(20, 0.22, 0.4, 0.4),
    b: SIX.map((k) => spring(21 + k, 0.12, 0.5, 0.6)),
    wheel: spring(30, 0.1, 0, 0.25),
    key: spring(46, 0.2, 0, 0.6),
  };
  const petals = (f) => {
    for (const k of SIX) P['b' + k] = typeof f === 'function' ? f(k) : f;
  };
  // Which petal hangs lowest for a wheel at angle w.
  const lowest = (w) => SIX.reduce((best, k) => (cos(petal(k) + w) < cos(petal(best) + w) ? k : best), 0);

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
    let how = null,
      join = 0,
      rate = 0.35;
    P.out += 0.07 * sin(t * 1.5) * calm;
    P.nod = 0.012 * sin(t * 1.5 - 0.6) * calm;
    P.roll = 0.008 * sin(t * 1.1) * calm;
    petals((i) => 0.07 + 0.065 * sin(t * 1.9 - i));
    if (m > 0) {
      // Heavy on his belts: every step of the chain is a small thud, and the wheel nods.
      rate = 1.3 * m;
      P.nod += m * (0.02 + 0.022 * sin(t * 6.2));
      P.roll += 0.014 * m * sin(t * 3.1) * calm;
      P.jump = 0.03 * m * abs(sin(t * 6.2));
      P.out += 0.1 * m * sin(t * 6.2 - 1);
    }
    const f = feel(t, k, p, { extra, reduce, yaw, mode }, 11);
    if (k === 'wind') {
      how = 'wind';
      join = 0.4;
      wind(t, p, F, calm);
    } else if (k === 'strike') {
      how = 'strike';
      strike(t, p, F, calm);
    } else if (k === 'recover') {
      how = 'recover';
      recover(t, p, F, calm);
    } else if (k === 'die') {
      how = 'die';
      join = 0.15;
      die(t, p, F, calm);
    } else if (k === 'act' && turns[extra.act]) {
      how = extra.act;
      join = extra.act === 'disarmed' ? 0.06 : extra.act === 'surrender' ? 0.06 : 0.12;
      ({ drop, disarmed, surrender, helps })[extra.act](t, p, F, calm);
    } else if (k === 'laugh') {
      how = 'laugh';
      join = 0.15;
      tickled(t, 1 - ease((p - 0.88) / 0.12), F, calm);
    } else if (k === 'ouch') {
      // A blow hurts for a moment. Then it tickles.
      how = 'ouch';
      join = 0.5;
      const hit = beat(p, -0.02, 0.05, 0.12, 0.45);
      P.nod = -0.13 * hit * cos(extra.from || 0);
      P.roll = 0.09 * hit * sin(extra.from || 0);
      P.z = -0.35 * hit;
      P.out -= 0.5 * hit;
      petals((i) => 0.7 * hit * abs(sin(i * 2.1 + t * 20)));
      F.mood = p < 0.45 ? 'stun' : 'chuckle';
      if (p > 0.45) P.jump = 0.06 * abs(sin(t * 26)) * (1 - p);
    } else if (k === 'gasp') {
      const up = beat(p, 0, 0.12, 0.6, 1);
      rate = 0;
      P.out = mix(P.out, -0.55, up);
      petals(() => -0.32 * up);
      P.nod = -0.07 * up;
      P.z = -0.5 * up;
      F.mood = 'shock';
      F.brow = 0.9 * up;
      F.look = f.look;
      P.jump = 0.2 * beat(p, 0, 0.08, 0.1, 0.22);
    } else if (k === 'panic') {
      rate = 5 * sin(t * 7);
      P.ry = 0.2 * sin(t * 9) * calm;
      petals((i) => 0.35 + 0.35 * sin(t * 24 + i * 2.6));
      P.out = 0.2 + 0.4 * sin(t * 17);
      P.purr = 9;
      P.steam = 0.6;
      P.jump = 0.12 * abs(sin(t * 18));
      F.mood = f.mood;
      F.look = f.look;
      F.brow = 1;
    } else if (k === 'fume') {
      const down = max(0, f.squash * 5.5),
        up = f.hop / 0.26;
      P.nod = 0.165 * down - 0.1 * up;
      P.out = 0.2 + 0.5 * down;
      rate = 1.5;
      petals(0.25 + 0.3 * down);
      P.steam = 0.5;
      F.mood = f.mood;
      F.brow = -0.8;
      F.glow = 0.4 * down;
    } else if (k === 'notice') {
      const up = beat(p, 0.02, 0.2, 0.42, 0.7),
        set = ease((p - 0.5) / 0.3);
      rate = 0.35 * (1 - up);
      P.out = 0.25 - 0.35 * up + 0.35 * set;
      P.nod = -0.06 * up;
      petals(-0.2 * up + 0.12 * set);
      P.ry = 0.06 * beat(p, 0.45, 0.6, 0.7, 0.95);
      F.mood = p < 0.42 ? 'shock' : 'smug';
      F.brow = 0.6 * up - 0.4 * set;
    } else if (k === 'stun') {
      const w = ease(p / 0.1) * (1 - ease((p - 0.85) / 0.14)),
        u = p * 2.2;
      rate = 1.4 * cos(u * 3);
      P.nod = (0.07 + 0.05 * cos(u * 4.4)) * w;
      P.roll = 0.06 * sin(u * 4.4) * w;
      P.ry = 0.1 * sin(u * 2.2) * w;
      P.out = mix(P.out, 0.5 + 0.25 * sin(u * 4.4), w);
      petals((i) => (0.5 + 0.3 * sin(u * 4.4 + i)) * w);
      P.dizzy = w;
      F.mood = p < 0.3 ? 'stun' : 'dazed';
      F.look = sin(u * 4.4) * w;
      F.up = cos(u * 4.4) * w;
    } else if (k === 'sleep') {
      rate = 0.1;
      P.nod = 0.06 + 0.03 * sin(t * 1.5);
      P.out = 0.1 + 0.25 * sin(t * 1.5);
      petals(0.6);
      F.mood = 'sleepy';
    } else if (k === 'idle' && extra.calm) {
      how = 'calm';
      fidget(t, F, calm);
    }
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle') P.nod -= 0.05 * clamp01(flash);
    Object.assign(P, { F, t, calm, rate, how, join, p, m });
  }
  // Where the wheel may start from any of its six looks, it keeps the one it has (`hold`), so that the clamps never jump.
  const FREE = /^(calm|laugh|ouch|drop|die)$/,
    angle = (how, p, t) =>
      (FREE.test(how) ? hold : 0) +
      (how === 'calm' ? floor(t / 8) * 480 * RAD + calmTurn((((t % 8) + 8) % 8) / 8) : turns[how](p));

  // Tickled: the wheel jerks to and fro, a wave runs through the petals, the rollers purr, and he cannot keep his belts still.
  function tickled(t, w, F, calm) {
    const ha = abs(sin(t * 11));
    P.nod += (-0.07 * (0.5 + 0.5 * sin(t * 3.7)) + 0.05 * ha) * w;
    P.jump = 0.16 * ha * w * calm;
    P.ry = 0.085 * sin(t * 13) * w * calm;
    P.roll += 0.03 * sin(t * 13 + 1) * w;
    P.out = mix(P.out, 0.1 + 0.6 * ha, w);
    petals((i) => (0.35 + 0.32 * sin(t * 21 - i * 1.05)) * w);
    P.purr = 14 * w;
    F.mood = sin(t * 22) > -0.2 ? 'haha' : 'chuckle';
    F.up = 0.4 * w * sin(t * 3.7);
  }

  function wind(t, p, F, calm) {
    // Backs off to take a run, winds the wheel up, shuts the petals like a flower at night, leans the rim onto the floor. Holds.
    const back = ease(p / 0.22),
      up = ease((p - 0.08) / 0.75),
      shut = ease((p - 0.46) / 0.3),
      lean = ease((p - 0.72) / 0.12),
      hang = ease((p - 0.88) / 0.05);
    P.z = -BACKS * back - 0.3 * hang;
    P.out = 0.25 + 0.35 * beat(p, 0.1, 0.25, 0.3, 0.45) - 0.55 * ease((p - 0.6) / 0.25);
    P.nod =
      -0.06 * beat(p, 0.02, 0.14, 0.24, 0.4) -
      0.16 * ease((p - 0.4) / 0.3) * (1 - lean) +
      0.1 * lean * (1 - hang) -
      0.02 * hang;
    petals(
      (i) =>
        0.08 -
        0.25 * beat(p, 0.2, 0.36, 0.4, 0.5) +
        1.3 * ease((p - 0.46 - 0.02 * i) / 0.22) +
        0.05 * sin(t * 37 + i) * up,
    );
    P.shake = 0.5 * up + 0.6 * hang;
    P.roll += 0.05 * sin(t * 9) * up * (1 - lean);
    P.purr = 10 * up;
    P.steam = 0.5 * lean;
    P.run = 0;
    F.mood = p < 0.2 ? 'smug' : p < 0.5 ? 'angry' : p < 0.86 ? 'manic' : 'grit';
    F.brow = -0.7 * up;
    F.glow = 0.75 * up;
    F.look = 0;
    void shut;
  }
  function strike(t, p, F, calm) {
    // The ram shoots, then the belts push. Slow, and nothing stops him. Until something does.
    const shot = ease(p / 0.07),
      push = ease((p - 0.04) / 0.14) * 0.42 + 0.58 * clamp01((p - 0.1) / (BITE - 0.1)),
      stuck = p > BITE ? 1 : 0,
      x = max(0, p - BITE),
      jar = stuck * exp(-x * 26) * cos(x * 90),
      strain = ease((p - BITE - 0.08) / 0.12);
    P.z = -BACKS - 0.3 + (REACH + BACKS + 0.3) * push + 0.2 * jar;
    P.out = mix(-0.3, 1.5, shot) + 0.14 * sin(t * 31) * (1 - stuck) - 0.7 * jar * stuck - 0.35 * strain;
    P.nod = 0.02 + 0.115 * ease(p / 0.05);
    petals((i) => 1.38 + 0.05 * sin(t * 41 + i * 2) * (1 - stuck) + 0.25 * jar);
    P.shake = 0.7 * (1 - stuck) + 0.5 * strain;
    P.purr = 16 * (1 - stuck);
    P.grind = (1 - stuck) * ease((p - 0.02) / 0.05);
    P.steam = 0.6;
    P.run = 2.5 * strain;
    P.jump = 0.05 * abs(sin(t * 29)) * (1 - stuck);
    P.roll = -0.05 * strain - 0.1 * jar;
    F.mood = !stuck ? (p < 0.12 ? 'bellow' : 'manic') : x < 0.07 ? 'stun' : x < 0.2 ? 'shock' : 'grit';
    F.glow = 0.8 * (1 - 0.7 * stuck);
    F.brow = stuck ? 0.4 : -1;
    F.look = 0.7 * beat(p, BITE + 0.09, BITE + 0.12, BITE + 0.18, BITE + 0.22);
    F.up = -0.6 * strain;
  }
  function recover(t, p, F, calm) {
    // The surprise: the wheel sits fast in the floor, so he goes round it instead. Twice.
    const over = ease((p - 0.03) / 0.05) * (1 - ease((p - 0.74) / 0.04)),
      hangs = ease((p - 0.31) / 0.03) * (1 - ease((p - 0.65) / 0.03)),
      tired = 0.5 + 0.5 * cos((p - 0.35) * 5.8 * 6.5),
      land = max(0, p - 0.752),
      bump = p > 0.752 ? exp(-land * 26) * cos(land * 80) : 0,
      free = p - 0.52,
      home = ease((p - 0.8) / 0.17),
      dizzy = ease((p - 0.35) / 0.04) * (1 - ease((p - 0.86) / 0.06)),
      u = p * 5.8;
    P.spin = TWIRL(p);
    P.jump += 0.14 * beat(p, 0.7, 0.72, 0.738, 0.754);
    P.z = REACH * (1 - home);
    P.nod =
      0.135 * (1 - ease(p / 0.05)) +
      dizzy * (0.05 + 0.03 * cos(u * 5)) -
      0.09 * beat(p, 0.712, 0.728, 0.745, 0.765) +
      0.06 * beat(p, 0.75, 0.765, 0.77, 0.81);
    P.out = mix(1.15, 0.45, ease((p - 0.02) / 0.1)) + 0.25 * bump + 0.25 * sin(u * 5) * dizzy - 0.2 * home;
    P.run = 5 * over * mix(1, 0.25 + 1.3 * tired, hangs);
    P.spin += 0.13 * sin((p - 0.35) * 5.8 * 6.5) * hangs * calm;
    P.roll = 0.05 * sin(u * 5) * dizzy;
    P.ry = 0.07 * sin(u * 2.5) * dizzy - 0.05 * sin(p * 40) * home * (1 - ease((p - 0.93) / 0.07));
    P.dizzy = dizzy;
    // The petals let go one after the other, each with a flop.
    petals((i) => {
      const x = (p - 0.655 - 0.018 * i) / 0.05;
      return x < 0
        ? 1.38 + 0.12 * bump
        : 1.38 * (1 - ease(x)) - 0.3 * exp(-max(0, x - 0.7) * 1.3) * sin(max(0, x - 0.7) * 5);
    });
    P.steam = 0.4 * (1 - ease((p - 0.1) / 0.1)) + 0.5 * beat(p, 0.64, 0.66, 0.68, 0.76);
    P.purr = 6 * beat(p, 0.64, 0.68, 0.72, 0.8);
    F.mood =
      p < 0.05
        ? 'grit'
        : p < 0.32
          ? sin(P.spin) > 0.3
            ? 'stun'
            : 'shock'
          : p < 0.4
            ? 'stun'
            : p < 0.645
              ? tired > 0.5
                ? 'grit'
                : 'dazed'
              : p < 0.75
                ? 'shock'
                : p < 0.84
                  ? 'stun'
                  : p < 0.92
                    ? 'chuckle'
                    : 'smug';
    F.brow = p < 0.7 ? 0.8 : 0.2;
    F.look = sin(u * 5) * dizzy;
    F.up = cos(u * 5) * dizzy + 0.3 * home;
    void free;
  }
  // Second trick: rears up on the back of his belts and lets ten tons of rim fall.
  function drop(t, p, F, calm) {
    const up = ease((p - 0.02) / 0.26),
      down = clamp01((p - DROP + 0.05) / 0.05) ** 2,
      x = max(0, p - DROP),
      ring = p > DROP ? exp(-x * 13) * cos(x * 38) : 0,
      hang = beat(p, 0.24, 0.3, 0.36, 0.4);
    P.nod = mix(
      -0.25 * up - 0.015 * sin(t * 40) * hang,
      0.17 * (1 - ease((p - 0.62) / 0.25)) - (p > DROP ? 0.07 * abs(sin(x * 24)) * exp(-x * 8) : 0),
      down,
    );
    P.z = -0.4 * up * (1 - down) + 0.5 * down * (1 - ease((p - 0.65) / 0.3));
    P.out = 0.25 - 0.3 * up * (1 - down) + 0.75 * down * (1 - ease((p - 0.6) / 0.25));
    petals((i) => -0.28 * up * (1 - down) + 0.75 * down * exp(-x * 7) * (1 + 0.3 * sin(i * 2 + x * 60)));
    P.jump = 0.3 * down * abs(sin(x * 20)) * exp(-x * 11) * (p > DROP ? 1 : 0);
    P.purr = 12 * down * exp(-x * 5);
    P.shake = 0.5 * hang;
    P.steam = 0.4 * hang;
    void ring;
    F.mood = p < 0.24 ? 'smug' : p < DROP - 0.03 ? 'grit' : p < DROP + 0.12 ? 'bellow' : p < 0.85 ? 'haha' : 'smug';
    F.glow = 0.5 * hang + 0.4 * beat(p, DROP - 0.05, DROP, DROP + 0.05, 0.6);
    F.brow = -0.7 * hang;
    F.up = 0.5 * up * (1 - down);
  }
  // First clamp: the rollers jump off one by one, and each one tickles. Second clamp: half the petals go too.
  function disarmed(t, p, F, calm) {
    const [A, B] = CLAMP,
      h1 = p >= A ? exp(-(p - A) * 40) : 0,
      h2 = p >= B ? exp(-(p - B) * 40) : 0,
      tough = ease((p - 0.37) / 0.05) * (1 - ease((p - B) / 0.02)),
      shy = ease((p - 0.78) / 0.1);
    let tick = 0,
      lost = 0;
    P.rim = 1;
    POPS.forEach((k, n) => {
      const x = p - pop(n);
      P['c' + k] = x >= 0 ? x * 7 : -1;
      if (x >= 0) {
        tick += exp(-x * 55);
        lost++;
      }
    });
    [1, 3, 5].forEach((k, n) => {
      const x = p - fall(n);
      P['g' + k] = x >= 0 ? x * 7 : -1;
      if (x >= 0) tick += 0.8 * exp(-x * 50);
    });
    P.jump = 0.16 * tick * calm;
    P.roll = 0.07 * (h1 - h2) + 0.03 * tick * (lost % 2 ? 1 : -1);
    P.nod = -0.06 * (h1 + h2) + 0.05 * shy;
    P.out = 0.25 - 0.45 * (h1 + h2) + 0.35 * tough - 0.65 * shy;
    P.shake = 0.35 * tough;
    petals(
      (i) =>
        0.05 +
        0.35 * tick * abs(sin(i * 3)) +
        tough * (0.95 + 0.07 * sin(t * 30 + i)) +
        shy * 0.95 +
        0.25 * beat(p, 0.66, 0.69, 0.72, 0.78),
    );
    {
      const sob = beat(p, 0.885, 0.895, 0.9, 0.925) + 0.7 * beat(p, 0.935, 0.945, 0.95, 0.975);
      P.nod += 0.035 * sob;
      P.out -= 0.16 * sob;
      for (const k of [0, 2, 4]) P['b' + k] += 0.3 * sob;
    } // two sobs
    const seek = span(p, 0.29, 0.35, 0.02),
      see = span(p, 0.65, 0.78, 0.02);
    F.look = seek * sin((p - 0.29) * 100) + see * mix(-0.9, 0.9, ease((p - 0.705) / 0.022));
    F.up = 0.7 * seek * cos((p - 0.29) * 100) + 0.2 * see;
    P.ry = 0.08 * F.look * see;
    P.z = -0.4 * shy;
    F.mood =
      p < A
        ? 'angry'
        : p < A + 0.03
          ? 'stun'
          : p < 0.29
            ? tick > 0.45
              ? 'haha'
              : 'shock'
            : p < 0.36
              ? 'dazed'
              : p < B - 0.09
                ? 'angry'
                : p < B
                  ? 'manic'
                  : p < 0.65
                    ? tick > 0.4
                      ? 'stun'
                      : 'shock'
                    : p < 0.79
                      ? 'dazed'
                      : 'sleepy';
    F.brow = tough ? -0.8 * tough : p > 0.65 ? 1 : 0.4;
    F.glow = 0.45 * tough;
    P.purr = 0;
  }
  const bare = (floorToo) => {
    for (const k of SIX) P['c' + k] = floorToo ? 9 : 99;
    for (const k of [1, 3, 5]) P['g' + k] = floorToo ? 9 : 99;
  };
  // Fear comes in bouts: .4 s of shivering, .22 s of holding his breath. Between -1 and 1.
  const bout = (u, a, b) => {
      const v = u - a;
      if (v <= 0 || u >= b) return 0;
      const x = v % 0.62;
      return x < 0.4 ? sin((PI * x) / 0.4) ** 2 * sin(TWO * 9.7 * u) : 0;
    },
    TWO = 2 * PI;
  // Two petals over his eyes like hands, the third over his mouth. One lifts, one eye looks out; then the other.
  function surrender(t, p, F, calm) {
    bare(true);
    const cover = ease(p / 0.07) * (1 - ease((p - 0.76) / 0.17)),
      low = ease(p / 0.07) * (1 - ease((p - 0.7) / 0.17)),
      flinch = beat(p, 0, 0.04, 0.07, 0.18),
      shiver = cover * (1 - ease((p - 0.28) / 0.14)),
      peek = ease((p - 0.44) / 0.08),
      left = 1 - ease((p - 0.88) / 0.12),
      breath = beat(p, 0.87, 0.92, 0.93, 0.99);
    const other = ease((p - 0.59) / 0.05);
    P.b0 = 2.66 * cover - 0.85 * peek * cover + 0.01;
    P.b4 = 2.58 * cover - 0.75 * other * cover + 0.01;
    P.b2 = 2.6 * low + 0.05;
    P.out = 0.25 - 0.85 * mix(left, cover, 0.5) - 0.1 * flinch + 0.12 * breath;
    P.nod = 0.075 * cover - 0.05 * flinch - 0.02 * breath;
    P.z = -0.9 * mix(left, cover, 0.4) - 0.3 * flinch;
    P.shake = 0.3 * shiver;
    const u = p * 4.8,
      sh = bout(u, 0.4, 2.12) + 0.6 * bout(u, 2.35, 3.6),
      late = bout(u - 0.04, 0.4, 2.12) + 0.6 * bout(u - 0.04, 2.35, 3.6);
    P.roll += 0.022 * sh * calm;
    P.b0 += 0.09 * late;
    P.b4 -= 0.09 * late;
    P.b2 += 0.06 * late;
    P.out -= 0.05 * abs(sh); // he shivers, the three petals rattle on his face .04 s later
    F.look = 0.95 * (span(p, 0.52, 0.59, 0.02) - span(p, 0.62, 0.69, 0.02));
    F.up = -0.2 * peek * cover;
    P.ry = 0.05 * F.look;
    P.steam = 0.15 * beat(p, 0.91, 0.93, 0.95, 0.99);
    F.mood = p < 0.04 ? 'shock' : p < 0.44 ? 'ko' : p < 0.76 ? 'dazed' : p < 0.9 ? 'chatter' : 'sleepy';
    F.brow = 1.2;
  }
  // Later: the wheel of the mill. The three petals he has left stand out as paddles. The water falls on one, takes it down with it, and it tickles; then
  // nothing pushes, the wheel hangs, he looks up for more, and the next petal swings into the water.
  function helps(t, p, F, calm) {
    const u = (p * 3) % 1,
      push = beat(u, 0.06, 0.2, 0.42, 0.62),
      wait = 1 - ease(u / 0.1) + ease((u - 0.8) / 0.12),
      hit = beat(u, 0.05, 0.09, 0.11, 0.24);
    bare(false);
    P.wet = 1;
    P.out = 0.7 - 0.12 * hit + 0.05 * push;
    P.nod = -0.012 - 0.03 * wait + 0.03 * push;
    P.roll = 0.035 * push - 0.012 * wait;
    petals((k) => 1.32 + 0.03 * sin(t * 3 + k));
    P.jump = 0.05 * abs(sin(t * 12)) * push * calm;
    const k = (6 - 2 * floor(p * 3)) % 6;
    P['b' + k] += 0.13 * hit + 0.02 * sin(t * 31) * push * calm;
    F.look = 0.75 * wait + 0.6 * push;
    F.up = 0.9 * wait - 0.5 * push;
    F.brow = 0.5 + 0.5 * wait;
    F.glow = 0.15;
    F.mood = wait > 0.5 ? 'sniff' : u < 0.5 ? 'haha' : u < 0.7 ? 'chuckle' : 'sleepy';
  }
  function die(t, p, F, calm) {
    const q = min(p, BURST),
      jerk = [0.09, 0.2, 0.3].reduce((s, a) => s + (q > a ? exp(-(q - a) * 26) * cos((q - a) * 85) : 0), 0),
      w = ease(q / BURST);
    P.burst = p > BURST ? (p - BURST) * 2.2 : -1;
    P.jump = 0.25 * max(0, jerk) + 0.1 * w ** 4;
    P.roll = 0.05 * jerk;
    P.nod = -0.05 * w + 0.04 * jerk;
    P.out = 0.25 + 0.4 * jerk + 0.7 * w ** 4;
    petals((i) => 0.6 * abs(jerk) * abs(sin(i * 2.4)) - 0.3 * w ** 3);
    P.shake = 0.9 * w * w;
    P.steam = p < BURST ? w : 0;
    F.mood = p < 0.09 ? 'stun' : p < BURST ? 'shock' : 'ko';
    F.glow = p > BURST ? 0 : w;
    F.brow = 1;
  }
  function fidget(t, F, calm) {
    const itch = now(t, 8, 3.3, 0.8),
      clockwork = now(t, 8, 2.2, 4.6),
      w = angle('calm', 0, t);
    if (itch >= 0) {
      // His chin itches. The lowest petal comes up and scratches. Oh, that is good. Oh no, not there.
      const k = lowest(w),
        up = ease((itch - 0.06) / 0.14) * (1 - ease((itch - 0.86) / 0.1)),
        rub = ease((itch - 0.2) / 0.05) * (1 - ease((itch - 0.55) / 0.04)),
        burst = ease((itch - 0.56) / 0.03) * (1 - ease((itch - 0.86) / 0.1));
      if (burst > 0) tickled(t, burst, F, calm);
      P['b' + k] = 2.36 * up + (0.16 * rub + 0.05 * burst) * sin(t * 24);
      P.nod += 0.035 * rub;
      P.out += 0.2 * rub * (1 - burst);
      if (itch < 0.56) {
        F.mood = itch < 0.2 ? 'sniff' : itch < 0.5 ? 'sleepy' : 'wink';
        F.up = -0.9 * up * (1 - rub * 0.4);
        F.look = 0.25 * sin(t * 12) * rub;
        F.brow = 0.6 * rub;
      } else F.mood = burst > 0.3 ? F.mood : 'chuckle';
    } else if (clockwork >= 0) {
      // He sends one roller all the way round and keeps his eyes on it. They arrive a little later than it does.
      const on = span(clockwork, 0.04, 0.88, 0.06),
        a = -(w - 60 * RAD) + 0.45,
        late = ease((clockwork - 0.82) / 0.06) * (1 - ease((clockwork - 0.95) / 0.05));
      F.look = -sin(a) * on;
      F.up = cos(a) * on;
      P.roll += -0.03 * sin(a) * on;
      P.nod -= 0.03 * cos(a) * on;
      F.mood = late > 0.3 ? 'dazed' : clockwork > 0.12 && clockwork < 0.75 ? 'manic' : 'idle';
      P.purr = 5 * on;
      P.dizzy = 0;
      petals(0.05 + 0.08 * on);
    }
  }

  // ---- numbers into joints
  const v = V();
  // How high the axis must be for him to rest on the floor when he is turned by `a`: on the rim, on the belts or on his back.
  const EDGE = [
      [TRACK + BELT.width / 2, 0],
      [TRACK + BELT.width / 2, 2.2],
    ].flatMap(([x, y]) => [
      [x, y - AXLE],
      [-x, y - AXLE],
    ]),
    rest = (a) => EDGE.reduce((h, [x, y]) => max(h, -(x * sin(a) + y * cos(a))), RIM);
  function apply(spring = true) {
    const { t, calm } = P,
      s = spring ? 1 : 0,
      sh = P.shake * calm * 0.05,
      h = rest(P.spin);
    J.all.position.set(sh * 0.7 * sin(t * 83), h - AXLE + P.jump, P.z);
    J.all.rotation.set(0, P.ry, 0);
    J.spin.rotation.z = P.spin;
    J.cart.rotation.z = sh * 0.12 * sin(t * 71);
    let nod = P.nod + s * G.nod.x * (P.spin ? 0 : 1) + sh * 0.12 * sin(t * 97);
    const outer = clamp(P.out + s * G.out.x, -0.62, 1.75);
    // The rim may touch the floor, never go under it.
    for (let i = 0; i < 6 && !P.spin; i++) {
      const c = cos(nod),
        low =
          PINS[0] + (AXLE - PINS[0]) * c - (WZ - PINS[1] + outer) * sin(nod) - RIM * c - 0.26 * abs(sin(nod)) + P.jump;
      if (low >= -0.01) break;
      nod += low / (WZ - PINS[1] + outer);
    }
    J.drum.rotation.set(nod, 0, P.roll + s * G.roll.x);
    J.hub.position.set(0, AXLE - PINS[0], WZ - PINS[1] + outer);
    J.hub.rotation.set(0, 0, 0);
    J.wheel.position.set(0, 0, 0);
    J.wheel.rotation.set(0, 0, -(W + s * G.wheel.x) - P.spin);
    for (const k of SIX) {
      const b = J['blade' + k],
        c = J['cut' + k],
        a = petal(k),
        e = spoke(k);
      b.position.set(HINGE * sin(a), HINGE * cos(a), LIFT);
      b.rotation.set(clamp(P['b' + k] + s * G.b[k].x, -0.42, 2.7), 0, -a);
      b.scale.setScalar(1);
      c.position.set((OUT - 0.02) * sin(e), (OUT - 0.02) * cos(e), 0.5);
      c.rotation.set(0, purr * (k % 2 ? 1 : -1), -e);
      c.scale.setScalar(1);
    }
    J.key.position.copy(KEY);
    J.key.rotation.set(
      KEYR.x,
      KEYR.y,
      KEYR.z + clickKey(t, { every: S.phase === 'wind' ? 0.2 : 0.8 }) + s * G.key.x,
      KEYR.order,
    );
    J.drum.position.set(0, ...PINS);
    const go = way + P.z,
      turn = (yawed + P.ry) * TRACK;
    [0, 1].forEach((i) => {
      const d = go + (i ? -turn : turn) + twirled;
      me.treads[i].roll(d);
      J['roll' + i + 0].rotation.x = J['roll' + i + 1].rotation.x = d / BELT.wheels[0][2];
    });
    pieces();
    stream();
    const F = P.F,
      face = me.face;
    face.express(F.mood);
    face.look(clamp(F.look, -1, 1), clamp(F.up, -1, 1));
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
    Object.assign(live, { grind: P.grind, steam: P.burst >= 0 ? 0 : P.steam, dizzy: P.dizzy });
  }
  const clamp = (x, a, b) => max(a, min(b, x)),
    KEY = J.key.position.clone(),
    KEYR = J.key.rotation.clone();

  // The water: out of the gutter, down on the petal that stands in its way, along it to the lower edge, and to the floor.
  const B0 = new T.Matrix4(),
    qa = V(),
    qb = V(),
    mid = V(),
    way4 = [V(), V(), V(), V()],
    wetAt = { on: 0 };
  function stream() {
    const { race, water, pool, drops } = me.mill,
      on = P.wet > 0 && !plain;
    race.visible = water.mesh.visible = pool.visible = drops.visible = on;
    wetAt.on = 0;
    if (!on) return;
    const t = P.t,
      X = LIP[0] - 0.42;
    let best = null;
    for (const k of [0, 2, 4]) {
      loose.where('blade' + k, B0);
      qa.set(-1, 1.25, -0.36).applyMatrix4(B0);
      qb.set(1, 1.25, -0.36).applyMatrix4(B0);
      if (qb.x - qa.x < 0.05 || qa.y < AXLE) continue;
      const s = (X - qa.x) / (qb.x - qa.x);
      if (s < 0 || s > 1) continue;
      mid.lerpVectors(qa, qb, s);
      if (!best || mid.y > best.at.y)
        best = { at: mid.clone(), end: qb.clone(), w: ease((1 - s) / 0.12) * ease(s / 0.12) };
    }
    const [a, b, c, d] = way4,
      w = best?.w ?? 0;
    a.set(...LIP);
    b.set(X, 5.2, LIP[2]);
    c.set(X, 4.0, LIP[2]);
    d.set(X + 0.02, 0.05, LIP[2]);
    if (best) {
      b.lerp(best.at, w);
      c.lerp(best.end, w);
      d.lerp(v.set(best.end.x + 0.55, 0.05, best.end.z), w);
      wetAt.on = w;
    }
    water.set(
      (u, o) => {
        if (u < 0.15) {
          const q = u / 0.15;
          o.set(9.3 + (a.x - 9.3) * q, a.y + (9.3 - a.x) * (1 - q) * 0.05, a.z);
        } else if (u < 0.55) {
          const q = (u - 0.15) / 0.4;
          o.set(
            a.x + (b.x - a.x) * min(1, q * 1.7) ** 0.8,
            a.y + (b.y - a.y) * q * q * (0.4 + 0.6 * q),
            a.z + (b.z - a.z) * q,
          );
        } else if (u < 0.68) o.lerpVectors(b, c, (u - 0.55) / 0.13);
        else {
          const q = (u - 0.68) / 0.32;
          o.set(c.x + (d.x - c.x) * q, c.y + (d.y - c.y) * (0.35 * q + 0.65 * q * q), c.z + (d.z - c.z) * q);
        }
      },
      (u) =>
        (u < 0.15 ? 1.15 : 1 - 0.25 * beat(u, 0.2, 0.45, 0.5, 0.56) + 0.35 * w * beat(u, 0.5, 0.56, 0.66, 0.74)) *
        (1 + 0.12 * sin(u * 46 - t * 17) + 0.06 * sin(u * 91 - t * 29)),
    );
    for (let i = 0; i < 30; i++) {
      // round drops: every third one jumps off the petal, the others out of the pool
      const f = t * (1.5 + 0.25 * sin(i * 5.1)) + i * 0.381,
        u = f - floor(f),
        h = sin((i + 31 * floor(f)) * 12.9) * 43758.5,
        r = h - floor(h),
        way = (i * 2.4 + r * 2) % TAU,
        off = i % 3 === 0,
        s = (off && wetAt.on < 0.3 ? 0 : 1) * (0.05 + 0.06 * r) * (1 - u * u),
        x = (0.5 + 1.1 * r) * u;
      B0.makeScale(max(s, 1e-4), max(s, 1e-4) * 1.25, max(s, 1e-4)).setPosition(
        (off ? b.x + 0.35 : d.x) + sin(way) * x,
        max(0.03, (off ? b.y + 0.15 : 0.12) + (off ? 1.6 : 2.6 + 1.6 * r) * u - (off ? 2.6 : 3.4 + 1.6 * r) * u * u),
        (off ? b.z : d.z) + cos(way) * x,
      );
      drops.setMatrixAt(i, B0);
    }
    drops.instanceMatrix.needsUpdate = true;
    pool.position.set(d.x, 0.005, d.z);
    const r = 0.95 + 0.07 * sin(t * 13);
    pool.scale.set(r * 1.15, 0.16 + 0.05 * sin(t * 19), r);
  }

  const left = new Map();
  function leaving(tag, state, names) {
    if (left.has(tag)) return left.get(tag);
    const keep = [P, W, purr],
      out = {};
    plain = true;
    aim({ time: 0, move: 0, flash: 0, ...state });
    W = angle(P.how, P.p, 0);
    purr = 0;
    apply(false);
    plain = false;
    for (const n of names) out[n] = loose.where(n);
    [P, W, purr] = keep;
    left.set(tag, out);
    apply();
    return out;
  }
  function pieces() {
    if (plain) return;
    for (const k of SIX)
      for (const [n, g, tag, when, up] of [
        ['cut' + k, P['c' + k], 'c' + k, pop(POPS.indexOf(k)), 1],
        ['blade' + k, P['g' + k], 'g' + k, fall((k - 1) / 2), 0],
      ]) {
        if (!(g >= 0)) continue;
        if (g > 50) {
          J[n].scale.setScalar(1e-4);
          continue;
        }
        const f = leaving(tag, { phase: 'act', p: when - 1e-4, extra: { act: 'disarmed' } }, [n])[n],
          x = f.elements[12],
          y = f.elements[13] - AXLE,
          r = hypot(x, y) || 1,
          side = Math.sign(x) || (k < 3 ? 1 : -1);
        loose.fly(
          n,
          f,
          up
            ? {
                v: [(x / r) * 2.8 + side * (k % 3 === 1 ? 0.1 : 0.9), 6 + 3 * max(0, y / r), 2.7 + 0.7 * sin(k * 2.2)],
                spin: [6, 3 * sin(k), 5 * side],
              }
            : { v: [side * 2.6, 4.5, 3.4 + 0.3 * k], spin: [-3.5, 0, 2.2 * side] },
          g,
        );
      }
    if (P.burst >= 0) {
      const f = leaving('burst', { phase: 'die', p: BURST - 1e-4 }, LOOSE);
      LOOSE.forEach((n, i) => {
        const x = f[n].elements[12],
          y = f[n].elements[13] - AXLE;
        loose.fly(
          n,
          f[n],
          n === 'drum'
            ? { v: [0, 5, -2], spin: [-0.3, 0, 0.2] }
            : n === 'hub'
              ? { v: [0, 9, 4.5], spin: [-1.6, 0.4, 0.5] }
              : n === 'wheel'
                ? { v: [1.5, 12, 1.5], spin: [3.0, 0.5, 1] }
                : {
                    v: [x * 2.2 + sin(i * 2.7), 9 + y * 1.6 + 2 * sin(i * 1.9), 3 + 3 * sin(i * 3.1)],
                    spin: [5 * sin(i * 2.3 + 1), 3 * sin(i * 4.1), 6 * cos(i * 1.7)],
                  },
          P.burst,
        );
      });
    }
  }

  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      key = k + (s.extra?.act ?? '');
    aim(s);
    const cut = key !== wasK || t < wasT || (P.how && P.how !== 'calm' && P.p < wasP - 0.3) || P.how !== old.how;
    if (cut) {
      const follows = t >= wasT && t - wasT < 0.12;
      from = follows && k !== 'strike' && k !== 'recover' && !(old.burst >= 0) ? old : null;
      start = t;
      if (P.how) {
        hold = 0;
        const d = W - angle(P.how, P.p, t),
          exact = FREE.test(P.how) ? TAU / 6 : TAU,
          n = exact * Math.round(d / exact);
        off = follows && (P.join || P.how === 'calm') ? d - n : 0;
        if (follows && FREE.test(P.how)) hold = n;
        if (P.how === 'calm') aim(s);
      }
    }
    if (P.how) W = angle(P.how, P.p, t) + off * (1 - ease(P.how === 'calm' ? (t - start) / 0.6 : P.p / (P.join || 1)));
    wasK = key;
    wasT = t;
    wasP = P.p;
    const lag = from ? 1 - ease((t - start) / 0.18) : 0;
    if (lag > 0)
      for (const n in P)
        if (
          typeof P[n] === 'number' &&
          typeof from[n] === 'number' &&
          !/^(t|p|m|calm|rate|join|burst|spin|[cg]\d)$/.test(n)
        )
          P[n] = mix(P[n], from[n], lag);
    apply();
  }

  // ---- time passes
  const root = V(),
    rootWas = V(),
    hubAt = V(),
    hubWas = V(),
    vel = V(),
    acc = V();
  let seen = 0,
    pWas = 0,
    kWas = '',
    yawWas = 0,
    gritWait = 0;
  const emit = (name, node, o) => me.fx?.emit?.(name, { on: node ? J[node] : me.root, ...o });
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm;
      if (!P.how) W += P.rate * dt;
      if (W > 600 * TAU) W -= 600 * TAU;
      purr = (purr + P.purr * dt) % (100 * TAU);
      twirled += P.run * dt;
      // How far he really went, along his own nose; on a stand he takes his own pace.
      root.copy(me.root.position).divideScalar(size);
      const yaw = me.root.rotation.y,
        dx = root.x - rootWas.x,
        dz = root.z - rootWas.z,
        moved = seen ? dx * sin(yaw) + dz * cos(yaw) : 0;
      way += abs(moved) > 0.004 && abs(moved) < 1.5 ? moved : (P.m || 0) * PACE * dt;
      if (seen) yawed += Math.atan2(sin(yaw - yawWas), cos(yaw - yawWas));
      yawWas = yaw;
      rootWas.copy(root);
      hubAt.setFromMatrixPosition(loose.where('hub', M));
      acc.copy(hubAt).sub(hubWas).divideScalar(dt);
      v.copy(acc);
      acc
        .sub(vel)
        .divideScalar(max(dt, 1 / 60))
        .clampLength(0, 160);
      vel.copy(v);
      hubWas.copy(hubAt);
      if (seen++ < 2 || P.burst >= 0) acc.set(0, 0, 0);
      const a = acc.multiplyScalar(k);
      run(G.nod, dt, P.nod, -a.y * 0.012);
      run(G.roll, dt, P.roll, a.x * 0.012);
      run(G.out, dt, P.out, -a.z * 0.05);
      for (const i of SIX)
        run(G.b[i], dt, P['b' + i], (-a.z * 0.1 - a.y * 0.08 * cos(petal(i) + W)) * (P['b' + i] > 2 ? 0.2 : 1));
      run(G.wheel, dt, 0, a.x * 0.1);
      run(G.key, dt, 0, a.y * 0.2);
      if (!Number.isFinite(W + purr + twirled + way + yawed)) W = purr = twirled = way = yawed = 0;
      spinRate = mix(spinRate, (W - wasW) / dt, 0.4);
      if (!Number.isFinite(spinRate)) spinRate = 0;
      wasW = W;
      live.spin = P.burst >= 0 || abs(spinRate) < 4 ? 0 : -spinRate;
      events(dt);
      pWas = P.p;
      kWas = S.phase + (S.extra?.act ?? '');
      const b = floor(((S.time ?? 0) + 0.4) / 3.7);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink(0.07);
      }
    }
    me.face.tick(dt);
  }
  const M = new T.Matrix4();
  function events(dt) {
    const k = S.phase,
      a = S.extra?.act,
      p = P.p,
      same = kWas === k + (a ?? '') && p >= pWas,
      w = same ? pWas : -1,
      over = (x) => p >= x && w < x && p - x < 0.2;
    if (!me.fx) return;
    const z = P.z + WZ;
    const low = { x: 0, y: 0.1, z: z + max(0.3, P.out + 0.3) },
      thud = (r) => {
        emit('slam', null, { x: 0, y: 0, z: P.z - 1, r, cracks: true, star: true });
        G.nod.v += 0.5;
        for (const s of G.b) s.v += 4;
      };
    if (k === 'strike') {
      if (over(0.03)) thud(1.6);
      if (P.grind > 0.5 && (gritWait -= dt) < 0) {
        gritWait = 0.05;
        emit('chips', null, {
          ...low,
          x: 1.4 * sin(p * 90),
          dir: [0.6 * sin(p * 50), 0.9, 0.5],
          n: 4,
          speed: 5,
          size: 0.09,
          colors: ['#8c867c', '#5e5a55', '#a9a296'],
        });
        emit('puff', null, { ...low, x: -1.5 * sin(p * 70), n: 1, r: 0.34, speed: 2 });
      }
      if (over(BITE)) {
        emit('clink', null, { ...low, y: 1, dir: [0, 0.6, 1], r: 0.9 });
        emit('sparks', null, { ...low, y: 0.6, dir: [0, 0.8, 0.6], n: 30, speed: 7 });
        emit('chips', null, { ...low, n: 14, speed: 7, size: 0.13, colors: ['#8c867c', '#5e5a55'] });
        G.wheel.v += 5;
        for (const s of G.b) s.v -= 6;
      }
    } else if (k === 'recover') {
      if (over(0.205)) thud(1.5);
      if (over(0.752)) thud(2.4);
      if (over(0.65)) {
        emit('chips', null, { ...low, n: 12, speed: 6, size: 0.11, colors: ['#8c867c', '#5e5a55'] });
        emit('puff', null, { ...low, n: 6, r: 0.4 });
      }
    } else if (k === 'fume')
      [0.31, 0.61, 0.89].forEach(
        (s) => over(s) && emit('slam', null, { x: 0, y: 0, z: z + 0.6, r: 1.3, cracks: false, star: true }),
      );
    else if (k === 'act') {
      if (a === 'drop' && over(DROP)) {
        emit('slam', null, { x: 0, y: 0, z: z + 1, r: 3, cracks: true, star: true });
        emit('puff', null, { x: 0, y: 0.05, z: z + 0.6, n: 14, r: 0.45, speed: 3 });
        emit('chips', null, { ...low, n: 10, speed: 5, colors: ['#8c867c', '#5e5a55'] });
        G.wheel.v += 3;
      }
      if (a === 'disarmed') {
        CLAMP.forEach(
          (s, i) =>
            over(s) &&
            (emit('clink', null, { x: i ? -3.9 : 3.9, y: 3.0, z: 3.2, dir: [i ? -1 : 1, 0, 0.6], r: 0.8 }),
            emit('sparks', null, { x: i ? -3.9 : 3.9, y: 3.0, z: 3.2, dir: [i ? -1 : 1, 0.5, 0.5], n: 16 })),
        );
        POPS.forEach((c, n) => {
          if (over(pop(n))) {
            emit('sparks', null, {
              at: loose.where('cut' + c).elements.slice(12, 15),
              dir: [0, 0.6, 1],
              n: 8,
              speed: 4,
            });
          }
        });
      }
    } else if (k === 'die') {
      [0.09, 0.2, 0.3].forEach((s, i) => {
        if (over(s))
          emit('sparks', 'hub', {
            at: [
              [2, 1.5, 0.6],
              [-2, -1, 0.6],
              [0.5, 2.6, 0.6],
            ][i],
            dir: [0, 0.4, 1],
            n: 18,
            speed: 6,
          });
      });
      if (over(BURST))
        emit('blast', null, { x: 0, y: AXLE, z: 1.5, r: 2.8, colors: ['red', 'blue', 'yellow', 'brass'] });
    }
    if (P.m > 0.5 && (gritWait -= dt) < 0) {
      gritWait = 0.5;
      emit('puff', null, { x: (floor(S.time * 2) % 2 ? 1 : -1) * TRACK, y: 0.05, z: -3.8, n: 2, r: 0.24, speed: 0.8 });
    }
  }
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.nod.v += 0.6 * z * power;
      G.roll.v -= 0.6 * x * power;
      G.out.v -= 3 * power;
      for (const s of G.b) s.v += 5 * power;
    },
  };
}
