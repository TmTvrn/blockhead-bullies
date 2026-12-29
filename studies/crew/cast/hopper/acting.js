// How the hopper moves. Jumps first and thinks on the way down.
//   numbers.js, times.js     places, and when what happens
//   pose.js, clips-*.js      a clip writes the pose of this moment: plain numbers
//   joints.js, legs.js       put the pose onto his joints
//   cues.js                  effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets time pass. All that one hopper remembers is in `him`; the files keep nothing themselves, because two of them can live at once.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { now } from '../../../../game/src/actors/kit/curves.js';
import { tween } from '../../kit/fall.js';
import { sadMouth } from '../../kit/sadmouth.js';
import { makeSeam } from '../../kit/seam.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { Sway, pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { die, surrender } from './clips-end.js';
import { helps } from './clips-helps.js';
import { dizzy, gasp, held, ouch, panic, thrown } from './clips-hurt.js';
import { fidget, fume, laugh, notice, sleep, walk } from './clips-idle.js';
import { recover, strike, wind } from './clips-jump.js';
import { bringHome, fire, lameRecover, lameStrike, lameWind, pullBack } from './clips-kick.js';
import { disarmed, limp } from './clips-pins.js';
import { cues, feet } from './cues.js';
import { apply, cornersOf } from './joints.js';
import { PACE, TAU } from './numbers.js';
import { LEG, fade, fresh, lame } from './pose.js';
import { HEAD, OVER, TOTAL } from './times.js';
const { PI, abs, exp, floor, hypot, max, min, round, sin } = Math;

export const CARD = {
  name: 'Hopper',
  line: 'Jumps first and thinks on the way down.',
  weapon:
    'Rams his piston legs together notch by notch and shoots out of the picture. Watch the shadow: where it stops, he lands. Up close one leg fires like a cannon.',
  tool: 'Knock the brass pin out of his knee while he crouches: the leg stays standing without him. He hops on the other one until that pin jumps out too.',
  helps:
    'A foot pump, with a dent in one leg and an odd bolt for a knee pin: he blows up the ball a little one sits on. And once more, just for himself.',
  size: [2.6, 3.0, 10.5],
};
export const REEL = {
  'Boing!': [
    ['notice', TOTAL.notice],
    ['wind', TOTAL.wind],
    ['strike', TOTAL.strike],
    ['recover', TOTAL.recover],
  ],
  'Kick!': [
    ['wind', TOTAL.kickwind, { mode: 'kick' }],
    ['strike', TOTAL.kickstrike, { mode: 'kick' }],
    ['recover', TOTAL.kickrecover, { mode: 'kick' }],
  ],
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['act', TOTAL.fidget, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', TOTAL.laugh]],
  Gasp: [['gasp', TOTAL.gasp]],
  Panic: [['panic', TOTAL.panic]],
  Punched: [['ouch', TOTAL.ouch, { hit: 1 }]],
  Dizzy: [['stun', TOTAL.stun, { hit: 1 }]],
  Disarmed: [['act', TOTAL.disarmed, { hit: 1, extra: { act: 'disarmed' } }]],
  Surrender: [['act', TOTAL.surrender, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', TOTAL.helps, { extra: { act: 'helps' } }],
    ['act', TOTAL.helps, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', TOTAL.die, { hit: 1 }]],
};

// At rest the knees stand outwards, like a frog's; every other clip starts from there and comes back to it. KNEES = how far each leg turns about
// its line from hip to ankle, SINK = how much shorter the rods are, so that the knee has somewhere to go. The boots do not notice.
const KNEES = 0.64,
  SINK = 0.42;
const always = () => 1,
  never = () => 0,
  leaves = (to) => (u) => 1 - tween(u, 0, to),
  returns = (from, to) => (u) => tween(u, from, to),
  between = (out, from, to) => (u) => max(1 - tween(u, 0, out), tween(u, from, to));
// Which clip plays, how many seconds its 0..1 are, and how much of the frog is in it.
const CLIPS = {
    notice: [notice, TOTAL.notice, always],
    wind: [wind, TOTAL.wind, leaves(0.24)],
    strike: [strike, TOTAL.strike, never],
    recover: [recover, TOTAL.recover, returns(OVER + 0.5, OVER + 0.86)],
    kickwind: [pullBack, TOTAL.kickwind, leaves(0.24)],
    kickstrike: [fire, TOTAL.kickstrike, never],
    kickrecover: [bringHome, TOTAL.kickrecover, returns(1.74, 2.02)],
    lamewind: [lameWind, TOTAL.kickwind, leaves(0.24)],
    lamestrike: [lameStrike, TOTAL.kickstrike, never],
    lamerecover: [lameRecover, TOTAL.kickrecover, returns(1.74, 2.02)],
    laugh: [laugh, TOTAL.laugh, always],
    gasp: [gasp, TOTAL.gasp, between(0.1, 0.78, 0.98)],
    panic: [panic, TOTAL.panic, between(0.12, 1.2, 1.4)],
    ouch: [ouch, TOTAL.ouch, always],
    stun: [dizzy, TOTAL.stun, between(0.3, 2.2, 2.58)],
    die: [die, TOTAL.die, leaves(0.14)],
    sleep: [sleep, 1, never],
    fume: [fume, 5, never],
    held: [held, 1, never],
    thrown: [thrown, 1, never],
    disarmed: [disarmed, TOTAL.disarmed, leaves(0.14)],
    surrender: [surrender, TOTAL.surrender, never],
    helps: [helps, TOTAL.helps, always],
    fidget: [fidget, TOTAL.fidget, between(0.3, 9.0, 9.5)],
  },
  NOTHING = [never, 1, never];

// Everything one hopper is and remembers.
function makeHim(me) {
  const J = me.joints,
    names = Object.keys(J).filter((n) => n !== 'all' && n !== 'key' && !n.startsWith('spare'));
  return {
    me,
    J,
    lights: me.lights,
    props: me.props, // the pump, see pump.js
    live: (me.live = { dizzy: 0, jetL: 0, jetR: 0 }),
    names, // the joints he moves himself
    home: Object.fromEntries(names.map((n) => [n, J[n].position.toArray()])),
    corners: cornersOf(J),
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    // Springs: how far each part is off the pose right now.
    springs: {
      rx: spring(7.5, 0.13, 0.22, 0.5),
      rz: spring(9, 0.2, 0.25, 0.2),
      h: spring(17, 0.24, 0.2, 0.35),
      pad: spring(26, 0.14, 0.3, 0.35),
      L0: spring(24, 0.18, 0.25, 0.3),
      L1: spring(22, 0.18, 0.25, 0.3),
      rat: spring(38, 0.12, 0.3, 0.12),
    },
    // Where things are right now, worked out by joints.js and legs.js: each joint, and the body they hang on.
    at: Object.fromEntries(names.map((n) => [n, new T.Matrix4()])),
    ground: new T.Matrix4(), // all of him over the floor
    middle: new T.Vector3(),
    hips: new T.Quaternion(), // the axle
    across: new T.Vector3(), // its direction
    turn: new T.Quaternion(), // the body on it
    lid: 0,
    key: { a: 0, v: 0 }, // on his back: every hard landing gives it a push, and it runs down again
    clip: { id: '', at: -9, move: 0, since: -9, from: null, name: '', u: 0 }, // which clip played last and when, since when it plays, the pose it came from; `name` and seconds for cues.js
    cue: { name: '', at: 0 }, // how far cues.js has come
    // Hit while he lies, sits or hangs in the opening he gets from there into what follows joint by joint (kit/seam.js), so his own fade is off then.
    seam: makeSeam(me, 'body>plate body>pad body>axle*>thigh*>shin*>rod*>foot* shin*>pin*'),
    sway: new Sway(200),
    speed: null, // how fast he really gets on
    place: new T.Vector3(),
    placeWas: new T.Vector3(),
    hops: 0,
    winks: 0,
  };
}

// ---- the pose of this moment
const NONE = Object.freeze({}),
  EVERY = 17, // while nobody fights: every so many seconds, after so many
  WAITS = 7;
function stand({ P }, move) {
  const { t, calm } = P,
    w = 1 - min(1, 2 * move);
  P.h += 0.06 * sin(2.3 * t) * w * calm;
  P.x = 0.12 * sin(1.15 * t) * w * calm;
  P.rz = -0.025 * sin(1.15 * t) * w * calm;
  P.rx = 0.05 * sin(2.3 * t - 0.8) * w * calm;
  const tap = now(t, 5.2, 1.1, 1.4);
  if (tap >= 0 && w > 0.9) P.fp0 = -0.3 * abs(sin(tap * PI * 4)) * calm;
}
// Standing or walking, and how much of the frog is in it.
function idle(him, { move = 0, flash = 0, extra }) {
  const { P } = him;
  walk(him, move);
  let frog = 1 - min(1, 2 * move);
  if (extra?.calm && move < 0.01) {
    const u = (P.t % EVERY) - WAITS;
    if (u > 0 && u < TOTAL.fidget) {
      fidget(him, u);
      frog = CLIPS.fidget[2](u);
    }
  }
  if (flash > 0.42) P.F.mood = 'stun';
  P.rx -= 0.35 * clamp01(flash);
  return frog;
}
function aim(him) {
  const { clip, asked } = him,
    { time = 0, phase = 'idle', move = 0, mode, reduce = false, extra } = asked,
    P = (him.P = fresh()),
    // Left standing in any other clip, the mode means nothing.
    kicks = mode === 'kick' && (phase === 'wind' || phase === 'strike' || phase === 'recover'),
    plain = phase === 'act' ? (extra ?? NONE).act : phase;
  P.t = time;
  P.calm = reduce ? 0.35 : 1;
  clip.name = kicks ? (lame(him) < 0 ? 'kick' : 'lame') + plain : plain;
  const [play, long, frogIn] = CLIPS[clip.name] ?? NOTHING,
    u = (clip.u = clamp01(asked.p ?? 0) * long);
  if (phase === 'idle' || phase === 'notice') stand(him, move);
  let frog;
  if (phase === 'idle') frog = idle(him, asked);
  else {
    play(him, u);
    frog = frogIn(u);
  }
  P.kn += KNEES * frog;
  P.L0 -= SINK * frog;
  P.L1 -= SINK * frog;
  if (phase === 'act' || phase === 'die' || phase === 'sleep') return;
  const head = plain === 'recover' && !kicks ? tween(u, HEAD - 0.4, HEAD - 0.05) * (1 - tween(u, OVER, OVER + 0.5)) : 0;
  limp(him, head, kicks);
}
// What was cut short fades into what comes next.
function blend({ P, clip }, t) {
  const { from, since } = clip,
    left = from ? 1 - ease((t - since) / 0.14) : 0;
  if (!(left > 0)) return;
  const way = LEG.map(({ x, z }) => hypot(P[x] - from[x], P[z] - from[z]));
  fade(P, from, left);
  if (left < 1)
    LEG.forEach(({ y }, i) => {
      if (way[i] > 0.02) P[y] += min(0.34, 0.06 + way[i] * 0.4) * sin(PI * left);
    });
}
function show(him) {
  him.seam.free();
  apply(him);
  him.seam.mend(him.asked.time ?? 0);
}
function pose(him, s) {
  const { clip, seam, P: old } = him,
    { time: t = 0, phase = 'idle', move = 0 } = s,
    id = phase + (s.mode ?? '') + (s.extra?.act ?? '');
  him.asked = s;
  aim(him);
  if (id !== clip.id || t < clip.at || abs(move - clip.move) > 0.3) {
    const { P } = him,
      downed = seam.next(s, clip.id, clip.at),
      follows = t >= clip.at && t - clip.at < 0.12 && phase !== 'ouch' && phase !== 'die',
      whole = !old.fly && !old.fl.length && !P.fl.length && old.help < 0 === P.help < 0;
    clip.from = !downed && follows && whole ? old : null;
    clip.since = t;
  }
  clip.id = id;
  clip.at = t;
  clip.move = move;
  blend(him, t);
  show(him);
}

// ---- time passes
const LONGEST = 0.1; // seconds: no picture counts for more
const EY = new T.Vector3(0, 1, 0),
  top = new T.Vector3(); // only for the length of one call
// push = how he is thrown about: everything loose lags the other way.
function swing(him, dt, push) {
  const { P, springs: N, key } = him;
  if (N.rx.was !== null) N.rx.was += TAU * round((P.rx - N.rx.was) / TAU); // a whole turn is no move
  run(N.rx, dt, P.rx, push.z * 0.12);
  run(N.rz, dt, P.rz, push.x * 0.05);
  run(N.h, dt, P.h, 0);
  run(N.pad, dt, P.pad, push.y * 0.1);
  run(N.rat, dt, P.rat * 0.1, 0);
  run(N.L0, dt, P.L0);
  run(N.L1, dt, P.L1);
  key.v += (abs(N.rat.v) * 1.2 + push.length() * 0.06) * dt * 4;
  key.v *= exp(-dt * 1.6);
  key.a = (key.a + key.v * dt) % TAU;
  if (N.rat.x < 0) {
    N.rat.x = 0;
    N.rat.v *= -0.3;
  }
}
// Dust under every hop, and now and then he blinks.
function habits(him) {
  const { me, asked } = him,
    { time = 0, move = 0 } = asked,
    winks = floor((time + 1.3) / 3.1);
  if (asked.phase === 'idle' && move > 0.5) {
    const hops = floor(time * PACE + 0.035);
    if (hops !== him.hops) {
      him.hops = hops;
      feet(him, 1, 0.13);
    }
  }
  if (winks !== him.winks) {
    him.winks = winks;
    if (asked.phase === 'idle') me.face?.blink?.();
  }
}
function tick(him, dt) {
  const { me, P, at, place } = him;
  if (dt > 0) {
    dt = min(dt, LONGEST);
    cues(him);
    place.copy(me.root.position).divideScalar(me.root.scale.x || 1);
    him.speed = pace(him.speed, place, him.placeWas, dt);
    top.setFromMatrixPosition(at.body).add(place);
    const push = him.sway.follow(top, dt).applyAxisAngle(EY, -P.gw).multiplyScalar(P.calm);
    swing(him, dt, push);
    habits(him);
    show(him);
  }
  me.face?.tick?.(dt);
}

export function makeActing(me) {
  weld(me);
  const mouth = sadMouth(me),
    him = makeHim(me),
    N = him.springs;
  pose(him, him.asked);
  return {
    pose: (s) => pose(him, s),
    tick(dt) {
      tick(him, dt);
      mouth.tick(min(dt, LONGEST), him.P.sad);
    },
    punch([x, , z], power = 1) {
      N.rx.v += 4 * z * power;
      N.rz.v -= 2.5 * x * power;
      N.h.v -= 3 * power;
      N.rat.v += 4 * power;
      N.pad.v += 4 * power;
    },
  };
}
