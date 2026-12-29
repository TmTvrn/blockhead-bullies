// How the pile driver moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// Solved, not faked: the chain runs link by link from his head over both wheels onto the drum, and drum, wheels and key turn as far as it runs;
// the ram stands on the floor or slides up into his chin against its spring; stuck in the floor, it stays there while the rest of him goes up.
import * as T from 'three';
import { ease, clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { springOf as spring, run } from '../../kit/springs.js';
import { place, where, toss, Drops, Floor } from '../../kit/acting/floor.js';
import {
  LOW,
  HIGH,
  TALL,
  Z,
  RAM,
  WHEEL,
  MAST,
  DRUM,
  REEL_R,
  FRONT,
  BACK,
  SHEAVE,
  EYE,
  LINK,
  POST,
  CROWN,
  FOOT,
} from './model.js';
import { weld } from '../../kit/weld.js';
const { exp, hypot, floor, sqrt, atan2 } = Math,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
export const CARD = {
  name: 'Pile Driver',
  line: 'He is terrified of heights, and works by falling.',
  weapon:
    'Winches himself up click by click with his eyes shut, looks down at the top after all, and drops: a ring of shock runs over the floor',
  tool: 'While the ram is stuck in the floor, punch out the yellow pin: the ram stays behind. Then knock the brass shackle with the chain off the top of his head: without it he only manages tiny hops.',
  helps: 'Straddles a fence line and taps the posts in with his bare chin, gently, one after the other',
  size: [1.45, 3.35, 11],
  digs: ['ram'],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Drop!': [
    ['notice', 0.42],
    ['wind', 2.6],
    ['strike', 0.68],
    ['recover', 3.6],
  ],
  'Rat-tat-tat': [
    ['notice', 0.3],
    ['wind', 0.85, { mode: 'tap' }],
    ['strike', 2, { mode: 'tap' }],
    ['recover', 1.5, { mode: 'tap' }],
  ],
  Roll: [['idle', 2.8, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 1.9]],
  Gasp: [['gasp', 0.7]],
  Panic: [['panic', 1.6]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: act('disarmed', 5.2),
  Surrender: act('surrender', 4.6),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  'Knocked out': [['die', 2.2]],
};
const SPEED = 1.25 / SCALE,
  STRIKE = 0.68,
  RECOVER = 3.6,
  OPEN = 3.5,
  SPRING = 0.28,
  REST = 1.7,
  TOUCH = LOW + SPRING,
  STEP = 2.4; // STEP: from post to post
// `n` clicks of the ratchet from 0 to 1: each a quick pull, then it holds.
const clicks = (u, n) => {
  u = clamp01(u) * n;
  const i = floor(u);
  return min(1, (i + ease((u - i) / 0.45)) / n);
};

const SINK = 0.075; // the lugs of the treads end that high over y = 0 in the model
export function makeActing(me) {
  weld(me);
  const floorOf = new Floor(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0, smoke: 0, dash: 0 }),
    F0 = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 },
    stones = new Drops(me.stones, 0);
  const fresh = () => ({
    y: 0,
    z: 0,
    tip: 0,
    h: REST,
    hx: 0,
    hr: 0,
    hp: 0,
    ext: SPRING,
    stuck: 0,
    g0: OPEN,
    g1: OPEN,
    mx: 0,
    mz: 0,
    cy: 0,
    cr: 0,
    jig: 0,
    spin: 0,
    shake: 0,
    dash: 0,
    loose: 0,
    lost: 0,
    gone: 0,
    helps: 0,
    u: 0,
    die: 0,
    dizzy: 0,
    crater: 0,
    shock: -1,
    smoke: 0,
  });
  let P = fresh(),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    way = 0,
    winks = 0,
    down = false,
    tipWas = 1;
  const G = {
    mx: spring(13, 0.1, 0.25, 0.07),
    mz: spring(13, 0.1, 0.25, 0.07),
    h: spring(24, 0.13, 0.12, 0.3),
    hr: spring(20, 0.13, 0.4, 0.07),
    g0: spring(15, 0.13, 0.35, 0.8),
    g1: spring(16, 0.13, 0.35, 0.8),
    sx: spring(8, 0.08, 0, 0.22),
    sz: spring(8, 0.08, 0, 0.22),
    ext: spring(46, 0.1, 0.3, 0.3),
    cy: spring(30, 0.12, 0.4, 0.2),
    chain: spring(9, 0.05, 0, 0.35),
    key: spring(40, 0.14, 0, 0.5),
  };
  const gates = (a, b = a, w = 1) => {
    P.g0 = mix(P.g0, a, w);
    P.g1 = mix(P.g1, b, w);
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
    // Standing about, he hangs on his chain and breathes; his elbows move with it.
    const b = sin(t * 2.1);
    P.h = REST + 0.07 * b;
    P.g0 = OPEN - 0.06 * b;
    P.g1 = OPEN - 0.06 * sin(t * 2.1 - 0.4);
    P.hr = 0.008 * sin(t * 1.3);
    if (m > 0.01) {
      const s = sin(t * 9),
        c = cos(t * 4.5);
      P.h += (0.16 * abs(s) - 0.05) * m;
      P.mz = 0.022 * c * m * calm;
      P.hr = 0.02 * c * m;
      P.mx = 0.02 * m;
      gates(OPEN - 0.7 - 0.35 * c, OPEN - 0.7 + 0.35 * c, m);
      F.mood = 'grit';
    }
    const f = feel(t, k, p, { extra, reduce }, 12);
    if (f.mood) {
      F.mood = f.mood;
      F.look = f.look;
    }
    if (k === 'wind') mode === 'tap' ? cock(t, p, F) : hoist(t, p, F, calm);
    else if (k === 'strike') mode === 'tap' ? rattle(t, p, F, calm) : drop(t, p, F, calm);
    else if (k === 'recover') mode === 'tap' ? buzz(t, p, F, calm) : tug(t, p, F, calm);
    else if (k === 'laugh') {
      P.h = 1.62 + 0.75 * f.ha;
      gates(2.0 + 1.3 * f.ha, 2.0 + 1.3 * f.ha);
      P.mz = 0.5 * f.roll;
      P.mx = -0.03 * f.back;
      P.hr = 0.4 * f.roll;
      F.up = 0.3 * f.back;
    } else if (k === 'notice') {
      const up = beat(p, 0.02, 0.2, 0.5, 0.95);
      P.h = REST + 0.8 * up;
      gates(2.2, 2.2, up);
    } else if (k === 'gasp') {
      const up = beat(p, 0, 0.14, 0.45, 1);
      P.h = mix(REST, HIGH - 0.02, up);
      P.cy = 0.16 * beat(p, 0.1, 0.17, 0.2, 0.4);
      gates(1.4, 1.4, up);
      F.brow = up;
      F.up = -0.4 * up;
    } else if (k === 'panic') {
      const on = ease(p / 0.08) * (1 - ease((p - 0.9) / 0.1)),
        s = sin(t * 10);
      P.h = mix(REST, 2.4 + 0.85 * s, on);
      gates(2 + 1.2 * sin(t * 24), 2 - 1.2 * sin(t * 24), on);
      P.jig = 0.28 * sin(t * 12) * on * calm;
      P.shake = 0.5 * on;
      F.up = cos(t * 10) * on;
      F.brow = 1;
      P.cy = 0.05 * max(0, s) * on;
    } else if (k === 'ouch') {
      const hit = beat(p, -0.02, 0.06, 0.24, 1),
        a = extra.from || 0;
      P.hx = 0.05 * hit * sin(a);
      P.hr = -0.07 * hit * sin(a) + 0.03 * sin(p * 40) * (1 - p);
      P.mx = 0.05 * f.lean * -1;
      P.mz = -0.07 * hit * sin(a);
      P.h = REST - 0.3 * hit;
      P.z = -0.3 * hit;
      gates(1.8, 2.6, hit);
    } else if (k === 'stun') {
      const up = ease((p - 0.84) / 0.14),
        w = ease(p / 0.08) * (1 - up);
      P.dizzy = w;
      P.h = mix(REST, 1.85 + 0.28 * sin(t * 3.6), w);
      P.hr = 0.055 * sin(t * 3.6 + 1) * w;
      P.mz = 0.045 * sin(t * 3.6) * w * calm;
      P.mx = 0.04 * cos(t * 3.6) * w * calm;
      gates(2.7 + 0.5 * sin(t * 3.6), 2.7 - 0.5 * sin(t * 3.6), w);
      P.loose = w;
      F.mood = p < 0.3 ? 'stun' : 'dazed';
      F.look = sin(t * 3.6) * w;
      F.up = cos(t * 3.6) * w;
    } else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? nod)(t, p, F, calm);
    else if (k === 'die') {
      const on = ease(p / 0.3);
      P.die = p;
      P.h = mix(REST, HIGH, clicks(p / 0.24, 7));
      P.shake = 1.6 * on;
      P.smoke = on;
      P.cy = 0.12 * on * abs(sin(t * 33));
      gates(1.6 + sin(t * 30), 1.6 - sin(t * 30), on);
      F.mood = p < 0.3 ? 'shock' : 'ko';
      F.brow = 1;
      F.glow = on;
      if (p > 0.3) {
        P.lost = 3;
      }
    } else if (k === 'sleep') {
      P.h = 1.6 + 0.05 * sin(t * 1.6);
      gates(0.9);
      F.mood = 'sleepy';
    } else if (k === 'idle' && extra.calm) fidget(t, F, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    P.F = F;
    P.t = t;
    P.calm = calm;
    P.k = k;
  }
  const nod = (t, p) => {
    P.h = REST - 0.5 * hop(p);
  };

  // Tell: two test taps. Load: nine clicks up. Hang: proud of the view, until he looks down.
  function hoist(t, p, F, calm) {
    const tap = beat(p, 0.0, 0.035, 0.036, 0.075) + beat(p, 0.08, 0.115, 0.116, 0.16),
      up = clicks((p - 0.17) / 0.57, 9),
      top = ease((p - 0.74) / 0.03);
    P.h = mix(REST - 0.15, TOUCH - 0.12, tap);
    P.h = mix(P.h, HIGH, up);
    P.hp = 0;
    const pull = p > 0.17 && p < 0.75 ? 1 - ((((p - 0.17) / 0.57) * 9) % 1) : 0;
    P.mx = -0.014 * pull;
    P.cy = -0.04 * pull;
    const peep = span(p, 0.43, 0.55, 0.02),
      clutch = ease((p - 0.2) / 0.1);
    gates(mix(OPEN, 1.75, clutch));
    gates(1.1 + 0.4 * sin(t * 27), 1.1 - 0.4 * sin(t * 27), peep);
    P.g0 -= 0.35 * pull * clutch;
    P.g1 -= 0.35 * pull * clutch;
    P.hr = 0.022 * sin(t * 62) * up * (0.4 + 0.6 * up) * calm;
    P.hp = 0.03 * peep;
    F.mood =
      p < 0.17 ? 'grit' : p < 0.43 ? 'blink' : p < 0.55 ? 'shock' : p < 0.76 ? 'stun' : p < 0.835 ? 'blink' : 'shock';
    F.up = peep > 0.3 || p > 0.8 ? -1 : 0;
    F.brow = 1;
    // Oh. That is a long way.
    const oh = ease((p - 0.835) / 0.03);
    P.hr += 0.03 * sin(t * 2.6) * top * calm + 0.012 * oh * sin(t * 41);
    P.shake = 0.7 * oh;
    P.hx = 0.02 * sin(t * 2.6) * top;
    gates(1.5 + 0.9 * sin(t * 25), 1.5 - 0.9 * sin(t * 25), oh * 0.9);
    P.h += 0.03 * oh * abs(sin(t * 18)) * 0.5 - 0.05 * oh;
    // The higher the hammer, the less the frame likes it: every click hops the treads, and at the top the whole tower leans back on its hind wheels and sways.
    const high = up * (1 - ease((p - 0.985) / 0.015)),
      sway = sin((p - 0.17) * 24);
    P.tip = -(0.05 * pull * up + 0.17 * ease((up - 0.35) / 0.65) + 0.03 * oh * sin(t * 6.5)) * high;
    P.mz += 0.085 * sway * up * high * calm;
    P.jig = 0.12 * sway * up * high;
    P.h -= 0.35 * beat(p, 0.13, 0.17, 0.19, 0.24);
    F.look = 0.5 * sin(t * 7) * oh;
    P.loose = 0.6 * top;
  }
  const HIT = 0.7; // of the strike: when the ram meets the floor
  function drop(t, p, F, calm) {
    const wait = 0.22,
      fall = clamp01((p - wait) / (HIT - wait));
    P.h = HIGH - 0.02 + 0.03 * beat(p, 0, 0.1, 0.12, wait) - (HIGH - LOW) * fall * fall;
    P.dash = fall > 0 && fall < 1 ? 1 : 0;
    F.mood = p < 0.1 ? 'blink' : p < HIT ? 'shock' : 'stun';
    F.up = -0.8;
    F.brow = 1;
    gates(mix(1.5, 2.7, fall));
    P.g0 += 0.5 * sin(t * 60) * fall * 0.3;
    const u = max(0, p - HIT) / (1 - HIT);
    if (u > 0 || p >= HIT) {
      P.stuck = 1;
      P.crater = ease(u / 0.12);
      P.shock = u * (1 - HIT) * STRIKE;
      P.y = 0.42 * hop(clamp01((u - 0.05) / 0.95));
      P.h = LOW + 0.34 * ease(u / 0.8) - P.y * 0.6;
      P.h = max(LOW - 0.02, P.h);
      P.shake = 1.5 * (1 - u);
      P.cy = 0.2 * beat(u, 0, 0.3, 0.35, 1);
      P.mx = 0.03 * beat(u, 0, 0.2, 0.3, 1);
      gates(1.2, 1.2, beat(u, 0, 0.2, 0.5, 1.2));
    } else P.ext = SPRING;
  }
  // He bounces, he is proud, he winds, and the ram stays where it is. So the rest of him goes up instead.
  function tug(t, p, F, calm) {
    const s = p * RECOVER;
    P.shock = (1 - HIT) * STRIKE + s;
    P.crater = 1 - ease((p - 0.8) / 0.14);
    const pop = 2.55,
      free = s > pop;
    P.stuck = free ? 0 : 1;
    const ring = exp(-s * 4.5) * sin(s * 21);
    P.h = 1.54 + 0.22 * ring;
    P.cy = 0.1 * abs(ring);
    const pride = span(s, 0.45, 0.95, 0.12),
      t1 = beat(s, 0.98, 1.06, 1.1, 1.25),
      t2 = beat(s, 1.28, 1.36, 1.42, 1.5);
    P.h += 0.2 * t1 + 0.3 * t2 + 0.07 * abs(sin(s * 13)) * pride;
    P.hr = 0.03 * sin(s * 13) * pride;
    P.mx = 0.035 * t1 + 0.055 * t2;
    P.spin = 0;
    P.cy = max(P.cy, 0.08 * t2);
    P.shake = 0.8 * (t1 + t2);
    F.mood =
      s < 0.42
        ? 'stun'
        : s < 0.98
          ? 'haha'
          : s < 1.55
            ? 'grit'
            : s < pop
              ? s < 1.75
                ? 'blink'
                : 'shock'
              : s < 2.95
                ? 'stun'
                : s < 3.25
                  ? 'dazed'
                  : 'smug';
    gates(mix(OPEN, 2.5, pride));
    const lift = clicks((s - 1.55) / 0.5, 4),
      hang = lift * (free ? 0 : 1);
    if (!free) {
      P.tip = 0.36 * lift + 0.012 * sin(t * 9) * lift * calm;
      P.h += 0.28 * lift;
      P.spin = 7 * max(0, s - 1.7) * lift;
      P.mx += 0.03 * lift;
      P.shake += 0.5 * lift;
      F.look = 0.95 * sin((s - 1.8) * 8) * hang;
      F.brow = hang;
      gates(2.5 + 0.8 * sin(t * 17), 2.5 - 0.8 * sin(t * 17), hang);
      P.smoke = 0.7 * hang;
    } else {
      const u = s - pop,
        back = clamp01(u / 0.17);
      P.ext = SPRING + 0.62 * (1 - ease(u / 0.16));
      P.spin = 7 * (pop - 1.7);
      P.tip =
        0.36 * (1 - back * back) - 0.07 * beat(u, 0.17, 0.27, 0.28, 0.42) + 0.03 * beat(u, 0.42, 0.48, 0.49, 0.56);
      P.h = 1.84 + 1.5 * beat(u, 0, 0.13, 0.17, 0.5) + 0.35 * beat(u, 0.5, 0.6, 0.62, 0.75);
      P.h = mix(P.h, REST, ease((u - 0.6) / 0.35));
      P.shake = 1.2 * beat(u, 0.15, 0.18, 0.2, 0.5);
      P.cy = 0.18 * beat(u, 0.1, 0.17, 0.2, 0.4);
      const w = beat(u, 0.35, 0.45, 0.6, 0.8);
      P.hr = 0.05 * sin(u * 34) * w;
      gates(1.2, 1.2, beat(u, 0, 0.1, 0.4, 0.8));
      P.g0 = mix(P.g0, 2.4, ease((u - 0.7) / 0.2) * (1 - ease((u - 0.95) / 0.1)));
    }
  }

  // Second trick: a pneumatic hammer that cannot stop.
  const COUNT = 12,
    beatAt = (p) => COUNT * (0.55 * p + 0.45 * p * p);
  function cock(t, p, F) {
    const on = ease(p / 0.24),
      crank = beat(p, 0.36, 0.44, 0.5, 0.58) + 1.6 * beat(p, 0.66, 0.76, 0.84, 0.94);
    P.h = REST + 0.55 * on - 0.2 * crank;
    P.shake = 0.6 * on;
    gates(2.0, 2.0, on);
    F.mood = 'manic';
    F.brow = -0.5 * crank;
    P.mx = -0.03 * on - 0.02 * crank;
  }
  function rattle(t, p, F, calm) {
    const n = beatAt(p),
      u = n % 1,
      high = mix(1.05, 0.5, p);
    P.h = TOUCH - 0.16 + high * max(0, hop(u)) ** 0.8;
    if (p >= 1) P.h = TOUCH;
    P.z = 3.0 * p;
    P.y = 0.1 * hop(clamp01(u * 2)) * (n > 1 ? 1 : 0);
    P.mx = 0.025 * cos(u * 2 * PI);
    P.shake = 0.5 + 1.2 * p;
    gates(2.7 + 0.5 * sin(n * 2 * PI), 2.7 - 0.5 * sin(n * 2 * PI));
    P.cy = 0.06 * hop(u);
    F.mood = p < 0.35 ? 'manic' : p < 0.62 ? 'haha' : 'chatter';
    F.brow = p > 0.62 ? 1 : -0.4;
  }
  // It goes on inside him. He takes hold of himself until it is over.
  function buzz(t, p, F, calm) {
    const w = 1 - ease((p - 0.28) / 0.14),
      hold = span(p, 0.22, 0.62, 0.1);
    P.h = TOUCH + 0.12 + 0.1 * abs(sin(t * 40)) * w * calm;
    P.h = mix(P.h, REST, ease((p - 0.6) / 0.25));
    P.hr = 0.03 * sin(t * 71) * w * calm;
    P.shake = 2 * w;
    gates(1.7 + 0.4 * sin(t * 63) * w);
    gates(0.16 + 0.05 * sin(t * 60) * w, 0.16 - 0.05 * sin(t * 60) * w, hold);
    P.z = 3.0 * (1 - ease((p - 0.5) / 0.48));
    F.mood = p < 0.34 ? 'chatter' : p < 0.62 ? 'blink' : p < 0.8 ? 'dazed' : 'smug';
  }

  // The pin breaks and the ram stays behind. He shows what he can do without. Then the chain lets go of him too.
  function disarmed(t, p, F, calm) {
    const s = p * 5.2;
    P.lost = s < 3.0 ? 1 : 2;
    P.gone = s;
    const rel = (a, h, b) => {
      const u = clamp01((s - a) / (b - a));
      return h - (h - LOW) * u * u;
    };
    if (s < 0.35) {
      P.h = TOUCH + 0.1;
      P.shake = 1;
      F.mood = 'grit';
      F.up = -0.8;
    } else if (s < 0.95) {
      P.h = TOUCH + 0.1 + 0.9 * ease((s - 0.35) / 0.1) - 0.3 * ease((s - 0.5) / 0.3);
      F.mood = 'shock';
      F.up = -1;
      F.brow = 1;
    } else if (s < 1.75) {
      P.h = mix(TOUCH + 0.7, 3.3, clicks((s - 0.95) / 0.7, 6));
      F.mood = 'angry';
      gates(2.3, 2.3, ease((s - 0.95) / 0.2));
      F.up = 0.4;
    } else if (s < 2.3) {
      gates(2.3, 2.3, 1 - ease((s - 1.75) / 0.15));
      P.h = rel(1.75, 3.3, 1.97) + 0.55 * hop(clamp01((s - 1.97) / 0.22));
      P.dash = s < 1.97 ? 1 : 0;
      F.mood = s < 1.97 ? 'bellow' : s < 2.15 ? 'stun' : 'grit';
      P.shake = 1.5 * beat(s, 1.96, 1.98, 2.0, 2.25);
      P.cy = 0.15 * beat(s, 1.96, 2.0, 2.03, 2.2);
      gates(1.4, 1.4, beat(s, 1.96, 2.02, 2.1, 2.3));
    } else if (s < 3.0) {
      P.h = mix(LOW, 2.95, clicks((s - 2.3) / 0.6, 5));
      F.mood = s < 2.9 ? 'angry' : 'shock';
      F.up = 0.5;
      gates(2.4, 2.4, ease((s - 2.3) / 0.2) * (1 - ease((s - 2.85) / 0.14)));
    } else {
      P.h = rel(3.0, 2.95, 3.2) + 0.4 * hop(clamp01((s - 3.2) / 0.2));
      P.dash = s < 3.2 ? 1 : 0;
      F.mood = s < 3.2 ? 'shock' : s < 3.4 ? 'stun' : 'shock';
      F.up = s > 3.4 ? 0.9 : 0;
      P.cy = 0.2 * beat(s, 3.0, 3.06, 3.1, 3.3);
      gates(1.4, 1.4, beat(s, 3.0, 3.1, 3.25, 3.5));
      // Hop. Hop. Hop. That is all there is.
      const u = (s - 3.62) / 0.24,
        on = u > 0 && u < 4;
      if (on) {
        P.h = LOW + (0.2 + 0.09 * floor(u)) * hop(u % 1);
        P.hr = 0.05 * (floor(u) % 2 ? 1 : -1) * hop(u % 1);
        P.mx = -0.02 * hop(u % 1);
        F.mood = 'grit';
        F.up = 0.3;
        gates(2.6 - 0.6 * hop(u % 1), 2.6 - 0.6 * hop(u % 1), ease(u / 0.5) * (1 - ease((u - 3.4) / 0.6)));
      }
      if (u >= 4) {
        const sad = ease((s - 4.6) / 0.35),
          sigh = beat(s, 4.62, 4.8, 4.84, 5.12);
        P.h = LOW + 0.22 * sigh;
        P.mx = 0.03 * sad - 0.03 * sigh;
        P.hr = 0.02 * sad;
        gates(OPEN - 1.1 * sad);
        F.mood = s > 4.85 ? 'blink' : 'shock';
        F.up = -0.8 * sad;
        F.brow = 1;
      }
    }
  }
  // He goes down as far as he can and shuts his own gates. On tiptoe, two eyes over the top. Nobody hits him. Again. Then he opens.
  function surrender(t, p, F, calm) {
    P.lost = 2;
    P.gone = 99;
    const s = p * 4.6,
      hide = ease(s / 0.16),
      look1 = span(s, 1.55, 2.15, 0.16),
      look2 = span(s, 2.5, 3.5, 0.4),
      open = ease((s - 3.05) / 1.0),
      tremble = (1 - 0.6 * max(look1, look2)) * (1 - open) * calm;
    const bout = (a, b) => beat(s, a, a + 0.07, b - 0.08, b),
      fear = (bout(0.3, 0.76) + 0.9 * bout(0.96, 1.4) + 0.8 * bout(2.18, 2.44)) * calm,
      q = sin(t * 62),
      breath = beat(s, 0.76, 0.84, 0.88, 0.97) + beat(s, 1.4, 1.46, 1.48, 1.56),
      sigh = beat(s, 3.95, 4.15, 4.2, 4.5);
    P.h =
      LOW +
      0.07 * abs(q) * fear +
      0.14 * breath +
      0.24 * sigh +
      1.0 * max(look1, 0.95 * look2) * (1 - open) +
      0.012 * sin(t * 31) * max(look1, look2);
    if (s < 0.4) P.h = max(P.h, LOW + 0.5 * (1 - ease(s / 0.14)));
    P.g0 = mix(mix(1.8, 0.13 * abs(sin(t * 31 - 1.2)) * fear + 0.1 * breath, hide), 2.35, open);
    P.g1 = mix(mix(1.8, 0.13 * abs(sin(t * 31 - 2.0)) * fear + 0.1 * breath, hide), 2.35, ease((s - 3.2) / 1.0));
    P.mz = 0.006 * sin(t * 62 - 2.4) * fear;
    P.cy = 0.04 * abs(q) * fear;
    P.shake = 0.6 * hide * tremble;
    P.z = -0.45 * ease(s / 0.3);
    F.mood =
      s < 0.3 ? 'shock' : s < 1.6 || (s > 2.18 && s < 2.5) || (s > 3.0 && s < 3.1) || s > 4.42 ? 'blink' : 'shock';
    F.k = 0.9;
    F.brow = 1;
    F.look = look1 * sin((s - 1.5) * 9) * 0.9 + look2 * (1 - open) * 0.4 * sin((s - 2.4) * 4);
    F.up = 0.2 * look1 - 0.4 * open;
    P.hr = 0.02 * q * fear + 0.03 * open;
    P.mx = 0.03 * open - 0.03 * sigh;
    gates(P.g0 + 0.25 * sigh, P.g1 + 0.25 * sigh);
  }
  // Later: the same head, a row of posts, and all the care in the world.
  function helps(t, p, F, calm) {
    P.lost = 1;
    P.gone = 99;
    P.helps = 1;
    P.u = p;
    const go = ease(p / 0.3);
    P.z = 0;
    P.roll = STEP * go;
    const taps = 4,
      a = 0.4,
      l = 0.095;
    let top = POST;
    for (let i = 0; i < taps; i++) top -= ((POST - LOW - 0.04) / taps) * ease((p - (a + i * l)) / 0.012);
    const u = (p - a + l) / l,
      on = u > 0 && u < taps;
    P.top = top;
    P.h = on
      ? top + 0.02 + 0.55 * hop(u % 1) * (floor(u) === 0 ? 0.8 : 1)
      : p < 0.5
        ? POST + 0.42
        : top + 0.02 + (POST + 0.4 - top) * ease((p - 0.9) / 0.09);
    if (p < a - l) P.h = mix(POST + 0.42, POST + 0.02, ease((p - (a - l) + 0.05) / 0.05));
    P.h += SINK;
    const glad = span(p, 0.76, 0.93, 0.04);
    gates(OPEN - 0.7);
    gates(2.75 + 0.45 * sin(p * 100), 2.75 + 0.45 * sin(p * 100), glad);
    P.hr = 0.03 * sin(p * 50) * glad;
    F.mood = p < 0.32 ? 'smug' : p < 0.74 ? 'chuckle' : 'haha';
    F.up = p < 0.74 ? -0.7 : 0;
    F.brow = 0.5;
    P.mz = 0.006 * sin(p * 2 * PI * 3) * (1 - go);
  }

  // One: he practises going up. Two: he falls asleep on the chain, notch by notch, until the floor says tok.
  function fidget(t, F, calm) {
    const a = now(t, 8, 3.2, 0.6),
      c = now(t, 8, 3.2, 4.4);
    if (a >= 0) {
      // Only two clicks today. Only to practise. He looks down, and is back on the ground before the chain is; and there he pats it.
      const up = clicks((a - 0.06) / 0.2, 2) + 0.28 * clicks((a - 0.34) / 0.1, 1),
        top = 2.75,
        fall = clamp01((a - 0.52) / 0.05),
        land = a - 0.57,
        pat = span(a, 0.68, 0.92, 0.03),
        look = span(a, 0.44, 0.53, 0.02),
        s = abs(sin((a - 0.68) * 41));
      P.h =
        land < 0
          ? mix(mix(REST, top, up / 1.28), TOUCH - 0.12, fall * fall)
          : TOUCH - 0.12 + 0.3 * beat(land, 0, 0.03, 0.035, 0.08) + 0.17 * ease((land - 0.06) / 0.05);
      P.h += pat * (0.16 * s - 0.14);
      P.h = mix(P.h, REST, ease((a - 0.92) / 0.06));
      P.shake = 0.6 * look + 1.2 * beat(land, 0, 0.01, 0.02, 0.1);
      P.hr = 0.02 * sin(t * 62) * look + 0.02 * sin((a - 0.68) * 41) * pat;
      P.hp = 0.04 * look;
      P.cy = 0.1 * beat(land, 0, 0.02, 0.03, 0.09);
      gates(1.9, 1.9, ease((a - 0.05) / 0.08) * (1 - ease(land / 0.06)));
      gates(1.1 + 0.5 * sin(t * 27), 1.1 - 0.5 * sin(t * 27), look * (1 - fall));
      gates(2.5 - 0.6 * s, 2.5 - 0.6 * s, pat);
      F.mood =
        a < 0.24 ? 'grit' : a < 0.43 ? 'smug' : a < 0.57 ? 'shock' : a < 0.67 ? 'stun' : a < 0.92 ? 'chuckle' : 'smug';
      F.up = a < 0.42 ? 0 : a < 0.57 ? -1 : pat > 0.3 ? -0.9 : 0;
      F.brow = look;
    } else if (c >= 0) {
      const sink = clicks((c - 0.08) / 0.5, 5),
        nap = span(c, 0.06, 0.6, 0.08),
        wake = c - 0.6;
      P.h =
        wake < 0
          ? mix(REST, TOUCH + 0.02, sink) - 0.12 * ease((c - 0.575) / 0.02)
          : mix(mix(TOUCH, 2.9, beat(wake, 0, 0.035, 0.06, 0.16)), REST, ease((wake - 0.05) / 0.12));
      gates(0.8, 0.95, ease((c - 0.1) / 0.4) * (wake < 0 ? 1 : 1 - ease(wake / 0.02)));
      P.hr = 0.035 * ease((c - 0.1) / 0.4) * (wake < 0 ? 1 : 0);
      F.mood = wake < 0 ? (c < 0.14 ? 'yawn' : 'sleepy') : wake < 0.15 ? 'shock' : 'smug';
      F.look = wake > 0.04 && wake < 0.22 ? 0.9 * sin(wake * 60) : 0;
      F.up = wake > 0.24 ? 0.5 : 0;
      P.cy = 0.06 * beat(wake, 0, 0.03, 0.04, 0.1);
    }
  }

  // ---- numbers into joints
  const v = V(),
    w = V(),
    q = new T.Quaternion(),
    q1 = new T.Quaternion(),
    M = new T.Matrix4(),
    N = new T.Matrix4(),
    DOWN = V(0, -1, 0),
    X = V(1, 0, 0),
    t1 = V(),
    n1 = V(),
    rest = Object.fromEntries(Object.keys(J).map((n) => [n, J[n].position.clone()]));
  const PIECES = [
      ['base', [0, 0.02, -1.2], [0, -0.2, 0], 0.7],
      ['railL', [4.0, 0.1, -1.6], [1.57, 0, -0.35], 1.5],
      ['railR', [-4.2, 0.1, -1.8], [1.57, 0, 0.25], 1.5],
      ['crown', [-0.4, 0.3, -4.4], [1.2, 0.5, 0], 2.5],
      ['head', [-0.5, 0.4, 5.0], [-1.45, 0, 0.2], 2.2],
      ['ram', [4.0, 0.2, 2.2], [1.733, 0, 0], 4.4],
      ['gateL', [3.0, 0.05, 4.6], [-1.57, 0, 0.4], 4.6],
      ['gateR', [-4.6, 0.05, 2.4], [-1.57, 0, -0.5], 5],
      ['drum', [-3.6, 0.2, 4.4], [0, 0.5, 0], 5.2],
      ['key', [2.0, 0.05, 5.6], [1.57, 0, 0.3], 5.6],
      ['wheelL2', [2.2, 0.2, 3.2], [0, 0.5, 1.57], 3.4],
    ],
    HOMES = PIECES.map(([, to]) => V(...to));
  let total = 0,
    total0 = 0;
  function apply() {
    const t = P.t,
      sh = P.shake * P.calm;
    J.all.position.set(0, P.y - SINK, P.z);
    J.all.rotation.y = -P.jig / 2.16;
    const e = P.tip > 0 ? 1.5 : -1.6;
    J.base.rotation.set(P.tip, 0, 0);
    v.set(0, WHEEL.y, e).applyQuaternion(J.base.quaternion);
    J.base.position.set(0, WHEEL.y - v.y, e - v.z);
    const roll = way + P.z + (P.roll ?? 0),
      spin = P.spin;
    me.treads[0].roll(roll - P.jig + spin);
    me.treads[1].roll(roll + P.jig + spin);
    for (const [s, d] of [
      ['L', P.jig],
      ['R', -P.jig],
    ])
      for (let i = 0; i < 3; i++) {
        const j = J[`wheel${s}${i}`];
        j.position.copy(rest[`wheel${s}${i}`]);
        j.rotation.set((roll + d + spin) / WHEEL.r, 0, 0);
      }
    J.mast.rotation.set(P.mx + G.mx.x + 0.0025 * sh * sin(t * 83), 0, P.mz + G.mz.x + 0.003 * sh * sin(t * 71));
    J.crown.position.copy(rest.crown);
    J.crown.position.y += max(0, P.cy + G.cy.x);
    J.crown.rotation.set(0, 0, P.cr);
    for (const n of ['railL', 'railR']) {
      J[n].position.copy(rest[n]);
      J[n].rotation.set(0, 0, 0);
    }
    // The hammer, never through the stops at the foot and at the crown.
    const h = max(LOW - 0.03, min(HIGH + 0.03, P.h + G.h.x));
    J.head.position.set(P.hx, h - MAST[1], 0);
    J.head.rotation.set(P.hp, 0, P.hr + G.hr.x + 0.006 * sh * sin(t * 97));
    // The gates.
    for (const [n, s, a, g] of [
      ['gateL', 1, P.g0, G.g0],
      ['gateR', -1, P.g1, G.g1],
    ]) {
      J[n].position.copy(rest[n]);
      J[n].rotation.set(0, s * max(0, min(OPEN + 0.25, a + g.x)), 0);
    }
    // The ram: on the floor it pushes back into his chin; stuck in it, it points at its hole.
    J.all.updateMatrix();
    J.base.updateMatrix();
    J.mast.updateMatrix();
    J.head.updateMatrix();
    M.copy(J.all.matrix).multiply(J.base.matrix).multiply(J.mast.matrix);
    N.copy(M).multiply(J.head.matrix);
    let ext = P.ext + G.ext.x;
    J.ram.quaternion.identity();
    if (P.stuck) {
      v.set(0, 0, Z + P.z).applyMatrix4(q0(N));
      const l = v.length();
      J.ram.quaternion.setFromUnitVectors(DOWN, w.copy(v).divideScalar(l));
      ext = l - RAM;
    } else {
      const k = P.lost ? 0 : 1;
      J.ram.rotation.set((G.sx.x + 0.05 * P.loose * sin(t * 5)) * k, 0, (G.sz.x + 0.05 * P.loose * cos(t * 4.3)) * k);
      v.copy(DOWN)
        .multiplyScalar(RAM + ext)
        .applyQuaternion(J.ram.quaternion)
        .applyMatrix4(N);
      if (v.y < 0) ext += v.y;
    }
    ext = max(-0.12, min(0.95, ext));
    J.ram.position.copy(DOWN).multiplyScalar(ext).applyQuaternion(J.ram.quaternion);
    v.copy(DOWN)
      .multiplyScalar(RAM + ext)
      .applyQuaternion(J.ram.quaternion)
      .applyMatrix4(N);
    tipWas = v.y;
    me.coil.stretch(FOOT - 0.2 + (P.lost ? 0.2 * G.chain.x : ext));
    J.ram.visible = !P.helps;
    chain();
    J.drum.position.copy(rest.drum);
    J.drum.rotation.set(total / REEL_R, 0, 0);
    const kq = -(total - total0) / REEL_R + G.key.x;
    J.key.position.copy(rest.key);
    J.key.rotation.set(keyRot.x, keyRot.y, -kq * 0.5, keyRot.order);
    for (const n of ['sheaveF', 'sheaveB']) J[n].rotation.x = total / SHEAVE;
    // Floor: rubble, shock ring, posts.
    const c = P.crater;
    me.crater.visible = c > 0.01;
    me.crater.position.set(0, 0, Z + (P.k === 'recover' || P.k === 'strike' ? 0 : P.z));
    me.crater.scale.set(0.8 + 0.2 * c, max(0.01, c), 0.8 + 0.2 * c);
    const a = P.shock / 0.55,
      S1 = me.shock;
    S1.visible = a >= 0 && a < 1;
    if (S1.visible) {
      const r = 0.7 + 6.4 * (1 - (1 - a) ** 2);
      S1.position.set(0, 0.1 + 0.25 * (1 - a), Z);
      S1.scale.set(r, 3.2 * (1 - a) + 0.4, r);
      S1.material.opacity = 0.95 * (1 - a) ** 0.7;
    }
    me.fence.visible = !!P.helps;
    if (P.helps) {
      const go = P.roll,
        set = LOW + 0.04;
      for (let i = 0; i < 4; i++) {
        const k = i - 2,
          z = Z + (k + 1) * STEP - go;
        const top =
          k < -1
            ? set * (1 - ease((go / STEP - 0.4) / 0.6))
            : k < 0
              ? set
              : k === 0
                ? P.top
                : POST * ease((P.u - 0.45) / 0.25);
        N.makeScale(+(top > 0.03), max(0.001, top / POST), +(top > 0.03)).setPosition(0, 0, z);
        me.fence.setMatrixAt(i, N);
      }
      me.fence.instanceMatrix.needsUpdate = true;
    }
    if ((P.lost === 1 || P.lost === 2) && !P.helps) lose();
    J.eye.position.copy(rest.eye);
    J.eye.quaternion.identity();
    if (P.lost === 2) unhook();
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
    live.dizzy = P.dizzy;
    live.smoke = P.smoke;
    live.dash = P.dash;
  }
  const inv = new T.Matrix4(),
    q0 = (m) => inv.copy(m).invert(),
    keyRot = J.key.rotation.clone();

  // ---- the chain, in the space of the base: a line in the plane x ~ 0 as [y, z] points, then links along it
  const pts = Array.from({ length: 40 }, () => V()),
    sum = new Float32Array(40),
    E = V(),
    A = V(),
    B = V(),
    C = V(),
    Lm = new T.Matrix4(),
    s1 = V(),
    up = V(),
    side = V();
  let np = 0;
  const push = (x, y, z) => {
    pts[np].set(x, y, z);
    sum[np] = np ? sum[np - 1] + pts[np].distanceTo(pts[np - 1]) : 0;
    np++;
  };
  function chain() {
    J.crown.updateMatrix();
    const K = N.copy(J.mast.matrix);
    E.set(0, TALL + EYE, 0)
      .applyMatrix4(J.head.matrix)
      .applyMatrix4(K);
    Lm.copy(K).multiply(J.crown.matrix);
    A.set(FRONT[0], FRONT[1] - CROWN, FRONT[2] - Z).applyMatrix4(Lm);
    B.set(BACK[0], BACK[1] - CROWN, BACK[2] - Z).applyMatrix4(Lm);
    C.set(...DRUM);
    np = 0;
    // From his head up to the front of the first wheel ...
    const dy = E.y - A.y,
      dz = E.z - A.z,
      D = max(SHEAVE + 0.001, hypot(dy, dz)),
      base = atan2(dy, dz),
      off = Math.acos(SHEAVE / D);
    let a0 = base + off;
    while (a0 > PI / 2) a0 -= 2 * PI;
    if (a0 < -1.2) a0 = 0;
    const fold = P.lost >= 2 ? 0 : G.chain.x;
    push(E.x, E.y, E.z);
    {
      const yT = A.y + SHEAVE * sin(a0),
        zT = A.z + SHEAVE * cos(a0);
      for (let i = 1; i < 5; i++) {
        const k = i / 5;
        push(
          mix(E.x, A.x, k) + 0.12 * fold * sin(k * PI),
          mix(E.y, yT, k),
          mix(E.z, zT, k) + 0.1 * fold * sin(k * 2 * PI),
        );
      }
    }
    for (let i = 0; i <= 7; i++) {
      const q = mix(a0, PI / 2, i / 7);
      push(A.x, A.y + SHEAVE * sin(q), A.z + SHEAVE * cos(q));
    }
    // ... over both and down to the back of the drum.
    const ey = C.y - B.y,
      ez = C.z - B.z,
      L = hypot(ey, ez),
      along = atan2(ey, ez),
      dn = along - Math.acos(-(REEL_R - SHEAVE) / L);
    let a1 = dn;
    while (a1 < PI / 2) a1 += 2 * PI;
    if (a1 > 1.5 * PI) a1 = PI;
    for (let i = 0; i <= 7; i++) {
      const q = mix(PI / 2, a1, i / 7);
      push(B.x, B.y + SHEAVE * sin(q), B.z + SHEAVE * cos(q));
    }
    push(0, C.y + REEL_R * sin(a1), C.z + REEL_R * cos(a1));
    const long = sum[np - 1],
      gone =
        P.lost === 3
          ? long
          : P.lost === 2
            ? long * clamp01((P.gone - 3.0) / 0.5) ** 1.5
            : J.eye.userData.off
              ? long
              : 0;
    total = long - gone;
    let j = 0;
    const m = me.chain;
    for (let i = 0; i < m.count; i++) {
      const s = gone + (i + 0.25) * LINK;
      if (s > long) {
        Lm.makeScale(0, 0, 0);
        m.setMatrixAt(i, Lm);
        continue;
      }
      while (j < np - 2 && sum[j + 1] < s) j++;
      const u = (s - sum[j]) / max(1e-6, sum[j + 1] - sum[j]);
      s1.lerpVectors(pts[j], pts[j + 1], u);
      up.subVectors(pts[j + 1], pts[j]).normalize();
      side.crossVectors(X, up).normalize();
      if (i % 2) Lm.makeBasis(side, up, t1.crossVectors(side, up));
      else Lm.makeBasis(X, up, side);
      Lm.setPosition(s1);
      m.setMatrixAt(i, Lm);
    }
    m.instanceMatrix.needsUpdate = true;
    if (!total0) total0 = total;
  }

  const a0 = V(),
    LIE = [V(0.75, 0.3, 3.35), Q(0.0, 0.25, 1.733)],
    bv = V(),
    bq = new T.Quaternion(),
    pq = new T.Quaternion();
  function lose() {
    const s = P.gone - 0.35;
    if (s < 0) return;
    J.ram.position.set(0, -SPRING, 0);
    J.ram.quaternion.identity();
    where(me.root, J.ram, a0, q);
    if (s < 9) {
      a0.y = min(a0.y, RAM + 0.75);
    }
    const k = toss(bv, a0, LIE[0], 0.55, 0.7, s);
    floorOf.place('ram', bv, q.slerp(LIE[1], ease(k)));
  }
  const EYE_LIES = [V(-1.5, 0.22, 3.1), Q(1.35, 0.7, 0)];
  function unhook() {
    const s = P.gone - 3.0;
    if (s < 0) return;
    where(me.root, J.eye, a0, q);
    if (s < 9) a0.y = min(a0.y, 6.1);
    const k = toss(bv, a0, EYE_LIES[0], 0.62, 1.1, s);
    bq.setFromAxisAngle(w.set(1, 0.3, 0.4).normalize(), (1 - k) * 4 * PI);
    floorOf.place('eye', bv, q.slerp(EYE_LIES[1], ease(k)).premultiply(bq));
  }
  const flying = new Set(PIECES.map((p) => p[0])),
    p0 = PIECES.map(() => [V(), new T.Quaternion()]);
  function burst(s) {
    PIECES.forEach(([n], i) => where(me.root, J[n], ...p0[i]));
    PIECES.forEach(([n, , turn, high], i) => {
      const [at, tq] = p0[i],
        k = toss(bv, at, HOMES[i], 0.6 + (i % 4) * 0.1, high, s);
      bq.setFromAxisAngle(w.set(sin(i * 2.4), 0.3, cos(i * 2.4)).normalize(), (1 - k) * 2 * PI * (i > 4 ? 1 : 0));
      floorOf.place(n, bv, tq.slerp(Q(...turn), k).premultiply(bq), flying);
    });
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
        k !== 'strike' &&
        k !== 'die' &&
        t >= wasT &&
        t - wasT < 0.12 &&
        !old.die &&
        old.lost === P.lost &&
        old.stuck === P.stuck
          ? old
          : null;
      start = t;
    }
    wasK = id;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0)
      for (const n in P)
        if (
          typeof P[n] === 'number' &&
          ![
            't',
            'calm',
            'lost',
            'gone',
            'helps',
            'die',
            'stuck',
            'shock',
            'roll',
            'top',
            'u',
            'spin',
            'crater',
          ].includes(n)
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
    hWas = REST,
    hv = 0,
    tooth = 0,
    wind = 0;
  function tick(dt, camera) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm,
        fx = me.fx;
      v.copy(me.root.position).divideScalar(size);
      if (seen) {
        const dx = v.x - rootWas.x,
          dz = v.z - rootWas.z,
          go = hypot(dx, dz);
        if (go > 1e-4 && go < 2) way += dx * sin(me.root.rotation.y) + dz * cos(me.root.rotation.y);
        else way += SPEED * (S.move ?? 0) * dt;
      }
      rootWas.copy(v);
      J.base.updateWorldMatrix(true, false);
      top.set(0, 5, 0).applyMatrix4(J.base.matrixWorld).divideScalar(size);
      J.base.getWorldQuaternion(turned).invert();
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
      const nv = (P.h - hWas) / dt;
      let ha = Math.max(-200, Math.min(200, (nv - hv) / max(dt, 1 / 60)));
      if (abs(nv) > 60) ha = 0;
      hWas = P.h;
      hv = abs(nv) > 60 ? 0 : nv;
      ha *= k;
      run(G.mx, dt, P.mx, -a.z * 0.04);
      run(G.mz, dt, P.mz, a.x * 0.04);
      run(G.h, dt, 0, P.stuck || P.lost ? 0 : -a.y * 0.3 - ha * 0.1);
      run(G.hr, dt, P.hr);
      run(G.g0, dt, P.g0, -ha * 0.1 + a.z * 0.1);
      run(G.g1, dt, P.g1, -ha * 0.11 + a.z * 0.1);
      run(G.sx, dt, 0, -a.z * 0.06);
      run(G.sz, dt, 0, a.x * 0.06 - hv * G.sz.x);
      run(G.ext, dt, 0, -ha * 0.35);
      run(G.cy, dt, P.cy);
      run(G.chain, dt, 0, ha * 0.05);
      run(G.key, dt, 0);
      // A shutter knocks when it shuts.
      for (const [n, g] of [
        ['g0', G.g0],
        ['g1', G.g1],
      ])
        if (P[n] + g.x < 0) {
          g.x = -P[n];
          if (g.v < 0) g.v *= -0.35;
        }
      // Clicks of the ratchet, blows on the floor.
      wind += max(0, tooth - total);
      tooth = total;
      if (wind > 0.22) {
        wind = 0;
        if (P.h > 1.55 && (S.phase === 'wind' || P.stuck || P.k === 'act' || P.die)) {
          G.key.v += 6;
          fx?.emit('sparks', { on: J.drum, at: [0.45, 0.3, 0.3], n: 3, speed: 1.6, life: 0.35 });
        }
      }
      const on = tipWas < 0.012 && !P.lost,
        soft = !(S.phase === 'strike' && S.mode !== 'tap');
      if (on && !down && soft && P.h < TOUCH + 0.1) {
        G.mz.v += 0.4 * (Math.random() - 0.5);
        fx?.emit('puff', { on: J.ground, at: [0, 0.05, Z + P.z], n: 4, r: 0.18, speed: 1.4 });
        if (S.mode === 'tap') {
          fx?.emit('slam', { on: J.ground, at: [0, 0, Z + P.z], r: 0.75, cracks: false });
          rubbleUp(v.set(0, 0.1, Z + P.z), 4, 3, 4, 0.07);
        }
      }
      down = on;
      if (cue('hit', S.phase === 'strike' && S.mode !== 'tap' && S.p >= HIT)) {
        fx?.emit('slam', { on: J.ground, at: [0, 0, Z], r: 1.7 });
        fx?.emit('puff', { on: J.ground, at: [0, 0.1, Z], n: 10, r: 0.34, speed: 3 });
        rubbleUp(v.set(0, 0.2, Z), 22, 6, 9, 0.14);
        G.mx.v += 0.8;
        G.mz.v += 0.5;
        G.g0.v += 9;
        G.g1.v += 7;
        G.chain.v += 5;
      }
      if (cue('pop', S.phase === 'recover' && S.mode !== 'tap' && S.p * RECOVER > 2.55)) {
        rubbleUp(v.set(0, 0.3, Z), 12, 4, 7, 0.12);
        fx?.emit('puff', { on: J.ground, at: [0, 0.2, Z], n: 6, r: 0.24, speed: 2 });
      }
      if (cue('back', S.phase === 'recover' && S.mode !== 'tap' && S.p * RECOVER > 2.71)) {
        for (const x of [-2.16, 2.16])
          fx?.emit('puff', { on: J.ground, at: [x, 0.05, -1.7], n: 5, r: 0.24, speed: 1.8 });
        G.mx.v -= 1.0;
      }
      if (P.lost && !P.helps && P.k === 'act' && P.gone < 9) {
        const s = P.gone;
        if (cue('pin', s > 0.35)) fx?.emit('clink', { on: J.head, at: [0, -0.2, 0.9], r: 0.7 });
        if (cue('fall', s > 0.9)) {
          fx?.emit('puff', { on: J.ground, at: [0.75, 0.05, 3.35], n: 6, r: 0.26, speed: 1.8 });
        }
        for (const h of [1.97, 3.2])
          if (cue('clang' + h, s > h && s < h + 0.3)) {
            for (const x of [-2, 2]) fx?.emit('sparks', { on: J.mast, at: [x, 0.25, 0.4], n: 12, speed: 4 });
            G.g0.v += 6;
            G.g1.v += 5;
            G.mx.v += 0.5;
          }
        if (cue('hook', s > 3.0)) fx?.emit('clink', { on: J.head, at: [0, TALL + EYE, 0], dir: [0, 1, 0], r: 0.6 });
        for (let i = 1; i < 5; i++)
          if (cue('hop' + i, s > 3.62 + 0.24 * i && s < 3.8 + 0.24 * i)) {
            G.mz.v += i % 2 ? 0.3 : -0.3;
            fx?.emit('puff', { on: J.mast, at: [0, 0.1, 0.9], n: 2, r: 0.12 });
          }
      } else for (const c of ['pin', 'fall', 'hook']) cues[c] = false;
      if (P.helps)
        for (let i = 0; i < 4; i++)
          if (cue('post' + i, P.u > 0.4 + i * 0.095 && P.u < 0.46 + i * 0.095))
            fx?.emit('puff', { on: J.ground, at: [0, 0.05, Z], n: 3, r: 0.14, speed: 0.9 });
      if (cue('gates', P.k === 'act' && P.lost === 2 && P.gone > 9 && P.g0 < 0.1 && S.p < 0.2)) {
        fx?.emit('sparks', { on: J.mast, at: [0, 1.3, 1.7], n: 5, speed: 2 });
        G.mx.v += 0.4;
      }
      if (cue('bonk', P.k === 'gasp' && S.p > 0.12))
        fx?.emit('clink', { on: J.crown, at: [0, -0.1, 0.5], dir: [0, 0, 1], r: 0.5 });
      if (cue('die', P.die > 0.3)) {
        fx?.emit('blast', { on: J.all, at: [0, 3.6, 0], r: 1.6, colors: ['red', 'yellow', 'blue', 'steel'] });
        rubbleUp(v.set(0, 2, 0), 14, 5, 7, 0.1);
      }
      stones.tick(dt);
      const b = floor(((S.time ?? 0) + 1.9) / 3.7);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink?.();
      }
      apply();
    }
    me.face?.tick?.(dt);
  }
  const rubbleUp = (p, n, speed, up, r) => stones.splash(w.copy(p), n, speed, up, r);
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.mx.v += 1.2 * z * power;
      G.mz.v -= 1.2 * x * power;
      G.hr.v -= 1.5 * x * power;
      G.h.v -= 3 * power;
      G.g0.v += 7 * power;
      G.g1.v += 6 * power;
      G.sx.v += 2 * power;
    },
  };
}
