// How the ribcage moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// The bars are his fingers: they hardly ever move together, one always follows the other.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { ANKLE, BARS, BOLT, CELL, FOOT, HIP, NECK, POST, STAND } from './model.js';
import { free as spring, swing as run } from '../../kit/springs.js';
const { exp, floor, hypot, sqrt } = Math,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k;
export const CARD = {
  name: 'Lonely Warden',
  line: 'A cage that hates being alone, and has never caught anybody.',
  weapon: 'Opens his six bars, jumps, and shuts them round you one after the other. Then he looks: empty.',
  tool: 'The brass knob on top of each gate post: pull the pin and three bars fall. Reach it from the side when the gates stand open, or while he has locked himself in.',
  helps: 'Keeps one gate open as a ladder, and the little ones climb over him all day.',
  size: [1.75, 2.75, 9.5],
};
const TIME = {
  notice: 0.8,
  wind: 1.4,
  strike: 3.4,
  recover: 2.8,
  keys: 4.6,
  disarmed: 6.6,
  surrender: 4.8,
  helps: 4.8,
  die: 3.4,
  stun: 2.4,
  laugh: 2,
  panic: 2.0,
  gasp: 0.9,
  ouch: 0.6,
};
const act = (what, more) => [['act', TIME[what], { extra: { act: what }, ...more }]];
export const REEL = {
  'Lock up!': [
    ['notice', TIME.notice],
    ['wind', TIME.wind],
    ['strike', TIME.strike],
    ['recover', TIME.recover],
  ],
  'Bar by bar': act('keys'),
  Walk: [['idle', 4.8, { move: 1 }]],
  Fidget: [['idle', 9, { calm: true }]],
  Laugh: [['laugh', TIME.laugh]],
  Gasp: [['gasp', TIME.gasp]],
  Panic: [['panic', TIME.panic]],
  Punched: [['ouch', TIME.ouch, { hit: 1 }]],
  Dizzy: [['stun', TIME.stun, { hit: 1 }]],
  Disarmed: act('disarmed'),
  Surrender: act('surrender'),
  Helps: [...act('helps'), ...act('helps')],
  'Knocked out': [['die', TIME.die]],
};

const ring = (u, f = 11, d = 4) => (u < 0 ? 0 : exp(-d * u) * sin(f * u)),
  fall = (u, T0) => (u <= 0 ? 0 : u >= T0 ? 1 : (u / T0) ** 2);
const G = 23,
  WIDE = 1.75,
  HALF = 0.85,
  SIX = ['L0', 'L1', 'L2', 'R0', 'R1', 'R2'];
export const pace = 2.2; // units a second. Bars: 0 shut, HALF at rest, WIDE open (radians)

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    P0 = {
      x: 0,
      y: 0,
      z: 0,
      rp: 0,
      rw: 0,
      rr: 0,
      hw: 0,
      hp: 0,
      hr: 0,
      hy: 0,
      L0: HALF,
      L1: HALF,
      L2: HALF,
      R0: HALF,
      R1: HALF,
      R2: HALF,
      bolt: 0,
      fz: 0,
      air: 0,
      mL: 0,
      mR: 0,
      uL: 0,
      uR: 0,
      pL: 0,
      pR: 0,
      wL: 0,
      wR: 0,
      key: 0,
      shake: 0,
      look: 0,
      up: 0,
      brow: 0,
      glow: 0,
      dizzy: 0,
    };
  const KEEP = new Set(['t', 'mood', 'offL', 'offR', 'burst', 'kids', 'calm', 'fx']);
  let P = { ...P0 },
    from = null,
    begun = -9,
    wasK = '',
    wasT = -9,
    St = { time: 0 },
    winks = 0,
    went = 0,
    lastFx = '',
    still = true,
    wide = 0.2;
  const K = {
    p: spring(15, 0.16, 0.25),
    r: spring(15, 0.16, 0.25),
    h: spring(17, 0.14, 0.3),
    n: spring(16, 0.14, 0.3),
    bars: spring(19, 0.09, 0.3),
  };
  const all = (v, side) => {
    for (const n of SIX) if (!side || n[0] === side) P[n] = typeof v === 'function' ? v(+n[1], n[0]) : v;
  };

  // At rest he rocks from heel to toe, his bars drum, and he looks down into his cell. Still nobody.
  function wait(t) {
    const r = sin(t * 1.9),
      d = (t * 1.05) % 3.2;
    P.rp = 0.05 * r;
    P.z = 0.08 * r;
    P.pL = P.pR = 0;
    P.y = 0.03 * abs(r);
    all(
      (i, s) =>
        HALF +
        0.03 * sin(t * 1.7 + i) -
        0.3 *
          beat(
            d,
            0.16 * (2 - i) + (s === 'R' ? 0.08 : 0),
            0.16 * (2 - i) + 0.1 + (s === 'R' ? 0.08 : 0),
            0.16 * (2 - i) + 0.12,
            0.16 * (2 - i) + 0.32 + (s === 'R' ? 0.08 : 0),
          ),
    );
    const down = span((t * 0.31) % 2, 0.7, 1.75, 0.18);
    P.hp = 0.3 * down + 0.03;
    P.up = -0.7 * down;
    P.look = 0.3 * down * sin(t * 2.2);
    P.key = 0.6 * t;
  }
  function aim(s) {
    const { time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false } = s,
      x = s.extra ?? NONE,
      calm = reduce ? 0.35 : 1;
    P = { ...P0, mood: 'idle', offL: x.bare ? 999 : -1, offR: x.bare ? 999 : -1, burst: -1, kids: 0, fx: '', t, calm };
    wide = 0.2;
    wait(t);
    const u = p * (TIME[k] ?? 1);
    if (m > 0.01) march(t, m);
    if (k === 'notice') {
      // Beat 1: somebody! The drumming stops with one finger in the air.
      const a = ease(p / 0.2),
        h = beat(p, 0.08, 0.2, 0.26, 0.5);
      P.hp *= 1 - a;
      P.look *= 1 - a;
      P.up *= 1 - a;
      P.rp *= 1 - a;
      P.z *= 1 - a;
      P.hy = 0.3 * h;
      P.y = 0.1 * h;
      all((i, q) =>
        mix(
          P[q + i],
          HALF + (i === 2 && q === 'L' ? 0.45 : 0) * (1 - ease((p - 0.55) / 0.2)) - 0.14 * ease((p - 0.6) / 0.3),
          a,
        ),
      );
      P.hw = 0.14 * sin(u * 16) * span(p, 0.3, 0.75, 0.1);
      P.mood = p < 0.35 ? 'shock' : 'angry';
      P.brow = 0.6 - 1.4 * ease((p - 0.3) / 0.2);
    } else if (k === 'wind') {
      // Beat 2: the gates open, finger by finger. Beat 3: as wide as they go; he leans back, all smiles.
      const lean = ease((u - 0.35) / 0.6),
        hang = ease((u - 0.95) / 0.2);
      all((i, q) => {
        const a = 0.07 + 0.13 * (2 - i) + (q === 'R' ? 0.065 : 0);
        return (
          mix(HALF - 0.14, WIDE, ease((u - a) / 0.24)) + 0.1 * ring(u - a - 0.2, 22, 7) + 0.05 * hang * sin(u * 34 + i)
        );
      });
      P.rp = -0.2 * lean;
      P.z = -0.35 * lean;
      P.y = -0.16 * hang;
      P.hp = -0.05 + 0.16 * lean;
      P.hy = 0.12 * lean;
      P.pL = P.pR = 0;
      P.mood = u < 0.5 ? 'angry' : 'bellow';
      P.brow = -1;
      P.glow = 0.6 * hang;
      P.shake = 0.5 * hang * calm;
      P.fx = u > 0.4 ? 'creak' : '';
    } else if (k === 'strike') lock(u, t, calm);
    else if (k === 'recover') free(u, t, calm);
    else if (k === 'laugh') {
      const on = ease(p / 0.1) * (1 - ease((p - 0.88) / 0.12)),
        h = u * 4.3;
      all((i, q) => mix(P[q + i], 0.75 + 0.55 * sin(h * PI * 2 - i * 0.9 + (q === 'R' ? 0.4 : 0)), on));
      P.hp = -0.22 * on + 0.08 * sin(h * 2 * PI) * on;
      P.rp = -0.1 * on;
      P.y = 0.12 * abs(sin(h * PI)) * on * calm;
      P.hy = 0.14 * abs(sin(h * PI)) * on;
      P.mood = u < 0.3 ? 'chuckle' : sin(h * 2 * PI) > -0.4 ? 'haha' : 'chuckle';
      P.look = P.up = 0;
    } else if (k === 'gasp') {
      const a = beat(p, 0, 0.09, 0.6, 1);
      wide = 0.05;
      all((i, q) => mix(P[q + i], WIDE + 0.15 * ring(u - 0.08 - 0.02 * i, 30, 7), a));
      P.hy = 0.6 * a + 0.12 * ring(u - 0.08, 24, 7);
      P.hp = -0.1 * a;
      P.rp = -0.14 * a;
      P.y = 0.2 * beat(p, 0, 0.09, 0.14, 0.3);
      P.mood = 'shock';
      P.brow = a;
      P.look = P.up = 0;
      P.shake = 0.4 * a;
    } else if (k === 'panic') {
      // His head looks for the way out, all the way round. His arms look too.
      const on = ease(p / 0.08) * (1 - ease((p - 0.9) / 0.1)),
        f = u * 11;
      P.hw = 2 * 2 * PI * ease(p / 0.95);
      P.hy = 0.16 * on;
      P.hp = 0;
      all((i, q) => mix(P[q + i], 0.85 + 0.75 * sin(f * 1.1 + i * 1.1 + (q === 'R' ? 2 : 0)), on));
      P.uL = 0.5 * max(0, sin(f)) * on;
      P.uR = 0.5 * max(0, -sin(f)) * on;
      P.rr = 0.09 * sin(f) * on * calm;
      P.x = 0.12 * sin(f) * on;
      P.y = 0.08 * abs(sin(f)) * on;
      P.mood = (u * 2.6) % 1 < 0.65 ? 'shock' : 'stun';
      P.brow = on;
      P.look = P.up = 0;
      P.shake = 0.4 * on;
      P.key = -5 * u;
    } else if (k === 'ouch') {
      const a = x.from || 0,
        h = beat(p, -0.02, 0.05, 0.12, 0.5),
        r = ring(u - 0.12, 17, 5);
      wide = 0.05;
      P.rp = (-0.2 * h + 0.08 * r) * cos(a);
      P.rr = (0.2 * h - 0.08 * r) * sin(a);
      P.hp = -0.35 * h * cos(a) + 0.12 * r;
      P.hw = -0.5 * h * sin(a);
      P.z = -0.35 * h * cos(a);
      P.x = -0.3 * h * sin(a);
      all((i, q) => P[q + i] + 0.6 * h - 0.32 * ring(u - 0.05 * i, 24, 4));
      P.mood = 'stun';
      P.look = P.up = 0;
    } else if (k === 'stun') {
      const on = ease(p / 0.08) * (1 - ease((p - 0.86) / 0.14)),
        a = u * 4.4;
      P.rr = 0.1 * sin(a) * on;
      P.rp = 0.1 * cos(a) * on;
      P.x = -0.14 * sin(a) * on;
      P.hw = 0.6 * sin(a * 0.9) * on;
      P.hr = 0.14 * cos(a) * on;
      P.hp = 0.12 * on;
      all((i, q) => mix(P[q + i], 0.9 + 0.5 * sin(a + i * 0.8 + (q === 'R' ? PI : 0)), on));
      P.y = -0.06 * on;
      P.dizzy = on;
      P.mood = p < 0.2 ? 'stun' : 'dazed';
      P.look = sin(a);
      P.up = cos(a);
    } else if (k === 'die') end(u, t, calm);
    else if (k === 'sleep') {
      const b = sin(t * 1.4);
      all((i) => 0.22 + 0.05 * b + 0.05 * i);
      P.hp = 0.3 + 0.03 * b;
      P.rp = 0.04;
      P.z = 0;
      P.y = -0.03 + 0.02 * b;
      P.up = P.look = 0;
      P.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      P.air = 1;
      all((i, q) => 1 + 0.6 * sin(t * 15 + i + (q === 'R' ? 2 : 0)) * calm);
      P.hw = 0.4 * sin(t * 9);
      P.hp = 0;
      P.look = P.up = 0;
      P.y = 0.3;
      P.uL = 0.2 * sin(t * 16);
      P.uR = -0.2 * sin(t * 16);
      P.mood = 'shock';
      P.shake = 0.4;
    } else if (k === 'act')
      (({ keys, disarmed, surrender, helps })[x.act] ?? (() => {}))(u * (TIME[x.act] ?? 1), t, calm);
    else if (k === 'idle' && x.calm) fidget(t);
    if (k === 'idle' && flash > 0.42) P.mood = 'stun';
  }
  // The stiff march of a guard: knees high, chin up, eyes left, eyes right.
  function march(t, m) {
    const d = still ? pace * m * t : went,
      STEP = 1.15,
      f = d / (2 * STEP),
      st = 0.56,
      up2 = abs(sin(2 * PI * f));
    wide = 0.3;
    P.hp = mix(P.hp, -0.06, m);
    P.rp = mix(P.rp, 0.04, m);
    P.z *= 1 - m;
    P.y = mix(P.y, 0.1 * up2, m);
    P.rr = 0.045 * sin(2 * PI * f) * m;
    P.x = -0.08 * sin(2 * PI * f) * m;
    const lookAt = (d / 5.2) % 1,
      side = floor(d / 5.2) % 2 ? 1 : -1;
    P.hw = m * side * 0.85 * span(lookAt, 0.35, 0.75, 0.08);
    P.look = m * side * 0.4 * span(lookAt, 0.3, 0.75, 0.08);
    P.up = 0.2;
    P.key = 1.4 * t;
    all((i, q) =>
      mix(
        P[q + i],
        HALF -
          0.12 +
          0.2 * (q === 'L' ? 1 : -1) * sin(2 * PI * f - 0.35 * i) +
          0.05 * ring((((f * 2) % 1) * STEP) / pace, 30, 9),
        m,
      ),
    );
    P.fx = m > 0.5 ? 'step' + floor(f * 2 + 0.02) : '';
    for (const [k, h] of [
      ['L', 0],
      ['R', 0.5],
    ]) {
      const q = (((f + h) % 1) + 1) % 1;
      P['m' + k] = m * (q < st ? STEP * st - 2 * STEP * q : mix(-STEP * st, STEP * st, ease((q - st) / (1 - st))));
      P['u' + k] = q < st ? 0 : m * 0.72 * sin((PI * (q - st)) / (1 - st)) ** 0.8;
      P['p' + k] = q < st ? 0 : m * 0.5 * sin((2 * PI * (q - st)) / (1 - st));
    }
  }
  // Beat 4: the jump, and the bars go shut from the bottom to the top. Clack, clack, clack; the bolt. Beat 5: got you! ... Has he?
  const HOP = 0.46,
    FAR = 3.4;
  function lock(u, t, calm) {
    const go = clamp01(u / HOP),
      land = u - HOP,
      crouch = beat(land, 0, 0.07, 0.12, 0.35),
      shut = (i, q) => 0.4 + 0.05 * i + (q === 'R' ? 0.03 : 0),
      bolt = fall(u - 0.78, 0.12),
      proud = span(u, 0.95, 1.6, 0.12),
      peer = ease((u - 1.6) / 0.25) * (1 - ease((u - 3.0) / 0.25)),
      tug = u > 3.0 ? 1 : 0;
    wide = 0.05;
    P.fz = FAR * go;
    P.z = mix(-0.35, 0, ease(u / 0.12)) + 0.35 * sin(PI * go);
    P.air = go < 1 ? clamp01(sin(PI * go) * 3) : 0;
    P.y = 1.7 * sin(PI * go) - 0.45 * crouch;
    P.rp = mix(-0.2, 0.34, ease(u / 0.34)) * (1 - ease((land - 0.22) / 0.3));
    P.hy = mix(0.12, 0, ease(u / 0.2)) - 0.0;
    P.hp = 0.1 * ease(u / 0.3);
    P.pL = P.pR = 0.35 * sin(2 * PI * go) * (go < 1 ? 1 : 0);
    all((i, q) => {
      const a = shut(i, q),
        v = u - a;
      return mix(WIDE, 0, fall(v, 0.13)) + (v > 0.13 ? 0.12 * abs(ring(v - 0.13, 24, 9)) : 0);
    });
    P.bolt = bolt - 0.12 * abs(ring(u - 0.9, 30, 10)) * (u > 0.9 ? 1 : 0);
    P.hy += 0.22 * proud;
    P.hw = 0.12 * sin(u * 12) * proud;
    P.hp = mix(P.hp, -0.12, proud);
    // He looks. The left corner. The right corner. Between the bars. Nobody; and the bolt is on the outside.
    P.hp = mix(P.hp, 0.52, peer);
    P.hy = mix(P.hy, 0.42, peer);
    P.hw = mix(
      P.hw,
      u < 2.05
        ? 0.45 * ease((u - 1.75) / 0.12)
        : u < 2.45
          ? mix(0.45, -0.45, ease((u - 2.05) / 0.16))
          : mix(-0.45, 0, ease((u - 2.45) / 0.14)),
      peer,
    );
    P.up = -peer;
    P.look = peer * P.hw * 1.8;
    P.rp += 0.08 * peer;
    {
      const gulp = beat(u, 2.44, 2.52, 2.56, 2.74);
      P.hy -= 0.3 * gulp;
      P.y -= 0.1 * gulp;
      const tell = span(u, 2.62, 3.02, 0.03) * ease((u - 2.62) / 0.4);
      all((i, q) => P[q + i] + 0.09 * tell * abs(sin(u * 30 + i + (q === 'R' ? 1.5 : 0))));
    }
    if (tug) {
      const v = u - 3.0,
        w = sin(v * 42) * ease(v / 0.05);
      all((i) => 0.07 * abs(w));
      P.shake = 0.9 * calm;
      P.hp = mix(P.hp, 0.1, ease(v / 0.2));
    }
    P.mood = u < 0.75 ? 'bellow' : u < 1.6 ? 'smug' : u < 2.45 ? 'sniff' : u < 3.0 ? 'shock' : 'grit';
    P.glow = 0.7 * (1 - ease((u - 0.5) / 0.3));
    P.brow = u < 0.9 ? -1 : u < 1.6 ? 0.5 : u < 2.45 ? 0 : 1;
    P.fx =
      u > 0.9
        ? 'bolt'
        : u > shut(2, 'L') + 0.13
          ? 'c2'
          : u > shut(1, 'L') + 0.13
            ? 'c1'
            : u > shut(0, 'L') + 0.13
              ? 'c0'
              : land > 0
                ? 'land'
                : '';
    void t;
  }
  // Beat 6: locked in with himself. Shake; shake; the forehead on the bolt, and everything flies open. Home, in two hops, whistling.
  function free(u, t, calm) {
    const s1 = span(u, 0.0, 0.62, 0.05),
      head = beat(u, 0.7, 0.9, 0.96, 1.2),
      hit = u - 0.95,
      open = ease(hit / 0.1),
      back = clamp01((u - 1.3) / 0.42),
      back2 = clamp01((u - 1.84) / 0.42),
      hop = sin(PI * back) + sin(PI * back2),
      home = ease((u - 2.2) / 0.4);
    wide = 0.06;
    const x0 = { ...P };
    P.fz = FAR * (1 - 0.5 * ease(back) - 0.5 * ease(back2));
    P.z = 0;
    P.rp = -0.12 * open * (1 - ease((u - 1.1) / 0.3));
    P.y = 0.42 * hop - 0.12 * beat(u, 1.16, 1.26, 1.3, 1.36) - 0.14 * beat(u, 2.24, 2.32, 2.36, 2.55);
    P.air = clamp01(hop * 2.5);
    P.bolt = 1 - open - 0.4 * s1 * abs(sin(u * 19));
    all(
      (i, q) =>
        0.09 * abs(sin(u * 21 + i)) * s1 * (1 - open) +
        open * mix(WIDE + 0.25 * ring(hit - 0.08, 20, 5), x0[q + i], home),
    );
    P.rr = 0.06 * sin(u * 21) * s1 * calm;
    P.x = 0.05 * sin(u * 21) * s1;
    P.hp = 0.12 + 0.75 * head - 0.12 * ease((u - 1.2) / 0.3) + (x0.hp - 0) * home;
    P.hy = 0.3 * beat(u, 0.66, 0.82, 0.88, 0.95) + 0.25 * beat(hit, 0.05, 0.15, 0.2, 0.5);
    P.hw = 0.55 * span(u, 1.35, 2.2, 0.12) * sin((u - 1.35) * 7.4);
    P.look = P.hw;
    P.up = mix(0.3, x0.up, home);
    P.pL = P.pR = -0.2 * hop;
    P.shake = 0.5 * s1 * calm;
    P.mood = u < 0.95 ? 'grit' : u < 1.25 ? 'shock' : u < 2.3 ? 'smug' : 'idle';
    P.brow = u < 0.95 ? -0.8 : 0.5;
    P.fx = u > 2.24 ? 'land2' : hit > 0 ? 'open' : '';
    void t;
  }
  // Fear comes in bouts: .4 s of shivering, .22 s of holding his breath. Between -1 and 1.
  const bout = (u, a, b) => {
    if (u < a || u > b) return 0;
    const v = (u - a) % 0.62;
    return v < 0.4 ? sqrt(sin((PI * v) / 0.4)) * sin(2 * PI * 9.7 * u) : 0;
  };
  // ---- the trick: he plays you out of the room. Bar after bar snaps shut, right, left, right, a step with each. The last one gets his own chin.
  function keys(u, t, calm) {
    const order = ['L0', 'R0', 'L1', 'R1', 'L2', 'R2', 'L0', 'R0', 'L1', 'R1'],
      T0 = 0.75,
      DT = 0.19,
      on = ease(u / 0.4),
      n = (u - T0) / DT,
      end_ = T0 + DT * 10,
      v = u - end_,
      bite = fall(v - 0.12, 0.1),
      pull = span(v, 0.45, 1.2, 0.08),
      pop = v - 1.24,
      back = ease((v - 1.55) / 0.55),
      x0 = { ...P };
    wide = 0.12;
    const bang = { L0: 0, L1: 0, L2: 0, R0: 0, R1: 0, R2: 0 };
    for (const k of SIX) P[k] = mix(P[k], 1.25, on);
    {
      const g = on * ease(u / T0) * (1 - ease((u - T0) / 0.05));
      SIX.forEach((k, i) => {
        P[k] += 0.1 * g * sin(u * 38 + i * 1.3);
      });
    }
    order.forEach((k, i) => {
      const w = n - i;
      bang[k] += 1.2 * beat(w, 0, 0.45, 0.6, 2.0);
    });
    for (const k of SIX) P[k] -= bang[k];
    const step = clamp01(n / 10),
      st = floor(max(0, min(9.99, n))),
      fr = clamp01(n) >= 1 && n < 10 ? n % 1 : 0;
    P.fz = 0;
    P.z = 0;
    const go = 1.9 * step * (1 - back);
    for (const [k, h] of [
      ['L', 0],
      ['R', 1],
    ]) {
      const mine = st % 2 === h && n > 0 && n < 10;
      const whole = (j) => 0.19 * max(0, floor((j + (h ? 0 : 1)) / 2) * 2 + (h ? 0 : -1) + 0);
      void whole;
      P['u' + k] = mine ? 0.32 * sin(PI * fr) : 0;
    }
    P.fz = go;
    P.y = 0.05 * abs(sin(PI * n)) * (n > 0 && n < 10 ? 1 : 0);
    P.rr = 0.06 * sin(PI * n) * (n > 0 && n < 10 ? 1 : 0);
    P.rp = 0.12 * on * (1 - back);
    P.hp = 0.1 * on;
    P.hw = 0.12 * sin(PI * n) * (n > 0 && n < 10 ? 1 : 0);
    if (v > 0) {
      // The head comes down to look; both upper bars shut on his chin.
      const down = ease(v / 0.12) * (1 - ease(pop / 0.05));
      P.hp = 0.62 * down - 0.35 * beat(pop, 0, 0.06, 0.12, 0.5);
      P.hy =
        -0.0 * down +
        pull * 0.22 * (0.5 + 0.5 * sin(v * 26)) +
        0.75 * beat(pop, 0, 0.07, 0.12, 0.4) -
        0.1 * ring(pop - 0.3, 18, 6) * (pop > 0.3 ? 1 : 0);
      all(
        (i, q) =>
          (i === 2 ? mix(1.25, 0.3, bite) + 0.9 * ease(pop / 0.08) : 1.25) +
          0.08 * pull * sin(v * 26) +
          (x0[q + i] - (i === 2 ? 1.2 : 1.25)) * back -
          bang[q + i],
      );
      P.rp = 0.12 * (1 - back) - 0.16 * pull + 0.1 * beat(pop, 0, 0.1, 0.2, 0.5);
      P.shake = 0.6 * pull * calm;
      P.y = -0.08 * pull;
      P.hw = 0.1 * pull * sin(v * 13);
      if (back > 0) {
        P.hp = mix(P.hp, x0.hp, back);
        P.air = clamp01(sin(PI * back) * 3);
        P.y += 0.4 * sin(PI * back);
      }
    }
    P.mood =
      u < T0
        ? 'angry'
        : v < 0
          ? 'bellow'
          : v < 0.16
            ? 'smug'
            : v < 0.45
              ? 'shock'
              : pop < 0
                ? 'stun'
                : pop < 0.4
                  ? 'shock'
                  : 'grit';
    P.glow = 0.4 * span(u, 0.5, end_, 0.2);
    P.brow = v < 0.12 ? -1 : 0.7;
    P.look = back > 0.2 ? 0.6 * sin(v * 6) : 0;
    P.up = v > 0 && v < 0.15 ? -1 : 0;
    P.fx = pop > 0 ? 'pop1' : v > 0.22 ? 'bite' : n > 0 && n < 10 ? 'key' + st : '';
    void t;
  }
  // ---- one pin out: three bars on the floor. Half a cell is also a cell, if you stand right. The other half: that is no cell any more.
  function disarmed(u, t, calm) {
    P.offR = u - 0.02;
    P.offL = u - 4.0;
    const h1 = ring(u, 16, 5),
      see = span(u, 0.5, 1.2, 0.12),
      close = ease((u - 1.3) / 0.35),
      proud = span(u, 1.7, 2.35, 0.12),
      look = span(u, 2.4, 2.95, 0.1),
      guard = span(u, 3.05, 4.3, 0.25),
      h2 = ring(u - 4.0, 16, 5),
      hold = span(u, 4.7, 5.6, 0.15),
      sad = ease((u - 5.7) / 0.5);
    wide = 0.05;
    all((i, q) =>
      q === 'L' ? mix(HALF + 0.5 * beat(u, 0, 0.08, 0.2, 0.6), 0.02, clamp01(close * 1.7 - 0.23 * i)) : HALF,
    );
    P.rr = -0.1 * h1 + 0.1 * h2;
    P.z = 0;
    P.rp = 0.05 * see;
    P.y = 0.06 * proud - 0.1 * sad;
    P.hp = -0.05 + 0.4 * see - 0.08 * proud + 0.1 * look + 0.42 * sad;
    P.hw = -0.7 * see - 0.95 * look;
    P.hy = 0.3 * see + 0.22 * proud * abs(sin(u * 7)) + 0.15 * look;
    // He steps to where the hole is; now the hole is on the other side of him.
    P.rw = -0.75 * guard * 1;
    P.hw += 0.75 * guard * (u < 3.5 ? 1 : 1) * 1.0;
    P.uR = 0.35 * (beat(u, 3.0, 3.1, 3.14, 3.24) + beat(u, 3.98, 4.08, 4.12, 4.22));
    P.uL = 0.35 * (beat(u, 3.2, 3.3, 3.34, 3.44) + beat(u, 4.2, 4.3, 4.34, 4.44));
    P.wR = -0.75 * (ease((u - 3.02) / 0.2) - ease((u - 4.0) / 0.2));
    P.wL = -0.75 * (ease((u - 3.22) / 0.2) - ease((u - 4.22) / 0.2));
    P.hw += 0.5 * h2 + 0.7 * hold * sin((u - 4.7) * 7);
    P.hp += 0.3 * hold;
    P.hy += 0.25 * hold;
    // He dares you: twice he slaps his three bars shut. Then the pin begins to dance in its hole; he hears it, and stops.
    const slap = beat(u, 3.42, 3.47, 3.48, 3.56) + beat(u, 3.6, 3.65, 3.66, 3.74),
      tell = span(u, 3.72, 4.0, 0.03);
    all((i, q) => (q === 'L' ? P[q + i] + 0.4 * slap + 0.1 * tell * abs(sin(u * 46 + 2 * i)) : P[q + i]));
    P.hy += 0.12 * slap + 0.1 * tell;
    P.rp += 0.05 * slap;
    // One long look at the floor, two sobs.
    const sob = beat(u, 5.98, 6.04, 6.06, 6.2) + 0.7 * beat(u, 6.26, 6.32, 6.34, 6.5);
    P.hy += 0.2 * sob;
    P.y += 0.09 * sob;
    P.hp -= 0.12 * sob;
    P.mood =
      u < 0.45
        ? 'shock'
        : u < 1.25
          ? 'stun'
          : u < 1.7
            ? 'grit'
            : u < 2.4
              ? 'smug'
              : u < 3.0
                ? 'shock'
                : u < 3.76
                  ? 'angry'
                  : u < 5.6
                    ? 'shock'
                    : 'sniff';
    P.brow = proud > 0.2 || guard > 0.2 ? -0.6 : 0.8;
    P.up = see > 0.3 || sad > 0.3 || hold > 0.3 ? -0.8 : 0;
    P.look = P.hw * 0.7;
    P.shake = 0.3 * sad * calm;
    P.fx = u > 4.5 ? 'fell2' : u > 0.5 ? 'fell' : '';
    void t;
  }
  // ---- he gives up: his face to the wall. Then one eye over the shoulder.
  function surrender(u, t, calm) {
    P.offL = P.offR = 999;
    const away = ease((u - 0.12) / 0.38),
      quarter = ease((u - 1.7) / 0.4) - 0.6 * beat(u, 2.5, 2.56, 2.7, 3.05),
      home = ease((u - 3.6) / 0.6),
      fear = exp(-0.9 * u) + 0.6 * beat(u, 2.5, 2.55, 2.7, 3.0);
    wide = 0.1;
    P.z = -0.1;
    P.rp = 0.12 * ease(u / 0.12) * (1 - home);
    P.y = -0.14 * ease(u / 0.12) * (1 - 0.8 * home);
    P.hy = -0.0;
    P.hp = 0.24 * away * (1 - home) - 0.12 * quarter * (1 - home);
    P.hw = PI * away - 1.75 * quarter - (PI - 1.75) * home;
    P.look = 0.9 * quarter * (1 - home);
    P.up = 0.2 * quarter;
    P.shake = 1.1 * fear * calm;
    P.brow = 1;
    P.hr = 0.05 * sin(t * 30) * fear * calm;
    P.mood = u < 0.15 ? 'shock' : u < 1.6 ? 'stun' : u < 3.7 ? 'shock' : 'sniff';
    P.key = 0;
    P.uL = P.uR = 0;
    const sh = bout(u, 0.5, 1.72) + 0.7 * bout(u, 2.08, 2.5) + 0.8 * bout(u, 3.0, 3.62),
      late = bout(u - 0.04, 0.5, 1.72) + 0.7 * bout(u - 0.04, 2.08, 2.5) + 0.8 * bout(u - 0.04, 3.0, 3.62);
    P.rr += 0.026 * sh * calm;
    P.x += 0.03 * sh * calm;
    P.hr += 0.045 * late * calm;
    P.hy += 0.05 * abs(late) * calm;
    P.key = 0.25 * late; // the hiding head follows .04 s later, his key rattles
    const sob = beat(u, 4.12, 4.18, 4.2, 4.34) + 0.7 * beat(u, 4.44, 4.5, 4.52, 4.68);
    P.hy += 0.22 * sob;
    P.y += 0.1 * sob;
    P.hp += 0.2 * ease((u - 3.9) / 0.3) - 0.14 * sob;
  }
  // ---- later: a climbing frame that must not laugh. It tickles.
  function helps(u) {
    const f = u / TIME.helps;
    P.kids = 1;
    P.rp = 0;
    P.z = 0;
    P.y = 0.02 * sin(u * 2.6);
    P.hp = 0.04;
    all((i, q) => (q === 'L' ? 1.52 : 0.95) + 0.03 * sin(u * 5.2 + i));
    P.kid = f;
    const w = sin(2 * PI * f * 2);
    P.hw = 0.42 * w;
    P.hr = 0.05 * sin(2 * PI * f * 4);
    P.look = 0.8 * w;
    P.up = 0.3;
    P.mood = sin(2 * PI * f * 2 + 1) > 0.2 ? 'haha' : 'chuckle';
    P.brow = 0.6;
    P.rr = -0.03 * w;
    P.key = 0;
  }
  // ---- the neck gives way, and at last there is somebody in his cell. The bars close round him, and the bolt.
  const POP = 0.95,
    DOWN = 0.62,
    SAG = 0.55;
  function end(u, t, calm) {
    const hold = ease(u / 0.3) * (1 - ease((u - POP) / 0.1)),
      g = u - POP;
    P.burst = g;
    P.shake = 1.3 * hold * ease(u / 0.8) * calm;
    P.z = 0;
    P.rp = -0.08 * hold;
    P.hp = 0;
    P.look = P.up = 0;
    const grow = hold * ease(u / POP);
    P.hy = 0.12 * hold + 0.34 * grow * abs(sin(u * 17));
    P.y = -0.06 * grow * abs(sin(u * 17 + 1));
    P.hr = 0.07 * grow * sin(u * 34);
    all((i) => HALF + 0.9 * hold + (0.05 + 0.16 * grow) * sin(t * 40 + i) * hold); // the neck strains, higher with every jerk
    P.mood = u < 0.12 ? 'stun' : u < 0.6 ? 'grit' : u < POP + 0.5 ? 'shock' : 'ko';
    P.brow = 0.6;
    P.glow = 0.5 * hold;
    if (g > 0)
      all((i, q) => {
        const a = 1.0 + 0.13 * i + (q === 'R' ? 0.06 : 0),
          v = g - a;
        return (
          mix(WIDE + 0.2 * ring(g, 18, 4), 0.74, fall(v, 0.16)) + (v > 0.16 ? 0.14 * abs(ring(v - 0.16, 22, 7)) : 0)
        );
      });
    if (g > DOWN) {
      const v = g - DOWN;
      P.y = -SAG * fall(v, 0.12) + 0.16 * abs(ring(v - 0.12, 15, 7)) * (v > 0.12 ? 1 : 0);
      P.rr = 0.05 * ring(v, 11, 4);
      P.wL = 0.45 * ease(v / 0.15);
      P.wR = -P.wL;
    } // his knees give way under it
    P.fx = g > 1.4 ? 'g3' : g > 1.16 ? 'g2' : g > 0.62 ? 'drop' : g > 0 ? 'pop' : '';
  }
  // ---- between fights. Has somebody slipped in behind him? Then a little tune on his own ribs, until he notices that you are listening.
  const TUNE = [0, 2, 4, 2, 5, 3, 1, 0];
  function fidget(t) {
    const a = now(t, 9, 2.4, 0.7),
      c = now(t, 9, 4.2, 4.0);
    if (a >= 0) {
      const u = a * 2.4,
        o = span(u, 0, 2.3, 0.2),
        turn = ease((u - 0.3) / 0.35) * (1 - ease((u - 1.55) / 0.4));
      P.hw = PI * 0.98 * turn;
      P.hp = mix(P.hp, 0.12 * turn, o);
      P.hy = 0.14 * beat(u, 0.7, 0.85, 1.2, 1.4);
      P.look = mix(P.look, sin(u * 8) * turn, o);
      P.up = 0;
      P.rp *= 1 - o;
      P.z *= 1 - o;
      P.mood = u < 0.3 ? 'sniff' : u < 1.9 ? 'idle' : 'sniff';
      all((i, q) => mix(P[q + i], HALF - 0.2 * beat((u * 1.6 + 0.12 * i) % 1, 0, 0.1, 0.14, 0.4) * turn, o));
    } else if (c >= 0) {
      const u = c * 4.2,
        o = span(u, 0, 4.1, 0.3),
        shut = o * (1 - ease((u - 3.05) / 0.12));
      all((i, q) => mix(P[q + i], q === 'L' ? 0.12 : 0.75, shut));
      let hitNow = -1;
      TUNE.forEach((n, i) => {
        const w = u - 0.55 - i * 0.27,
          k = SIX[n];
        P[k] += 0.34 * beat(w, -0.14, -0.05, 0.0, 0.05) * shut + 0.05 * ring(w - 0.04, 60, 8) * shut;
        if (w > 0) hitNow = i;
      });
      P.rp *= 1 - o;
      P.z *= 1 - o;
      P.rr = 0.05 * sin((u - 0.55) * 11.6) * span(u, 0.5, 2.8, 0.2);
      P.hr = -0.12 * sin((u - 0.55) * 11.6) * span(u, 0.5, 2.8, 0.2);
      P.hp = mix(P.hp, 0.06, o);
      P.hw = 0;
      P.look = 0;
      P.up = 0.4 * o;
      const caught = ease((u - 3.0) / 0.1);
      P.hy = 0.25 * beat(u, 3.0, 3.1, 3.2, 3.5);
      if (caught) {
        P.hw = -0.5 * span(u, 3.45, 4.0, 0.12);
        P.up = 0.5;
      }
      P.mood = u < 0.5 ? 'sniff' : u < 3.0 ? 'sleepy' : u < 3.45 ? 'shock' : 'smug';
      P.brow = 0.5 * o;
      P.fx = hitNow >= 0 && u < 3 ? 'note' + hitNow : '';
    }
  }

  // ---- numbers into joints
  const keyAt = J.key.position.clone(),
    keyQ = J.key.quaternion.clone(),
    v = V(),
    w = V(),
    d = V(),
    n = V(),
    A = V(),
    B = V(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    e = new T.Euler(),
    UP = V(0, 1, 0),
    m4 = new T.Matrix4(),
    inv = new T.Matrix4(),
    one = V(),
    slow = (g) => (1 - exp(-1.5 * g)) / 1.5;
  function apply() {
    const t = P.t,
      sh = P.shake * P.calm,
      body = J.body,
      head = J.head,
      foot = P.air < 1;
    body.position.set(P.x + 0.022 * sh * sin(t * 71), max(STAND + P.y, 0.4) + 0.016 * sh * sin(t * 97), P.z + P.fz);
    body.rotation.set(
      P.rp + K.p.x * 0.7 + 0.01 * sh * sin(t * 88),
      P.rw,
      P.rr + K.r.x * 0.7 + 0.012 * sh * sin(t * 77),
      'YXZ',
    );
    body.updateMatrix();
    J.all.position.set(0, 0, 0);
    J.key.position.copy(keyAt);
    J.key.quaternion.copy(keyQ);
    J.key.rotateZ(P.key);
    head.position.set(
      NECK[0],
      NECK[1] + max(0, P.hy + 0.05 * K.h.x) + 0.42 * abs(sin(P.hp)) * (P.hp > 0 ? 1 : 0.6) * 0.9,
      NECK[2] + 0.3 * max(0, sin(P.hp)),
    );
    head.rotation.set(P.hp + 0.5 * K.n.x, P.hw + 0.02 * sh * sin(t * 61), P.hr, 'YXZ');
    J.neck.scale.set(1, max(0.08, head.position.y - NECK[1] + 0.12), 1);
    J.neck.rotation.set(0, 0, 0);
    if (P.burst > 0) J.neck.scale.y = 0.16 + 0.1 * abs(ring(P.burst, 20, 4));
    for (const [s, k] of [
      [1, 'L'],
      [-1, 'R'],
    ]) {
      const g = J['gate' + k],
        off = P['off' + k];
      g.position.set(s * POST[0], 0, POST[2]);
      g.quaternion.identity();
      g.scale.setScalar(off > 500 ? 0 : 1);
      for (let i = 0; i < 3; i++) {
        const b = J['bar' + k + i];
        b.position.set(0, BARS[i], 0);
        b.rotation.set(0, s * max(-0.02, P[k + i] + (P.bolt > 0.5 ? 0 : K.bars.x * (0.7 + 0.15 * i))), 0);
      }
      if (off > 0 && off < 500) drop3(g, s, k, off);
      // The leg: from its ball hip to the ankle, wherever that is.
      const leg = J['leg' + k],
        boot = J['boot' + k],
        hip = v
          .set(s * HIP[0], HIP[1], HIP[2])
          .applyMatrix4(body.matrix)
          .clone(),
        hung = w.set(s * 0.04, -0.78, 0.1 + K.p.x).applyAxisAngle(UP, P.rw);
      A.copy(hip).add(hung);
      A.y = max(A.y, ANKLE);
      B.set(s * FOOT[0], ANKLE + P['u' + k], FOOT[1] + P['m' + k]);
      if (P['w' + k]) B.applyAxisAngle(UP, P['w' + k]);
      B.z += P.fz;
      B.lerp(A, foot ? P.air : 1);
      d.copy(B).sub(hip);
      const L = d.length();
      if (L > 1.25 || L < 0.36) {
        d.multiplyScalar(min(1.25, max(0.36, L)) / L);
        if (P.air > 0.02 || L > 1.25) B.copy(hip).add(d);
      }
      B.y = max(B.y, ANKLE);
      d.copy(B).sub(hip);
      boot.position.copy(B);
      q2.copy(body.quaternion).invert();
      leg.position.set(s * HIP[0], HIP[1], HIP[2]);
      leg.quaternion.setFromUnitVectors(UP, n.copy(d).applyQuaternion(q2).normalize());
      e.set(P['p' + k], P['w' + k] + 0.12 * s, 0, 'YXZ');
      q.setFromEuler(e);
      boot.quaternion.copy(q);
      const low = min(
        ...[
          [0.56, 1.02],
          [-0.56, 1.02],
          [0.56, -0.56],
          [-0.56, -0.56],
        ].map(([a, c]) => v.set(a, -ANKLE, c).applyQuaternion(q).y),
      );
      boot.position.y = max(boot.position.y, -low);
    }
    J.bolt.position.set(J.bolt.position.x, mix(BOLT.up, BOLT.down, clamp01(P.bolt)), J.bolt.position.z);
    if (P.burst > 0) fly(P.burst);
    for (const i of [0, 1]) {
      const c = J['kid' + i];
      c.scale.setScalar(P.kids ? 1 : 0);
      if (P.kids) climb(c, (P.kid + i * 0.5) % 1);
    }
    live.dizzy = P.dizzy;
    const face = me.face;
    face.express(P.mood);
    face.look(max(-1, min(1, P.look)), max(-1, min(1, P.up)));
    face.brow = P.brow;
    face.glow = clamp01(P.glow);
    face.flash = clamp01(St.flash ?? 0);
    face.reduce = !!St.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(St.flash ?? 0) * (St.reduce ? 0.02 : 0.1);
  }
  const chainOf = (j) => {
      inv.identity();
      const up = [];
      for (let o = j; o && o !== me.root; o = o.parent) up.push(o);
      for (const o of up.reverse()) {
        o.updateMatrix();
        inv.multiply(o.matrix);
      }
      return inv;
    },
    where = (j) => chainOf(j).decompose(v, q, one),
    place = (j, pos, quat) => {
      m4.compose(pos, quat, one.set(1, 1, 1));
      m4.premultiply(chainOf(j.parent).invert());
      m4.decompose(j.position, j.quaternion, one);
    };
  // The pin is out: it topples outwards, and the three bars come down one upon the other, each with its own clatter, and lie flat.
  function drop3(g, s, k, u) {
    const bars = [0, 1, 2].map((i) => {
      where(J['bar' + k + i]);
      return [v.clone(), q.clone()];
    });
    where(g);
    const k0 = ease(u / 0.2),
      f = fall(u - 0.12, 0.45);
    w.set(v.x + s * (0.55 * k0 + 1.0 * f), mix(v.y, 0.36, fall(u, 0.3)), v.z - 0.6 * k0);
    q2.setFromEuler(
      e.set(0, 0.3 * s * f, -s * (PI / 2) * f - s * 0.05 * abs(ring(u - 0.57, 16, 6)) * -1 * (u > 0.57 ? 1 : 0), 'YXZ'),
    );
    w.y = max(w.y, 0.38);
    place(g, w, q2);
    for (let i = 0; i < 3; i++) {
      const [p, r] = bars[i],
        T0 = 0.3 + 0.07 * i,
        dn = fall(u - 0.03, T0),
        a = u - 0.03 - T0,
        spin = s * (0.5 + 0.8 * i) * (dn * 0.5 + (a > 0 ? 0.5 * (1 - exp(-5 * a)) : 0));
      w.set(
        p.x + s * (0.5 + 0.35 * i) * dn,
        mix(p.y, i === 1 ? 0.44 : 0.34, dn) + (a > 0 ? 0.3 * abs(ring(a, 15, 6)) : 0),
        p.z + [0.9, -0.3, 2.0][i] * dn,
      );
      q.copy(r).premultiply(q2.setFromAxisAngle(UP, spin));
      q.multiply(q2.setFromAxisAngle(n.set(0, 0, 1), 0.3 * ring(a, 13, 6) * (a > 0 ? 1 : 0)));
      w.y += (i === 1 ? 0.0 : 0) + 0.12 * abs(ring(a, 13, 6)) * (a > 0 ? 1 : 0);
      place(J['bar' + k + i], w, q);
    }
  }
  // The burst: the head jumps off its neck, turns over once and lands in front, sitting in the open cell; the key goes its own way.
  function fly(g) {
    const head = J.head,
      T0 = 0.62,
      k = clamp01(g / T0),
      hop = max(0, g - T0),
      a = 0.62 * exp(-3 * hop) * abs(sin(hop * 8));
    where(head);
    const y1 = STAND + max(P.y, -1) - 0.05;
    w.set(0, mix(v.y, y1, k) + 2.2 * 4 * k * (1 - k) * 0.55 + a * 0.5, mix(v.z, 0.7, ease(k)));
    q2.setFromEuler(e.set(2 * PI * ease(k) + 0.05 * k + 0.08 * ring(hop, 16, 4), 0.14 * k, -0.12 * k, 'XYZ'));
    q.setFromEuler(e);
    place(head, w, q);
    {
      const j = J.key;
      where(j);
      w.set(v.x + 1.6 * slow(g), max(0.2, v.y + 5 * g - 11 * g * g), v.z - 2.4 * slow(g));
      q2.setFromEuler(e.set(-PI / 2 + 7 * (1 - ease(g / 0.8)), 0.6, 0));
      q.slerp(q2, ease(g / 0.2));
      place(j, w, q);
    }
  }
  // Up the left gate, bar by bar, over his head, down the other side, and round behind him to the foot of the ladder.
  const LADDER = (() => {
    const o = 2.75,
      y = (i) => STAND + BARS[i] + 0.2;
    return [
      [0, 3.1, 0, 1.3],
      [0.07, o, y(0), 0.55],
      [0.16, o - 0.05, y(1), 0.5],
      [0.25, o - 0.1, y(2), 0.45],
      [0.36, 0.7, STAND + 2.42 + 2.72, -0.1],
      [0.5, -0.6, STAND + 2.42 + 2.72, -0.1],
      [0.6, -2.5, y(2), 0.7],
      [0.67, -2.75, 0, 1.6],
      [0.8, -2.5, 0, -2.4],
      [0.92, 2.5, 0, -2.4],
      [1, 3.1, 0, 1.3],
    ];
  })();
  function climb(c, f) {
    let i = 1;
    while (f > LADDER[i][0]) i++;
    const a = LADDER[i - 1],
      b = LADDER[i],
      k = (f - a[0]) / (b[0] - a[0]),
      hop = a[2] > 0 || b[2] > 0,
      s = hop ? ease((k - 0.12) / 0.76) : k,
      run_ = !hop;
    c.position.set(
      mix(a[1], b[1], s),
      mix(a[2], b[2], s) + (hop ? (0.35 + 0.12 * abs(b[2] - a[2])) * sin(PI * s) : 0.12 * abs(sin(f * 190))),
      mix(a[3], b[3], s),
    );
    const dx = b[1] - a[1],
      dz = b[3] - a[3];
    const yaw = run_ ? Math.atan2(dx, dz) : i < 5 ? -2.2 : 0.2;
    c.rotation.set(0, yaw, run_ ? 0.12 * sin(f * 190) : 0.1 * sin(PI * 2 * s), 'YXZ');
  }

  function pose(s) {
    St = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      key = k + (s.extra?.act ?? '') + (s.move > 0.5 ? 'm' : '');
    aim(s);
    if (key !== wasK || t < wasT) {
      from = t >= wasT && t - wasT < 0.12 && old.burst < 0 && !old.kids && old.offL < 0 ? old : null;
      begun = t;
    }
    wasK = key;
    wasT = t;
    const left = from ? 1 - ease((t - begun) / wide) : 0;
    if (left > 0) for (const x in P0) if (!KEEP.has(x)) P[x] = mix(P[x], from[x] ?? P[x], left);
    apply();
  }
  const root = V(),
    rootWas = V(),
    acc = V(),
    vel = V(),
    was = V(),
    top = V();
  let seen = 0,
    stopped = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || SCALE;
      J.body.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size);
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 120);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      root.copy(me.root.position).divideScalar(size);
      const dx = root.x - rootWas.x,
        dz = root.z - rootWas.z,
        go = hypot(dx, dz);
      if (seen === 2 && go < 40 * dt) {
        me.root.getWorldQuaternion(q);
        w.set(0, 0, 1).applyQuaternion(q);
        const f = dx * w.x + dz * w.z;
        if (abs(f) > 1e-5) {
          still = false;
          stopped = 0;
          went += f;
        } else if ((stopped += dt) > 0.3) still = true;
      }
      rootWas.copy(root);
      const k = P.calm;
      run(K.p, dt, acc.z * 0.04 * k);
      run(K.r, dt, -acc.x * 0.04 * k);
      run(K.h, dt, -acc.y * 0.3 * k);
      run(K.n, dt, (acc.z * 0.12 + acc.y * 0.05) * k);
      run(K.bars, dt, (acc.y * 0.12 + abs(acc.x) * 0.08) * k);
      if (P.fx !== lastFx) {
        const f = P.fx;
        lastFx = f;
        const on = me.root,
          m = J.body.position,
          puff = (o) => me.fx?.emit('puff', { on, ...o }),
          sparks = (y, num = 8) => me.fx?.emit('sparks', { on, x: m.x, y, z: m.z + 1.4, n: num, dir: [0, 1, 0.5] });
        if (f === 'land') {
          puff({ x: 0, y: 0.15, z: m.z, n: 10, r: 0.32, speed: 2.4 });
          if (St.phase === 'strike') me.fx?.emit('slam', { on, x: 0, y: 0.03, z: m.z + 0.8, r: 1.9 });
        } else if (f === 'c2' && St.phase === 'strike') {
          sparks(STAND + BARS[2], 16);
          me.fx?.emit('clink', { on, x: 0, y: STAND + 1.2, z: m.z + 1.9, dir: [0, 0.2, 1], r: 1.5 });
        } else if (/^c\d$/.test(f)) sparks(STAND + BARS[+f[1]]);
        else if (f === 'bolt') {
          sparks(STAND + 1.3, 14);
        } else if (f === 'open') {
          sparks(STAND + 1.4, 10);
          puff({ x: 0, y: 2.6, z: m.z + 1.4, n: 5, r: 0.22, speed: 1.4 });
        } else if (f === 'land2') puff({ x: 0, y: 0.15, z: 0, n: 6, r: 0.25, speed: 1.8 });
        else if (f.startsWith('key')) sparks(STAND + BARS[floor(+f.slice(3) / 2) % 3], 5);
        else if (f === 'bite' || f === 'pop1') me.fx?.emit('clink', { on, x: 0, y: 3.6, z: m.z + 1.2 });
        else if (f === 'fell' || f === 'fell2')
          puff({ x: f === 'fell' ? -2.6 : 2.6, y: 0.2, z: 0.8, n: 8, r: 0.28, speed: 2 });
        else if (f === 'pop') {
          me.fx?.emit('chips', {
            on,
            x: 0,
            y: 3.9,
            z: 0,
            n: 20,
            speed: 6,
            dir: [0, 1, 0],
            colors: ['blue', 'red', 'brass', 'yellow'],
          });
          puff({ x: 0, y: 3.9, z: 0, n: 9, r: 0.35, speed: 2 });
        } else if (f === 'drop') puff({ x: 0, y: 1.6, z: 1, n: 8, r: 0.3, speed: 2 });
        else if (f === 'g2' || f === 'g3') sparks(STAND + 1.2, 6);
        else if (f.startsWith('note'))
          me.fx?.emit('clink', { on, x: TUNE[+f[4]] < 3 ? 0.8 : -0.8, y: STAND + BARS[TUNE[+f[4]] % 3], z: 1.4 });
      }
      const b = floor(((St.time ?? 0) + 0.4) / 3.5);
      if (b !== winks) {
        winks = b;
        if (St.phase === 'idle') me.face?.blink?.();
      }
      apply();
    }
    me.face?.tick?.(dt);
  }
  void G;
  void sqrt;
  void CELL;
  pose(St);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      K.p.v += 1.4 * z * power;
      K.r.v -= 1.4 * x * power;
      K.n.v -= 3 * z * power;
      K.bars.v += 5 * power;
    },
  };
}
