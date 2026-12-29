// How Marbler moves. The hand turns the crank, the crank the shaft, the shaft the gear, the gear the screw, and the screw lifts his balls.
//   numbers.js, times.js                 places and sizes, and when what happens
//   balls.js, herd.js, homecoming.js     where every ball is: on its way round him, shot, on its way home
//   pose.js, clips-*.js                  a clip writes the pose of this moment: plain numbers
//   joints.js, steps.js, tube.js, arm.js, kids.js, flying.js      put the pose onto his joints
//   cues.js                              effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets time pass. All that one of him remembers is in `him`; the files keep nothing themselves, because two can live at once.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { actOf } from '../../kit/acts.js';
import { playNew } from '../../kit/cues.js';
import { placeIn } from '../../kit/joints.js';
import { makeSeam } from '../../kit/seam.js';
import { split } from '../../kit/split.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { Sway } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { makeArm } from './arm.js';
import { ROUND, head, inTube, loop, turnsAt, unW } from './balls.js';
import { disarmed } from './clips-bare.js';
import { die, helps, surrender } from './clips-end.js';
import { fidget } from './clips-fidget.js';
import { flick } from './clips-flick.js';
import { dizzy, gasp, ouch, panic } from './clips-hurt.js';
import { count, fume, held, laugh, march, notice, sleep } from './clips-idle.js';
import { recover } from './clips-recover.js';
import { strike, wind } from './clips-stampede.js';
import { hear } from './cues.js';
import { cornersOf } from './flying.js';
import { apply } from './joints.js';
import { BALL, N, TOP } from './model.js';
import { WALK, mod } from './numbers.js';
import { SOLID, fresh } from './pose.js';
import { cutSteps, makeSteps, step } from './steps.js';
import { TOTAL } from './times.js';
const { abs, floor, hypot, max, min } = Math,
  V = () => new T.Vector3(),
  row = (make) => Array.from({ length: N }, (_, i) => make(i));

export const CARD = {
  name: 'Marbler',
  line: 'He has seven marbles, counts them all day, and always loses the same one: it is lying on his head.',
  weapon: 'Cranks his screw lift full, tips the glass tube over his shoulder and lets the whole herd go.',
  tool: 'Knock the brass latch pin out of the trunnion while the tube is tipped: it falls off his shoulder and the marbles run away.',
  helps:
    'The gutter round his head is the best slide in the valley: he lifts the little ones up, one by one, again and again.',
  size: [1.75, 3.6, 12],
};
export const REEL = {
  'Stampede!': [
    ['notice', TOTAL.notice],
    ['wind', TOTAL.wind],
    ['strike', TOTAL.strike],
    ['recover', TOTAL.recover],
  ],
  'Flick!': [
    ['notice', 0.4],
    ['act', TOTAL.flick, { extra: { act: 'flick' } }],
  ],
  Walk: [['idle', 2.4, { move: 1 }]],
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

// Which clip plays, and how many seconds its 0..1 are.
const CLIPS = {
    notice: [notice, TOTAL.notice],
    wind: [wind, TOTAL.wind],
    strike: [strike, TOTAL.strike],
    recover: [recover, TOTAL.recover],
    laugh: [laugh, TOTAL.laugh],
    gasp: [gasp, TOTAL.gasp],
    panic: [panic, TOTAL.panic],
    ouch: [ouch, TOTAL.ouch],
    stun: [dizzy, TOTAL.stun],
    sleep: [sleep, 1],
    fume: [fume, 3],
    held: [held, 6],
    thrown: [held, 6],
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
    corners = cornersOf(J),
    of = (look) => Object.fromEntries(Object.keys(corners).map((n) => [n, look(J[n])]));
  return {
    me,
    J,
    live: (me.live = { dizzy: 0 }),
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    // Springs: how far each part is off the pose right now.
    G: {
      aim: spring(15, 0.16, 0.22, 0.3),
      tip: spring(13, 0.14, 0, 0.14),
      rx: spring(11, 0.24, 0.25, 0.22),
      rz: spring(10, 0.2, 0.25, 0.22),
      y: spring(16, 0.26, 0.25, 0.2),
      lid: spring(30, 0.16, 0.3, 0.6),
      crown: spring(34, 0.12, 0, 0.12),
    },
    corners, // of every part, for the floor
    homes: of((j) => j.position.clone()), // where every part belongs, in its parent
    rests: of((j) => placeIn(J.all, j)), // and in `all`
    thumbZ: J.thumb.rotation.z,
    // The spaces the balls live in, as they stand in this picture: the tube and the body.
    tubeM: new T.Matrix4(),
    bodyM: new T.Matrix4(),
    muzzle: V(), // where the mouth of the tube is when it goes off
    grasp: V(), // where a ball in his hand is
    arm: makeArm(),
    balls: {
      at: row(V),
      was: row(V), // at the last tick
      off: row(V), // how far each was from where the new clip wants it
      turn: row((i) => new T.Quaternion().setFromEuler(new T.Euler(i, i * 2, 0))),
    },
    // His counting goes on through every clip: how many seconds it is ahead of the clock, and which ball is the first one now.
    lap: 0,
    gi: 0,
    speed: null, // how fast he really goes, null: not at all
    rolled: [0, 0], // how far each tread has gone, and where it was
    treadWas: [null, null],
    steps: makeSteps(), // whether they stand narrow or broad, or are on their way (steps.js)
    landed: null, // what is heard and seen when one of them comes down
    winks: 0,
    heard: {},
    clip: { id: '', at: -9, since: -9, from: null, move: 0 }, // which clip played last and when, since when it plays, the pose it came from, how fast he went
    seam: { at: -9, long: 0.35 }, // since when hand and balls are on their way into a new clip, and how long the balls take
    carry: makeSeam(me, 'body>slide*>shank*>tread* body>upper>fore>hand', 'screw pinion'), // hit while he is stuck in the opening: he gets from there into what follows, joint by joint (kit/seam.js)
    sway: new Sway(200),
    rootWas: V(),
  };
}

// ---- the pose of this moment
function aim(him) {
  const { time: t = 0, phase = 'idle', move = 0, reduce = false, extra } = him.asked,
    p = clamp01(him.asked.p ?? 0),
    flash = clamp01(him.asked.flash ?? 0),
    P = (him.P = fresh());
  P.t = t;
  P.calm = reduce ? 0.35 : 1;
  P.gi = him.gi;
  P.turns = turnsAt(him, t);
  P.balls = (i, out) => loop(him, i, out);
  if (phase === 'idle' || phase === 'notice') {
    count(him, move, phase === 'idle');
    if (move > 0.01) march(him, move);
  }
  const clip = phase === 'act' ? actOf('marbler', ACTS, extra?.act) : CLIPS[phase];
  if (clip) {
    const s = p * clip[1];
    clip[0](him, s, turnsAt(him, t - s));
  }
  if (!P.gold) {
    const rest = P.balls;
    P.balls = (i, out) => (i ? rest(i, out) : head(him, out));
  }
  if (phase === 'idle' && flash > 0.42) P.F.mood = 'stun';
  if (phase === 'idle' || phase === 'recover') {
    P.rx -= 0.14 * flash;
    P.lid += 0.3 * flash;
  }
}
// So much of the pose he was in still counts.
function blend({ P, clip: { from } }, left) {
  if (!from || !(left > 0)) return;
  for (const n in from)
    if (typeof P[n] === 'number' && typeof from[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n], left);
}
// A new clip: hand and balls go from where they were to where they belong now, however the body gets there.
function begin(him, before, close) {
  const { P, arm, balls, seam, clip, asked } = him,
    { time: t = 0 } = asked,
    cut = !close || before.fl.length > 0 || P.fl.length > 3,
    ballsWere = balls.at.map((p) => p.clone()),
    handWas = arm.at.clone(),
    handWasQ = arm.q.clone(),
    gripWas = [...arm.grip],
    { seen } = arm;
  him.carry.next(asked, clip.id, clip.at);
  clip.from = cut ? null : before;
  clip.since = t;
  him.heard = {};
  // Where hand and balls would be with the body still in the old pose.
  seam.at = -9;
  blend(him, 1);
  arm.seen = false;
  apply(him);
  arm.seen = seen;
  if (cut) return;
  pairUp(balls, ballsWere);
  if (P.seam === 0) for (const o of balls.off) if (o.length() > 1.2) o.set(0, 0, 0);
  arm.off.subVectors(handWas, arm.sent);
  arm.offQ.copy(handWasQ).multiply(arm.q.clone().invert());
  arm.gripOff = gripWas.map((x, i) => x - arm.grip[i]);
  seam.at = t;
  seam.long = P.seam || 0.1;
}
// Steel balls are all alike: each new place is filled by the nearest old one.
function pairUp({ at, off }, were) {
  const free = new Set(were.keys());
  free.delete(0);
  off[0].subVectors(were[0], at[0]);
  for (let i = 1; i < N; i++) {
    let near = -1,
      least = 1e9;
    for (const j of free) {
      const d = were[j].distanceToSquared(at[i]);
      if (d < least) {
        least = d;
        near = j;
      }
    }
    free.delete(near);
    off[i].subVectors(were[near], at[i]);
  }
}
function show(him) {
  him.carry.free();
  apply(him);
  him.carry.mend(him.asked.time ?? 0);
}
function pose(him, asked) {
  const { clip } = him,
    before = him.P,
    { time: t = 0, phase = 'idle', move = 0, extra } = (him.asked = asked),
    id = phase + (extra?.act ?? ''),
    begins = id !== clip.id || t < clip.at || abs(move - clip.move) > 0.3,
    close = t >= clip.at && t - clip.at < 0.12;
  if (begins) {
    him.gi = close ? before.gi : 0;
    him.lap = close ? unW(before.turns + him.gi) - clip.at : 0;
    if (abs(him.lap) > 1e4) him.lap = mod(him.lap, ROUND);
  }
  if (t < clip.at || t - clip.at > 0.12) him.arm.seen = false;
  aim(him);
  if (begins) begin(him, before, close);
  clip.id = id;
  clip.at = t;
  clip.move = move;
  blend(him, 1 - ease((t - clip.since) / 0.14));
  if (!close) {
    apply(him); // only to hear what the treads want
    cutSteps(him.steps);
  }
  show(him);
}

// ---- time passes
const top = V(), // only for the length of one call
  root = V(),
  way = V(),
  axis = V(),
  turned = new T.Quaternion(),
  turn = new T.Quaternion();
// push = how he is thrown about: everything loose lags the other way.
function swing({ P, G }, dt, push) {
  const a = P.fl.length > 4 ? push.set(0, 0, 0) : push.multiplyScalar(P.calm);
  run(G.rx, dt, P.rx, -a.z * 0.05);
  run(G.rz, dt, P.rz, a.x * 0.05);
  run(G.y, dt, P.y, -a.y * 0.03);
  run(G.aim, dt, P.aim, -a.z * 0.12);
  run(G.tip, dt, 0, -a.x * 0.09);
  // Lid and crown only lift, and clap when they come down.
  run(G.lid, dt, P.lid, max(0, -a.y) * 0.5);
  if (P.lid + G.lid.x < 0) {
    G.lid.x = -P.lid;
    if (G.lid.v < 0) G.lid.v *= -0.35;
  }
  run(G.crown, dt, 0, max(0, -a.y - 60) * 0.2);
  if (G.crown.x < 0) {
    G.crown.x = 0;
    if (G.crown.v < 0) G.crown.v *= -0.4;
  }
}
// Treads turn exactly as far as they go.
function drive({ P, asked, speed, rolled, treadWas }, dt) {
  const walks = asked.phase === 'idle' && (asked.move ?? 0) > 0.01,
    go = walks ? (speed ?? asked.move * WALK) * dt : (speed ?? 0) * dt;
  for (const i of [0, 1]) {
    const z = P['z' + i];
    if (treadWas[i] !== null && abs(z - treadWas[i]) < 1.5) rolled[i] += z - treadWas[i];
    treadWas[i] = z;
    rolled[i] += go;
  }
}
// Balls roll by the way they have gone.
function rollBalls({ at, was, turn: turns }) {
  for (let i = 0; i < N; i++) {
    way.subVectors(at[i], was[i]);
    const d = way.length();
    was[i].copy(at[i]);
    if (!(d > 1e-5 && d < 1)) continue;
    const l = axis.set(way.z, 0, -way.x).length();
    if (l > 1e-5) turn.setFromAxisAngle(axis.multiplyScalar(1 / l), l / BALL);
    else turn.setFromAxisAngle(axis.set(1, 0, 0), (d / BALL) * 0.5);
    turns[i].premultiply(turn).normalize();
  }
}
function tick(him, dt) {
  const { me, P, J, arm, asked, rootWas } = him;
  if (dt > 0) {
    dt = min(dt, 0.1);
    const size = me.root.scale.x || 1;
    J.crown.updateWorldMatrix(true, false);
    top.setFromMatrixPosition(J.crown.matrixWorld).divideScalar(size);
    J.body.getWorldQuaternion(turned).invert();
    const push = him.sway.follow(top, dt).applyQuaternion(turned);
    root.copy(me.root.position).divideScalar(size);
    const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
    him.speed = go > 0.4 && go < 14 ? go : null;
    rootWas.copy(root);
    swing(him, dt, push);
    drive(him, dt);
    step(him.steps, dt, him.landed);
    const winks = floor(((asked.time ?? 0) + 1.1) / 2.96);
    if (winks !== him.winks) {
      him.winks = winks;
      if (asked.phase === 'idle') me.face?.blink?.();
    }
    playNew(P.on, him.heard, him.asked, (n) => hear(him, n));
    arm.reach = max(0.05, dt * 62);
    show(him);
    arm.seenAt.copy(arm.at);
    arm.seenQ.copy(arm.q);
    arm.seen = true;
    arm.behind = arm.slowed ? arm.behind + dt : 0;
    rollBalls(him.balls);
  }
  me.face?.tick?.(dt);
}
// Where the mouth of the tube is when it goes off: he stands like that for a moment before anybody sees him.
function findMuzzle(him) {
  const { asked } = him;
  him.asked = { time: 0, phase: 'strike', p: 0.35 };
  aim(him);
  him.P.balls = (i, out) => out.set(0, 5, 0);
  apply(him);
  inTube(him, TOP + 0.3, 0, 0, him.muzzle);
  him.asked = asked;
}

export function makeActing(me) {
  weld(me);
  // Seven balls; two rings with only the glass between them. Nothing else leaves me.root when he bursts: the joints fly, the one skin goes with them.
  split(me, me.balls, N, (i) => i);
  split(me, 'cuff', 2, me.cuffs);
  me.root.updateMatrixWorld(true);
  const him = makeHim(me),
    { G } = him;
  him.landed = (i) => hear(him, 'step' + i);
  findMuzzle(him);
  pose(him, him.asked);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    punch([x, , z], power = 1) {
      G.rx.v += 2.4 * z * power;
      G.rz.v -= 2.4 * x * power;
      G.aim.v += 2.5 * power;
      G.tip.v += 1.2 * power;
      G.lid.v += 5 * power;
      G.crown.v += 2 * power;
    },
  };
}
