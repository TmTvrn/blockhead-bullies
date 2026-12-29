// How the drum moves. He knows one song: BOOM, boom, ba-boom, BOOM. Everything he does has it in it.
//   numbers.js, song.js, times.js      places, the song, and when what happens
//   pose.js, clips-*.js                a clip writes the pose of this moment: plain numbers
//   joints.js, arms.js, treads.js, shatter.js      put the pose onto his joints
//   skin.js, nuts.js, rings.js         what moves by itself: the sheet he beats on, the nuts on it, the rings over the floor
//   cues.js                            effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets time pass. All that one drum remembers is in `him`; the files keep nothing themselves, because two drums can live at once.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { makeSeam } from '../../kit/seam.js';
import { split } from '../../kit/split.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { clock } from '../../kit/stuff.js';
import { Sway } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { bonesOf } from './arms.js';
import { load, rain, slam } from './clips-boom.js';
import { die, helps, surrender } from './clips-end.js';
import { disarmed, gasp, ouch, panic, stun } from './clips-hurt.js';
import { fidget, fume, laugh, march, notice, sleep } from './clips-idle.js';
import { cough } from './clips-recover.js';
import { count, solo } from './clips-solo.js';
import { happen } from './cues.js';
import { apply } from './joints.js';
import { NUTS } from './model.js';
import { TAU, WALK, side } from './numbers.js';
import { dance, makeNuts } from './nuts.js';
import { SOLID, fresh, lame } from './pose.js';
import { drawRings } from './rings.js';
import { makeSkin } from './skin.js';
import { STRIKE } from './song.js';
import { TOTAL } from './times.js';
const { PI, abs, cos, floor, hypot, max, min, round, sin } = Math;

export const REEL = {
  'Solo!': [
    ['notice', TOTAL.notice],
    ['wind', TOTAL.wind],
    ['strike', STRIKE],
    ['recover', TOTAL.recover],
  ],
  'One big BOOM': [
    ['wind', TOTAL.bwind, { mode: 'boom' }],
    ['strike', TOTAL.bstrike, { mode: 'boom' }],
    ['recover', TOTAL.brecover, { mode: 'boom' }],
  ],
  Walk: [['idle', 3.2, { move: 1 }]],
  Fidget: [['idle', TOTAL.fidget, { calm: true }]],
  Laugh: [['laugh', TOTAL.laugh]],
  Gasp: [['gasp', 0.7]],
  Panic: [['panic', 1.5]],
  Punched: [['ouch', 0.5, { hit: 1 }]],
  Dizzy: [['stun', 2.4, { hit: 1 }]],
  Disarmed: [['act', TOTAL.disarmed, { extra: { act: 'disarmed' } }]],
  Surrender: [['act', TOTAL.surrender, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', TOTAL.helps, { extra: { act: 'helps' } }],
    ['act', TOTAL.helps, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', TOTAL.die]],
};
export const CARD = {
  name: 'Drum',
  line: 'He knows one song and thinks it is the best song there is.',
  weapon: 'Beats rings over the floor, faster and faster, until he loses the beat.',
  tool: 'Hit the brass shoulder sockets while he hangs there dazed after his solo: each arm pops off by itself.',
  helps: 'Lies still as a trampoline and rolls after small toys so that they land soft.',
  size: [1.75, 4.0, 10.6],
};

// Which clip plays, and how many seconds its 0..1 are.
const CLIPS = {
    notice: [notice, TOTAL.notice],
    wind: [count, TOTAL.wind],
    strike: [solo, STRIKE],
    recover: [cough, TOTAL.recover],
    laugh: [laugh, TOTAL.laugh],
    gasp: [gasp, 1],
    panic: [panic, 1],
    ouch: [ouch, 1],
    stun: [stun, 1],
    die: [die, TOTAL.die],
    fume: [fume, 0.95],
    sleep: [sleep, 1],
  },
  BOOM = { wind: [load, TOTAL.bwind], strike: [slam, TOTAL.bstrike], recover: [rain, TOTAL.brecover] },
  ACTS = {
    surrender: [surrender, TOTAL.surrender],
    helps: [helps, TOTAL.helps],
    disarmed: [disarmed, TOTAL.disarmed],
  };
const clipOf = ({ phase, mode, act }) =>
  phase === 'act' ? (ACTS[act] ?? ACTS.disarmed) : (mode === 'boom' && BOOM[phase]) || CLIPS[phase];

// Everything one drum is and remembers.
function makeHim(me) {
  return {
    me,
    J: me.joints,
    live: (me.live = { dizzy: 0 }),
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    // Springs: how far each part is off the pose right now.
    G: {
      rx: spring(13, 0.2, 0.3, 0.2),
      rz: spring(13, 0.2, 0.3, 0.2),
      y: spring(24, 0.22, 0.35, 0.22),
      vis: spring(26, 0.13, 0.55, 0.7),
      visz: spring(31, 0.14, 0, 0.12),
      key: spring(46, 0.18, 1, 0.8),
      rim: spring(70, 0.1, 0, 0.09),
      swing: [spring(15, 0.2, 0, 0.5), spring(15, 0.2, 0, 0.5)],
    },
    skin: makeSkin(me.skin.geometry),
    nuts: makeNuts(),
    bones: bonesOf(me.joints), // the four joints of each arm
    corners: {}, // of the parts that fly, see shatter.js
    fromDrum: new T.Matrix4(), // from the space the model is drawn in to his own, and back
    toDrum: new T.Matrix4(),
    rolled: 0, // how far his treads have gone
    turned: 0, // the key on his back, and what it still has to turn
    keyBy: 0,
    seed: 1,
    winks: 0,
    clip: { id: '', at: -9, since: -9, from: null, downed: false, calm: 0 }, // which clip played last and when, since when it plays, the pose it came from
    told: { id: '', u: -1, t: 0 }, // how far cues.js has come, and when
    // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows (kit/seam.js): first the weight, a moment later boots and hands (names that end in a figure).
    seam: makeSeam(me, 'body>tread* body>upper*>fore*>hand*>stick*'),
    sway: new Sway(240),
    place: new T.Vector3(),
  };
}

// ---- the pose of this moment
function aim(him) {
  const { time: t = 0, phase = 'idle', move = 0, mode = '', reduce = false, extra } = him.asked,
    flash = clamp01(him.asked.flash ?? 0),
    p = clamp01(him.asked.p ?? 0),
    P = (him.P = fresh()),
    calm = (P.calm = reduce ? 0.35 : 1);
  P.t = t;
  // Standing about: his engine hums, his beaters cannot keep still.
  P.y = 0.025 * sin(4.1 * t) * calm;
  P.rz = 0.025 * sin(2.05 * t) * calm;
  P.sw0 = (0.05 * sin(2.05 * t) + 0.05 * abs(sin(4.1 * t)) ** 3) * calm;
  P.sw1 = (0.05 * sin(2.05 * t + 0.7) + 0.05 * abs(sin(4.1 * t + 1.57)) ** 3) * calm;
  if (move > 0.01) march(him, move);
  const clip = clipOf({ phase, mode, act: extra?.act });
  if (clip) clip[0](him, p * clip[1]);
  else if (phase === 'idle' && extra?.calm && move < 0.01) {
    const u = p > 0 ? p * TOTAL.fidget : (t - him.clip.calm - 1.6) % (TOTAL.fidget + 3);
    if (u > 0 && u < TOTAL.fidget) fidget(him, u);
  }
  if (phase === 'idle' && flash > 0.42) P.F.mood = 'stun';
  if (phase === 'idle' || phase === 'recover') {
    P.rx -= 0.16 * flash;
    P.vis += 0.5 * flash;
  }
  const gap = lame(him);
  if ((gap === 0 || gap === 1) && phase !== 'act' && phase !== 'die') {
    // The arm he has left weighs him down.
    P.rz += side[gap] * 0.09;
    P.vis += 0.12;
  }
}
// A bad number never gets in: springs, skin and treads would keep it for good.
const sound = (x) => x === undefined || Number.isFinite(x);
function clean(asked, before) {
  const instead = { p: 0, time: max(0, before), move: 0, flash: 0, yaw: 0 };
  let s = asked;
  for (const n in instead) if (!sound(asked[n])) s = { ...s, [n]: instead[n] };
  return s;
}
const LIMB = /\d$/;
// Out of the pose he was in into the new one.
function blend({ P, clip, seam }, t) {
  const { from, downed } = clip;
  if (!from) return;
  const left = downed ? seam.k(t) : 1 - ease((t - clip.since) / 0.14),
    late = downed ? seam.lag(t) : left;
  if (!(left > 0)) return;
  for (const n in P) {
    if (typeof P[n] !== 'number' || SOLID.has(n)) continue;
    const old = n === 'yaw' ? from.yaw - TAU * round((from.yaw - P.yaw) / TAU) : (from[n] ?? P[n]);
    P[n] = mix(P[n], old, LIMB.test(n) ? late : left);
  }
}
function show(him) {
  him.seam.free();
  apply(him);
  him.seam.mend(him.asked.time ?? 0);
}
function pose(him, asked) {
  const { clip, seam } = him,
    before = him.P,
    s = (him.asked = clean(asked, clip.at)),
    { time: t = 0, phase = 'idle', mode = '', move = 0, extra } = s,
    how = phase === 'idle' ? (move > 0.01 ? 'walk' : extra?.calm ? 'calm' : '') : '',
    id = `${phase}/${mode}/${extra?.act ?? ''}/${how}`,
    begins = id !== clip.id || t < clip.at;
  clock.value = t;
  if (begins) clip.calm = t;
  aim(him);
  if (begins) {
    clip.downed = seam.next(s, clip.id, clip.at);
    const follows = t >= clip.at && t - clip.at < 0.12 && !(before.burst >= 0);
    clip.from = follows && (clip.downed || (phase !== 'strike' && phase !== 'ouch')) ? before : null;
    clip.since = t;
  }
  clip.id = id;
  clip.at = t;
  blend(him, t);
  show(him);
  drawRings(him);
}

// ---- time passes
const top = new T.Vector3(),
  step = new T.Vector3(); // only for the length of one call
// Treads turn as far as he really goes; on the bench he walks at his own speed.
function roll(him, dt) {
  const { root } = him.me,
    { asked, place } = him,
    way = root.rotation.y;
  step.copy(place);
  place.copy(root.position).divideScalar(root.scale.x || 1);
  step.subVectors(place, step);
  const real = hypot(step.x, step.z);
  if (asked.phase === 'die') return;
  him.rolled += real > 1e-4 && real < 2 ? step.x * sin(way) + step.z * cos(way) : (asked.move ?? 0) * WALK * dt;
}
// push = how he is thrown about: everything loose lags the other way.
function swing(him, dt, push) {
  const { P, G } = him,
    go = P.calm;
  run(G.rx, dt, P.rx, -push.z * 0.05 * go);
  run(G.rz, dt, P.rz, push.x * 0.05 * go);
  run(G.y, dt, P.y, -push.y * 0.06 * go);
  run(G.vis, dt, P.vis, push.y * 0.5 * go);
  run(G.visz, dt, 0, push.x * 0.2 * go);
  run(G.rim, dt, 0);
  run(G.swing[0], dt, 0, -push.z * 0.5 * go * P.h0);
  run(G.swing[1], dt, 0, -push.z * 0.5 * go * P.h1);
  // The key on his back turns an eighth with every beat, and slowly while he stands.
  if (him.keyBy >= 1) {
    him.turned += (floor(him.keyBy) * PI) / 4;
    him.keyBy = 0;
  } else if (him.asked.phase === 'idle') him.keyBy += dt * 0.8;
  run(G.key, dt, him.turned);
}
function tick(him, dt) {
  const { me, P, J, skin, asked } = him;
  if (dt > 0) {
    dt = min(dt, 0.1);
    top.set(0, 2, 0).applyMatrix4(J.body.matrix).applyMatrix4(J.all.matrix);
    const push = him.sway.follow(top, dt);
    roll(him, dt);
    happen(him);
    swing(him, dt, push);
    if (P.burst < 0) {
      skin.wave(dt, P.dome);
      dance(him, dt);
    } else {
      skin.press.length = 0;
      skin.wave(dt, 0);
    }
    skin.drape();
    const winks = floor(((asked.time ?? 0) + 1.7) / 3.3);
    if (winks !== him.winks) {
      him.winks = winks;
      if (asked.phase === 'idle') me.face?.blink?.();
    }
    show(him);
  }
  me.face?.tick?.(dt);
}

export function makeActing(me) {
  weld(me);
  split(me, me.nuts, NUTS, (i) => i);
  const him = makeHim(me),
    { G, skin } = him;
  pose(him, him.asked);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    punch([x, , z], power = 1) {
      G.rx.v += 3 * z * power;
      G.rz.v -= 3 * x * power;
      G.vis.v += 4 * power;
      G.visz.v += 2 * power;
      skin.shake(4 * power);
    },
  };
}
