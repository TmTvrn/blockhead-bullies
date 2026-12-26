// How Snapper moves. He is a very bad hider: he lies flat with his eyes shut, and every giggle he holds in rattles his jaws.
// aim() turns a state into plain numbers; apply() turns numbers and springs into joints. When he topples, `spin` rolls him over the
// real outline of his boots, jaws and button, so he never sinks in and never slides.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { makeFrame } from '../../kit/acting/frame.js';
import { course } from '../../kit/acting/loose.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { ANKLE, DUCK, HALF, HIP, KNOB, MID, PIN, PRESS, REACH, SHUT, TALL, UP } from './model.js';
import { weld } from '../../kit/weld.js';
const { exp, floor } = Math,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k;
export const CARD = {
  name: 'Snapper',
  line: 'The worst hider in the world: he shuts his eyes, so nobody can see him, and then he giggles.',
  weapon: 'Lies flat in wait, leaps out and claps his two toothed jaws together. He forgets to duck, every time.',
  tool: 'While he is stuck between his own jaws, two brass pin heads point at you at knee height: one jaw falls for each.',
  helps: 'Lies open under a ledge as a safety net: his jaws close like cupped hands and set you on your feet.',
  size: [1.85, 2.0, 11],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]];
const RECOVER = 4.75,
  TIP = 1.62; // seconds; TIP = when he has thrown himself over
export const REEL = {
  'Boo!': [
    ['notice', 0.6],
    ['wind', 3.2],
    ['strike', 0.9],
    ['recover', RECOVER],
  ],
  Castanets: act('claps', 2.6),
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['idle', 8.4, { calm: true }]],
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.5]],
  Fume: [['fume', 1]],
  Punched: [['ouch', 0.45, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: act('disarmed', 7),
  Surrender: act('surrender', 5),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  'Knocked out': [['die', 2]],
};
const DROP = 0.24,
  HOPS = 0.56,
  OFF = 0.7; // Helps: the little one lands on the button, hops onto the jaw, stands on the floor
const LEAP = 2.7,
  LAND = 0.42,
  CLAP = 0.5,
  STEP = 1.9,
  STAND = 0.6,
  WALK = 2.9,
  STANCE = 0.98,
  LOW = 0.86,
  CLICK = 0.5,
  HOMEAT = 0.62,
  LOST = [0.1, 0.53],
  WALL = [0.35, 2.75],
  BURST = 0.36;
// His outline from the side with the jaws shut [z, y], and for every angle how high his middle must be and how far he has rolled.
const CORE = 2.2,
  EDGE = [
    [1.1, 0],
    [-0.7, 0],
    [1.1, 0.4],
    [0.4, MID + UP + TALL + KNOB + 0.07],
    [-0.4, MID + UP + TALL + KNOB + 0.07],
    [-2.55, MID + 1.0],
    [-2.55, MID + 0.25],
    [1.1, MID + UP + TALL - 0.2],
    [-0.9, MID + UP + TALL - 0.2],
    ...Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * PI;
      return [(HALF + 0.42) * cos(a), MID + PIN[1] + 0.1 + (REACH + 0.38) * sin(a)];
    }),
  ];
const high = (a) => EDGE.reduce((h, [z, y]) => max(h, -((y - CORE) * cos(a) + z * sin(a))), 0),
  ROLL = [0];
for (let i = 0; i < 360; i++) ROLL.push(ROLL[i] + high(((i + 0.5) * PI) / 180) * (PI / 180));
const rolled = (a) => {
  const d = clamp01(a / TAU) * 360,
    i = min(359, floor(d));
  return mix(ROLL[i], ROLL[i + 1], d - i);
};
// Over he goes: tips, falls on his back, and up on his button. It gives on the third bump.
const TOPPLE = course([
  [0, 0],
  [0.3, 0],
  [0.325, -0.05],
  [0.345, 0.2],
  [0.375, 1.25],
  [0.395, 1.5],
  [0.41, 1.42],
  [0.425, 2.1],
  [0.45, 3.0],
  [0.465, 3.2],
  [0.48, 3.08],
  [CLICK, PI],
  [1, PI],
]);

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    G = {
      duck: spring(26, 0.25, 0.3, 0.3),
      rx: spring(17, 0.2, 0.2, 0.2),
      rz: spring(17, 0.2, 0.2, 0.2),
      y: spring(20, 0.25, 0.2, 0.2),
      jaw: [spring(24, 0.12, 0.35, 0.5), spring(26, 0.12, 0.35, 0.5)],
      btn: spring(45, 0.12, 0, 0.2),
    };
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    gx: 0,
    gz: 0,
    hop: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    spin: 0,
    duck: 0.12,
    j0: 0.55,
    j1: 0.55,
    btn: 0,
    shake: 0,
    dizzy: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    p0: 0,
    w0: -0.25,
    r0: 0,
    x1: 0,
    y1: 0,
    z1: 0,
    p1: 0,
    w1: 0.25,
    r1: 0,
    gone0: -1,
    gone1: -1,
    goneTo: -1,
    wall: 0,
    burst: -1,
    air: 0,
  });
  const NAMES = ['body', 'head', 'button', 'jaw0', 'jaw1', 'leg0', 'leg1', 'rod0', 'rod1', 'foot0', 'foot1'];
  let P;
  const put = (i, x, z, y = 0, pitch = 0, yaw = sides[i] * 0.25, roll = 0) => {
      P['x' + i] = x;
      P['y' + i] = max(0, y);
      P['z' + i] = z;
      P['p' + i] = pitch;
      P['w' + i] = yaw;
      P['r' + i] = roll;
    },
    jaws = (a, b = a) => {
      P.j0 = a;
      P.j1 = b;
    };
  // Flat on the floor, k = 0..1: one boot sticks out before him, the other behind, and he is sure that nobody can see them.
  const lie = (k, first = k, second = k) => {
    P.y -= (MID - 0.16) * k;
    put(0, 0.12 * first, -1.62 * first, 0.35 * first * (1 - first) * 2, 0.0, mix(-0.25, -0.5, first));
    put(1, -0.12 * second, 1.75 * second, 0.35 * second * (1 - second) * 2, 0, mix(0.25, 0.35, second));
  };
  // A giggle he tries to keep in: 0..1.
  const giggle = (t, k) => {
    P.shake += 0.9 * k;
    P.j0 += 0.15 * k * abs(sin(t * 28));
    P.j1 += 0.15 * k * abs(sin(t * 28 + 1));
    P.btn += 0.09 * k * sin(t * 41);
    P.duck -= 0.13 * k * abs(sin(t * 25));
  };

  function aim({ time: t, phase: k, p, move: m, flash, mode, yaw, reduce, extra }, Q, F) {
    P = Q;
    const { calm } = P,
      f = feel(t, k, p, { extra, reduce, yaw, mode }, 12),
      a = extra.act;
    P.y = 0.02 * sin(t * 2) * calm;
    P.duck += 0.05 * sin(t * 2 + 0.6) * calm;
    jaws(0.55 + 0.05 * sin(t * 2 - 0.5) * calm);
    P.rz = 0.015 * sin(t * 1.1) * calm;
    if (m > 0) walk(t, m, F);
    if (k === 'wind') wind(t, p, F);
    else if (k === 'strike') strike(t, p, F);
    else if (k === 'recover') recover(t, p, F);
    else if (k === 'die') die(t, p, F);
    else if (k === 'act' && { claps, disarmed, surrender, helps }[a])
      ({ claps, disarmed, surrender, helps })[a](t, p, F);
    else if (k === 'notice') {
      const up = beat(p, 0.02, 0.18, 0.42, 0.62),
        oh = ease((p - 0.55) / 0.2);
      P.y += 0.16 * up;
      P.duck -= 0.3 * up;
      jaws(0.55 + 0.35 * up);
      P.btn = -0.06 * up;
      P.rx = -0.08 * up;
      F.mood = p < 0.45 ? 'shock' : 'chuckle';
      F.look = 0.8 * (beat(p, 0.5, 0.6, 0.68, 0.76) - beat(p, 0.72, 0.8, 0.9, 1));
      giggle(t, 0.5 * oh);
    } else if (k === 'laugh') {
      // The whole trap laughs: head pops up and down in the dish, the jaws clap time.
      const ha = f.ha,
        fade = 1 - ease((p - 0.88) / 0.12);
      P.duck = 0.1 + 0.45 * (1 - ha) * fade;
      jaws(0.35 + 0.75 * ha);
      P.hop = 0.16 * ha * fade * calm;
      P.rx = -0.16 * f.back + 0.1 * (1 - f.back);
      P.rz = 0.06 * sin(t * 3.7);
      P.btn = 0.12 * (1 - ha);
      F.mood = f.mood;
      F.up = 0.4 * f.back;
    } else if (k === 'gasp') {
      const up = beat(p, 0, 0.1, 0.6, 1);
      P.duck = mix(P.duck, -0.2, up);
      jaws(mix(0.55, 1.35, up));
      P.btn = -0.12 * up;
      P.y += 0.2 * up;
      P.hop = 0.35 * beat(p, 0, 0.07, 0.09, 0.2);
      F.mood = 'shock';
      F.brow = up;
      F.look = f.look;
    } else if (k === 'panic') {
      // Up, down, up, down: no place to hide.
      const s = 0.5 + 0.5 * sin(t * 9);
      P.duck = mix(-0.05, 0.95, ease(s));
      jaws(0.6 + 0.5 * sin(t * 23), 0.6 + 0.5 * sin(t * 23 + 2));
      for (let i = 0; i < 2; i++) {
        const q = max(0, sin(t * 25 + i * PI));
        put(i, 0, 0, 0.3 * q * calm, 0.25 * q);
      }
      P.rz = 0.05 * sin(t * 25);
      P.shake = 0.4;
      F.mood = f.mood;
      F.look = f.look;
      F.brow = 1;
    } else if (k === 'fume') {
      const up = f.hop / 0.26,
        down = max(0, f.squash * 5.5);
      P.hop = 0.5 * up;
      P.y -= 0.22 * down;
      jaws(0.3 + 0.7 * up);
      P.duck = 0.1 + 0.25 * down;
      P.rx = 0.1;
      F.mood = f.mood;
      F.brow = -0.8;
    } else if (k === 'ouch') {
      const hit = beat(p, -0.02, 0.06, 0.2, 1),
        e = extra.from || 0;
      P.rx = -0.26 * hit * cos(e);
      P.rz += 0.24 * hit * sin(e);
      P.z = -0.25 * hit;
      P.duck = 0.12 + 0.75 * hit;
      jaws(0.55 + 0.6 * hit);
      F.mood = 'stun';
    } else if (k === 'stun') {
      const w = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.15)),
        u = t * 5.2;
      P.rz = 0.15 * sin(u) * w;
      P.rx = 0.13 * cos(u) * w;
      P.x = -0.16 * sin(u) * w;
      P.z = -0.12 * cos(u) * w;
      P.y -= 0.12 * w;
      P.duck = mix(0.12, 0.35 + 0.3 * sin(u * 1.5), w);
      jaws(0.55 - 0.35 * w + 0.25 * sin(u - 1) * w, 0.55 - 0.35 * w - 0.25 * sin(u - 1) * w);
      P.dizzy = w;
      F.mood = p < 0.3 ? 'stun' : 'dazed';
      F.look = sin(u) * w;
      F.up = cos(u) * w;
    } else if (k === 'sleep') {
      lie(1);
      P.duck = 0.9 + 0.08 * sin(t * 1.4);
      jaws(0.02);
      F.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      P.air = 1;
      for (let i = 0; i < 2; i++) put(i, 0, 0.35 * sin(t * 15 + i * PI), 0.3 + 0.2 * sin(t * 15 + i * PI), -0.4);
      jaws(0.7 + 0.5 * sin(t * 19));
      P.duck = 0.6;
      F.mood = f.mood;
    } else if (k === 'idle' && extra.calm && !m) fidget(t, F);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle') P.duck += 0.5 * clamp01(flash);
  }
  // Hurried small steps, a little sideways, both jaws held up like skirts.
  function walk(t, m, F) {
    const v = frame?.go ?? m * WALK,
      a = min(0.62, (v * STAND) / STEP / 2),
      up = min(1, m * 1.4),
      side = 0.32;
    P.ry = side * up; // the nose is turned away, the boots go straight on
    for (let i = 0; i < 2; i++) {
      const u = (((t * STEP + i / 2) % 1) + 1) % 1;
      let z,
        y = 0,
        pitch = 0;
      if (u < STAND) z = a * (1 - (2 * u) / STAND);
      else {
        const s = (u - STAND) / (1 - STAND);
        z = -a * cos(PI * s);
        y = 0.32 * up * sin(PI * s);
        pitch = 0.3 * up * sin(PI * s) * (1 - 2 * s);
      }
      put(i, 0, z, y, pitch, sides[i] * 0.25 + 0.15 * up);
    }
    const q = (t * STEP - STAND / 2) * TAU,
      b = abs(cos(q));
    P.rz -= sides[0] * 0.1 * up * cos(q - 0.3);
    P.x = sides[0] * 0.12 * up * cos(q);
    P.y += 0.07 * up * b;
    P.duck = 0.12 + 0.1 * up * (1 - b);
    jaws(mix(P.j0, 1.05 + 0.14 * sin(q), up), mix(P.j1, 1.05 - 0.14 * sin(q), up));
    F.look = -0.5 * up;
  }

  function wind(t, p, F) {
    // Down goes the dish, clack go the jaws, eyes shut: gone! Nobody here. One giggle, one look, one more giggle. Then he cannot hold it.
    const down = ease((p - 0.03) / 0.09),
      flat = ease((p - 0.1) / 0.035),
      bounce = p > 0.135 ? exp(-(p - 0.135) * 45) * abs(sin((p - 0.135) * 110)) : 0,
      look = ease((p - 0.47) / 0.03) * (1 - ease((p - 0.6) / 0.025)),
      g1 = beat(p, 0.27, 0.33, 0.4, 0.45),
      g2 = beat(p, 0.62, 0.68, 0.72, 0.78),
      load = ease((p - 0.8) / 0.1),
      hang = ease((p - 0.93) / 0.03);
    lie(down, ease((p - 0.02) / 0.08), ease((p - 0.06) / 0.08));
    P.duck = mix(0.12, 0.84, ease((p - 0.06) / 0.08)) - 0.36 * look + 0.24 * hang;
    jaws(mix(0.55, 0.0, flat) + 0.25 * bounce + 0.55 * beat(p, 0.0, 0.05, 0.07, 0.115));
    giggle(t, 0.7 * g1 + g2 + 0.8 * load * (1 - hang));
    P.y -= 0.07 * load;
    P.shake += 0.25 * hang;
    P.btn += 0.08 * load;
    F.mood =
      p < 0.13
        ? 'chuckle'
        : look > 0.4
          ? p < 0.55
            ? 'wink'
            : 'smug'
          : p < 0.8
            ? g1 + g2 > 0.5
              ? 'chuckle'
              : 'sleepy'
            : hang > 0.5
              ? 'manic'
              : 'grit';
    F.look = look * (p < 0.535 ? -0.9 : 0.9);
    F.up = 0.3 * look;
    F.brow = -0.5 * load;
    F.glow = 0.4 * load;
  }
  function strike(t, p, F) {
    // BOO! Through the air with his jaws wide open, head and all.
    const u = clamp01((p - 0.02) / (LAND - 0.02)),
      up = 4 * u * (1 - u),
      kick = 1 - ease(p / 0.06),
      x = max(0, p - LAND),
      clap = clamp01((p - LAND) / (CLAP - LAND)) ** 2,
      after = max(0, p - CLAP),
      ring = p > CLAP ? exp(-after * 16) * cos(after * 60) : 0;
    lie(kick);
    P.gz = LEAP * u;
    P.hop = 1.9 * up;
    P.air = u > 0 && u < 1 ? 1 : 0;
    if (P.air) for (let i = 0; i < 2; i++) put(i, sides[i] * 0.2 * up, (i ? 0.35 : -0.35) * up, 0.35 * up, -0.35 * up);
    P.rx = -0.2 * beat(p, 0, 0.12, 0.2, 0.34) + 0.16 * beat(p, 0.24, LAND, 0.46, 0.6);
    P.y -= 0.42 * beat(p, LAND - 0.02, LAND + 0.04, LAND + 0.06, 0.62);
    P.duck = mix(0.95, -0.15, ease(p / 0.08)) + 0.2 * beat(p, LAND, 0.47, 0.5, 0.6);
    jaws(
      mix(mix(0, 0.75, ease(p / 0.1)) - 0.35 * beat(p, 0.2, 0.36, 0.4, LAND + 0.01), SHUT, clap) -
        (p > CLAP ? 0.1 * abs(ring) : 0),
    );
    P.shake = p > CLAP ? 1.1 * exp(-after * 9) : 0;
    P.btn = -0.1 * max(0, ring);
    F.mood = p < CLAP - 0.01 ? 'bellow' : p < 0.72 ? 'stun' : 'shock';
    F.glow = 0.5 * (1 - ease((p - 0.4) / 0.1));
    F.brow = p > CLAP ? 1 : -1;
  }
  function recover(t, p, F) {
    const r = p * RECOVER;
    P.p = p = r < TIP ? (r / TIP) * 0.33 : 0.33 + (r - TIP) / 6.2; // from here on p is the old clock of the topple
    // The miss: he has himself by both cheeks. No hands. The button is on top of his head, so there is only one way. It throws him all the way home.
    const stuck = 1 - ease((p - CLICK) / 0.008),
      tug = beat(r, 0.3, 0.42, 0.5, 0.56) + 1.3 * beat(r, 0.56, 0.7, 0.8, 0.86),
      pull = span(r, 0.86, 1.2, 0.05),
      idea = span(r, 1.16, 1.5, 0.06),
      rock = beat(r, 1.36, 1.5, 1.52, 1.64),
      back = ease((r - 1.52) / 0.12) * (1 - ease((r - TIP) / 0.16)),
      fly = clamp01((p - CLICK) / (HOMEAT - CLICK)),
      land = max(0, p - HOMEAT),
      dizzy = ease((p - HOMEAT) / 0.02) * (1 - ease((p - 0.75) / 0.04)),
      x = max(0, p - CLICK);
    P.duck = mix(-0.15, 0.12, ease((p - 0.62) / 0.05));
    P.gz = p < HOMEAT ? LEAP : 0;
    P.spin = p < CLICK ? max(0, TOPPLE(p)) : p < HOMEAT ? mix(PI, TAU, ease(fly) * 0.6 + fly * 0.4) : 0;
    P.y = p < CLICK ? 0 : P.y;
    // Pulls left, pulls right; the boots do not know which way.
    P.shake = 0.5 * pull + 0.6 * tug;
    P.rz = 0.2 * pull * sin((r - 0.86) * 37);
    P.x = 0.16 * pull * sin((r - 0.86) * 37);
    P.rx = 0.26 * rock - 0.2 * back - 0.05 * tug;
    P.y -= 0.22 * rock - 0.1 * tug;
    if (p < CLICK) P.duck += 0.12 * tug + 0.1 * rock;
    if (pull > 0.1 && r < TIP)
      for (let i = 0; i < 2; i++)
        put(i, 0, 0, 0.3 * pull * max(0, sin((r - 0.86) * 37 + (i ? PI : 0))), 0, sides[i] * 0.25);
    P.btn = 0.05 * (p > 0.4 && p < CLICK ? 1 : 0) - 0.05 * idea;
    if (P.spin > 0.2)
      for (let i = 0; i < 2; i++) {
        const w = ease((P.spin - 0.2) / 0.8) * (1 - ease((fly - 0.55) / 0.4)),
          s = sin(p * 230 + i * PI);
        put(i, 0, (0.55 * s + 0.1) * w, (0.05 + 0.3 * abs(s)) * w, -0.7 * s * w);
      }
    const flop = p > CLICK ? exp(-x * 26) * sin(x * 95) : 0;
    jaws(
      mix(0.12, SHUT, stuck) -
        0.25 * flop * (1 - stuck) +
        0.45 * ease((p - 0.72) / 0.1) -
        (r < TIP ? 0.2 * tug * (0.85 + 0.15 * sin(r * 130)) + 0.05 * pull * abs(sin(r * 37)) : 0),
    );
    if (p >= CLICK && p < HOMEAT) {
      P.air = 1;
      P.hop = 2.3 * 4 * fly * (1 - fly);
    }
    if (p >= HOMEAT) {
      P.y -= 0.45 * exp(-land * 30) * cos(land * 60);
    }
    P.rz += 0.13 * sin(p * 60) * dizzy;
    if (p >= CLICK) P.rx = 0.1 * cos(p * 60) * dizzy;
    P.dizzy = dizzy;
    F.mood =
      r < 0.28
        ? 'shock'
        : r < 1.18
          ? tug > 0.4 || pull > 0.4
            ? 'grit'
            : 'stun'
          : r < 1.34
            ? 'shock'
            : r < TIP
              ? 'manic'
              : p < 0.41
                ? 'stun'
                : p < CLICK
                  ? 'grit'
                  : p < HOMEAT
                    ? 'haha'
                    : p < 0.75
                      ? 'dazed'
                      : p < 0.88
                        ? 'chatter'
                        : 'smug';
    F.look = (r < 0.3 ? sin(r * 21) : 0) + 0.9 * sin(p * 60) * dizzy;
    F.up = 0.95 * idea + 0.5 * cos(p * 60) * dizzy;
    F.brow = p < 0.3 ? 0.8 : 0;
  }
  // Second trick: castanets. Three claps with his head well down, and on the last one he turns all the way round.
  function claps(t, p, F) {
    const T0 = [0.2, 0.36, 0.52],
      end = 0.8;
    let c = 0,
      open = 0;
    for (const s of [...T0, end]) {
      c += p > s ? exp(-(p - s) * 40) * cos((p - s) * 120) : 0;
      open += beat(p, s - 0.13, s - 0.05, s - 0.045, s);
    }
    const tw = clamp01((p - 0.57) / 0.2),
      hop = 4 * tw * (1 - tw),
      close = (s) => clamp01((p - s + 0.045) / 0.045) ** 2;
    let j = 0.3;
    for (const s of [...T0, end]) {
      const shut = p < s + 0.06 ? close(s) : 1 - ease((p - s - 0.06) / 0.05);
      if (abs(p - s) < 0.13) j = max(j, mix(0.3, 1.66, shut));
    }
    jaws(mix(0.55, j, ease(p / 0.08) * (1 - ease((p - 0.93) / 0.07))) - 0.12 * max(0, -c));
    P.duck = 0.9 * ease(p / 0.08) * (1 - ease((p - 0.88) / 0.08));
    P.hop = 1.1 * hop;
    P.ry = TAU * ease(tw);
    P.air = hop > 0 ? 1 : 0;
    P.shake = 0.5 * max(0, c);
    P.y -= 0.18 * open * (1 - hop) + 0.25 * beat(p, 0.76, 0.79, 0.81, 0.9);
    for (let i = 0; i < 2; i++) {
      const s = beat(p, T0[i] - 0.1, T0[i] - 0.05, T0[i] - 0.04, T0[i]);
      if (!P.air) put(i, 0, 0, 0.3 * s, 0.2 * s);
    }
    F.mood = p < 0.12 ? 'smug' : p < 0.57 ? 'manic' : p < 0.86 ? 'haha' : 'smug';
    F.glow = 0.3 * max(0, c);
  }
  // One pin, one jaw. With the other he still claps, and slaps his own cheek with it. Then that one goes too, and lands standing up.
  function disarmed(t, p, F) {
    const [A, B] = LOST,
      one = p >= A,
      two = p >= B,
      h1 = one ? exp(-(p - A) * 38) * min(1, (p - A) * 70) : 0,
      h2 = two ? exp(-(p - B) * 38) * min(1, (p - B) * 70) : 0,
      look = span(p, 0.15, 0.24, 0.02),
      tough = ease((p - 0.27) / 0.04) * (1 - ease((p - B) / 0.01)),
      slap = 0.42,
      s = max(0, p - slap),
      sl = p > slap ? exp(-s * 30) : 0,
      low = ease((p - 0.63) / 0.08);
    P.gone0 = one ? (p - A) * 7 : -1;
    P.gone1 = two ? (p - B) * 7 : -1;
    jaws(p < A + 0.03 ? SHUT : 0.5, mix(mix(SHUT, 0.45, ease((p - A - 0.01) / 0.06)), 0.85, tough));
    if (!two && p > 0.33)
      P.j1 = mix(
        P.j1 - 0.55 * beat(p, 0.34, 0.38, 0.385, slap),
        SHUT + 0.04,
        clamp01((p - slap + 0.03) / 0.03) ** 2 * (1 - ease((p - slap - 0.03) / 0.05)),
      );
    P.duck = -0.1 * (1 - ease(p / 0.15)) + 0.12 + 0.5 * (h1 + h2) + 0.1 * tough + 0.45 * low;
    P.rz = -0.2 * h1 + 0.2 * h2 - 0.16 * sl;
    P.x = 0.2 * h1 - 0.2 * h2 + 0.14 * sl;
    P.y -= 0.16 * (h1 + h2 + sl) + 0.14 * low;
    P.ry = -0.25 * look;
    P.shake = 0.4 * (h1 + h2) + 0.2 * low * (1 - ease((p - 0.8) / 0.1));
    const see = span(p, 0.6, 0.72, 0.02),
      tap = beat(p, 0.8, 0.82, 0.83, 0.85) + beat(p, 0.87, 0.89, 0.9, 0.92);
    P.btn =
      0.16 * tap + 0.16 * beat(p, 0.935, 0.955, 0.965, 0.98) + 0.07 * abs(sin(p * 210)) * span(p, 0.745, 0.785, 0.015); // it rattles under his look
    P.duck += 0.06 * beat(p, 0.935, 0.955, 0.965, 0.98);
    P.duck += 0.12 * tap; // presses his button. Nothing left to open
    F.look = -0.95 * look + 0.5 * see;
    F.up = -0.5 * look - 0.4 * see + 0.9 * span(p, 0.77, 0.93, 0.02);
    F.mood =
      p < A
        ? 'grit'
        : h1 > 0.4 || h2 > 0.4 || sl > 0.3
          ? 'stun'
          : p < 0.24
            ? 'shock'
            : p < 0.29
              ? 'dazed'
              : p < slap
                ? 'smug'
                : p < B
                  ? 'angry'
                  : p < 0.64
                    ? 'shock'
                    : p < 0.77
                      ? 'dazed'
                      : 'sleepy';
    F.brow = tough ? -0.5 : 0.9;
  }
  // The best hiding place he ever had: his own jaw, standing in front of him. Both boots stick out. Then one eye comes round the side.
  function surrender(t, p, F) {
    P.gone0 = P.gone1 = 9;
    const down = ease((p - 0.01) / 0.07) * (1 - ease((p - 0.72) / 0.14)),
      hid = ease((p - 0.03) / 0.07),
      peek = ease((p - 0.42) / 0.09),
      out = ease((p - 0.72) / 0.12),
      flinch = beat(p, 0, 0.03, 0.05, 0.12),
      again = beat(p, 0.6, 0.63, 0.66, 0.71);
    // He goes round it on his two boots: a lean first, then two small steps.
    P.y -= 0.62 * down;
    P.duck = mix(0.62, 0.95, hid * down) - 0.45 * out - 0.35 * peek * (1 - out) * (1 - again) + 0.1 * flinch;
    const bout = 0.25 + beat(p, 0.1, 0.12, 0.18, 0.2) + beat(p, 0.27, 0.29, 0.35, 0.38);
    P.shake = 1.25 * down * bout * (1 - ease((p - 0.38) / 0.05)) + 0.8 * again;
    const bump = beat(p, 0.53, 0.542, 0.546, 0.565);
    P.wall = min(1, P.shake + 0.9 * bump);
    P.shake += 0.7 * bump;
    /* he leans on it too hard, and it rattles */ P.btn =
      0.09 * sin(t * 62) * P.wall + 0.15 * beat(p, 0.945, 0.96, 0.965, 0.985);
    P.duck += 0.05 * sin(t * 62 - 2) * P.wall;
    const lean = peek * (1 - 0.5 * again) * (1 - out);
    P.x = 0.95 * peek * (1 - 0.5 * again * (1 - out)) + 1.65 * ease((p - 0.72) / 0.19);
    P.rz = -0.1 * lean;
    P.ry = -0.12 * lean;
    P.z = -0.35 * down;
    // Boots out left and right of the wall. Then the far one follows, and two small steps bring him round it.
    const step = (i, from, list) => {
      let x = from,
        y = 0;
      for (const [a, to] of list) {
        const u = ease((p - a) / 0.055);
        x = mix(x, to, u);
        y += 0.8 * u * (1 - u);
      }
      put(i, x, 0, y, 0, sides[i] * mix(0.9, 0.25, ease((p - (i ? 0.71 : 0.765)) / 0.055)));
    };
    step(1, 0, [
      [0.02, 0.85],
      [0.71, 1.45],
      [0.82, 2.6],
    ]);
    step(0, 0, [
      [0.05, -0.8],
      [0.4, 0.25],
      [0.765, 1.2],
      [0.875, 2.6],
    ]);
    F.look =
      lean > 0.4
        ? 0.9 * (span(p, 0.53, 0.6, 0.02) - span(p, 0.66, 0.73, 0.02))
        : -0.4 * out * (1 - ease((p - 0.9) / 0.06));
    F.up = 0.2 * peek;
    F.brow = 1.2;
    F.mood = p < 0.03 ? 'shock' : p < 0.43 ? 'stun' : again > 0.4 ? 'shock' : p < 0.9 ? 'dazed' : 'sleepy';
  }
  // Later: the safety net. Flat and open; somebody small drops in; his jaws close like two hands, and he tips him out on his feet.
  function helps(t, p, F) {
    lie(1);
    P.goneTo = p;
    const in0 = DROP,
      x = p - in0,
      dip = x > 0 ? exp(-x * 14) * cos(x * 42) : 0,
      hold = ease((p - in0 - 0.02) / 0.08) * (1 - ease((p - 0.6) / 0.1)),
      tip = ease((p - 0.54) / 0.1) * (1 - ease((p - 0.8) / 0.12)),
      wait = beat(p, 0.05, 0.12, 0.18, in0);
    P.btn = 0.16 * ease(x / 0.01) * (1 - ease((p - HOPS) / 0.02));
    P.duck = 0.5 + 0.4 * dip + 0.3 * hold - 0.15 * wait;
    jaws(
      0.16 + 0.1 * wait + 0.78 * hold - 0.1 * dip * (x > 0 ? 1 : 0),
      0.16 + 0.1 * wait + 0.78 * hold - 0.1 * dip * (x > 0 ? 1 : 0),
    );
    P.j1 = mix(P.j1, 0.02, tip);
    P.rz = -0.13 * tip;
    P.y += 0.16 * tip;
    F.mood = p < in0 ? 'idle' : p < 0.34 ? 'wink' : p < 0.8 ? 'chuckle' : 'sleepy';
    F.up = 0.95 * wait + 0.8 * hold * (1 - tip) - 0.3 * tip;
    F.look = 0.85 * tip;
    F.brow = 0.9;
  }
  function die(t, p, F) {
    const q = min(p, BURST),
      jerk = [0.09, 0.18, 0.27].reduce((s, a) => s + (q > a ? exp(-(q - a) * 28) * cos((q - a) * 90) : 0), 0),
      w = ease(q / BURST);
    P.burst = p > BURST ? (p - BURST) * 2 : -1;
    P.duck = 0.12 + 0.5 * jerk - 0.3 * w ** 3;
    jaws(0.55 + 0.7 * abs(jerk) + 0.3 * w ** 3);
    P.rz = 0.12 * jerk;
    P.hop = 0.15 * max(0, jerk);
    P.btn = -0.12 * w ** 2;
    P.shake = 0.9 * w * w;
    F.mood = p < 0.09 ? 'stun' : p < BURST ? 'shock' : 'ko';
    F.brow = 1;
    F.glow = p > BURST ? 0 : w;
  }
  function fidget(t, F) {
    const hide = now(t, 8.4, 3.2, 0.5),
      itch = now(t, 8.4, 3.0, 4.7),
      tell = now(t, 8.4, 0.45, 4.2);
    if (hide >= 0) {
      // Practice. In the dish, eyes shut, count to two. Did it work? No. Yes?
      const d = ease(hide / 0.08) * (1 - ease((hide - 0.9) / 0.1)),
        look = span(hide, 0.42, 0.62, 0.03),
        g = span(hide, 0.66, 0.86, 0.04);
      const cnt = beat(hide, 0.15, 0.17, 0.18, 0.215) + beat(hide, 0.27, 0.29, 0.3, 0.335);
      P.duck = mix(P.duck, 0.95, d) - 0.35 * look;
      P.y -= 0.42 * d;
      jaws(mix(P.j0, 0.08, d) + 0.42 * cnt);
      P.btn += 0.14 * cnt;
      /* one, two */ {
        const lean = span(hide, 0.42, 0.51, 0.03) - span(hide, 0.53, 0.62, 0.03);
        P.x -= 0.16 * lean;
        P.rz += 0.05 * lean;
      }
      giggle(t, 0.8 * g);
      F.mood = d < 0.5 ? 'smug' : look > 0.4 ? (hide < 0.52 ? 'wink' : 'smug') : g > 0.4 ? 'chuckle' : 'sleepy';
      F.look = look * (hide < 0.52 ? -0.9 : 0.9);
    } else if (itch >= 0) {
      // One jaw claps by itself. He watches it. It stops. He looks away, and it claps.
      const c = [0.1, 0.17, 0.62, 0.69]
          .map((s) => beat(itch, s - 0.045, s - 0.005, s + 0.005, s + 0.04))
          .reduce((a, b) => a + b, 0),
        eye = span(itch, 0.24, 0.5, 0.03),
        away = span(itch, 0.52, 0.66, 0.02),
        back = span(itch, 0.72, 0.9, 0.03);
      P.j1 += 0.95 * c;
      P.rz += 0.04 * c;
      F.look = 0.95 * eye - 0.9 * away + 0.95 * back;
      F.up = -0.25 * (eye + back);
      P.ry = 0.14 * eye - 0.12 * away + 0.14 * back;
      F.mood = eye > 0.4 ? 'sniff' : away > 0.4 ? 'smug' : back > 0.4 ? 'shock' : 'idle';
      F.brow = 0.5 * back;
      P.duck += 0.15 * back;
    } else if (tell >= 0) P.j1 += 0.13 * beat(tell, 0.1, 0.22, 0.28, 0.42) + 0.2 * beat(tell, 0.5, 0.62, 0.7, 0.9); // it already itches, a little
  }

  // ---- numbers into joints
  const q = new T.Quaternion(),
    e = new T.Euler(),
    hip = V(),
    v = V(),
    ank = V(),
    DOWN = V(0, 1, 0),
    SOLE = [
      [0.68, -0.7],
      [0.68, 0.7],
      [0.48, 1.1],
    ].flatMap(([x, z]) => [V(x, -ANKLE, z), V(-x, -ANKLE, z)]);
  function apply(P, s) {
    const { t, calm } = P,
      sh = P.shake * calm * 0.05,
      body = J.body,
      all = J.all;
    for (const n of NAMES) J[n].scale.setScalar(1);
    // The whole toy: hops, and rolls over on his outline.
    const a = P.spin;
    all.rotation.set(-a, 0, 0);
    if (a) {
      const h = P.air ? mix(high(PI), high(0), clamp01((a - PI) / PI)) : high(a),
        far = P.air ? mix(-ROLL[180], -LEAP, clamp01((a - PI) / PI)) : -rolled(a);
      v.set(0, -CORE, 0).applyQuaternion(q.setFromEuler(all.rotation));
      all.position.set(P.gx, h + P.hop + v.y, P.gz + far + v.z);
    } else all.position.set(P.gx, P.hop, P.gz);
    body.rotation.set(
      P.rx + s * G.rx.x + sh * 0.35 * sin(t * 97),
      P.ry + sh * 0.3 * sin(t * 71),
      P.rz + s * G.rz.x + sh * 0.4 * sin(t * 83),
      'YXZ',
    );
    body.position.set(P.x + sh * sin(t * 89), max(0.2, MID + P.y + s * G.y.x), P.z + sh * 0.6 * sin(t * 61));
    const duck = max(-0.24, min(1, P.duck + s * G.duck.x));
    J.head.position.set(0, UP - DUCK * duck, 0);
    J.head.rotation.set(0, 0, sh * 0.5 * sin(t * 63));
    J.button.position.set(0, TALL - max(a > 2 ? 0 : -0.12, min(PRESS, P.btn + s * G.btn.x)), 0);
    J.button.rotation.set(0, 0, 0);
    // The jaws stop on his cheeks, on the floor, or against each other's teeth when he has ducked.
    for (let i = 0; i < 2; i++) {
      const j = J['jaw' + i],
        side = sides[i],
        y = body.position.y + PIN[1] + side * PIN[0] * sin(body.rotation.z),
        floor0 = a || P.air ? -0.3 : -Math.asin(clamp01((y - 0.2) / (REACH + 0.35))) - side * body.rotation.z;
      let g = max(P['j' + i] + s * G.jaw[i].x, floor0);
      g = min(g, SHUT);
      j.position.set(side * PIN[0], PIN[1], 0);
      j.rotation.set(0, 0, side * g);
    }
    // Legs: a boot, a rod at the ankle, a sleeve at the hip that slides on it.
    for (let i = 0; i < 2; i++) {
      hip
        .set(sides[i] * HIP[0], HIP[1], (i ? 1 : -1) * HIP[2])
        .applyQuaternion(q.setFromEuler(body.rotation))
        .add(body.position);
      e.set(P['p' + i], P['w' + i], P['r' + i], 'YXZ');
      q.setFromEuler(e);
      let low = 0;
      for (const c of SOLE) low = min(low, v.copy(c).applyQuaternion(q).y);
      ank.set(sides[i] * STANCE + P['x' + i], P['y' + i] - low, P['z' + i]);
      v.subVectors(hip, ank);
      const d = v.length();
      if (d > 1.44) ank.addScaledVector(v, (d - 1.44) / d);
      J['foot' + i].position.copy(ank);
      J['foot' + i].quaternion.copy(q);
      q.setFromUnitVectors(DOWN, v.normalize());
      J['leg' + i].position.copy(hip);
      J['leg' + i].quaternion.copy(q);
      J['rod' + i].position.copy(ank);
      J['rod' + i].quaternion.copy(q);
    }
    if (!frame || frame.plain) return;
    little(P);
    pieces(P);
    live.dizzy = P.dizzy;
  }
  // Somebody small: falls onto the button, looks over the teeth of both jaws, slides down the lowered one, shakes himself and hops off.
  const L = new T.Matrix4(),
    on = V(),
    jw = V(),
    Y = V(0, 1, 0);
  function little(P) {
    const c = J.chum,
      p = P.goneTo;
    c.visible = p > 0.1 && p < 0.985;
    if (!c.visible) {
      c.position.set(0, 1, 0);
      return;
    }
    on.set(0, KNOB + 0.36, 0).applyMatrix4(frame.loose.where('button', L));
    frame.loose.where('jaw1', L);
    let turn = 0,
      roll = 0,
      sq = 0;
    const s = (p - DROP) * 4;
    if (p < DROP) {
      c.position.copy(on);
      c.position.y += 12 * s * s - 2 * s;
      sq = -0.1;
      roll = 0.5 * s;
    } else if (p < HOPS) {
      const b =
        s < 0.42
          ? 0.55 * 4 * (s / 0.42) * (1 - s / 0.42)
          : s < 0.66
            ? 0.2 * 4 * ((s - 0.42) / 0.24) * (1 - (s - 0.42) / 0.24)
            : 0;
      c.position.copy(on);
      c.position.y += b;
      sq = 0.2 * (exp(-s * 16) + 0.5 * exp(-abs(s - 0.42) * 20));
      const see = span(p, 0.41, 0.55, 0.02);
      turn = 0.9 * see * sin((p - 0.41) * 50);
      sq -= 0.1 * see;
    } else {
      const u = clamp01((p - HOPS) / 0.05),
        d = clamp01((p - HOPS - 0.05) / 0.07) ** 1.4,
        w = clamp01((p - HOPS - 0.12) / (OFF - HOPS - 0.12));
      jw.set(mix(0.75, 2.35, d), 0.62, 0).applyMatrix4(L);
      c.position.lerpVectors(on, jw, u);
      c.position.y += 0.9 * 4 * u * (1 - u);
      roll = -0.13 * u - 0.25 * d * (1 - w);
      if (w > 0) {
        c.position.lerpVectors(jw, on.set(4.75, 0.38, 0.4), w);
        c.position.y += 0.3 * 4 * w * (1 - w);
      }
      const x = max(0, p - OFF),
        sh = beat(p, 0.76, 0.79, 0.84, 0.88),
        go = clamp01((p - 0.9) / 0.075);
      sq = 0.2 * exp(-x * 60) * (x > 0 ? 1 : 0) + 0.12 * beat(p, 0.88, 0.895, 0.9, 0.915);
      turn =
        0.9 * ease(x / 0.05) - 1.6 * ease((p - 0.72) / 0.05) * (1 - ease((p - 0.86) / 0.04)) + 0.5 * sh * sin(P.t * 34);
      roll += 0.16 * sh * cos(P.t * 34);
      c.position.y += 4 * 0.9 * go * (1 - go) + 0.4 * abs(sin(roll)) * w;
      c.position.x += 1.3 * go;
    }
    c.quaternion.setFromAxisAngle(Y, turn);
    c.rotateZ(roll);
    c.scale
      .set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6)
      .multiplyScalar(ease((p - 0.1) / 0.02) * (1 - ease((p - 0.965) / 0.02)) + 1e-4);
    c.position.y -= 0.36 * sq;
  }
  // A fallen jaw: the first lies where it stops rolling, the second lands on its straight edge and stays standing, a wall just for him.
  const M = new T.Matrix4(),
    N = new T.Matrix4(),
    stand = new T.Quaternion().setFromRotationMatrix(M.makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0))),
    p0 = V(),
    q0 = new T.Quaternion(),
    s0 = V();
  const THROW = {
    body: [0, 4, -1.5],
    head: [0.8, 13, 2.5],
    button: [-1, 18, 4],
    jaw0: [-6, 9, 1],
    jaw1: [6, 10, -1],
    leg0: [-3, 5, -4],
    leg1: [3, 6, 3],
    rod0: [-4, 7, 2],
    rod1: [4, 6, -2],
    foot0: [-3, 7, 5],
    foot1: [2.6, 8, 5.4],
  };
  function pieces(P) {
    if (P.gone0 >= 0)
      frame.loose.fly(
        'jaw0',
        frame.leaving('jaw0', { phase: 'act', p: LOST[0] - 1e-4, extra: { act: 'disarmed' } }, ['jaw0']).jaw0,
        { v: [-2.6, 9, 2.2], spin: [1.5, 0.6, 6] },
        P.gone0,
      );
    if (P.gone1 >= 0) {
      const f = frame.leaving('jaw1', { phase: 'act', p: LOST[1] - 1e-4, extra: { act: 'disarmed' } }, ['jaw1']).jaw1,
        T1 = 0.72,
        u = clamp01(P.gone1 / T1),
        x = max(0, P.gone1 - T1),
        rock = exp(-x * 3.2) * sin(x * 13) * 0.3 * (x > 0 ? 1 : 0) + 0.035 * sin(P.t * 62 - 2.5) * P.wall * P.calm;
      f.decompose(p0, q0, s0);
      const j = J.jaw1;
      p0.lerp(v.set(WALL[0], 0.32, WALL[1]), u);
      p0.y += 4 * 2.6 * u * (1 - u) + 0.17 * abs(sin(rock));
      q0.slerp(stand, ease(u));
      if (rock) q0.premultiply(q.setFromAxisAngle(v.set(1, 0, 0), rock));
      M.compose(p0, q0, s0.set(1, 1, 1));
      M.premultiply(N.copy(frame.loose.where('body')).invert());
      M.decompose(j.position, j.quaternion, j.scale);
    }
    if (P.burst >= 0) {
      const f = frame.leaving('burst', { phase: 'die', p: BURST - 1e-4 }, NAMES);
      NAMES.forEach((n, i) =>
        frame.loose.fly(
          n,
          f[n],
          {
            v: THROW[n],
            spin: [4 * sin(i * 2.3 + 1), 3 * sin(i * 4.1), 6 * cos(i * 1.7)].map((x) => x * (n === 'body' ? 0.2 : 1)),
          },
          P.burst,
        ),
      );
    }
  }

  let frame = null;
  const f0 = makeFrame(me, { fresh, aim, apply, names: NAMES });
  frame = f0;
  // ---- time passes
  const was = V(),
    vel = V(),
    acc = V();
  let seen = 0,
    winks = 0;
  const emit = (name, node, o) => me.fx?.emit?.(name, { on: node ? J[node] : me.root, ...o });
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const P = frame.P,
        k = P.calm;
      frame.travel(dt);
      acc.copy(J.body.position).add(J.all.position).sub(was).divideScalar(dt);
      v.copy(acc);
      acc
        .sub(vel)
        .divideScalar(max(dt, 1 / 60))
        .clampLength(0, 160)
        .multiplyScalar(k);
      vel.copy(v);
      was.copy(J.body.position).add(J.all.position);
      if (seen++ < 2 || P.burst >= 0 || P.spin) acc.set(0, 0, 0);
      run(G.duck, dt, P.duck, acc.y * 0.05);
      run(G.rx, dt, P.rx, -acc.z * 0.02);
      run(G.rz, dt, P.rz, acc.x * 0.02);
      run(G.y, dt, P.y);
      G.jaw.forEach((s, i) => run(s, dt, P['j' + i], -acc.y * 0.12));
      run(G.btn, dt, P.btn, acc.y * 0.12);
      events();
      const b = floor(((frame.S.time ?? 0) + 0.7) / 3.3);
      if (b !== winks) {
        winks = b;
        if (frame.S.phase === 'idle') me.face.blink();
      }
    }
    me.face.tick(dt);
  }
  const events = () =>
    frame.moments((k, a, over) => {
      const dust = (x, z, n = 5, r = 0.24) => emit('puff', null, { x, y: 0.05, z, n, r, speed: 1.6 }),
        clack = (z = 0) => {
          emit('clink', 'head', { at: [0, 1.5, 1.2], dir: [0, 0.3, 1], r: 0.8 });
          emit('sparks', 'head', { at: [0, 2.3, z], dir: [0, 1, 0.4], n: 18, speed: 5 });
        };
      if (k === 'wind' && over(0.135)) {
        dust(3.2, 0);
        dust(-3.2, 0);
      }
      if (k === 'strike') {
        if (over(LAND)) {
          emit('slam', null, { x: 0, y: 0, z: LEAP, r: 1.6, cracks: true, star: true });
          dust(0, LEAP, 8);
        }
        if (over(CLAP)) clack();
      }
      if (k === 'recover') {
        if (over(0.39)) dust(0, LEAP - 2.6, 8);
        if (over(0.455)) emit('clink', 'button', { at: [0, KNOB, 0], dir: [0, 1, 0], r: 0.5 });
        if (over(CLICK)) {
          emit('clink', 'button', { at: [0, KNOB, 0], dir: [0, 1, 0], r: 0.9 });
          emit('sparks', 'body', { at: [0, 1.8, 0], n: 14, speed: 5 });
        }
        if (over(HOMEAT)) {
          emit('slam', null, { x: 0, y: 0, z: 0, r: 1.5, cracks: false, star: true });
          dust(3, 0);
          dust(-3, 0);
        }
      }
      if (a === 'helps') {
        if (over(DROP)) emit('puff', 'button', { at: [0, KNOB, 0], n: 5, r: 0.2, speed: 1.4 });
        if (over(OFF)) dust(4.7, 0.4, 4, 0.18);
      }
      if (a === 'claps') for (const s of [0.2, 0.36, 0.52, 0.8]) if (over(s)) clack();
      if (a === 'disarmed') {
        LOST.forEach((s, i) => {
          if (over(s)) {
            const x = sides[i] * PIN[0];
            emit('clink', null, { x, y: 1.7, z: 1.9, dir: [sides[i], 0.2, 1], r: 0.6 });
            emit('chips', null, { x, y: 1.7, z: 1.9, n: 6, colors: ['brass', 'blue'] });
          }
        });
        if (over(LOST[1] + 0.103)) dust(WALL[0], WALL[1], 7);
        if (over(0.42)) emit('clink', 'head', { at: [1.2, 1.4, 0.4], dir: [1, 0, 0.5], r: 0.6 });
      }
      if (k === 'die') {
        [0.09, 0.18, 0.27].forEach(
          (s, i) =>
            over(s) &&
            emit('sparks', 'body', {
              at: [
                [1.5, 0.8, 1],
                [-1.5, 0.9, 1],
                [0, 1, 1.5],
              ][i],
              n: 14,
              speed: 5,
            }),
        );
        if (over(BURST))
          emit('blast', null, { x: 0, y: 2.6, z: 0, r: 1.5, colors: ['red', 'blue', 'yellow', 'brass'] });
      }
    });
  frame.pose(frame.S);
  void TAU;
  return {
    pose: frame.pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 2.4 * z * power;
      G.rz.v -= 2.4 * x * power;
      G.duck.v += 4 * power;
      for (const j of G.jaw) j.v += 5 * power;
    },
  };
}
