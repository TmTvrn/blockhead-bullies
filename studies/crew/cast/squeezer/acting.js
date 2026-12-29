// How the squeezer moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// The machine is solved: the platen presses the sponge to the height that is really left between the jaws, the cylinder at his back
// points from eye to eye, the lock turns one tooth per pump, the hands hold the lever where it is.
import * as T from 'three';
import { normals } from '../../kit/normals.js';
import { ease, clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, pulse, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { springOf as spring, run } from '../../kit/springs.js';
import { reach, place, where, toss, Drops, Floor } from '../../kit/acting/floor.js';
import {
  TRAY,
  MID,
  SPONGE,
  STROKE,
  HINGE,
  PLATEN,
  UPPER,
  FORE,
  LEVER,
  ARM,
  NOZZLE,
  TURN,
  CYL,
  WHEEL,
  TANK,
  LOCK,
} from './model.js';
import { weld } from '../../kit/weld.js';
const { exp, hypot, floor, atan2 } = Math,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
export const CARD = {
  name: 'Squeezer',
  line: 'A show-off with a press for a mouth, guardian of the acid site: he squeezes, he fires, he poses.',
  weapon: 'Three pumps on the lever, then a flat wave of acid slime across the floor',
  tool: 'Bounce his own spray into the press lock on his front: it jams, bursts off, and the sponge shoots out of his jaws. Then the platen falls off its pistons.',
  helps: 'Presses golden berries, gently, with his bare chin, and pours cups for everybody',
  size: [1.45, 3.55, 11],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Squeeze!': [
    ['notice', 0.42],
    ['wind', 2.3],
    ['strike', 0.8],
    ['recover', 3.2],
  ],
  'Triple shot': [
    ['notice', 0.3],
    ['wind', 0.55, { mode: 'lob' }],
    ['strike', 2.1, { mode: 'lob' }],
    ['recover', 0.9, { mode: 'lob' }],
  ],
  Roll: [['idle', 2.8, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 1.9]],
  Panic: [['panic', 1.6]],
  Gasp: [['gasp', 0.6]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: act('disarmed', 4.4),
  Surrender: act('surrender', 4.4),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  Waves: act('waves', 4),
  'Knocked out': [['die', 2.2]],
};
const SPEED = 1.5 / SCALE,
  STRIKE = 0.8,
  RECOVER = 3.2,
  LOB = 2.1,
  LIMP = { t: 1, F: 1, calm: 1, wave: 1, k: 1, noblend: 1 };
// When each of the three shots leaves (of p), and where it lands. The third is only a bubble.
const SHOTS = [
    [0.1, -0.9, 6.6],
    [0.36, 1.0, 7.0],
  ],
  FLIGHT = 0.24;

// The recover in its own beats: half a second of laughing, .3 s in which the plate trembles up, then the pop. `told` gives the beat (0 to 1.16) that belongs to p.
const LAUGH = 0.5,
  POP = 0.8,
  told = (p) => {
    const s = p * RECOVER;
    if (s < POP) return (0.1499 * s) / POP;
    const o = 0.39 + s - POP + 0.0002;
    return (o < 1.35 ? o : o + (PI / 34) * 2.6) / 2.6;
  };
const SINK = 0.075; // the lugs of the treads end that high over y = 0 in the model
export function makeActing(me) {
  weld(me);
  const floorOf = new Floor(me);
  const J = me.joints,
    live = (me.live = { steam: 0, sizzle: 0, dizzy: 0 }),
    F0 = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 },
    drops = new Drops(me.drops, 6, 0.25);
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    tip: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    jaw: 0,
    ext: 0,
    lever: 0,
    tooth: 0,
    lockShake: 0,
    level: 0.03,
    flow: 0,
    spout: 0,
    bubble: 0,
    by: 0,
    wave: -1,
    steam: 0,
    shake: 0,
    jig: 0,
    puff0: 0.5,
    puff1: 0.5,
    valve: 0,
    // Hands: how far out, how high, how far to the front; the elbow's way; how the fist is turned. 0 = right, 1 = left (at the lever).
    x0: 2.72,
    y0: 1.72,
    z0: 0.35,
    ox0: 1.4,
    oy0: 0.5,
    oz0: -1,
    a0: 0,
    b0: 0,
    c0: 0,
    x1: 2.72,
    y1: 1.72,
    z1: 0.35,
    ox1: 1.4,
    oy1: 0.5,
    oz1: -1,
    a1: 0,
    b1: 0,
    c1: 0,
    grip: 0,
    sy: 0,
    sr: 0,
    stretch: 0,
    gone: 0,
    lost: 0,
    helps: 0,
    juice: 0,
    cup: 0,
    pour: 0,
    act: 0,
    dizzy: 0,
    die: 0,
    drop: 0,
    flat: 1,
    wide: 1,
    held: 0,
    lift: 0,
  });
  let P = fresh(),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    way = 0,
    winks = 0;
  const G = {
      rx: spring(9, 0.22, 0.3, 0.16),
      rz: spring(9, 0.22, 0.3, 0.16),
      jaw: spring(26, 0.13, 0.45, 0.35),
      sx: spring(9, 0.07, 0, 0.55),
      sz: spring(9, 0.07, 0, 0.55),
      sponge: spring(30, 0.13, 0, 0.45),
      sway: spring(16, 0.12, 0, 0.3),
      valve: spring(40, 0.12, 0.6, 0.3),
      lever: spring(34, 0.13, 0.3, 0.4),
      pawl: spring(60, 0.14, 0, 0.5),
      b0: spring(26, 0.13, 0.4, 0.25),
      b1: spring(26, 0.13, 0.4, 0.25),
    },
    lag = [0, 1].map(() => [0, 1, 2].map(() => spring(17, 0.42, 0.3, 0.6)));
  const hand = (i, x, y, z, w = 1) => {
      P['x' + i] = mix(P['x' + i], x, w);
      P['y' + i] = mix(P['y' + i], y, w);
      P['z' + i] = mix(P['z' + i], z, w);
    },
    elbow = (i, x, y, z, w = 1) => {
      P['ox' + i] = mix(P['ox' + i], x, w);
      P['oy' + i] = mix(P['oy' + i], y, w);
      P['oz' + i] = mix(P['oz' + i], z, w);
    },
    wrist = (i, x, y, z, w = 1) => {
      P['a' + i] = mix(P['a' + i], x, w);
      P['b' + i] = mix(P['b' + i], y, w);
      P['c' + i] = mix(P['c' + i], z, w);
    };
  // Poses he has practised. Double biceps, one arm out, and everything at once in front of the belly.
  const biceps = (i, w = 1) => {
      hand(i, 2.5, 4.72, 0.1, w);
      elbow(i, 1.6, -0.1, 0.0, w);
      wrist(i, 0.5, 0, 0, w);
      P['puff' + i] = mix(P['puff' + i], 1, w);
    },
    point = (i, w = 1) => {
      hand(i, 4.2, 4.5, 0.5, w);
      elbow(i, 0, -1, -0.2, w);
    },
    crab = (w = 1) => {
      for (const i of [0, 1]) {
        hand(i, 0.62, 2.35, 2.35, w);
        elbow(i, 1.5, 0.7, 0, w);
        P['puff' + i] = mix(P['puff' + i], 0.95, w);
      }
    },
    hips = (i, w = 1) => {
      hand(i, 2.15, 1.75, 0.5, w);
      elbow(i, 1.6, 0.1, -0.3, w);
    };

  function aim({
    time: t = 0,
    phase: k = 'idle',
    p = 0,
    move: m = 0,
    flash = 0,
    mode = '',
    reduce = false,
    extra = NONE,
  }) {
    P = fresh();
    extra = extra ?? NONE;
    const F = { ...F0 },
      calm = reduce ? 0.35 : 1;
    // Standing about: he breathes with his chest out, and the slime with him.
    const b = sin(t * 2.4);
    P.jaw = 0.012 + 0.012 * b;
    P.rx = -0.03;
    P.y0 += 0.05 * b;
    P.y1 += 0.05 * b;
    P.x0 += 0.05 * b;
    P.x1 += 0.05 * b;
    P.ext = 0.02 - 0.02 * b;
    if (m > 0.01) {
      // the walk of a man who carries two invisible barrels
      const s = sin((t * 2 * PI) / 1.4),
        c = cos((t * 2 * PI) / 1.4),
        clack = (x) => {
          const u = (((x % 0.35) + 0.35) % 0.35) / 0.12;
          return u < 0.3 ? ease(u / 0.3) : 1 - ease((u - 0.3) / 0.7);
        },
        hit = clack(t) * m * calm,
        late = clack(t - 0.08) * m * calm;
      P.ry = 0.17 * s * m;
      P.rz = 0.055 * c * m * calm;
      P.rx = 0.03 * m + 0.02 * abs(c) * m;
      for (const [i, d] of [
        [0, 1],
        [1, -1],
      ]) {
        hand(i, 2.8, 1.9 + 0.12 * abs(s), 0.35 + 0.75 * d * s, m);
        P['puff' + i] = 0.62;
      }
      P.jaw += 0.03 * abs(s) * m + 0.05 * late;
      P.y0 -= 0.07 * late;
      P.y1 -= 0.07 * late;
      P.drop = 0.05 * hit;
      P.stretch = -0.09 * late;
      P.level += 0.05 * late;
      P.valve = 0.25 * late;
      F.mood = 'smug';
    }
    const f = feel(t, k, p, { extra, reduce }, 12);
    if (f.mood) {
      F.mood = f.mood;
      F.look = f.look;
    }
    if (k === 'wind') mode === 'lob' ? cock(t, p, F) : pump(t, p, F, calm);
    else if (k === 'strike') mode === 'lob' ? triple(t, p, F, calm) : fire(t, p, F, calm);
    else if (k === 'recover') mode === 'lob' ? puzzled(t, p, F) : sproing(t, p, F, calm);
    else if (k === 'laugh') {
      // The lever does the laughing: every ha is a pump, every pump a toot out of the valve.
      P.grip = 1;
      P.lever = 0.35 + 0.42 * f.ha;
      P.ext = 0.12 + 0.42 * f.ha;
      P.jaw = 0.1 * (1 - f.ha) + 0.1 * f.back;
      P.valve = 0.9 * (1 - f.ha);
      P.steam = f.ha < 0.4 ? 0.7 : 0;
      P.rx = -0.1 * f.back + 0.05;
      P.rz = f.roll;
      P.tooth = 0;
      hand(0, 1.75, 1.72 + 0.7 * f.ha, 1.0);
      elbow(0, 1.6, 0.6, -0.4);
      F.up = 0.3 * f.back;
    } else if (k === 'notice') {
      const up = beat(p, 0.02, 0.2, 0.5, 0.95);
      P.jaw = 0.22 * up;
      P.stretch = 0.25 * up;
      P.valve = up;
      P.y = 0;
      for (const i of [0, 1]) {
        hand(i, 2.7, 2.6, 0.9, up);
        P['puff' + i] = 0.5 + 0.4 * ease((p - 0.4) / 0.4);
      }
      P.rx = -0.06 * up;
    } else if (k === 'gasp') {
      const up = beat(p, 0, 0.16, 0.6, 1);
      P.jaw = 0.34 * up;
      P.stretch = 0.4 * up;
      for (const i of [0, 1]) {
        hand(i, 1.5, 3.9, 1.9, up);
        elbow(i, 1.4, -0.6, 0, up);
      }
      P.rx = -0.07 * up;
      F.brow = up;
    } else if (k === 'panic') {
      // Fear wrings him: the sponge is squeezed by itself, sweat runs, the treads go both ways.
      const on = ease(p / 0.08) * (1 - ease((p - 0.9) / 0.1)),
        s = sin(t * 26);
      P.ext = (0.42 + 0.16 * s) * on;
      P.jig = 0.34 * sin(t * 13) * on * calm;
      P.ry = 0.35 * f.look * on;
      P.shake = 0.5 * on;
      P.valve = 0.5 * on * abs(s);
      for (const i of [0, 1]) {
        hand(i, 1.95, 4.75 + 0.1 * s, 0.9, on);
        elbow(i, 1.5, -0.4, -0.2, on);
        P['puff' + i] = 0.5 - 0.35 * on;
      }
      F.brow = 1;
    } else if (k === 'ouch') {
      const hit = beat(p, -0.02, 0.06, 0.24, 1);
      P.jaw = 0.42 * hit;
      P.rx = 0.4 * f.lean * -1 * 0.5;
      P.rz = 0.35 * f.roll;
      P.tip = -0.05 * hit;
      P.z = -0.35 * hit;
      P.stretch = 0.3 * hit;
      for (const i of [0, 1]) {
        hand(i, 2.9, 3.1, 0.9, hit);
      }
      P.valve = hit;
    } else if (k === 'stun') dizzy(t, p, F, calm);
    else if (k === 'act') (({ disarmed, surrender, helps, waves })[extra.act] ?? flex)(t, p, F, calm, extra);
    else if (k === 'die') {
      P.die = p;
      const on = ease(p / 0.3);
      P.shake = on * 1.4;
      P.ext = 0.5 * on;
      P.jaw = 0.1 * on * abs(sin(t * 30));
      P.steam = on;
      P.valve = 1;
      P.puff0 = P.puff1 = 0.5 + on * 0.9;
      P.level = 0.03 + 0.81 * on;
      for (const i of [0, 1]) hand(i, 2.9, 3.4, 0.8, on);
      F.mood = p < 0.3 ? 'shock' : 'ko';
      F.brow = 1;
      F.glow = on;
    } else if (k === 'idle' && extra.calm) fidget(t, F, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') P.jaw += 0.12 * clamp01(flash);
    P.F = F;
    P.t = t;
    P.calm = calm;
    P.k = k;
  }

  // Tell: he flexes for you. Load: three pumps, three teeth. Hang: everything he has, and the valve begins to whistle.
  const strokes = (p, list) => {
    let l = 0,
      e = 0,
      n = 0;
    for (const [a, b, c] of list) {
      const down = ease((p - a) / (b - a)),
        up = ease((p - b) / (c - b));
      l += down * (1 - up);
      e += down;
      n += down;
    }
    return [l, e / list.length, n];
  };
  function pump(t, p, F, calm) {
    const show = beat(p, 0, 0.07, 0.13, 0.22);
    biceps(0, show);
    biceps(1, show);
    P.jaw += 0.1 * show;
    P.ry = 0.2 * show * sin(p * 30);
    F.mood = p < 0.18 ? 'smug' : p < 0.42 ? 'grit' : p < 0.66 ? 'angry' : 'rage';
    const on = ease((p - 0.15) / 0.08);
    P.grip = on;
    hips(0, on);
    let [l, e, n] = strokes(p, [
      [0.24, 0.32, 0.4],
      [0.43, 0.51, 0.59],
      [0.62, 0.72, 9],
    ]);
    P.lever = l;
    P.ext = 0.02 + 0.98 * e;
    P.tooth = n;
    P.lockShake = 0.4 * e * calm;
    P.rx = 0.14 * l - 0.05 * e;
    P.rz = -0.05 * l;
    P.ry += -0.12 * l * (1 - show);
    P.y = 0;
    P.tip = 0.02 * l;
    P.jaw = -0.03 * l + 0.012;
    P.level = 0.03 + 0.93 * e;
    P.flow = 0.35 * e + 0.65 * (p > 0.24 && p < 0.8 ? 1 : 0) * l;
    P.puff1 = 0.5 + 0.55 * l;
    P.puff0 = 0.5 + 0.3 * e;
    const hang = ease((p - 0.76) / 0.08);
    P.shake = 0.35 * l * e + 0.9 * hang;
    P.steam = hang;
    P.valve = 0.35 * e * abs(sin(t * 31)) + hang * (0.8 + 0.2 * sin(t * 60));
    P.spout = 0.5 * hang * abs(sin(t * 40));
    F.glow = 0.2 * e + 0.8 * hang;
    F.brow = -e;
  }
  // Release: the wave leaves flat and low, and kicks him back on his own treads.
  function fire(t, p, F, calm) {
    P.grip = 1;
    P.lever = 1;
    P.ext = 1;
    P.tooth = 3;
    P.puff1 = 1;
    P.puff0 = 0.8;
    hips(0);
    P.wave = p * STRIKE;
    const kick = 1 - exp(-p * 9),
      out = 1 - ease((p - 0.6) / 0.35);
    P.z = -1.15 * kick;
    P.tip = -0.13 * beat(p, 0, 0.07, 0.12, 0.42) + 0.025 * beat(p, 0.36, 0.45, 0.47, 0.62);
    P.rx = 0.12 - 0.22 * beat(p, 0, 0.06, 0.3, 0.8);
    P.level = mix(0.96, 0.08, ease(p / 0.85));
    P.spout = out;
    P.shake = 0.8 * out;
    P.jaw = -0.03;
    P.steam = out * 0.4;
    P.valve = 0.5 * out;
    F.mood = p < 0.5 ? 'bellow' : 'manic';
    F.glow = 1 - p;
  }
  // The sponge has the last word: it springs back and throws his jaw open. He cannot reach it.
  function sproing(t, whole, F, calm) {
    const p = told(whole),
      r = whole;
    const at = 0.15,
      u = p - at,
      go = u > 0 ? 1 : 0;
    P.wave = STRIKE + r * RECOVER;
    P.level = mix(0.08, 0.03, ease((r - 0.3) / 0.45));
    P.flow = go * 0.5 * (1 - ease((p - 0.7) / 0.1));
    P.z = -1.15 + 1.15 * ease((r - 0.38) / 0.48);
    P.tooth = 3;
    const shut = clamp01((p - 0.74) / 0.055) ** 2,
      fling = go * (1 - exp(-max(0, u) * 60)),
      open = 0.98 * fling * (1 - shut),
      rock = exp(-max(0, u) * 9) * sin(max(0, u) * 62);
    if (!go) {
      // He laughs. Then the plate under his chin lifts, three times, each time higher; the laugh stops, he looks down.
      const x = r * RECOVER,
        w = ease(x / 0.13),
        ha = 1 - ease((x - LAUGH) / 0.06),
        jerk = [
          [0, 0.05],
          [0.1, 0.09],
          [0.2, 0.14],
        ].reduce((a, [h, y]) => a + y * beat(x - LAUGH, h, h + 0.03, h + 0.06, h + 0.1), 0),
        tell = 1 - ha;
      P.ext = 1 - jerk / STROKE;
      P.lever = 1 - 0.5 * jerk;
      P.grip = 1;
      hips(0, 1);
      P.puff0 = P.puff1 = 1;
      F.mood = x < LAUGH + 0.03 ? 'haha' : 'shock';
      F.up = -0.9 * tell;
      F.brow = tell;
      P.jaw = 0.035 * abs(sin(x * 24)) * ha + 0.55 * jerk;
      P.rx = 0.03 * abs(sin(x * 24)) * ha * -1 + 0.05 * tell;
      P.ry = 0.1 * w * ha;
      P.lockShake = 12 * jerk;
      P.valve = 4 * jerk;
      return;
    }
    P.ext = 0.02;
    P.lever = max(0, 1 - u * 22);
    P.grip = 1 - ease(u / 0.032);
    P.jaw = open * (1 + 0.16 * rock) + 0.03 * beat(p, 0.79, 0.805, 0.81, 0.86);
    // Up it goes, over once, and home again.
    const s = clamp01(u / 0.2);
    P.sy = 2.5 * hop(s);
    P.sr = -2 * PI * ease(s);
    P.stretch =
      0.35 * beat(u, 0, 0.02, 0.05, 0.12) -
      0.4 * beat(u, 0.19, 0.205, 0.215, 0.28) +
      0.2 * beat(u, 0.23, 0.26, 0.27, 0.34) -
      0.35 * beat(p, 0.78, 0.795, 0.8, 0.85);
    const shock = beat(u, 0, 0.02, 0.1, 0.2);
    hand(1, 3.0, 4.6, -0.3, shock);
    hand(0, 2.9, 3.6, 0.2, shock);
    P.rx = -0.12 * shock;
    P.tip = -0.06 * beat(u, 0, 0.03, 0.05, 0.14);
    P.valve = shock;
    // Up on his toes for it. Twice. His arms are for show.
    const try1 = span(p, 0.4, 0.68, 0.06),
      jump = abs(sin((p - 0.4) * 34));
    for (const i of [0, 1]) {
      hand(i, 1.45, 4.9 + 1.0 * jump, 1.2, try1);
      elbow(i, 1.4, -0.4, 0.3, try1);
      wrist(i, -0.6, 0, 0, try1);
      P['puff' + i] = 0.4;
    }
    P.rx += try1 * (-0.05 - 0.05 * jump);
    // Then he simply nods, and it falls shut.
    P.rx += 0.2 * beat(p, 0.69, 0.75, 0.78, 0.86) - 0.1 * beat(p, 0.66, 0.7, 0.705, 0.75);
    P.tip += 0.03 * beat(p, 0.7, 0.77, 0.79, 0.84);
    const fine = ease((p - 0.86) / 0.06);
    const home = 1 - ease((p - 1.04) / 0.07);
    biceps(0, fine * home);
    hips(1, fine * home);
    P.ry = -0.12 * fine * home;
    F.mood = p < 0.32 ? 'shock' : p < 0.4 ? 'blink' : p < 0.72 ? 'grit' : p < 0.86 ? 'stun' : 'wink';
    F.up = p < 0.72 ? 0.8 : 0;
  }

  // Second trick: three quick shots. The third is only a bubble.
  function cock(t, p, F) {
    const on = ease(p / 0.35);
    P.grip = on;
    hips(0, on);
    P.lever = 0.25 * on - 0.25 * ease((p - 0.5) / 0.4);
    P.rx = -0.08 * on;
    P.jaw = 0.05 * on;
    P.level = 0.03 + 0.61 * on;
    F.mood = 'manic';
    P.tooth = 0;
    P.valve = 0.2 * on;
  }
  function triple(t, p, F, calm) {
    P.grip = 1;
    hips(0);
    const hits = [0.1, 0.36, 0.6],
      l = hits.reduce((s, h) => s + beat(p, h - 0.07, h, h + 0.03, h + 0.13), 0),
      kick = hits.slice(0, 2).reduce((s, h) => s + beat(p, h, h + 0.025, h + 0.04, h + 0.16), 0),
      dud = p > 0.56 ? 1 : 0;
    P.lever = l;
    P.ext = 0.62 * l;
    P.puff1 = 0.5 + 0.5 * l;
    P.rx = 0.1 * l - 0.12 * kick;
    P.tip = -0.07 * kick;
    P.z = -0.3 * kick;
    P.level = 0.64 - 0.26 * ease((p - 0.1) / 0.1) - 0.26 * ease((p - 0.36) / 0.1) + 0.1 * dud;
    P.spout = kick;
    P.tooth = hits.reduce((s, h) => s + ease((p - h + 0.07) / 0.07), 0);
    P.ry = -0.1 * beat(p, 0, 0.06, 0.16, 0.24) + 0.12 * beat(p, 0.24, 0.32, 0.42, 0.52);
    P.by = p;
    const grow = ease((p - 0.6) / 0.22) * (p < 0.88 ? 1 : 0);
    P.bubble = 0.62 * grow * (1 + 0.05 * sin(t * 14));
    F.mood = p < 0.56 ? (l > 0.3 ? 'grit' : 'haha') : p < 0.66 ? 'grit' : p < 0.88 ? 'shock' : 'blink';
    F.up = dud ? -0.8 : 0;
    F.brow = dud;
    P.jaw += 0.05 * (1 - l) - 0.1 * dud * ease((p - 0.66) / 0.1);
  }
  function puzzled(t, p, F) {
    const on = 1 - ease((p - 0.7) / 0.3);
    P.level = 0.03;
    P.jaw = -0.08 * on;
    P.rx = 0.12 * on;
    hand(0, 0.9, 1.72 + 0.35 * abs(sin(p * 16)), 2.5, on);
    elbow(0, 1.5, 0.8, 0, on);
    hips(1, on);
    F.up = -0.8 * on;
    F.mood = p < 0.6 ? 'dazed' : 'smug';
  }

  function dizzy(t, p, F, calm) {
    const up = ease((p - 0.84) / 0.14),
      w = ease(p / 0.08) * (1 - up),
      r = 1 - 0.5 * p;
    P.dizzy = w;
    P.jaw = (0.24 + 0.16 * sin(t * 4.2)) * w;
    P.rz = 0.13 * sin(t * 3.4) * w * r * calm;
    P.rx = 0.09 * cos(t * 3.4) * w * calm;
    P.ry = 0.35 * sin(t * 1.7) * w;
    P.stretch = 0.06 * w * sin(t * 4.2);
    for (const i of [0, 1]) {
      const s = i ? 1 : -1;
      hand(i, 2.65 + 0.3 * s * sin(t * 3.4 - 0.7), 0.95, 0.5 + 0.4 * cos(t * 3.4 - 0.7), w);
      elbow(i, 1.2, 0.3, -0.4, w);
      P['puff' + i] = 0.5 - 0.4 * w;
    }
    P.valve = 0.5 * w * abs(sin(t * 7));
    F.mood = p < 0.3 ? 'stun' : 'dazed';
    F.look = sin(t * 3.4) * w;
    F.up = cos(t * 3.4) * w;
  }

  // The lock jams and bursts, the sponge shoots out. He bites on nothing and tries to look tough. Then the platen goes too.
  function disarmed(t, p, F, calm) {
    const s = p * 4.4;
    P.lost = 1;
    P.gone = s;
    const jam = clamp01(s / 0.45);
    P.lockShake = jam * (s < 0.45 ? 3 : 0);
    P.sizzle = s < 0.6 ? 1 : 0;
    P.shake = s < 0.45 ? jam : 0;
    P.lever = 0.5;
    P.grip = 1 - ease((s - 0.45) / 0.1);
    P.level = 0.5 - 0.46 * ease((s - 0.5) / 1.4);
    P.pour = 0.8 * beat(s, 0.5, 0.65, 1.5, 2);
    const u = s - 0.45,
      pop = beat(u, 0, 0.05, 0.25, 0.42);
    P.jaw = 0.55 * pop;
    P.ext = s < 0.45 ? 0.6 * jam : 0;
    P.rx = -0.12 * pop;
    P.valve = pop;
    if (u < 0) {
      F.mood = 'grit';
      F.glow = jam;
      F.up = -0.6;
      return;
    }
    P.puff0 = P.puff1 = 0.5;
    for (const i of [0, 1]) {
      hand(i, 2.9, 3.6, 0.8, pop);
    }
    // Clack. Clack. Clack: see how strong he is.
    const v = s - 1.15,
      tough = span(s, 1.2, 2.5, 0.2);
    const bite = [0, 0.32, 0.64].reduce((a, h) => a + beat(v, h, h + 0.1, h + 0.12, h + 0.26), 0);
    P.ext = s < 2.55 ? 1.32 * bite : 0;
    biceps(0, tough);
    biceps(1, tough);
    P.rx += 0.05 * bite;
    P.shake = 0.9 * bite;
    P.jaw += -0.03 * bite;
    // The platen lets go (s = 2.3). He looks at it, at you, at his arms.
    const see = ease((s - 2.55) / 0.3);
    P.jaw += -0.16 * see - 0.1 * ease((s - 3.5) / 0.5);
    P.rx += 0.07 * see;
    const sag = ease((s - 3.0) / 0.6);
    P.puff0 = mix(P.puff0, 0.02, sag);
    P.puff1 = mix(P.puff1, 0.02, sag);
    for (const i of [0, 1]) {
      hand(i, 2.35, 1.35, 0.8, sag);
      elbow(i, 1, 0.3, -0.5, sag);
    }
    P.ry = 0.14 * beat(s, 2.9, 3.1, 3.4, 3.7);
    {
      const u = beat(s, 3.98, 4.06, 4.1, 4.3);
      P.puff0 += 0.55 * u;
      P.valve += 0.5 * beat(s, 4.1, 4.13, 4.16, 4.3);
    } /* one arm tries once more, and lets out a toot */
    F.mood =
      s < 0.95
        ? 'shock'
        : s < 1.15
          ? 'stun'
          : s < 2.35
            ? bite > 0.5
              ? 'grit'
              : 'angry'
            : s < 3.3 || (s > 3.42 && s < 3.9)
              ? 'shock'
              : 'blink';
    F.up = s > 2.5 ? -0.7 : 0;
    F.brow = s > 2.4 ? 1 : 0;
  }
  // Two fists over the eyes, the jaw pulled down as far as it goes. Then one eye. Then, slowly, all of him.
  function surrender(t, p, F, calm) {
    P.lost = 1;
    P.gone = 99;
    P.level = 0.04;
    P.puff0 = P.puff1 = 0.12;
    const hide = ease(p / 0.09),
      peek = ease((p - 0.4) / 0.08),
      low = ease((p - 0.66) / 0.22),
      w = hide * (1 - low);
    P.jaw = -0.5 * w - 0.17 * low;
    P.rx = -0.05 * w + 0.05 * low;
    P.z = -0.5 * ease(p / 0.12);
    // Fear comes in bouts, the breath held between them; the fists follow a moment later. When he peeks, his own sponge on the floor answers with a wobble.
    const sec = p * 4.4,
      bouts = (x) =>
        (beat(x, 0.5, 0.56, 0.86, 0.94) + beat(x, 1.2, 1.26, 1.62, 1.7) + 0.6 * beat(x, 2.5, 2.54, 2.66, 2.72)) *
        w *
        calm,
      bout = bouts(sec),
      late = bouts(sec - 0.04),
      u = sec - 2.2;
    P.rz = 0.024 * sin(t * 63) * bout;
    P.jaw += 0.012 * sin(t * 63 + 1) * bout;
    P.valve = 0.5 * late * abs(sin(t * 31));
    if (u > 0) P.stretch = 0.26 * sin(u * 22) * exp(-u * 4.2);
    P.ry = 0.16 * peek * (1 - low);
    {
      const u = beat(sec, 3.98, 4.04, 4.08, 4.26);
      P.jaw += 0.07 * u;
      P.valve += 0.5 * u;
    } /* the last drop */
    for (const i of [0, 1]) {
      const s = i ? 0 : peek * (1 - low);
      hand(i, 0.58 + 0.6 * s, 5.02 - 0.6 * s + 0.05 * sin(t * 63 - 1.2) * late, 2.42 - 0.1 * s, w);
      elbow(i, 1.6, -0.7, 0.2, w);
      wrist(i, -0.55, 0, 0, w);
      if (low > 0) {
        hand(i, 2.0, 1.75, 1.25, low);
        elbow(i, 1.2, 0.4, -0.4, low);
      }
    }
    F.mood = p < 0.07 ? 'shock' : p < 0.45 || (p > 0.6 && p < 0.625) || (p > 0.9 && p < 0.92) ? 'blink' : 'shock';
    F.k = p > 0.7 ? 0.8 : 1;
    F.look = peek * (1 - low) * -0.5;
    F.up = -0.2 * w - 0.35 * low;
    F.brow = 1;
  }
  // Later: he presses berries with his bare chin, as gently as he can, and pours a cup.
  function helps(t, p, F, calm) {
    const s = p * 4,
      push = [0.6, 1.0, 1.4].map((h) => beat(s, h - 0.14, h, h + 0.16, h + 0.26)),
      l = push[0] + push[1] + push[2],
      deep = 0.7 * push[0] + 0.85 * push[1] + push[2],
      done = (h) => ease((s - h + 0.1) / 0.1);
    P.lost = 1;
    P.helps = 1;
    P.juice = 1;
    P.grip = 1;
    P.lever = 0.06 + 0.42 * l;
    P.jaw = -0.02 - 0.3 * deep;
    P.rx = 0.07 * l;
    P.puff1 = 0.45 + 0.45 * l;
    P.puff0 = 0.45;
    P.flow = 0.7 * l;
    // The berries give a little more every time and stay flat; what is left sinks into the grid, and new ones come up from below.
    const eaten = ease((s - 1.85) / 0.25),
      next = ease((s - 2.2) / 0.22);
    P.flat =
      s < 2.15
        ? mix(1 - 0.2 * done(0.6) - 0.18 * done(1.0) - 0.17 * done(1.4), 0.04, eaten)
        : max(0.04, next * (1 + 0.22 * sin(clamp01((s - 2.3) / 0.4) * 2 * PI) * exp(-max(0, s - 2.3) * 5)));
    P.wide = s < 2.15 ? 1 + 0.45 * (1 - max(0.45, P.flat)) : mix(0.8, 1, next);
    P.level = 0.2 + 0.15 * (done(0.6) + done(1.0) + done(1.4)) - 0.45 * ease((s - 1.75) / 1.05);
    const pour = beat(s, 1.6, 1.8, 2.6, 2.8);
    P.pour = pour;
    P.cup = ease((s - 1.8) / 0.95) * (1 - ease((s - 3.88) / 0.1));
    P.rz = 0.03 * sin(p * 2 * PI);
    // His right hand goes down for the full cup, lifts it, and he has a good look at what he made.
    const go = ease((s - 2.35) / 0.5),
      back = ease((s - 3.78) / 0.2),
      lift = ease((s - 2.98) / 0.24) * (1 - ease((s - 3.6) / 0.2)),
      bend = beat(s, 2.45, 2.88, 2.98, 3.2) + beat(s, 3.56, 3.78, 3.8, 3.99),
      look = beat(s, 2.5, 2.8, 3.6, 3.8);
    hand(0, 2.3, 2.0, 1.0);
    elbow(0, 1.5, 0.3, 0);
    const w = go * (1 - back);
    hand(0, mix(0.2, 0.9, lift), mix(1.35, 1.7, lift), mix(2.55, 2.8, lift), w);
    elbow(0, 1.6, 0.4, -0.2, w);
    P.rx += 0.36 * bend;
    P.rz += 0.14 * bend;
    P.held = s > 2.92 && s < 3.8 ? 1 : 0;
    P.lift = lift;
    P.ry = -0.1 * look;
    F.mood = s < 0.3 ? 'haha' : l > 0.4 ? 'grit' : s < 1.8 ? 'chuckle' : s < 3.05 ? 'smug' : s < 3.6 ? 'haha' : 'smug';
    F.up = -0.5 - 0.4 * look;
    F.look = -0.5 * look;
    F.brow = 0.5;
  }
  // He greets with a hug, and the hero is only a little too far away for it. Arms as wide as they go, and squeeze. Wider, and SQUEEZE: that was too much, his own head pops up and the valve toots.
  // He holds both fists before his mouth. It was the valve.
  function waves(t, p, F, calm, extra) {
    const s = p * 4,
      bare = !!(extra.bare || J.lock.userData.off || J.platen.userData.off),
      big = mix(1, calm, 0.5);
    if (bare) {
      P.lost = 1;
      P.gone = 99;
      P.level = 0.04;
    }
    const crouch = beat(s, 0.02, 0.16, 0.2, 0.34),
      wide = beat(s, 0.24, 0.46, 0.84, 1.02) + 1.0 * beat(s, 1.22, 1.44, 1.7, 1.86),
      hug = beat(s, 0.86, 1.04, 1.16, 1.34) + beat(s, 1.72, 1.9, 2.22, 2.27),
      hard = ease((s - 1.86) / 0.36) * (s < 2.24 ? 1 : 0),
      u = s - 2.24,
      pop = beat(u, 0, 0.05, 0.22, 0.46),
      ringing = u > 0 ? exp(-5 * u) * sin(u * 30) : 0,
      shy = beat(s, 2.62, 2.84, 3.42, 3.7),
      more = ease((s - 1.1) / 0.2) * (1 - ease((s - 1.8) / 0.2));
    P.jaw =
      0.012 +
      0.014 * sin(s * 2 * PI) +
      0.1 * wide -
      0.03 * hug +
      0.62 * pop +
      0.12 * ringing +
      shy * (0.05 * abs(sin((s - 2.8) * 14)) - 0.24);
    P.ext = 0.3 * hug + 0.25 * hard;
    P.y = 0;
    P.rx = -0.03 - 0.12 * wide + 0.15 * hug - 0.16 * pop + 0.1 * shy;
    P.rz = 0.1 * wide * (s < 1.1 ? 1 : -1) * big - 0.07 * shy;
    P.ry = 0.2 * shy;
    P.tip = -0.03 * wide + 0.03 * hug - 0.07 * pop;
    P.drop = 0.1 * crouch + 0.06 * hug + 0.08 * shy * abs(sin((s - 2.8) * 14)) * big;
    P.z = 0.18 * hug - 0.3 * pop;
    P.lever = 0.12 * hard;
    for (const i of [0, 1]) {
      hand(i, 2.72, 1.72 + 0.06 * sin(s * 2 * PI - 0.7) * calm, 0.35);
      P['puff' + i] = 0.5 + 0.5 * wide + 0.35 * hug + 0.25 * hard - 0.3 * shy;
      hand(i, 2.6, 1.35, 0.3, crouch);
      const wag = 0.35 * sin((s - 0.4) * 15 + i) * wide * big;
      hand(i, 4.05 - 0.75 * more, 4.95 + 0.75 * more + wag, 0.55, wide);
      elbow(i, 0.4, -1, -0.4, wide);
      wrist(i, -0.3, 0, 0.3 * wag, wide);
      hand(i, i ? -0.15 : -0.35, 3.05 - 0.5 * i, 2.5 + 0.3 * i, hug);
      elbow(i, 1.7, 0.25, 0.5, hug);
      hand(i, 3.6, 3.7 + 0.9 * i, 0.9, pop);
      elbow(i, 0.8, -0.8, -0.3, pop);
      hand(i, 0.56, 4.78 + 0.05 * sin(s * 14 + i), 2.5, shy);
      elbow(i, 1.6, -0.6, 0.2, shy);
      wrist(i, -0.55, 0, 0, shy);
    }
    P.shake = 0.35 * hug + 0.9 * hard;
    P.steam = pop;
    P.valve = 0.5 * wide * abs(sin(s * 9)) + 0.6 * hard * abs(sin(s * 50)) + 1.5 * pop;
    P.stretch = bare ? (u > 0 ? 0.24 * sin(u * 22) * exp(-u * 4.2) : 0) : 0.35 * pop;
    P.lockShake = 6 * hard;
    F.mood =
      s < 0.2 ? 'chuckle' : s < 1.88 ? 'haha' : s < 2.24 ? 'blink' : s < 2.7 ? 'shock' : s < 3.5 ? 'haha' : 'chuckle';
    F.brow = 0.8;
    F.up = 0.9 * beat(s, 2.3, 2.4, 2.6, 2.75);
    F.look = -0.5 * shy;
    F.glow = 0.4 * hard;
  }
  function flex(t, p, F) {
    const on = pulse(p, 0.2, 0.8);
    biceps(0, on);
    biceps(1, on);
    F.mood = 'smug';
  }

  // One: the pose-down. Two: a biceps goes soft with a toot, and he pumps it up again. Nobody saw that.
  function fidget(t, F, calm) {
    const a = now(t, 8, 3.1, 0.7),
      c = now(t, 8, 3.0, 4.5),
      sip = now(t, 8, 0.9, 7.75);
    if (sip >= 0) {
      const s = sip * 0.9,
        u = beat(s, 0.05, 0.13, 0.16, 0.28) + 1.3 * beat(s, 0.42, 0.52, 0.56, 0.72);
      P.ext += 0.13 * u;
      P.rx += 0.03 * u;
      P.valve = 0.7 * u;
      F.mood = u > 0.4 ? 'grit' : 'smug';
    } // two little presses in between: one has to stay in shape
    if (a >= 0) {
      const one = span(a, 0.04, 0.34, 0.08),
        two = span(a, 0.34, 0.62, 0.08),
        three = span(a, 0.62, 0.95, 0.08),
        throb = 0.18 * abs(sin(a * 40));
      biceps(0, one);
      biceps(1, one);
      biceps(0, two);
      point(1, two);
      crab(three);
      P.puff0 += throb * one;
      P.puff1 += throb * one;
      P.ry = 0.42 * two - 0.1 * one;
      P.rz = -0.05 * two;
      P.rx = -0.07 * one + 0.12 * three;
      P.jaw += 0.05 * one - 0.03 * three;
      P.ext = 0.02 + 0.1 * three * abs(sin(a * 60));
      P.shake = 0.3 * three;
      P.valve = 0.5 * three * abs(sin(a * 50));
      F.look = -0.9 * two;
      F.mood = a < 0.34 ? 'smug' : a < 0.62 ? 'wink' : a < 0.93 ? 'grit' : 'smug';
    } else if (c >= 0) {
      const show = span(c, 0.05, 0.96, 0.06),
        flat = ease((c - 0.2) / 0.1),
        up = ease((c - 0.56) / 0.03) * 0.5 + ease((c - 0.7) / 0.03) * 0.5,
        on = span(c, 0.46, 0.8, 0.06),
        hits = beat(c, 0.5, 0.56, 0.58, 0.65) + beat(c, 0.65, 0.7, 0.72, 0.79);
      biceps(0, show);
      P.puff0 = mix(P.puff0, 0.0, flat * (1 - up));
      if (up === 1) P.puff0 = 1.25;
      P.grip = on;
      P.lever = hits;
      P.ext = 0.02 + 0.25 * hits;
      P.rx = 0.06 * hits;
      P.ry = -0.22 * span(c, 0.22, 0.9, 0.08);
      P.valve = 0.8 * beat(c, 0.2, 0.22, 0.27, 0.33);
      if (c > 0.82) hips(1, ease((c - 0.82) / 0.06));
      F.look = 0.85 * span(c, 0.18, 0.92, 0.05) * -1;
      F.mood = c < 0.2 ? 'smug' : c < 0.46 ? 'shock' : c < 0.8 ? 'grit' : 'wink';
      F.brow = c > 0.2 && c < 0.46 ? 1 : 0;
    }
  }

  // ---- numbers into joints
  const v = V(),
    w = V(),
    u = V(),
    q = new T.Quaternion(),
    q1 = new T.Quaternion(),
    pole = V(),
    UP = V(0, 1, 0),
    zero = V(),
    body3 = ([x, y, z]) => V(x - TURN[0], y - TURN[1], z - TURN[2]);
  const rest = Object.fromEntries(Object.keys(J).map((n) => [n, J[n].position.clone()])),
    headAt = J.head.position.clone(),
    leverAt = J.lever.position.clone(),
    foot = body3(CYL.foot),
    eyeIn = V(CYL.eye[0] - HINGE[0], CYL.eye[1] - HINGE[1], CYL.eye[2] - HINGE[2]),
    trayAt = TRAY - TURN[1],
    midAt = MID - TURN[2];
  const cupAt = J.cup.position.clone(),
    CUPUP = V(-0.62, 1.0, 0.2).add(cupAt);
  let gap = SPONGE.h,
    tilt = 0,
    touching = true;
  const HOMES = {}; // where the parts of him lie after the burst: [x, y, z], turn, height of the throw
  const PIECES = [
    ['base', [0, 0.02, -0.4], [0.0, 0.25, 0], 0.5],
    ['body', [-0.4, 2.3, -2.9], [-1.57, 0.2, 0], 1.6],
    ['head', [3.9, 1.58, 1.0], [0.1, -0.35, 1.57], 4.2],
    ['armL', [2.6, 0.45, -3.2], [1.5, 0.4, 0.2], 4.4],
    ['armR', [-4.0, 0.45, 0.6], [1.5, -0.7, 0.2], 3.8],
    ['lever', [3.2, 0.15, -2.4], [1.5, 0, 1.0], 5.5],
    ['lock', [-2.0, 0.12, 3.9], [-1.57, 0, 0.6], 3.6],
    ['sponge', [-2.2, 0, 2.2], [0, 0.6, 0], 5.8],
    ['valve', [-0.8, 0.2, 5.0], [1.4, 0, 0.4], 6.5],
    ['wheelL0', [0.6, 0.4, 4.2], [0, 0.4, 1.57], 3.2],
    ['wheelR2', [-3.6, 0.4, -1.8], [0, 0.4, -1.57], 3],
  ];
  function apply() {
    const t = P.t,
      sh = P.shake * P.calm;
    J.all.position.set(P.x, P.y - SINK, P.z);
    J.all.rotation.y = -P.jig / 1.55;
    for (const n of ['lever', 'armL', 'armR']) J[n].position.copy(rest[n]);
    // Treads stay on the floor: he tips over the end of them.
    const e = P.tip < 0 ? -1.35 : 1.15;
    J.base.rotation.set(P.tip, 0, 0);
    J.base.position.set(0, 0, 0);
    v.set(0, WHEEL.y, e).applyQuaternion(J.base.quaternion);
    J.base.position.set(0, WHEEL.y - v.y, e - v.z);
    J.body.position.set(TURN[0], TURN[1] - P.drop, TURN[2]);
    J.body.rotation.set(P.rx + G.rx.x + 0.006 * sh * sin(t * 91), P.ry, P.rz + G.rz.x + 0.008 * sh * sin(t * 83));
    const roll = way + P.z;
    me.treads[0].roll(roll - P.jig);
    me.treads[1].roll(roll + P.jig);
    for (const [s, d] of [
      ['L', P.jig],
      ['R', -P.jig],
    ])
      for (let i = 0; i < 3; i++) {
        const j = J[`wheel${s}${i}`];
        j.position.copy(rest[`wheel${s}${i}`]);
        j.rotation.set((roll + d) / WHEEL.r, 0, 0);
      }
    // Upper jaw, then the platen, then whatever room that leaves for the sponge.
    J.head.position.copy(headAt);
    J.head.rotation.set(-(P.jaw + G.jaw.x) + 0.006 * sh * sin(t * 77), 0, 0);
    const down = STROKE * P.ext;
    J.platen.quaternion.identity();
    J.platen.scale.setScalar(1);
    J.platen.position.copy(rest.platen);
    J.platen.position.y -= down;
    J.head.updateMatrix();
    v.copy(J.platen.position).applyMatrix4(J.head.matrix);
    gap = v.y - trayAt;
    tilt = -J.head.rotation.x;
    const full = SPONGE.h * (1 + P.stretch) + G.sponge.x;
    touching = gap < full + 0.02 && P.sy < 0.01;
    if (gap < 0.02 && !P.helps && !P.lost) J.platen.position.y += 0.02 - gap;
    if (P.lost && gap < 0.015) J.platen.position.y += (0.015 - gap) / Math.cos(tilt);
    const mounted = P.lost ? 0 : 1;
    J.sponge.position.copy(rest.sponge);
    J.sponge.position.y += P.sy;
    J.sponge.rotation.set(P.sr, 0, 0);
    if (P.sr) {
      v.set(0, SPONGE.h / 2, 0).applyQuaternion(J.sponge.quaternion);
      J.sponge.position.y += SPONGE.h / 2 - v.y;
      J.sponge.position.z -= v.z;
    }
    const tall = max(0.12, touching && !P.lost ? min(gap, full) : full);
    me.sponge.squash(tall, touching && !P.lost ? -max(-0.35, min(0.35, tilt)) * -1 : 0, G.sway.x);
    // The cylinder at his back.
    w.copy(eyeIn).applyMatrix4(J.head.matrix);
    J.barrel.quaternion.setFromUnitVectors(UP, v.subVectors(w, foot).normalize());
    J.rod.position.copy(w);
    J.rod.quaternion.copy(J.barrel.quaternion);
    J.valve.position.y = 7.62 - HINGE[1] + max(0, 0.14 * P.valve + 0.3 * G.valve.x);
    J.valve.rotation.y = 0.5 * P.valve * sin(t * 37);
    // Lever, lock, pawl.
    J.lever.rotation.set(-0.12 + 1.95 * max(0, P.lever) + G.lever.x, 0, 0);
    const step = -(2 * PI) / 10,
      tooth = P.tooth % 1;
    J.lock.position.copy(rest.lock);
    J.lock.rotation.set(0, 0, step * P.tooth + 0.02 * P.lockShake * sin(t * 70));
    J.pawl.rotation.z = 0.32 * sin(PI * tooth) + max(0, G.pawl.x);
    if (P.lost && P.gone > 0.45) J.pawl.rotation.z = -0.5;
    // Arms.
    for (const i of [0, 1]) {
      const s = i ? 1 : -1,
        n = i ? 'L' : 'R',
        L = lag[i];
      v.set(s * (P['x' + i] + L[0].x), P['y' + i] - TURN[1] + L[1].x, P['z' + i] - TURN[2] + L[2].x);
      let hold = 0;
      if (i && P.grip > 0) {
        hold = P.grip;
        w.set(0, ARM, 0).applyQuaternion(J.lever.quaternion).add(leverAt);
        w.x += 0.06;
        v.lerp(w, hold);
      }
      pole.set(s * P['ox' + i], P['oy' + i], P['oz' + i]);
      if (hold) pole.lerp(u.set(1.5, 0.3, -0.7), hold);
      reach(J['arm' + n], J['fore' + n], UPPER, FORE, v, pole);
      J['fist' + n].rotation.set(P['a' + i] * (1 - hold), s * P['b' + i], s * P['c' + i]);
      const b = max(0, P['puff' + i] + G['b' + i].x),
        m = me.biceps[n];
      m.scale.set(0.62 + 0.5 * b, 0.86 + 0.14 * min(1, b) - 0.12 * max(0, b - 1), 0.42 + 0.95 * b);
      m.position.z = -0.17 - 0.13 * b;
      m.position.y = -0.72 - 0.1 * max(0, 0.5 - b);
    }
    // Slime: tank, stream from the funnel, cup, bubble, wave.
    me.slime.set(clamp01(P.level), -G.sz.x, G.sx.x, 1);
    me.slime.tone(P.juice);
    me.slime.visible = P.level > 0.045; // an empty glass at rest: then the sponge is his only bright colour
    const surface = TANK.y0 + 0.94 * clamp01(P.level) - TURN[1],
      mouth = 2.66 - TURN[1],
      fl = P.flow;
    me.stream.mesh.visible = fl > 0.03 && mouth - surface > 0.03;
    const tint = P.juice > 0.5 ? '#f59a12' : '#7be314';
    for (const x of [me.stream, me.pour]) x.mesh.material.color.set(tint);
    if (me.stream.mesh.visible)
      me.stream.set(
        (k, o) =>
          o.set(0.015 * sin(k * 9 - t * 16), mix(mouth, surface - 0.06, k), midAt + 0.015 * cos(k * 8 - t * 14)),
        (k) => (0.35 + 0.65 * fl) * (1 - 0.35 * k + 0.7 * max(0, k - 0.85)),
      );
    const low = P.pour > 0.03;
    me.pour.mesh.visible = low;
    if (low) {
      const y0 = NOZZLE[1] - TURN[1],
        z0 = NOZZLE[2] - TURN[2],
        end = P.helps ? 0.1 + 0.52 * P.cup : 0.03;
      me.pour.set(
        (k, o) => {
          const d = k * 0.55 * (0.4 + 0.6 * P.pour) * 1.4;
          o.set(0.01 * sin(k * 8 - t * 18), mix(y0, end - TURN[1], k * k), z0 - 0.06 + d);
        },
        (k) => (0.4 + 0.6 * P.pour) * (1.1 - 0.4 * k + 0.6 * max(0, k - 0.88)),
      );
    }
    J.cup.visible = !!P.helps;
    me.juice.visible = !!P.helps && P.cup > 0.02;
    me.juice.position.y = 0.11 + 0.52 * P.cup;
    me.juice.scale.setScalar(0.33 + 0.07 * P.cup);
    me.bubble.visible = P.bubble > 0.02;
    if (me.bubble.visible) {
      const r = P.bubble;
      me.bubble.scale.set(r * (1 + 0.04 * sin(t * 11)), r, r);
      me.bubble.position.set(0, NOZZLE[1] - TURN[1] - 0.05, NOZZLE[2] - TURN[2] + r * 0.9);
    }
    lay(P.wave);
    for (let i = 0; i < 2; i++) {
      const [at, x, z] = SHOTS[i],
        k = (P.by - at) / FLIGHT;
      if (P.by > 0 && k > 0 && k < 1) {
        const h = 4 * 2.5 * k * (1 - k);
        drops.put(i, x * k, mix(1.6, 0.2, k) + h, mix(2.3, z, k), 0.42 * min(1, 0.4 + k * 6), 1 + 0.18 * sin(t * 26));
      } else drops.put(i, 0, -5, 0, 0);
    }
    // What has left him.
    J.sponge.visible = J.lock.visible = J.platen.visible = true;
    me.berries.visible = !!P.helps;
    me.sponge.visible = !P.helps;
    if (P.lost) lose(t);
    if (P.helps) {
      J.lock.visible = J.platen.visible = false;
      const room = min(P.flat, max(0.04, gapChin() / 1.12));
      me.berries.scale.set(P.wide, room, P.wide);
    }
    // The cup goes with the fist that holds it.
    J.cup.position.copy(cupAt);
    if (P.held && P.helps) {
      J.cup.position.lerpVectors(cupAt, CUPUP, P.lift);
    }
    if (P.die > 0.3) burst((P.die - 0.3) * 2.2);
    const F = P.F,
      face = me.face;
    face.express(F.mood, F.k ?? 1);
    face.look?.(max(-1, min(1, F.look)), F.up);
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
    live.steam = P.steam;
    live.sizzle = P.sizzle ?? 0;
    live.dizzy = P.dizzy;
  }
  const gapChin = () => {
    v.set(0, 4.8 - HINGE[1], MID - HINGE[2]).applyMatrix4(J.head.matrix);
    return v.y - trayAt;
  };
  // Lock, sponge and platen on their way to the floor, each from where it sat.
  const a0 = V(),
    LIE = {
      lock: [V(-2.3, 0.2, 3.7), Q(-1.57, 0, 0.7)],
      sponge: [V(2.4, 0, 3.5), Q(0, 0.5, 0)],
      platen: [V(-0.35, 0, 3.6), Q(0, 0.3, 0)],
    };
  function lose() {
    const s = P.gone;
    const go = (n, since, time, high, spin) => {
      if (since < 0) return;
      const j = J[n];
      where(me.root, j, a0, q);
      const [b, qb] = LIE[n];
      const k = toss(v, a0, b, time, high, since);
      q1.setFromAxisAngle(spin[0], spin[1] * (1 - k) * (abs(spin[1]) < 6 ? 4 * k : 1));
      floorOf.place(n, v, q.slerp(qb, k).premultiply(q1));
    };
    go('lock', s - 0.45, 0.62, 2.6, [V(1, 0, 0), 4 * PI]);
    go('sponge', s - 0.47, 0.75, 2.6, [V(1, 0, 0), -2 * PI]);
    // The platen drops on the tray, slides over the lip and lands on its face, pistons up.
    if (s > 2.35) {
      const f = s - 2.35,
        d = clamp01(f / 0.14);
      J.platen.position.y -= max(0, gap - 0.02) * d * d;
      if (f > 0.2) go('platen', f - 0.2, 0.42, 0.9, [V(1, 0, 0), 0.9]);
    }
  }
  // Too much pressure: he flies apart into the toy he is.
  const flying = new Set(PIECES.map((p) => p[0])),
    p0 = new Map(),
    bv = V(),
    bq = new T.Quaternion();
  function burst(s) {
    me.sponge.squash(SPONGE.h);
    p0.clear();
    for (const [n] of PIECES) {
      const at = V(),
        turn = new T.Quaternion();
      where(me.root, J[n], at, turn);
      p0.set(n, [at, turn]);
    }
    PIECES.forEach(([n, to, turn, high], i) => {
      const [at, tq] = p0.get(n);
      const k = toss(bv, at, (HOMES[n] ??= V(...to)), 0.62 + (i % 4) * 0.09, high, s);
      bq.setFromAxisAngle(
        u.set(sin(i * 2.4), 0.3, cos(i * 2.4)).normalize(),
        (1 - k) * 2 * PI * (n === 'base' ? 0 : 1),
      );
      floorOf.place(n, bv, tq.slerp(Q(...turn), k).premultiply(bq), flying);
    });
  }
  // The wave: out of the spout, down to the floor, a crest in front, a torn edge. `age` in seconds since the spout opened.
  const W = me.wave,
    wp = W.geometry.attributes.position;
  function lay(age) {
    W.visible = age >= 0 && age < 2.3;
    if (!W.visible) return;
    const { across: n, along: m } = W,
      fly = 1 - exp(-age * 3.6),
      lip = NOZZLE[2] - 0.05 + P.z,
      far = max(lip + 0.05, 2.1 + 5.2 * fly),
      tail = mix(lip, 6.5, ease((age - 0.5) / 0.75)),
      left = 1 - ease((age - 0.95) / 1.25),
      high = 0.72 * (0.35 + 0.65 * min(1, age / 0.18)) * exp(-age * 1.5) * left;
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * 2 - 1,
        torn = 0.5 * x * x + 0.16 * sin(x * 9 + 1) + 0.09 * sin(x * 21),
        wide = (z) => 0.68 + 0.31 * max(0, z - 2.1) * (1 - 0.03 * z),
        pinch = mix(0.62, 1, left);
      for (let j = 0; j <= m; j++) {
        const s = 1 - (1 - j / m) ** 1.7,
          front = far - torn * min(1, fly * 1.4),
          z0 = tail + (age > 0.5 ? 1 : 0) * 0.25 * sin(x * 7 + 2) * ease((age - 0.6) / 0.4),
          z = mix(z0, front, s),
          d = (1 - s) * (front - z0),
          y = max(0, 1.64 - (z - lip) * 0.35 - 1.7 * (z - lip) ** 2) * (1 - ease((age - 0.5) / 0.12));
        const edge = Math.sqrt(max(0, 1 - x ** 6)),
          crest = exp(-((d - 0.34) ** 2) / 0.09) * high * (1 + 0.18 * sin(x * 8 + age * 9)),
          sheet = (0.06 + 0.035 * sin(z * 5 - age * 18 + x * 3)) * left + 0.012,
          close = min(1, d / 0.12),
          curl = 0.24 * crest * (d > 0.05 ? 1 : 0);
        wp.setXYZ(
          j * (n + 1) + i,
          x * wide(z) * pinch + 0.05 * sin(z * 3 + x),
          0.012 + (y > sheet ? y : 0) + (crest + sheet) * edge * Math.sqrt(close),
          z + curl,
        );
      }
    }
    wp.needsUpdate = true;
    normals(W.geometry);
  }

  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      id = k + (s.extra?.act ?? '') + (s.mode ?? '');
    aim(s);
    if (id !== wasK || t < wasT) {
      from =
        k !== 'strike' && k !== 'die' && t >= wasT && t - wasT < 0.12 && !old.die && old.lost === P.lost ? old : null;
      start = t;
    }
    wasK = id;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0)
      for (const n in P)
        if (
          typeof P[n] === 'number' &&
          !LIMP[n] &&
          !['lost', 'gone', 'helps', 'by', 'die', 'tooth', 'juice'].includes(n)
        )
          P[n] = mix(P[n], from[n] ?? P[n], left);
    apply();
  }

  // ---- time passes
  const cues = {},
    cue = (n, c) => {
      const r = c && !cues[n];
      cues[n] = c;
      return r;
    },
    was = V(),
    vel = V(),
    acc = V(),
    top = V(),
    rootWas = V(),
    turned = new T.Quaternion();
  let seen = 0,
    drip = 0;
  const at = (j, x, y, z) => {
    v.set(x, y, z);
    J[j].localToWorld(v);
    return J.ground.worldToLocal(v);
  };
  function tick(dt, camera) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm,
        fx = me.fx;
      // How far he has really rolled; on the bench, where he stands in place, his own pace.
      v.copy(me.root.position).divideScalar(size);
      if (seen) {
        const dx = v.x - rootWas.x,
          dz = v.z - rootWas.z,
          go = hypot(dx, dz);
        if (go > 1e-4 && go < 2) way += dx * sin(me.root.rotation.y) + dz * cos(me.root.rotation.y);
        else way += SPEED * (S.move ?? 0) * dt;
      }
      rootWas.copy(v);
      J.head.updateWorldMatrix(true, false);
      top.set(0, 0, 0).applyMatrix4(J.body.matrixWorld).divideScalar(size);
      top.z += 0;
      J.body.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 160);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      const a = acc.applyQuaternion(turned).multiplyScalar(k);
      run(G.rx, dt, P.rx, -a.z * 0.05);
      run(G.rz, dt, P.rz, a.x * 0.05);
      run(G.jaw, dt, P.jaw, a.z * 0.22);
      if (P.jaw + G.jaw.x < -0.55) G.jaw.x = -0.55 - P.jaw;
      if (!P.lost && P.sy < 0.01 && P.jaw + G.jaw.x < -0.02 - 0.55 * P.ext && P.jaw > -0.1) {
        G.jaw.x = max(G.jaw.x, -0.06 - P.jaw);
      }
      run(G.sx, dt, 0, -a.x * 0.1 - P.rz * 14);
      run(G.sz, dt, 0, a.z * 0.1 + (P.rx + P.tip) * 14);
      // The sponge remembers how flat it was: when the jaws let go it shoots past its own height.
      run(G.sponge, dt, 0, touching && !P.lost ? 0 : 0);
      if (touching && !P.lost) {
        const x = gap - SPONGE.h * (1 + P.stretch);
        if (x < G.sponge.x) {
          G.sponge.v = min(0, G.sponge.v);
          G.sponge.x = max(-0.95, x);
        }
      }
      run(G.sway, dt, 0, a.x * 0.25);
      run(G.valve, dt, P.valve);
      run(G.lever, dt, P.lever);
      if (P.grip > 0.9) {
        G.lever.x *= 0.4;
      }
      run(G.pawl, dt, 0);
      run(G.b0, dt, P.puff0);
      run(G.b1, dt, P.puff1);
      for (const i of [0, 1])
        ['x', 'y', 'z'].forEach((c, j) =>
          run(lag[i][j], dt, P[c + i], -(j === 0 ? a.x * (i ? 1 : -1) : j === 1 ? a.y : a.z) * 0.25),
        );
      if (P.k === 'act') for (const L of lag) for (const s of L) s.x *= 0.5;
      // What he sets off.
      const n = floor(P.tooth + 0.02);
      if (cue('tooth' + n, n > 0 && P.tooth > 0 && S.phase !== 'recover')) {
        G.pawl.v += 8;
        fx?.emit('sparks', { on: J.lock, at: [0.42, 0.3, 0.2], n: 5, speed: 2 });
      }
      for (let i = 1; i < 4; i++) if (i !== n) cues['tooth' + i] = false;
      if (S.phase === 'wind' && S.mode !== 'lob' && P.lever > 0.3 && (drip -= dt) < 0) {
        drip = 0.05;
        const sd = Math.random() < 0.5 ? -1 : 1;
        drops.add(
          at('sponge', sd * 1.1, 0.25, 0.9 * Math.random() - 0.1),
          sd * (1 + 2 * Math.random()),
          2 * Math.random(),
          1.4,
          0.05 + 0.05 * Math.random(),
          1,
        );
      }
      if (cue('fire', S.phase === 'strike' && S.mode !== 'lob'))
        fx?.emit('puff', {
          on: J.ground,
          at: [0, 0.3, 2.6],
          kind: 'steam',
          n: 5,
          r: 0.22,
          speed: 1.6,
          dir: [0, 0.3, 1],
        });
      if (S.phase === 'strike' && S.mode !== 'lob' && P.spout > 0.2 && (drip -= dt) < 0) {
        drip = 0.022;
        const x = Math.random() * 2 - 1,
          fr = 2.2 + 5.2 * (1 - exp(-P.wave * 3.6));
        drops.add(
          u.set(x * (0.7 + 0.24 * fr), 0.5, fr - 0.3),
          x * 2,
          3 + 3 * Math.random(),
          1 + 2 * Math.random(),
          0.06 + 0.08 * Math.random(),
          1.1,
        );
      }
      if (cue('sproing', S.phase === 'recover' && S.mode !== 'lob' && told(S.p) > 0.15)) {
        fx?.emit('clink', { on: J.body, at: [0, 3.4, 1.4], dir: [0, 1, 0.3], r: 0.7 });
        drops.splash(at('sponge', 0, 0.6, 0), 12, 4, 6, 0.09);
        G.lever.v += 6;
      }
      if (cue('shut', S.phase === 'recover' && S.mode !== 'lob' && told(S.p) > 0.793)) {
        fx?.emit('puff', { on: J.body, at: [0, 2.6, 1.2], kind: 'steam', n: 5, r: 0.16, speed: 1.4 });
        drops.splash(at('sponge', 0, 0.4, 0.6), 8, 4, 2, 0.07);
        G.jaw.v += 1.5;
      }
      if (S.mode === 'lob' && S.phase === 'strike') {
        SHOTS.forEach(([h, x, z], i) => {
          if (cue('shot' + i, S.p > h && S.p < h + 0.1))
            fx?.emit('puff', {
              on: J.body,
              at: [0, 0.4, 2.6],
              kind: 'steam',
              n: 3,
              r: 0.16,
              speed: 1.4,
              dir: [0, 0.4, 1],
            });
          if (cue('land' + i, S.p > h + FLIGHT && S.p < h + FLIGHT + 0.1))
            drops.splash(u.set(x, 0.25, z), 16, 5, 5, 0.13);
        });
        if (cue('pop', S.p > 0.88)) drops.splash(at('body', 0, 0.35, 3.0), 9, 2.5, 2.5, 0.06);
      } else cues.pop = false;
      if (P.k === 'panic' && (drip -= dt) < 0) {
        drip = 0.07;
        const sd = Math.random() < 0.5 ? -1 : 1;
        drops.add(at('head', sd * 1.2, 2.5, 1.2), sd * 3, 4, 1.5, 0.07, 1);
      }
      if (P.lost && !P.helps) {
        const s = P.gone;
        if (cue('burst', s > 0.45 && s < 9)) {
          fx?.emit('clink', { on: J.body, at: [0, LOCK[1] - TURN[1], 2], r: 0.8 });
          fx?.emit('chips', {
            on: J.body,
            at: [0, LOCK[1] - TURN[1], 2],
            n: 8,
            colors: ['brass', 'red'],
            dir: [0, 0.3, 1],
          });
          drops.splash(at('body', 0, 1.7, 1.9), 10, 4, 4, 0.08);
        }
        for (const h of [1.25, 1.57, 1.89])
          if (cue('clack' + h, s > h && s < h + 0.2)) {
            fx?.emit('sparks', { on: J.body, at: [0, 2.2, 1.3], n: 8, speed: 3, dir: [0, 0.4, 1] });
            G.rx.v += 1;
            G.valve.v += 6;
          }
        if (cue('drop', s > 2.98 && s < 9))
          fx?.emit('puff', { on: J.ground, at: [-0.35, 0.05, 3.6], n: 6, r: 0.24, speed: 1.6 });
        if (cue('land', s > 1.2 && s < 9)) fx?.emit('puff', { on: J.ground, at: [2.4, 0.05, 3.5], n: 4, r: 0.2 });
      } else for (const c of ['burst', 'drop', 'land']) cues[c] = false;
      if (cue('toot', S.phase === 'act' && S.extra?.act === 'waves' && S.p > 0.56 && S.p < 0.66)) {
        fx?.emit('puff', { on: J.valve, at: [0, 0.3, 0], kind: 'steam', n: 9, r: 0.3, speed: 2.6, dir: [0, 1, 0] });
        G.valve.v += 8;
        G.rx.v -= 0.6;
      }
      if (cue('die', P.die > 0.3)) {
        fx?.emit('blast', { on: J.all, at: [0, 3.4, 0], r: 1.5, colors: ['red', 'yellow', 'blue', 'brass'] });
        drops.splash(u.set(0, 3, 0.5), 30, 5, 7, 0.14);
      }
      drops.tick(dt);
      const b = floor(((S.time ?? 0) + 0.7) / 3.3);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink?.();
      }
      apply();
    }
    me.face?.tick?.(dt);
  }
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.jaw.v += 3 * power;
      G.rx.v += 2 * z * power;
      G.rz.v -= 2 * x * power;
      G.valve.v += 8 * power;
      G.sx.v += 3 * power;
    },
  };
}
