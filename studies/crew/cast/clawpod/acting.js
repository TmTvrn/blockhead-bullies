// How Clawpod moves.
//   numbers.js, times.js, shapes.js      places, when what happens, and shapes of a finger
//   pose.js, seat.js, clips-*.js         a clip writes the pose of this moment: plain numbers
//   joints.js, fingers.js, pieces.js, mouth.js      put the pose onto his joints: the box, his four fingers, what has come off, a face the kit does not have
//   guests.js                            the little ones in the hut, only in Helps
//   cues.js                              effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets the springs run. All that one of him remembers is in `him`; the files keep nothing themselves, because two can live at once.
import * as T from 'three';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { turnOf } from '../../../bullies-v2/fx/swish.js';
import { playNew } from '../../kit/cues.js';
import { makeSeam } from '../../kit/seam.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { Sway, pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { disarmed, surrender } from './clips-broken.js';
import { die } from './clips-end.js';
import { fidget } from './clips-fidget.js';
import { flick } from './clips-flick.js';
import { helps } from './clips-helps.js';
import { dizzy, gasp, ouch, panic } from './clips-hurt.js';
import { fume, held, hurled, laugh, notice, rub, sleep, walk } from './clips-idle.js';
import { strike, wind } from './clips-mine.js';
import { recover } from './clips-recover.js';
import { hear } from './cues.js';
import { apply } from './joints.js';
import { drawMouth, makeMouth } from './mouth.js';
import { ALL } from './numbers.js';
import { cornersOfAll, placesOf } from './pieces.js';
import { SOLID, fresh } from './pose.js';
import { TOTAL } from './times.js';
const { PI, floor, hypot, min, sin } = Math;

export const CARD = {
  name: 'Clawpod',
  line: 'A collector with itchy fingers: what he has grabbed is his, even if it is only air.',
  weapon: 'Flies over you, spreads his four fingers, drops and claps them shut.',
  tool: 'When he squats on his catch the rotor nods down to one side: knock the brass collar off its mast. When he jumps after it, the grip pin under his belly pops out and the hand no longer closes.',
  helps:
    'He puts the roof on a hut, sees that it is crooked, tugs it straight. Knock, knock: the little ones want out, and in again.',
  size: [1.7, 3.45, 9.6],
};
export const REEL = {
  'Mine!': [
    ['notice', TOTAL.notice],
    ['wind', TOTAL.wind],
    ['strike', TOTAL.strike],
    ['recover', TOTAL.recover],
  ],
  'Flick!': [
    ['notice', 0.4],
    ['act', TOTAL.flick, { extra: { act: 'flick' } }],
  ],
  Walk: [['idle', 2.6, { move: 1 }]],
  Fidget: [['act', TOTAL.fidget, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', TOTAL.laugh]],
  Gasp: [['gasp', TOTAL.gasp]],
  Panic: [['panic', TOTAL.panic]],
  Punched: [['ouch', TOTAL.ouch, { hit: 1 }]],
  Dizzy: [['stun', TOTAL.stun, { hit: 1 }]],
  Disarmed: [['act', TOTAL.disarmed, { extra: { act: 'disarmed' }, hit: 1 }]],
  Surrender: [['act', TOTAL.surrender, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', TOTAL.helps, { extra: { act: 'helps' } }],
    ['act', TOTAL.helps, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', TOTAL.die, { hit: 1 }]],
};

// Which clip plays, and how many seconds its 0..1 are (1 = it counts for itself).
const CLIPS = {
    notice: [notice, 1],
    wind: [wind, TOTAL.wind],
    strike: [strike, TOTAL.strike],
    recover: [recover, TOTAL.recover],
    laugh: [laugh, TOTAL.laugh],
    gasp: [gasp, TOTAL.gasp],
    panic: [panic, 1],
    ouch: [ouch, TOTAL.ouch],
    stun: [dizzy, TOTAL.stun],
    sleep: [sleep, 1],
    fume: [fume, 1],
    held: [held, 1],
    thrown: [hurled, 1],
    die: [die, TOTAL.die],
  },
  ACTS = {
    flick: [flick, TOTAL.flick],
    fidget: [fidget, TOTAL.fidget],
    disarmed: [disarmed, TOTAL.disarmed],
    surrender: [surrender, TOTAL.surrender],
    helps: [helps, TOTAL.helps],
  };

// Everything one of him is and remembers.
function makeHim(me) {
  const J = me.joints,
    corners = cornersOfAll(me),
    home = { mast: J.mast.position.clone() };
  for (const n in corners) home[n] = J[n].position.clone();
  return {
    me,
    J,
    live: (me.live = { spin: 0, dizzy: 0 }),
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    // Springs: how far each part is off the pose right now.
    G: {
      rx: spring(9, 0.25, 0.25, 0.22),
      rz: spring(9, 0.22, 0.25, 0.22),
      y: spring(15, 0.3, 0.2, 0.2),
      nod: spring(13, 0.14, 0.15, 0.3),
      sx: spring(8, 0.16, 0, 0.6),
      sz: spring(8, 0.16, 0, 0.6),
      sy: spring(11, 0.18, 0, 0.5),
    },
    corners, // of each piece, see pieces.js
    places: placesOf(J, corners),
    home, // where these joints belong on what they hang on
    pinAt: J.pin.position.clone(),
    mouth: makeMouth(),
    clip: { id: '', at: -9, since: -9, from: null }, // which clip played last and when, since when it plays, the pose it came from
    heard: {}, // cues that have been played
    wheel: 0, // how far the rotor has turned
    winks: 0,
    speed: null,
    // Hit while he lies, sits or hangs in the opening, he gets from there into what follows joint by joint (kit/seam.js), and his own fade is off.
    seam: makeSeam(me, 'body', 'rotor'),
    sway: new Sway(200),
    here: new T.Vector3(),
    hereWas: new T.Vector3(),
  };
}

// ---- the pose of this moment
// High on his tips, bent forward like somebody at a shop window; now and then the tips rub.
function stand(P, t, w, isIdle) {
  const { F } = P,
    u = ((t % 6.2) + 6.2) % 6.2,
    r = isIdle ? beat(u, 2.6, 2.9, 4.6, 4.95) * w : 0;
  P.rx = 0.07 * w;
  P.y = (0.05 * sin(2.1 * t) - 0.02) * w;
  P.rz = 0.035 * sin(1.05 * t) * w;
  P.x = -0.08 * sin(1.05 * t) * w;
  P.nod = -0.05 * sin(1.05 * t + 0.5) * w;
  rub(P, t, r);
  if (r > 0.5) {
    F.mood = 'smug';
    F.look = 0.5 * sin(t * 1.7);
    F.up = -0.3;
  }
}
function aim(him) {
  const { time: t = 0, phase = 'idle', move = 0, reduce = false, extra } = him.asked,
    flash = clamp01(him.asked.flash ?? 0),
    p = clamp01(him.asked.p ?? 0),
    P = (him.P = fresh()),
    idle = phase === 'idle';
  P.calm = reduce ? 0.35 : 1;
  P.t = t;
  if (idle || phase === 'notice') stand(P, t, 1 - min(1, move * 2), idle);
  if (idle) walk(him, t, move);
  const clip = phase === 'act' ? ACTS[extra?.act] : CLIPS[phase];
  if (clip) clip[0](him, p * clip[1]);
  else if (idle && extra?.calm && move < 0.01) {
    const u = (t % 18) - 8;
    // Never from the middle: he has to stand there since before it began.
    if (u > 0 && u < TOTAL.fidget && him.clip.id === 'idle' && t - him.clip.since > u) {
      const { F, on, fl, calm } = P;
      Object.assign(P, fresh(), { F, on, fl, calm, t });
      fidget(him, u);
    }
  }
  if (idle && flash > 0.42) P.F.mood = 'stun';
  if (idle || phase === 'recover') {
    P.rx -= 0.16 * flash;
    P.nod += 0.3 * flash;
  }
}
function show(him) {
  const { seam, asked } = him;
  seam.free();
  apply(him);
  seam.mend(asked.time ?? 0);
}
// What was cut short fades into what comes next; blows and drops land on their first frame.
function begin(him, t, before) {
  const { asked, clip, seam, P } = him,
    downed = seam.next(asked, clip.id, clip.at),
    follows = !downed && t >= clip.at && t - clip.at < 0.12;
  clip.from = follows && !before.fl.length && !P.fl.length ? before : null;
  clip.since = t;
  him.heard = {};
}
function fade(P, from, left) {
  for (const n in from) if (typeof P[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n], left);
  // A tip that has to go somewhere else takes a step.
  for (const i of ALL)
    P['y' + i] += min(0.3, hypot(P['x' + i] - from['x' + i], P['z' + i] - from['z' + i])) * sin(PI * left);
}
function pose(him, asked) {
  const { time: t = 0, phase = 'idle' } = asked,
    { clip } = him,
    before = him.P,
    id = phase + (asked.extra?.act ?? '') + (phase === 'idle' && asked.move > 0.01 ? ' walk' : '');
  him.asked = asked;
  aim(him);
  if (id !== clip.id || t < clip.at) begin(him, t, before);
  clip.id = id;
  clip.at = t;
  const left = clip.from ? 1 - ease((t - clip.since) / 0.14) : 0;
  if (left > 0) fade(him.P, clip.from, left);
  show(him);
}

// ---- time passes
const top = new T.Vector3(),
  ride = new T.Vector3(),
  turned = new T.Quaternion(); // only for the length of one call
// push = how he is thrown about: everything loose lags the other way. ride = how fast he flies.
function swing({ G, P }, dt, push) {
  run(G.rx, dt, P.rx, -push.z * 0.03);
  run(G.rz, dt, P.rz, push.x * 0.03);
  run(G.y, dt, P.rest > 0.5 ? 0 : P.y);
  run(G.nod, dt, P.nod, push.x * 0.12);
  // Hanging fingers trail behind the ride like the ribbons of a kite.
  run(G.sx, dt, 0, -ride.x * 2.6 - push.x * 0.25);
  run(G.sz, dt, 0, -ride.z * 2.6 - push.z * 0.25);
  run(G.sy, dt, 0, -ride.y * 2.2 - push.y * 0.2);
}
function tick(him, dt) {
  const { me, J, P, asked, here, sway } = him;
  if (dt > 0) {
    dt = min(dt, 0.1);
    const size = me.root.scale.x || 1;
    J.body.updateWorldMatrix(true, false);
    top.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size);
    J.body.getWorldQuaternion(turned).invert();
    const push = sway.follow(top, dt).applyQuaternion(turned);
    here.copy(me.root.position).divideScalar(size);
    him.speed = pace(him.speed, here, him.hereWas, dt);
    if (P.dead) push.set(0, 0, 0);
    else push.multiplyScalar(P.calm);
    ride
      .copy(sway.speed)
      .applyQuaternion(turned)
      .multiplyScalar(P.dead ? 0 : P.air * P.calm);
    swing(him, dt, push);
    him.wheel = (him.wheel + (P.spin > 9 ? turnOf(P.spin, dt, 4) : P.spin * dt)) % (2 * PI);
    if (!Number.isFinite(him.wheel)) him.wheel = 0;
    const winks = floor(((asked.time ?? 0) + 1.7) / 3.1);
    if (winks !== him.winks) {
      him.winks = winks;
      if (asked.phase === 'idle') me.face?.blink?.();
    }
    playNew(P.on, him.heard, him.asked, (name) => hear(him, name));
    show(him);
  }
  me.face?.tick?.(dt);
  drawMouth(him, dt);
}

export function makeActing(me) {
  weld(me);
  const him = makeHim(me),
    { G } = him;
  pose(him, him.asked);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    // A blow knocks at everything loose, whatever he is doing. The direction in his own space.
    punch([x, , z], power = 1) {
      G.rx.v += 2.4 * z * power;
      G.rz.v -= 2.4 * x * power;
      G.nod.v -= 4 * x * power;
      G.sy.v += 2 * power;
    },
  };
}
