// How the cobra moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into a spine, joints, sponges and slime,
// `tick()` lets the springs run. Everything exact lives in the numbers, so pose() works for any time on its own.
import * as T from 'three';
import { normals } from '../../kit/normals.js';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { ARM, BALL, FANG, HEAD, LONG, N, PAD, PIN, R, STALK, TIP } from './model.js';
import { coil, frames, hold, pace, stair, wind, S, STAIR } from './spine.js';
import { weld } from '../../kit/weld.js';
import { free as spring, swing as run } from '../../kit/springs.js';
const { exp, floor, hypot, sqrt } = Math,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  UP = V(0, 1, 0);
export const CARD = {
  name: 'Count Cobra',
  line: 'An elegant hypnotist who takes himself very seriously and is his own best customer.',
  weapon: 'His hood frames wring two sponges; the slime shoots out of his fangs in two arcs.',
  tool: 'Knock off the brass cups of his fangs when they swing forward to spit. Without them he wrings his sponges dry for one drip.',
  helps: 'Lies down as a spiral stair and slide for everybody small.',
  pace: 1.45,
  size: [1.95, 3.25, 11.5],
};
const TIME = {
  notice: 0.6,
  wind: 1.9,
  strike: 1.5,
  recover: 3.3,
  gaze: 7,
  disarmed: 5.6,
  surrender: 4.4,
  helps: 4.2,
  waves: 4,
  die: 3,
  stun: 2.4,
  laugh: 1.9,
  panic: 1.8,
  gasp: 0.8,
  ouch: 0.6,
};
const act = (what, more) => [['act', TIME[what], { extra: { act: what }, ...more }]];
export const REEL = {
  'Venom!': [
    ['notice', TIME.notice],
    ['wind', TIME.wind],
    ['strike', TIME.strike],
    ['recover', TIME.recover],
  ],
  'Look into the ball': act('gaze'),
  Walk: [['idle', 4, { move: 1 }]],
  Fidget: [['idle', 8.4, { calm: true }]],
  Laugh: [['laugh', TIME.laugh]],
  Gasp: [['gasp', TIME.gasp]],
  Panic: [['panic', TIME.panic]],
  Punched: [['ouch', TIME.ouch, { hit: 1 }]],
  Dizzy: [['stun', TIME.stun, { hit: 1 }]],
  Disarmed: act('disarmed'),
  Surrender: act('surrender'),
  Helps: [...act('helps'), ...act('helps')],
  Waves: act('waves'),
  'Knocked out': [['die', TIME.die]],
};

const ring = (u, f = 11, d = 4) => (u < 0 ? 0 : exp(-d * u) * sin(f * u)); // rings out after a blow, u in seconds
const G = 23,
  FLIGHT = 0.52,
  AIM = 6.45; // slime: pull of the earth, seconds in the air, where it lands

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    P0 = {
      hx: 0,
      hy: 4.15,
      hz: 0.35,
      ux: 0,
      uz: 0,
      hp: 0,
      hw: 0,
      hr: 0,
      len: 5.15,
      sway: 0.35,
      bz: 0.1,
      loose: 0,
      turn0: 0,
      tx: 3.75,
      ty: 1.55,
      tz: 0.35,
      dx: 0.15,
      dy: 0.95,
      dz: -0.2,
      leave: 3.7,
      lie: 0,
      hang: 0,
      swing: 0,
      swingZ: 0,
      lL: -0.3,
      lR: -0.3,
      wL: -0.62,
      wR: -0.62,
      qL: 0.04,
      qR: 0.04,
      fl: 0,
      fR: 0,
      turn: 0,
      fang: 0.1,
      wet: 1,
      rip: 0,
      ripAt: 0,
      puff: 0,
      green: 0,
      grow: 0,
      rat: -1,
      ratBy: 0,
      walk: 0,
      crawl: 0,
      stair: 0,
      dizzy: 0,
      shake: 0,
      look: 0,
      up: 0,
      brow: 0,
      glow: 0,
      pool: 0,
      poolZ: AIM,
    };
  const KEEP = new Set([
    'ripAt',
    'jet',
    'cut',
    'offL',
    'offR',
    'burst',
    'drip',
    't',
    'mood',
    'thin',
    'guest',
    'only',
    'loadU',
    'rat',
    'ratBy',
  ]);
  let P = { ...P0 },
    from = null,
    begun = -9,
    wasK = '',
    wasT = -9,
    St = { time: 0 },
    speed = null,
    winks = 0,
    lastBurst = -1,
    lastTurn = 0;
  const G1 = {
    x: spring(9, 0.16, 0.5),
    z: spring(9, 0.16, 0.5),
    wing: spring(17, 0.14, 0.5),
    ball: spring(5.5, 0.08, 1.1),
    ballZ: spring(5.5, 0.08, 1.1),
    pad: spring(26, 0.12, 0.5),
    nod: spring(14, 0.18, 0.4),
  };
  const both = (k, v) => {
      P[k + 'L'] = P[k + 'R'] = v;
    },
    more = (k, v) => {
      P[k + 'L'] += v;
      P[k + 'R'] += v;
    };
  const tail = (x, y, z, k, dx, dy, dz) => {
    P.tx = mix(P.tx, x, k);
    P.ty = mix(P.ty, y, k);
    P.tz = mix(P.tz, z, k);
    if (dx !== undefined) {
      P.dx = mix(P.dx, dx, k);
      P.dy = mix(P.dy, dy, k);
      P.dz = mix(P.dz, dz, k);
    }
  };

  function aim(s) {
    const { time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false } = s,
      x = s.extra ?? NONE,
      calm = reduce ? 0.35 : 1;
    P = {
      ...P0,
      mood: 'idle',
      jet: -1,
      cut: -1,
      thin: 0,
      only: 0,
      offL: x.bare ? 99 : -1,
      offR: x.bare ? 99 : -1,
      burst: -1,
      drip: -1,
      loadU: -1,
      guest: -1,
      t,
      calm,
    };
    // At rest he sways as if there were music.
    const w = t * 1.25;
    P.hx = 0.3 * sin(w) * calm;
    P.hr = -0.07 * sin(w - 0.5) * calm;
    P.hw = 0.06 * sin(w + 0.4);
    P.hy += 0.07 * sin(2 * w) * calm;
    P.ux = -0.12 * sin(w);
    P.tx += 0.12 * sin(w - 1.4);
    P.dx += 0.5 * sin(w * 2 - 1);
    more('w', 0.07 * sin(w - 0.8));
    P.puff = 0.03 * sin(w * 2);
    P.walk = m;
    P.pace = m;
    const u = p * (TIME[k] ?? 1);
    if (m > 0.01) {
      P.hx = 0.18 * sin(t * PI * 3) * calm;
      P.hz += 0.1;
      P.hy = 4.0 + 0.16 * sin(t * PI * 3 + 1);
      P.hr = -0.1 * sin(t * PI * 3 - 0.6) * calm;
      P.hw = 0.08;
      P.hp = 0.06;
      both('w', -0.95 + 0.1 * sin(t * PI * 3));
      both('l', -0.4);
      P.mood = 'smug';
    }
    if (k === 'notice') notice(p, u);
    else if (k === 'wind') load(p, u, t, calm);
    else if (k === 'strike') spit(p, u, t, calm);
    else if (k === 'recover') recover(p, u, t);
    else if (k === 'laugh') laugh(p, u, t, calm);
    else if (k === 'gasp') {
      const a = beat(p, 0, 0.12, 0.6, 1);
      P.len = 5.15 + 0.4 * a;
      P.hy += 0.75 * a;
      P.hz -= 0.5 * a;
      P.sway *= 1 - a;
      P.hp = -0.18 * a;
      both('l', mix(-0.3, 0.05, a));
      both('w', mix(-0.62, 0.12, a));
      both('q', 0.04 - 0.24 * a + 0.25 * beat(p, 0, 0.04, 0.06, 0.16));
      P.turn = -2.6 * a;
      P.fang = -0.5 * a;
      P.ty += 1.1 * a;
      P.mood = 'shock';
      P.brow = a;
    } else if (k === 'panic') panic(p, u, t, calm);
    else if (k === 'ouch') {
      const a = x.from || 0,
        h = beat(p, -0.02, 0.05, 0.12, 0.5),
        r = ring(u - 0.12, 17, 5);
      P.hz -= cos(a) * (1.3 * h - 0.5 * r) * calm;
      P.hx -= sin(a) * (1.3 * h - 0.5 * r) * calm;
      P.hy -= 0.35 * h;
      P.hp = -0.45 * h * cos(a) + 0.2 * r;
      P.hr = 0.4 * h * sin(a);
      more('w', 0.8 * h - 0.3 * r);
      P.turn = -1.4 * h;
      P.fang = 0.35 * h;
      P.ty += 0.8 * h;
      P.mood = 'stun';
    } else if (k === 'stun') dizzy(p, u, t, calm);
    else if (k === 'die') end(p, u, t, calm);
    else if (k === 'sleep') {
      const b = sin(t * 1.4);
      P.len = 3.4;
      P.hy = 1.75 + 0.05 * b;
      P.hz = 0.5;
      P.hp = 0.16;
      both('w', -0.9);
      both('q', 0.2 + 0.05 * b);
      P.fang = 0.5;
      P.mood = 'sleepy';
      P.lie = 1;
    } else if (k === 'held' || k === 'thrown') {
      P.hy += 0.4;
      P.mood = 'shock';
      P.fl = 0.5 * sin(t * 26) * calm;
      both('w', 0.1);
      P.turn = -2;
      P.shake = 0.4;
    } else if (k === 'act')
      (({ gaze, disarmed, surrender, helps, waves })[x.act] ?? (() => {}))(p, u * (TIME[x.act] ?? 1), t, calm, x);
    else if (k === 'idle' && x.calm) fidget(t, calm);
    if (k === 'idle' && flash > 0.42) P.mood = 'stun';
  }
  // ---- the main attack. Beat 1: he rises, and the hood goes up, left, then right, like cuffs being shot.
  function notice(p, u) {
    P.green = ease((p - 0.3) / 0.7); // the sponges fill: orange when he rests, green when he means it
    const a = ease(p / 0.35),
      L = beat(p, 0.2, 0.34, 2, 3),
      Rr = beat(p, 0.42, 0.56, 2, 3);
    P.hy += 0.55 * a;
    P.len = 5.15 + 0.35 * a;
    P.hz -= 0.15 * a;
    P.hp = -0.1 * a;
    P.hw = 0.2 * (L - Rr) - 0.05;
    P.lL = mix(-0.3, 0.02, L);
    P.lR = mix(-0.3, 0.02, Rr);
    P.wL = mix(-0.62, 0.1, L) + 0.3 * ring(u - 0.2, 24, 9) * (L > 0 ? 1 : 0);
    P.wR = mix(-0.62, 0.1, Rr) + 0.3 * ring(u - 0.33, 24, 9) * (Rr > 0 ? 1 : 0);
    P.qL = 0.04 - 0.18 * L;
    P.qR = 0.04 - 0.18 * Rr;
    P.turn = -1.2 * a;
    P.mood = p < 0.3 ? 'angry' : 'smug';
    P.ty += 0.5 * a;
  }
  // Beat 2: three bites of the frames, each deeper. Beat 3: he hangs there, the ears swell twice, drops fall faster and faster; then the neck goes short and far back.
  function load(p, u, t, calm) {
    const back = ease(p / 0.7),
      k = [0.1, 0.3, 0.5].reduce((s, a) => s + ease((p - a) / 0.09), 0),
      pull = ease((u - 1.56) / 0.24),
      swell = 0.5 * beat(u, 1.0, 1.1, 1.14, 1.26) + beat(u, 1.28, 1.38, 1.5, 1.62),
      snap = [0.1, 0.3, 0.5].reduce((s, a) => s + ring(u - (a + 0.05) * TIME.wind, 26, 9), 0),
      hang = ease((p - 0.68) / 0.1);
    P.green = 1;
    P.loadU = u;
    P.grow = 0.055 * swell;
    P.hy += 0.55 + 0.3 * back - 0.25 * pull;
    P.len = 5.5 + 0.35 * back - 0.4 * pull;
    P.hz += -0.15 - 1.6 * back - 0.12 * hang - 0.5 * pull;
    P.sway *= 1 - 0.6 * back;
    P.hp = -0.1 - 0.12 * back + 0.16 * hang - 0.12 * pull;
    P.hx *= 1 - back;
    P.hr *= 1 - back;
    P.hw = -0.05 * (1 - back);
    both('l', 0.02);
    both('w', 0.1 + 0.1 * back - 0.15 * snap);
    both('q', -0.14 + 0.15 * k + 0.05 * snap - 0.1 * swell);
    P.turn = -1.2 + 1.35 * k;
    P.puff = 0.12 * k + 0.1 * snap + 0.2 * swell;
    P.fang = 0.1 - 1.28 * ease((p - 0.36) / 0.22) - 0.12 * ring(u - 0.55 * TIME.wind, 20, 6);
    P.rip = 0.12 * snap;
    P.ripAt = t * 1.4;
    P.shake = (0.12 * k + 0.75 * hang) * calm;
    P.ty += 0.5 + 0.4 * back;
    P.dx += 0.5 * sin(t * 30) * hang * calm;
    P.mood = p < 0.55 ? 'angry' : 'grit';
    P.brow = -0.8 * back;
    P.glow = (0.25 * k) / 3 + 0.4 * hang;
  }
  // Beat 4: down and forward like a whip, and both sponges go into it, squeeze by squeeze.
  const pumped = (u) => 0.6 * ease(u / 0.09) + 0.4 * ease((u - 0.1) / 0.75);
  function spit(p, u, t, calm) {
    const go = ease(u / 0.1),
      end = ease((u - 0.98) / 0.3),
      q = pumped(u),
      kick = ring(u - 0.08, 19, 5),
      pulse = sin(u * 26) * (1 - end) * go;
    P.green = 1;
    P.len = mix(5.45, 5.4, go);
    P.hy += mix(0.6, -0.35, go) + 0.16 * kick + 0.1 * end;
    P.hz += mix(-2.37, 1.25, go) - 0.35 * kick - 0.55 * end;
    P.sway *= 0.4;
    P.hx = 0.35 * sin(u * 5) * go * (1 - end);
    P.hw = 0.05 * sin(u * 5) * go * (1 - end);
    P.hr = 0;
    P.hp = mix(-0.18, 0.12, go) - 0.09 * kick + 0.1 * end;
    both('l', 0.02 + 0.12 * go);
    both('w', 0.2 + 0.25 * go * (1 - end));
    both('q', mix(0.31, 0.62, q) + 0.05 * pulse - 0.16 * end);
    P.turn = mix(2.85, 5.6, q);
    P.puff = 0.36 - 0.5 * q + 0.05 * pulse;
    P.fang = -1.18 - 0.12 * kick + 0.7 * end;
    P.wet = 1 - 0.92 * ease(u / 1.05);
    P.jet = u - 0.07;
    P.cut = u - 1.0;
    P.shake = 0.45 * go * (1 - end) * calm;
    P.ty += 0.9;
    P.dx += 0.6 * sin(t * 24) * (1 - end);
    P.mood = u < 1.05 ? 'bellow' : 'stun';
    P.brow = -1 + 1.4 * end;
    P.glow = 0.8 * (1 - end);
    P.pool = ease((u - 0.5) / 0.8);
    P.rip = 0.18 * go * (1 - end);
    P.ripAt = t * 2.4;
  }
  // Beat 5: empty. His head drops on its chin and the wet ears lie on the floor. His tail has to see to it: knock, knock. And a gentleman wipes his fang.
  function recover(p, u) {
    const up = ease((u - 1.95) / 0.25),
      down = ease(u / 0.22) * (1 - up),
      wipe = span(u, 2.2, 3.2, 0.2),
      rub = cos(((u - 2.4) / 0.26) * 2 * PI) * span(u, 2.3, 2.85, 0.05),
      seen = span(u, 2.82, 3.1, 0.07),
      open = ease((u - 1.95) / 0.35),
      breath = sin((u - 0.3) * 6.5) * down,
      drop = ring(u - 0.22, 21, 6) * down,
      KN = [1.35, 1.62, 1.92],
      knock = KN.reduce((a, k) => a + beat(u, k - 0.1, k, k + 0.015, k + 0.12), 0),
      hurt = KN.reduce((a, k) => a + ring(u - k, 24, 9), 0),
      over = ease((u - 0.7) / 0.4) * (1 - ease((u - 2.0) / 0.2));
    P.len = mix(mix(5.4, 4.3, down), 5.15, up);
    P.hy =
      mix(mix(3.9, 1.72, down), 4.15, up) +
      0.05 * breath -
      0.16 * drop -
      0.12 * hurt +
      0.35 * beat(u, 1.96, 2.12, 2.14, 2.4);
    P.hz = mix(mix(0.95, 1.9, down), 0.35, up) + 0.1 * wipe;
    P.sway *= 1 - down;
    P.hx *= 1 - down;
    P.hp = 0.22 * (1 - up) - 0.1 * wipe + 0.05 * breath + 0.1 * hurt;
    P.hw = -0.14 * wipe;
    P.green = 1 - ease((u - 0.1) / 0.6);
    P.hr = mix(-0.2 * wipe * (1 - seen) + 0.03 * rub, 0.1, down);
    both('q', mix(0.5 - 0.06 * breath, 0.04, open) + 0.12 * ring(u - 2.1, 15, 3.5));
    both('w', mix(mix(0.2, 0.42, down), -0.62, open) - 0.12 * drop);
    both('l', mix(mix(0.14, 0.4, down), -0.3, open));
    P.turn = 5.6 * (1 - ease((u - 1.9) / 0.6));
    P.fang = mix(mix(-0.48, 0.3, down), 0.1, up) - 0.2 * wipe;
    P.wet = 0.08 + 0.92 * ease((u - 2.0) / 1.1);
    tail(2.05 - 0.36 * knock, 4.0 - 0.38 * knock + 0.12 * sin(u * 9), 1.5 + 0.2 * knock, over, -0.75, -0.55, 0.25);
    P.pool = 1 - 0.9 * ease((p - 0.35) / 0.6);
    tail(1.62 + 0.35 * seen, 3.3 + 0.25 * rub - 0.1 * seen, 2.2 + 0.5 * seen, wipe, -0.75, 0.25, -0.45);
    P.mood = u < 1.35 ? 'dazed' : u < 1.98 ? (knock > 0.25 ? 'grit' : 'sleepy') : u < 2.25 ? 'shock' : 'smug';
    P.look = 0.6 * wipe;
    P.up = -0.7 * wipe;
    if (u > 2.8 && u < 3.1) P.mood = 'wink';
    if (down > 0.5) P.up = -0.6 + 1.4 * over;
  }
  // ---- the trick: the golden ball. It works, but on whom?
  function gaze(p, u, t, calm) {
    const up = ease(u / 0.9) * (1 - ease((u - 5.75) / 0.6)),
      deep = ease((u - 1.6) / 2.4) * (1 - ease((u - 5.0) / 0.1)),
      bonk = u - 5.0,
      after = ease((u - 5.35) / 0.4),
      f = 3.1,
      sw = sin((u - 0.9) * f) * ease((u - 0.8) / 0.5) * (1 - ease((u - 4.6) / 0.35));
    const round = ease((u - 3.4) / 1.0) * (1 - ease((u - 4.85) / 0.15));
    tail(0.05, 4.25, 3.6, up, 0, -0.9, 0.4);
    P.hang = up;
    P.swing = (0.75 * sw + 0.1 * round * sin(u * 7)) * calm;
    P.swingZ = 0.5 * round * cos((u - 0.9) * f) - 0.55 * beat(u, 4.72, 5.0, 5.02, 5.3);
    P.hx = mix(P.hx, -0.55 * sw * up + 0.55 * deep * sin((u - 1.25) * f), min(1, up));
    P.hz += -0.35 * up + 0.4 * round * cos((u - 1.2) * f) + 0.75 * beat(u, 4.6, 4.98, 5.0, 5.3);
    P.hr = mix(P.hr, 0.14 * sw - 0.26 * deep * sin((u - 1.35) * f), up);
    P.hp = 0.05 * up + 0.12 * deep + 0.36 * beat(u, 4.55, 4.98, 5.0, 5.25);
    P.hy += 0.3 * up - 0.35 * deep - 0.6 * beat(u, 4.55, 4.98, 5.0, 5.4);
    P.hw = 0.25 * deep * sin((u - 1.25) * f);
    both('l', mix(-0.3, 0.02, up));
    both('w', mix(-0.62, 0.06, up) - 0.55 * deep);
    both('q', 0.04 - 0.14 * up + 0.12 * deep);
    P.turn = -0.25 * sin((u - 0.9) * f) * up;
    P.look = sw * up;
    P.up = -0.55 * up;
    P.glow = 0.55 * up * (0.6 + 0.4 * sin((u - 0.9) * f * 2)) * (1 - deep * 0.6);
    P.brow = -0.3 * up + 1.1 * deep;
    P.mood =
      u < 1.9
        ? 'smug'
        : u < 3.3
          ? 'idle'
          : u < 4.2
            ? 'sleepy'
            : u < 5
              ? 'dazed'
              : u < 5.6
                ? 'shock'
                : u < 6.35
                  ? 'grit'
                  : 'smug';
    P.dizzy = deep * ease((u - 3.6) / 0.6);
    if (bonk > 0) {
      const r = ring(bonk, 15, 4);
      P.hz -= 0.5 * r;
      P.hp -= 0.35 * r + 0.1 * beat(u, 5, 5.1, 5.2, 5.5);
      P.turn = -1.8 * beat(u, 5, 5.08, 5.25, 5.7);
      both('w', mix(P.wL, 0.1, 1 - after));
      P.hw = 0.5 * beat(u, 5.45, 5.6, 5.8, 5.95) - 0.5 * beat(u, 5.85, 6.0, 6.15, 6.4);
      P.look = P.hw * 1.6;
      P.up = 0;
      P.brow = 0.8 * (1 - ease((u - 6.2) / 0.3));
      P.hy += 0.3 * beat(u, 5, 5.1, 6.3, 6.9);
    }
  }
  // Ha, ha, ha: the hood claps for him, a wave runs down his coils with every clap, and the golden ball beats time on the floor.
  function laugh(p, u, t, calm) {
    const on = ease(p / 0.1) * (1 - ease((p - 0.9) / 0.1)),
      h = u * 4.4,
      ha = sin(h * PI) ** 2,
      b = 0.5 + 0.5 * sin(u * 3.6);
    P.hp = -0.32 * on * (0.45 + 0.55 * b) + 0.1 * ha * on;
    P.len = 5.15 + 0.2 * on;
    P.hy += (0.25 + 0.22 * ha) * on * calm;
    P.hz -= 0.45 * on;
    P.hx = 0.25 * sin(u * 3.6) * on;
    P.hr = 0.12 * sin(u * 3.6 + 1) * on;
    both('w', mix(-0.62, -0.05 + 0.85 * ha, on));
    both('l', mix(-0.3, 0.1 + 0.35 * ha, on));
    both('q', 0.04 + 0.3 * ha * on);
    P.turn = 1.1 * ha * on;
    P.puff = 0.14 * ha * on;
    P.fang = 0.1 - 0.5 * on * b;
    P.rip = 0.3 * on * calm;
    P.ripAt = h / 2;
    tail(4.0, 0.72 + 1.2 * (1 - ha), 0.7, on, 0.75, -0.55, -0.1);
    P.hang = 0.2 * on;
    P.mood = sin(h * 2 * PI) > -0.3 ? 'haha' : 'chuckle';
    P.up = 0.4 * on;
  }
  // He would like to leave by air.
  function panic(p, u, t, calm) {
    const on = ease(p / 0.08) * (1 - ease((p - 0.9) / 0.1)),
      f = sin(u * 27);
    P.len = 5.15 + 0.45 * on;
    P.hy += (0.55 + 0.35 * abs(sin(u * 13.5))) * on * calm;
    P.fl = 0.42 * f * on * calm;
    both('w', mix(-0.62, 0.02, on));
    both('q', -0.1 * on);
    P.hw = 0.55 * sin(u * 7.5) * on;
    P.hp = -0.2 * on;
    P.look = -P.hw;
    P.hx = 0.35 * sin(u * 7.5 + 1) * on;
    P.turn = -1.6 * on + 0.5 * f * on;
    P.rip = 0.22 * on * calm;
    P.ripAt = -u * 3;
    P.ty += 1.0 * on;
    P.dx += sin(u * 21) * on;
    P.mood = (u * 3) % 1 < 0.6 ? 'shock' : 'stun';
    P.brow = on;
    P.shake = 0.3 * on;
  }
  function dizzy(p, u, t, calm) {
    const on = ease(p / 0.08) * (1 - ease((p - 0.86) / 0.14)),
      r = on * (0.35 + 0.75 * p) * calm,
      a = u * 5.2;
    P.hx = r * sin(a) * 0.95;
    P.hz += r * cos(a) * 0.45 - 0.1;
    P.hy += -0.45 * on + 0.16 * sin(2 * a) * on;
    P.hr = -0.32 * sin(a - 0.5) * on;
    P.hp = 0.24 * cos(a - 0.5) * on;
    P.hw = 0.3 * sin(a * 0.5) * on;
    P.ux = -0.5 * r * sin(a);
    P.uz = -0.4 * r * cos(a);
    P.wL = mix(-0.62, -0.85, on) + 0.3 * sin(a) * on;
    P.wR = mix(-0.62, 0.2, on) - 0.3 * sin(a) * on;
    P.qL = 0.04 + 0.28 * on;
    P.qR = 0.04 - 0.1 * on;
    P.fl = -0.22 * sin(a) * on;
    P.turn = -1.4 * on * (0.5 + 0.5 * sin(a * 0.5));
    P.len = 5.15 - 0.1 * on;
    tail(3.8, 1.3 + 0.3 * sin(a), 0.4, on, 0.3 + 0.6 * sin(a + 1), 0.8, 0.6 * cos(a + 1));
    P.dizzy = on;
    P.mood = p < 0.2 ? 'stun' : 'dazed';
    P.look = sin(a);
    P.up = cos(a);
  }
  // ---- without his fangs. First one goes: one is enough for a gentleman. Then the other. Then he wrings his hood out for a single drip.
  function disarmed(p, u, t, calm) {
    P.green = 1 - 0.7 * ease((u - 4.4) / 0.6);
    P.offR = u - 0.02;
    P.offL = u - 2.55;
    const hit1 = ring(u, 16, 5),
      hit2 = ring(u - 2.55, 16, 5),
      see = span(u, 0.55, 1.25, 0.15),
      brave = span(u, 1.35, 2.5, 0.14),
      wring = ease((u - 3.05) / 0.35) * (1 - ease((u - 4.4) / 0.5)),
      k = [3.1, 3.4, 3.7].reduce((s, a) => s + ease((u - a) / 0.16), 0),
      limp = ease((u - 4.4) / 0.6),
      drop = beat(u, 4.05, 4.3, 4.7, 5.1);
    P.hx += 0.7 * hit1 - 0.7 * hit2;
    P.hr += -0.35 * hit1 + 0.35 * hit2 - 0.14 * see;
    P.hp = 0.3 * see - 0.12 * brave + 0.2 * wring + 0.34 * drop + 0.12 * limp;
    P.hw = -0.3 * see + 0.1 * brave * sin(u * 3);
    P.len = 5.15 + 0.3 * brave - 0.75 * limp;
    P.hy += 0.5 * brave - 0.3 * wring - 0.95 * limp;
    P.hz += -0.8 * brave + 0.1 * wring + 0.7 * beat(u, 1.9, 1.98, 2.1, 2.5);
    both('l', mix(-0.3, 0.03, max(brave, wring)) - 0.25 * limp);
    both('w', mix(-0.62, 0.12, max(brave, wring)) - 0.4 * limp);
    both(
      'q',
      0.04 -
        0.16 * brave * (1 - ease((u - 1.75) / 0.15)) +
        0.4 * brave * ease((u - 1.85) / 0.1) +
        0.24 * k * (1 - limp) +
        0.06 * wring * sin(u * 45) * calm +
        0.2 * limp,
    );
    P.turn = 2 * brave * ease((u - 1.7) / 0.3) + 2.3 * k * (1 - 0.6 * limp);
    P.fang = 0.1 - 1.2 * span(u, 1.6, 2.6, 0.12);
    P.shake = 0.6 * wring * calm;
    P.fl = -0.16 * limp;
    P.jet = u > 1.88 && u < 3.2 ? u - 1.92 : -1;
    P.cut = u - 2.3;
    P.only = 1;
    P.thin = 1;
    P.pool = 0.35 * ease((u - 2.4) / 0.4) * (1 - 0.5 * limp);
    P.wet = 1 - 0.35 * ease((u - 1.9) / 0.4) - 0.65 * ease((u - 3.05) / 0.9);
    P.drip = u - 4.0;
    P.brow = 0.9 * max(see, limp) - 1 * brave - 0.8 * wring;
    P.look = -0.7 * see;
    P.up = -0.8 * max(see, drop);
    P.glow = 0.3 * wring * (1 - limp);
    P.mood =
      u < 0.5
        ? 'shock'
        : u < 1.3
          ? 'idle'
          : u < 1.9
            ? 'angry'
            : u < 2.45
              ? 'bellow'
              : u < 3.05
                ? 'shock'
                : u < 4.1
                  ? 'grit'
                  : u < 4.8
                    ? 'shock'
                    : 'stun';
    P.lie = limp;
  }
  // ---- he gives up. Low into his coils, both frames shut before his face like hands. It gets quiet. He looks through the gap. Nobody hits him.
  function surrender(p, u, t, calm) {
    P.offL = P.offR = 99;
    P.wet = 0.12;
    const shut = ease(u / 0.22),
      low = ease((u - 2.95) / 1.15),
      cover = shut * (1 - low),
      peek = span(u, 1.55, 2.3, 0.22) + 0.75 * span(u, 2.62, 3.1, 0.18),
      fear =
        0.2 * (1 - low) +
        beat(u, 0.24, 0.32, 0.66, 0.76) +
        beat(u, 0.98, 1.06, 1.36, 1.46) +
        0.8 * beat(u, 2.3, 2.36, 2.5, 2.6);
    P.hx *= 0.25;
    P.hr = 0.07 * shut - 0.05 * peek;
    P.hw = -0.06 * shut;
    P.len = mix(5.15, 3.9 + 0.95 * low, shut);
    P.hy = mix(P.hy, 2.55 + 0.3 * peek * 0.6 + 0.75 * low - 0.12 * beat(u, 2.3, 2.38, 2.44, 2.65), shut);
    P.hz += -0.35 * shut;
    P.sway *= 1 - 0.6 * shut;
    P.hp = 0.2 * cover - 0.06 * peek;
    both('l', mix(mix(-0.3, -0.35, low), 1.42, cover));
    both('w', mix(mix(-0.62, -0.85, low), 0.9, cover));
    both('q', mix(0.12 + 0.08 * low, 0.1, cover));
    P.lR -= 0.1 * peek;
    P.wR -= 0.42 * peek * cover;
    P.wL -= 0.2 * peek * cover;
    P.shake = 1.3 * fear * shut * calm;
    P.hr += 0.022 * sin(t * 62) * fear * calm;
    P.hx += 0.03 * sin(t * 62 - 0.8) * fear * calm;
    P.fl = 0.03 * sin((t - 0.04) * 62) * fear * calm;
    P.dx += 0.25 * sin(t * 62 - 2) * fear * calm;
    P.turn = 0.4 * shut;
    P.fang = 0.1;
    P.lie = shut;
    P.brow = 1;
    P.look = 0.8 * sin((u - 1.5) * 5) * span(u, 1.7, 2.3, 0.15) * (1 - low);
    P.up = 0.35 * peek;
    P.mood = u < 0.12 ? 'shock' : u < 1.45 ? 'stun' : u < 2.9 ? 'shock' : 'sniff';
  }
  // ---- later: he lies as a stair, holds quite still, and looks after his guests.
  function helps(p, u) {
    P.offL = P.offR = 999;
    P.stair = 1;
    P.wet = 0;
    P.guest = clamp01(p);
    const g = guestAt(p),
      up = min(1, p / CLIMB),
      h = span(p, SLIDE, HOME, 0.06),
      top = span(p, CLIMB, SLIDE, 0.02);
    P.hx = 0;
    P.hy = 4.35 + 0.05 * sin(p * 4 * PI);
    P.hz = 0.45;
    P.hr = 0.05 * sin(p * 2 * PI);
    P.hp = 0.12 - 0.1 * h;
    const a = g.a;
    P.hp += 0.12 * top;
    P.hw = 0.42 * sin(a);
    P.look = 0.8 * sin(a);
    P.up = mix(-0.7, 0, up);
    both('l', -0.15);
    both('w', -0.35 + 0.12 * h);
    both('q', 0.02 - 0.1 * h);
    P.turn = -1.2 * h;
    P.mood = p > HOME ? 'wink' : p > SLIDE ? 'chuckle' : top > 0.3 ? 'chatter' : 'smug';
    P.brow = 0.35;
    void u;
  }
  // ---- old friends, seen from afar: he makes himself tall and waves with one half of the hood and then with the other, and the golden ball beats time beside him. Then a bow, as deep as it becomes a count, and the hood
  // falls shut in front of him like a curtain. It is dark. He looks out at one side, throws it open, and hopes that nobody saw.
  function waves(p, u, t, calm, x) {
    const gone = (k) => (x.bare || J['fang' + k].userData.off ? 999 : -1),
      big = mix(1, calm, 0.5);
    P.tx = 3.75;
    P.ty = 1.55;
    P.offL = gone('L');
    P.offR = gone('R');
    P.green = 0;
    P.wet = 0.6;
    const up = beat(u, 0.05, 0.5, 1.72, 2.1),
      b = ((u - 0.5) * PI) / 0.42,
      ding = sin(b) * beat(u, 0.42, 0.62, 1.62, 1.86) * big,
      late = sin(b - 0.9) * beat(u, 0.5, 0.7, 1.7, 1.95) * big,
      bow = beat(u, 1.76, 2.1, 2.98, 3.22),
      shut = clamp01((u - 2.06) / 0.13) ** 2 * (1 - ease((u - 3.0) / 0.12)),
      flop = ring(u - 2.19, 24, 8),
      peek = beat(u, 2.5, 2.64, 2.94, 3.0),
      tada = beat(u, 3.0, 3.14, 3.34, 3.7),
      again = beat(u, 2.98, 3.24, 3.5, 3.95),
      dart = beat(u, 2.74, 2.79, 2.86, 2.93),
      c = ((u - 3.1) * PI) / 0.2,
      open = max(up, tada);
    const side = (d) => ease(0.5 + 0.95 * d) * up,
      fold = (d) => 1 - side(d);
    P.hx = 0.62 * ding * up;
    P.hr = -0.17 * ding * up - 0.12 * peek + 0.1 * tada;
    P.hw = 0.14 * late * up + 0.12 * tada;
    P.ux = 0.12 * late * up;
    P.len = 5.15 + 0.3 * open - 0.3 * bow;
    P.hy = 4.15 + 0.45 * open - 1.35 * bow + 0.07 * sin(u * 2 * PI) * calm;
    P.hz = 0.35 - 0.1 * up + 0.95 * bow - 0.2 * tada;
    P.hp = -0.1 * open + 0.52 * bow - 0.26 * peek;
    P.dx = 0.15;
    P.puff = 0.03 * sin(u * 2 * PI - 1);
    both('l', mix(mix(-0.3, 0.02, open), 1.42, shut));
    both('w', mix(mix(-0.62, 0.1, open) + 0.1 * late, 0.9, shut) + 0.12 * flop);
    both('q', 0.04 - 0.1 * open);
    for (const [k, d] of [
      ['L', ding],
      ['R', -ding],
    ]) {
      const f = fold(d) * up * (1 - shut);
      P['w' + k] -= 1.05 * f;
      P['l' + k] += 0.12 * up - 0.5 * f;
      P['q' + k] += 0.16 * f - 0.06 * up;
    }
    P.wR -= 1.15 * peek;
    P.lR -= 0.55 * peek;
    P.hw += 0.34 * dart - 0.24 * peek;
    P.wR += 0.05 * peek * sin(u * 60) * calm;
    P.fl = 0;
    P.fang = 0.1 + 0.3 * bow;
    P.turn = -1.2 * open + 0.6 * late;
    // The tail beats time, always outside the hood, never through it; it stops dead when the light goes out, then two small ones to make up for it.
    tail(4.9 + 0.5 * ding, 4.3 - 0.9 * ding, 0.6, up, 0.3 - 0.8 * late, 0.95, 0.1);
    P.swing = 0.3 * late;
    tail(4.6, 3.3, 0.4, beat(u, 1.9, 2.1, 2.98, 3.3) * 0.9, 0.35, 0.9, 0);
    tail(5.2 + 0.5 * sin(c) * big, 4.2 - 0.35 * sin(c) * big, 0.6, again, -0.1 + 0.5 * sin(c) * big, 0.95, 0);
    P.rip = 0.1 * up * calm;
    P.ripAt = u * 1.5;
    P.look = 0.35 * ding - 0.8 * peek + 1.5 * dart;
    P.up = 0.25 * up - 0.5 * shut * (1 - peek);
    P.brow = 0.7;
    P.mood =
      u < 1.72 ? (u < 0.24 ? 'chuckle' : 'haha') : u < 2.1 ? 'blink' : u < 3.0 ? 'shock' : u < 3.6 ? 'haha' : 'chuckle';
  }
  // Up the stair in seven hops, one look down, then round and round on the seat of his sponge, and a bump. `press`: how hard he sits on the coil below.
  const CLIMB = 0.6,
    SLIDE = 0.68,
    HOME = 0.9;
  const guestAt = (p) => {
    let k,
      hop = 0,
      press = 0,
      lean = 0;
    if (p < CLIMB) {
      const u = (p / CLIMB) * 7,
        i = min(6, floor(u)),
        f = u - i,
        g = ease(clamp01((f - 0.3) / 0.56));
      k = (i + g) / 7;
      hop = 0.95 * sin(PI * clamp01((f - 0.3) / 0.56));
      press = i || f > 0.86 ? exp(-((f + 0.14) % 1) * 7) + 0.4 * beat(f, 0.1, 0.24, 0.27, 0.36) : 0;
      if (f > 0.3 && f < 0.86) press = 0;
    } else if (p < SLIDE) {
      k = 1;
      const f = (p - CLIMB) / (SLIDE - CLIMB);
      press = exp(-f * 3);
      lean = 0.35 * sin(PI * f);
    } else if (p < HOME) {
      const u = (p - SLIDE) / (HOME - SLIDE);
      k = 1 - u * u * (1.5 - 0.5 * u);
      press = 0.5;
    } else {
      const u = (p - HOME) / (1 - HOME);
      k = 0;
      press = exp(-u * 5);
      hop = 0.45 * sin(PI * clamp01(u / 0.45)) * (u < 0.45 ? 1 : 0);
    }
    const s = mix(15.4, STAIR.from + 0.6, k);
    return { s, hop, press, lean, a: STAIR.a + max(0, min(s, 13.6) - STAIR.from) / (STAIR.r * 1.03) };
  };
  // ---- the last bow. The thread inside him gives, and he comes apart like a string of beads. One steel ring lands on his head like a crown: dignity to the end.
  function end(p, u, t, calm) {
    const bow = ease(u / 0.42),
      crack = beat(u, 0.9, 1.05, 1.2, 1.4),
      run3 = [
        [0.4, 0.32, 0.06],
        [0.74, 0.22, 0.1],
        [0.98, 0.15, 0.16],
      ],
      now3 = run3.find(([a, d]) => u >= a && u < a + d + 0.02),
      flap = run3.reduce(
        (s, [a, d, k]) => s + k * 4 * beat(u, a + d * 0.6 + 0.05, a + d + 0.05, a + d + 0.06, a + d + 0.16),
        0,
      );
    if (now3) {
      P.rat = (u - now3[0]) / now3[1];
      P.ratBy = now3[2];
    }
    P.offL = P.offR = -1;
    P.hy += 0.35 * beat(u, 0, 0.15, 0.2, 0.45) - 1.15 * bow;
    P.hz += 1.05 * bow;
    P.hp = 0.62 * bow;
    P.hx *= 1 - bow;
    both('l', mix(-0.3, 0.05, bow));
    both('w', mix(-0.62, 0.1, bow) - 0.7 * ease((u - 1.3) / 0.3));
    both('q', 0.04 - 0.15 * bow + 0.3 * ease((u - 1.5) / 0.4));
    tail(3.9, 2.9, 0.2, bow, 0.3, 0.9, 0);
    P.hp -= 0.3 * flap;
    P.hy += 0.3 * flap;
    P.shake = (1.6 * crack + 0.5 * flap) * calm;
    P.burst = u - 1.15;
    P.mood = u < 0.12 ? 'shock' : u < 0.72 ? 'smug' : u < 1.2 ? 'shock' : 'ko';
    P.brow = 0.6;
    P.glow = 0.7 * crack;
    P.fang = 0.1 + 1.4 * ease((u - 1.15) / 0.2);
    P.wet = 1 - 0.6 * ease((u - 1.2) / 0.5);
    P.fl = 0.95 * ease((u - 1.3) / 0.25) + 0.7 * flap;
    more('w', 0.8 * flap);
  }
  // ---- between fights. He tips an ear to nobody in particular, like a hat; and somebody taps him on the shoulder.
  function fidget(t, calm) {
    const hat = now(t, 8.4, 2.7, 0.7),
      tap = now(t, 8.4, 3.6, 4.4);
    if (hat >= 0) {
      const on = span(hat, 0.08, 0.92, 0.1),
        lift = beat(hat, 0.12, 0.38, 0.62, 0.86);
      P.turn = -1.2 * lift;
      P.hp = 0.24 * beat(hat, 0.3, 0.46, 0.6, 0.8) - 0.05 * on;
      P.hy += 0.25 * on - 0.3 * beat(hat, 0.3, 0.46, 0.6, 0.8);
      P.hw = 0.22 * on;
      P.hr = -0.1 * on;
      both('w', mix(P.wL, 0.02, on));
      P.lL = mix(P.lL, 0.55, lift);
      P.wL += 0.45 * lift;
      P.fang = 0.1 + 0.25 * on;
      P.mood = hat > 0.28 && hat < 0.7 ? 'wink' : 'smug';
      P.brow = 0.4 * on;
    } else if (tap >= 0) {
      const u = tap * 3.6,
        rise = ease(u / 0.8) * (1 - ease((u - 2.65) / 0.95)),
        k =
          max(0, sin((u - 0.8) * 14)) * span(u, 0.8, 1.05, 0.04) +
          max(0, sin((u - 1.75) * 14)) * span(u, 1.75, 1.98, 0.03),
        wrong = beat(u, 0.98, 1.12, 1.5, 1.7),
        caught = beat(u, 2.02, 2.12, 2.75, 3.3);
      // The tail knocks on his right frame; he looks left. Again; this time he is quicker.
      tail(-3.85 + 0.35 * k, 6.05 - 0.15 * k, -0.5, rise, 0.85, 0.15, 0.2);
      P.ty -= 2.2 * sin(PI * rise);
      P.tz += 4.3 * sin(PI * rise);
      P.wR += -0.12 * k * calm;
      P.hw = 0.62 * wrong - 0.62 * caught;
      P.look = 0.8 * wrong - 0.9 * caught;
      P.hr = -0.1 * wrong + 0.12 * caught;
      P.hp = -0.06 * caught;
      P.mood =
        u < 0.75
          ? 'idle'
          : u < 1.7
            ? u < 1.1
              ? 'sniff'
              : 'smug'
            : u < 2.02
              ? 'idle'
              : u < 2.35
                ? 'shock'
                : u < 3.1
                  ? 'angry'
                  : 'smug';
      P.brow = -0.9 * ease((u - 2.3) / 0.2) * caught;
      P.turn = -1.2 * beat(u, 2.02, 2.1, 2.2, 2.5);
    }
  }

  // ---- numbers into a spine and everything on it
  const A = Array.from({ length: N + 1 }, () => V()),
    W = Array.from({ length: N + 1 }, () => V()),
    Q = Array.from({ length: N }, () => new T.Quaternion()),
    C = Array.from({ length: N + 1 }, () => new T.Quaternion()),
    v = V(),
    w = V(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    m4 = new T.Matrix4(),
    inv = new T.Matrix4(),
    out = V(),
    tips = [V(), V()],
    v2 = V();
  const rnd = (i, k = 1) => {
    const x = sin(i * 127.1 + k * 311.7) * 43758.5453;
    return x - floor(x);
  };
  // Thrown up at t = 0 from height y with speed u, bouncing on a floor at r: height at time t.
  const bounce = (y, u, r, t) => {
      for (let i = 0; i < 6; i++) {
        const land = (u + sqrt(max(0, u * u + 2 * G * (y - r)))) / G;
        if (t < land) return y + u * t - (G * t * t) / 2;
        t -= land;
        u = (G * land - u) * 0.36;
        y = r;
        if (u < 0.5) return r;
      }
      return r;
    },
    slow = (t) => (1 - exp(-1.5 * t)) / 1.5;
  function apply() {
    const t = P.t,
      calm = P.calm,
      shake = P.shake * calm,
      B = {
        ...P,
        hx: P.hx + G1.x.x + 0.03 * shake * sin(t * 71),
        hz: P.hz + G1.z.x + 0.03 * shake * sin(t * 83),
        hy: P.hy + 0.02 * shake * sin(t * 97),
      };
    if (P.walk < 0.999 && P.stair < 0.999) coil(B, A);
    if (P.walk > 0.001) {
      wind(B, W, t, speed ?? 1);
      if (P.walk > 0.999) A.forEach((a, i) => a.copy(W[i]));
      else {
        const k = ease(P.walk);
        A.forEach((a, i) => a.lerp(W[i], k));
        for (let n = 0; n < 8; n++)
          for (let i = 2; i < N; i++)
            A[i].lerp(v.addVectors(A[i - 1], A[i + 1]).multiplyScalar(0.5), 2.4 * k * (1 - k));
        hold(A);
      }
    } // half way between two shapes he would kink: ironed out
    if (P.stair > 0.001) {
      stair(B, W);
      if (P.stair > 0.999) A.forEach((a, i) => a.copy(W[i]));
      else {
        A.forEach((a, i) => a.lerp(W[i], P.stair));
        hold(A);
      }
      if (P.guest >= 0) {
        const g = guestAt(P.guest);
        A.forEach((a, i) => {
          a.y = max(R[i], a.y - 0.1 * g.press * exp(-(((S[i] - g.s) / 1.3) ** 2)));
        });
      }
    }
    if (P.rat >= 0)
      A.forEach((a, i) => {
        const near = exp(-(((i / N - (1 - P.rat)) * 7) ** 2)) * P.ratBy * calm;
        if (i > 0) {
          a.x += near * sin(i * 2.4 + t * 60);
          a.y = max(R[i], a.y + near * (0.6 + 0.6 * cos(i * 2.1 + t * 60)));
        }
      });
    const F = frames(A, Q, C),
      gone = P.burst;
    for (let i = 0; i < N; i++) {
      const j = J['seg' + i];
      j.position.addVectors(A[i], A[i + 1]).multiplyScalar(0.5);
      j.quaternion.copy(Q[i]);
      if (gone > 0) scatter(j, gone - 0.018 * (N - i), i, R[i], true);
    }
    for (let i = 0; i <= N; i++) {
      const j = J['ring' + i];
      j.position.copy(A[i]);
      j.quaternion.copy(C[i]);
      if (gone > 0 && i > 1) scatter(j, gone - 0.018 * (N - i), i + 40, 0.2, false);
    }
    // The golden ball: in line with the tail, or hanging from it.
    {
      const j = J.ball,
        d = F.dir[N - 1];
      out.copy(d).negate();
      w.set(sin(P.swing + G1.ball.x), -cos(P.swing + G1.ball.x), sin(P.swingZ + G1.ballZ.x)).normalize();
      const h = max(P.hang, 0);
      v.set(G1.ball.x * 0.5, 0, G1.ballZ.x * 0.5);
      out.add(v).lerp(w, h).normalize();
      q.setFromUnitVectors(UP, v.copy(out).negate());
      j.quaternion.copy(q);
      j.position.copy(A[N]);
      const low = A[N].y + out.y * STALK - BALL * 1.08;
      if (low < 0) {
        out.y -= low / STALK;
        j.quaternion.setFromUnitVectors(UP, v.copy(out).normalize().negate());
      }
      if (gone > 0) {
        const g = gone;
        j.position.y = bounce(A[N].y, 3, STALK + BALL, g);
        j.position.x += 1.6 * slow(g);
      }
    }
    // The head.
    const head = J.head;
    e.set(
      P.hp + G1.nod.x + 0.012 * shake * sin(t * 91),
      P.hw,
      P.hr - 0.25 * G1.x.x + 0.014 * shake * sin(t * 77),
      'YXZ',
    );
    head.quaternion.setFromEuler(e);
    head.position.copy(A[0]);
    if (gone > 0) {
      const g = max(0, gone - 0.12),
        r = 0.42,
        y = bounce(A[0].y, 1.5, r, g),
        k = ease(g / 0.55);
      head.position.y = y;
      head.position.z += 0.5 * slow(g);
      e.set(
        mix(P.hp, -0.1, k) + 0.15 * ring(g - 0.5, 14, 4),
        P.hw + 0.25 * k,
        mix(P.hr, 0.12, k) + 0.12 * ring(g - 0.5, 12, 4),
        'YXZ',
      );
      head.quaternion.setFromEuler(e);
    }
    // The last ring to come down is his crown.
    if (gone > 0) {
      const g = gone,
        T1 = 1.2,
        k = min(1, g / T1),
        j = J.ring1;
      v.set(0, HEAD[1] + 0.12 + 0.14 + 0.2 * abs(ring(g - T1, 22, 6)), 0)
        .applyQuaternion(head.quaternion)
        .add(head.position);
      j.position.lerpVectors(A[1], v, ease(k));
      j.position.y += 4 * k * (1 - k) * 3.6;
      q.setFromAxisAngle(w.set(1, 0, 0.3).normalize(), 12 * (1 - k));
      j.quaternion
        .copy(head.quaternion)
        .multiply(q)
        .multiply(q2.setFromEuler(e.set(0.1 * k, 0, 0.12 * k)));
    }
    // Hood: links and frames turn on upright pins, the arms scissor.
    for (const [s, k] of [
      [1, 'L'],
      [-1, 'R'],
    ]) {
      const jig = G1.wing.x * (k === 'L' ? 1 : 0.85),
        sw = J['wing' + k].scale.setScalar(1 + P.grow),
        sq = P['q' + k] + 0.06 * G1.pad.x + 0.01 * shake * sin(t * 88 + s);
      J['link' + k].rotation.y = -s * (P['l' + k] + 0.4 * jig);
      J['wing' + k].rotation.y = -s * (P['w' + k] + jig);
      const f = P.fl;
      J['up' + k].rotation.z = s * (f - sq);
      J['low' + k].rotation.z = s * (f + sq);
      soft(me.pads[k === 'L' ? 0 : 1], s, sq, f);
    }
    me.wet.value = clamp01(P.wet) * P.green;
    me.root.updateWorldMatrix(true, false);
    inv.copy(me.root.matrixWorld).invert();
    for (const [i, [s, k]] of [
      [1, 'L'],
      [-1, 'R'],
    ].entries()) {
      const f = J['fang' + k],
        off = P['off' + k],
        lie = [-s * 0 + s * (3.3 + i * 0.5), 0.27, 4.2 - i * 1.1];
      f.position.set(s * FANG[0], FANG[1] - 0.02, FANG[2]);
      f.rotation.set(P.fang, 0, 0);
      f.scale.setScalar(off > 500 ? 0 : 1);
      head.updateMatrix();
      f.updateMatrix();
      m4.multiplyMatrices(head.matrix, f.matrix);
      tips[i].set(...TIP).applyMatrix4(m4);
      if (off > 0 && off < 500) {
        // Off its pin: it tumbles through the air and clatters down beside him.
        const g = min(off, 3),
          k1 = min(1, g / 0.75),
          a = v.setFromMatrixPosition(m4),
          p1 = w.set(mix(a.x, lie[0], k1), bounce(a.y, 4, lie[1], g), mix(a.z, lie[2], k1));
        q.setFromEuler(e.set(-PI / 2 - 0.05 + (1 - k1) * 9 * s, 0.7 * s + 5 * (1 - k1), 0, 'YXZ'));
        m4.decompose(v2, q2, one);
        q.slerp(q2, 1 - ease(g / 0.16));
        m4.compose(p1, q, v.set(1, 1, 1));
        head.updateMatrix();
        m4.premultiply(inv2.copy(head.matrix).invert());
        m4.decompose(f.position, f.quaternion, f.scale);
        tips[i].set(s * FANG[0], FANG[1] - 0.1, FANG[2]).applyMatrix4(head.matrix);
      }
    }
    slime(t);
    guests();
    Object.assign(live, { dizzy: P.dizzy });
    const face = me.face;
    face.express(P.mood);
    face.look(max(-1, min(1, P.look)), P.up);
    face.brow = P.brow;
    face.glow = clamp01(P.glow);
    face.flash = clamp01(St.flash ?? 0);
    face.reduce = !!St.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(St.flash ?? 0) * (St.reduce ? 0.02 : 0.1);
  }
  const inv2 = new T.Matrix4(),
    q2 = new T.Quaternion();
  function scatter(j, g, i, r, barrel) {
    if (g <= 0) return;
    const a = rnd(i) * 2 * PI,
      sp = 2.2 + 3 * rnd(i, 2),
      k = ease(g / 1.1),
      y0 = j.position.y;
    j.position.x += cos(a) * sp * slow(g);
    j.position.z += sin(a) * sp * slow(g);
    j.position.y = bounce(y0, 3 + 4 * rnd(i, 3), r, g);
    if (barrel) q.setFromEuler(e.set(PI / 2, 0, a + 1.4 * slow(g), 'YXZ')).premultiply(q2.setFromAxisAngle(UP, a));
    else q.setFromAxisAngle(UP, a);
    j.quaternion.slerp(q, k);
    if (k < 1)
      j.quaternion.multiply(
        q2.setFromAxisAngle(v.set(rnd(i, 5) - 0.5, 0, rnd(i, 6) - 0.5).normalize(), (1 - k) * k * 14),
      );
    // Nothing sinks: a round thing stands as high as it is turned.
    const ay = min(1, abs(v.set(0, 1, 0).applyQuaternion(j.quaternion).y)),
      h = (barrel ? LONG[i] / 2 + 0.03 : 0.21) * ay + (barrel ? R[i] * 1.16 : R[i - 40] * 1.13) * sqrt(1 - ay * ay);
    j.position.y = max(j.position.y, h);
  }
  // One sponge: every corner lies between the same places of the two arms. Pressed together it swells to the front and back; empty it is thin.
  const { t: PT, k: PK } = PAD,
    NP = (PT + 1) * (PK + 1);
  function soft(m, s, sq, fl) {
    const pos = m.geometry.attributes.position,
      rest = m.geometry.attributes.rest,
      first = !m.userData.rest,
      thin = 0.72 + 0.28 * P.wet,
      fat = (0.3 + 0.34 * max(0, sq) + P.puff * 0.7 + 0.05 * G1.pad.x) * thin;
    const put = (attr, q1, f1, T0) => {
      const cu = cos(f1 - q1),
        su = sin(f1 - q1),
        cl = cos(f1 + q1),
        sl = sin(f1 + q1);
      for (let i = 0; i <= PT; i++) {
        const u = i / PT,
          x = u * (ARM.n - 0.001),
          a = floor(x),
          g = x - a,
          U = ARM.up,
          D = ARM.low,
          ux = mix(U[a][0], U[a + 1][0], g),
          uy = mix(U[a][1], U[a + 1][1], g),
          dx = mix(D[a][0], D[a + 1][0], g),
          dy = mix(D[a][1], D[a + 1][1], g);
        const X1 = ux * cu - uy * su,
          Y1 = ux * su + uy * cu,
          X0 = dx * cl - dy * sl,
          Y0 = dx * sl + dy * cl;
        let hy = (Y1 - Y0) / 2;
        const hx = (X1 - X0) / 2,
          h2 = (hy + sqrt(hy * hy + 0.004)) / 2,
          sh = hy > 0.02 ? h2 / hy : 1;
        hy = h2;
        const cx = (X0 + X1) / 2,
          cy = (Y0 + Y1) / 2,
          edge = min(1, hy / 0.22) * (1 - 0.35 * u);
        for (let j = 0; j <= PK; j++) {
          const k = (2 * j) / PK - 1,
            r = sqrt(max(0, 1 - k ** 4)),
            lump = 1 + 0.13 * sin(u * 9 + k * 5) + 0.1 * sin(u * 17 - k * 8 + 1),
            z = (0.09 + (T0 * lump - 0.09) * r) * max(0.12, edge) * min(1, 0.35 + u * 4),
            n = i * (PK + 1) + j,
            xx = s * (PIN + cx + hx * sh * k),
            yy = cy + hy * k;
          attr.setXYZ(n, xx, yy, z);
          attr.setXYZ(n + NP, xx, yy, -z);
        }
      }
    };
    if (first) {
      put(rest, 0, 0, 0.3);
      rest.needsUpdate = true;
      m.userData.rest = true;
    }
    put(pos, sq, fl, fat);
    pos.needsUpdate = true;
    normals(m.geometry);
  }
  // ---- slime: two arcs, the puddle they make, drops
  const mm = new T.Matrix4(),
    Z = V(),
    one = V(),
    id = new T.Quaternion(),
    land = [V(), V()],
    sp = [V(), V()],
    dry = (i) => !!(P.only && i) || !!J[i ? 'fangR' : 'fangL'].userData.off; // knocked off: nothing comes from there
  function slime(t) {
    const j = me.jets,
      on = P.jet > 0 && P.cut < FLIGHT + 0.12,
      head = min(FLIGHT, P.jet),
      back = max(0, P.cut),
      D = me.drops;
    let n = 0;
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      land[i].set(s * 0.8 + P.hx * 0.5 + 6 * sin(P.hw) * 0.6, 0.05, P.thin ? AIM - 1.6 : AIM);
      sp[i].subVectors(land[i], tips[i]).divideScalar(FLIGHT);
      sp[i].y += (G * FLIGHT) / 2;
    }
    j.mesh.visible = on && back < head;
    if (j.mesh.visible)
      j.set(
        (u, o) => {
          const i = u < 0.5 ? 0 : 1,
            k = i ? (u - 0.5) * 2 : u * 2,
            g = back + (head - back) * min(1, max(0, k));
          o.copy(tips[i]).addScaledVector(sp[i], g);
          o.y = max(0.18, o.y - (G * g * g) / 2);
        },
        (u, i) => {
          const half = u < 0.5 ? 0 : 1;
          if (i === 27 || i === 28 || dry(half)) return 0;
          const k = half ? (u - 0.5) * 2 : u * 2,
            g = back + (head - back) * k;
          return (
            (P.thin ? 0.45 : 1) *
            (0.62 + 0.5 * (g / FLIGHT)) *
            (1 + 0.22 * sin(g * 46 - t * 34)) *
            min(1, k * 7 + (back > 0 ? 0.05 : 0.8), (1 - k) * 7 + (head < FLIGHT ? 0.12 : 0.8))
          );
        },
      );
    const drop = (p, r, st = 1) => {
      if (n < 25) D.setMatrixAt(n++, mm.compose(p, id, one.set(r, r * st, r)));
    };
    // The splash: crowns of drops as long as slime comes down.
    if (P.jet > FLIGHT && P.cut < FLIGHT + 0.5)
      for (let i = 0; i < 20; i++) {
        const half = dry(0) ? 1 : dry(1) ? 0 : i % 2,
          life = 0.34 + 0.2 * rnd(i, 4),
          g = (P.jet - FLIGHT + rnd(i) * life) % life,
          born = P.jet - FLIGHT - g;
        if (born < 0 || born > P.jet - P.cut || dry(half)) continue;
        const a = rnd(i, 2) * 2 * PI + floor((P.jet - FLIGHT + rnd(i) * life) / life) * 2.4,
          r = (P.thin ? 0.5 : 1) * (1.2 + 2 * rnd(i, 3));
        Z.copy(land[half]);
        Z.x += cos(a) * r * g;
        Z.z += sin(a) * r * g;
        Z.y = max(0.17, 0.1 + (4.6 + 2 * rnd(i, 5)) * g * (P.thin ? 0.6 : 1) - (G * g * g) / 2);
        drop(Z, 0.11 * (1 - 0.6 * (g / life)) * (0.7 + 0.6 * rnd(i, 7)), 1.15);
      }
    // A drop swells at the fang, lets go, falls.
    const fall = (tip, d) => {
      if (d < 0 || dry(tips.indexOf(tip))) return;
      const grow = ease(d / 0.45),
        g = max(0, d - 0.55);
      Z.copy(tip);
      Z.y -= 0.04 + 0.08 * grow + (G * g * g) / 2;
      if (Z.y > 0.18) drop(Z, 0.095 * grow, 1.35 + 0.5 * min(1, g * 5));
      else {
        const s = d - 0.55 - sqrt((2 * max(0, tip.y)) / G);
        if (s < 0.3)
          for (let i = 0; i < 4; i++) {
            Z.set(tip.x + cos(i * 1.6) * s * 1.6, 0.05 + 2.4 * s - 11 * s * s, tip.z + sin(i * 1.6) * s * 1.6);
            if (Z.y > 0.05) drop(Z, 0.05);
          }
      }
    };
    if (P.drip >= 0) {
      fall(tips[0], P.drip);
      if (!P.thin) fall(tips[1], P.drip - 0.12);
    } else if (P.loadU >= 0) {
      for (const [i, a] of [0.8, 1.1, 1.32, 1.48, 1.6, 1.7].entries())
        if (P.loadU > a) fall(tips[i % 2], 0.15 + (P.loadU - a) * 1.7);
    } else if (P.wet > 0.7 && P.green > 0.5 && P.jet < 0 && P.burst < 0 && P.walk < 0.01) {
      fall(tips[0], (t % 3.7) - 0.4);
      fall(tips[1], ((t + 1.9) % 4.3) - 0.4);
    }
    // Wrung hard, it runs out of the lower edge of the hood as well.
    if (P.qL > 0.3 && P.wet > 0.1 && P.green > 0.5 && P.burst < 0)
      for (const [i, k] of ['L', 'R'].entries()) {
        const s = i ? -1 : 1,
          a = ARM.low[5];
        J['link' + k].updateMatrix();
        J['wing' + k].updateMatrix();
        J['low' + k].updateMatrix();
        mm.multiplyMatrices(J.head.matrix, J['link' + k].matrix)
          .multiply(J['wing' + k].matrix)
          .multiply(J['low' + k].matrix);
        w.set(s * a[0], a[1] - 0.1, 0).applyMatrix4(mm);
        for (let c = 0; c < 3; c++) {
          const g = (t * 1.9 + c / 3 + i * 0.17) % 1,
            h = g * 0.55;
          Z.copy(w);
          Z.x += (c - 1) * 0.12;
          Z.y = w.y - (G * h * h) / 2;
          if (Z.y > 0.13) drop(Z, 0.075, 1.6);
        }
      }
    D.count = n;
    D.instanceMatrix.needsUpdate = true;
    D.visible = n > 0;
    const pool = me.pool;
    pool.visible = P.pool > 0.02;
    pool.position.set(0, 0.012, P.thin ? AIM - 1.6 : AIM);
    pool.scale.set(1.75 * sqrt(P.pool) + 0.01, 0.13 * P.pool + 0.02, 1.15 * sqrt(P.pool) + 0.01);
    if (dry(1)) pool.position.x = 0.8;
    else if (dry(0)) pool.position.x = -0.8;
  }
  function guests() {
    const g = me.guest;
    g.visible = P.guest >= 0;
    if (!g.visible) return;
    const { s, hop, a, press, lean } = guestAt(P.guest);
    let i = 0;
    while (i < N - 1 && S[i + 1] < s) i++;
    const k = (s - S[i]) / LONG[i];
    g.position.lerpVectors(A[i], A[min(N, i + 1)], k);
    const slide = P.guest > SLIDE && P.guest < HOME,
      sq = slide ? 0 : 0.26 * min(1, press) - 0.1 * min(1, hop * 2);
    g.position.y += mix(R[i], R[i + 1], k) * 1.1 + 0.27 * (1 - sq) + hop;
    g.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    g.rotation.set(slide ? -0.25 : 0.25 * hop + lean, a + PI / 2 + (slide ? PI : 0), 0);
  }

  function pose(s) {
    St = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      key = k + (s.extra?.act ?? '') + (s.move > 0.5 ? 'm' : '');
    aim(s);
    if (key !== wasK || t < wasT) {
      from = t >= wasT && t - wasT < 0.12 && old.burst < 0 ? old : null;
      begun = t;
    }
    wasK = key;
    wasT = t;
    if (from && from.stair !== P.stair) from = null;
    const wide = from && from.walk !== P.walk ? 0.8 : k === 'strike' || k === 'ouch' ? 0.05 : 0.2,
      left = from ? 1 - ease((t - begun) / wide) : 0;
    if (left > 0) for (const n in P0) if (!KEEP.has(n)) P[n] = mix(P[n], from[n] ?? P[n], left);
    apply();
  }
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    root = V(),
    rootWas = V();
  let seen = 0,
    shone = false,
    tapped = 0,
    bumped = false;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || SCALE;
      J.head.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.head.matrixWorld).divideScalar(size);
      top.x -= G1.x.x;
      top.z -= G1.z.x;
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
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? min(1.3, go / pace(1)) : null;
      rootWas.copy(root);
      const k = P.calm;
      run(G1.x, dt, -acc.x * 0.12 * k);
      run(G1.z, dt, -acc.z * 0.1 * k);
      run(G1.nod, dt, acc.z * 0.12 * k);
      run(G1.wing, dt, -acc.z * 0.4 * k + acc.y * 0.12 * k);
      run(G1.ball, dt, -acc.x * 0.05 * k);
      run(G1.ballZ, dt, -acc.z * 0.05 * k);
      run(G1.pad, dt, acc.y * 0.5 * k + (P.turn - lastTurn) * 60);
      lastTurn = P.turn;
      if (P.burst > 0 && lastBurst <= 0) {
        me.fx?.emit('chips', {
          on: me.root,
          x: 0,
          y: 2,
          z: 0,
          n: 22,
          speed: 6,
          dir: [0, 1, 0],
          colors: ['blue', 'red', 'brass', 'yellow'],
        });
        me.fx?.emit('puff', { on: me.root, x: 0, y: 0.4, z: 0, n: 9, r: 0.35, speed: 2 });
      }
      lastBurst = P.burst;
      const rubbed = St.phase === 'recover' && St.p * TIME.recover > 2.7;
      if (rubbed && !shone) me.fx?.emit('clink', { on: J.fangL, at: [0, -0.9, 0.2], r: 0.4 });
      shone = rubbed;
      const taps = St.phase === 'recover' ? [1.35, 1.62, 1.92].filter((k) => St.p * TIME.recover >= k).length : 0;
      if (taps > tapped) me.fx?.emit('clink', { on: J.all ?? me.root, at: [1.3, 3.4, 1.7], r: 0.5 });
      tapped = taps;
      const thump = P.guest > HOME;
      if (thump && !bumped)
        me.fx?.emit('puff', { on: me.guest.parent, at: me.guest.position.toArray(), n: 4, r: 0.18, speed: 1.4 });
      bumped = thump;
      const b = floor(((St.time ?? 0) + 0.7) / 3.3);
      if (b !== winks) {
        winks = b;
        if (St.phase === 'idle') me.face?.blink?.();
      }
      apply();
    }
    me.face?.tick?.(dt);
  }
  pose(St);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G1.x.v += 4 * x * power;
      G1.z.v += 4 * z * power;
      G1.wing.v += 5 * power;
      G1.pad.v += 6 * power;
    },
  };
}
