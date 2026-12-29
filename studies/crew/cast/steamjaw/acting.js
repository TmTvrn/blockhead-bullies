// How Steamjaw moves.
//   numbers.js, times.js       places, and when what happens
//   pose.js, clips-*.js        a clip writes the pose of this moment: plain numbers
//   joints.js, legs.js, snacks.js, pieces.js      put the pose onto his joints: jaws, legs and pistons, what he chews on, what has come off
//   tug.js                     the little ones and their rope, only in Helps
//   cues.js                    effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets the springs run. All that one of him remembers is in `him`; the files keep nothing themselves, because two can live at once.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { actOf } from '../../kit/acts.js';
import { playNew } from '../../kit/cues.js';
import { makeSeam } from '../../kit/seam.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { Sway, pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { disarmed, limp, surrender } from './clips-broken.js';
import { strike, wind } from './clips-chomp.js';
import { die } from './clips-end.js';
import { helps } from './clips-helps.js';
import { dizzy, gasp, ouch, panic } from './clips-hurt.js';
import { fidget, fume, held, hurled, laugh, notice, sleep, walk } from './clips-idle.js';
import { recover } from './clips-recover.js';
import { spit } from './clips-spit.js';
import { hear } from './cues.js';
import { apply } from './joints.js';
import { legsOf, pistonsOf } from './legs.js';
import { cornersOfAll } from './pieces.js';
import { SOLID, chew, fresh, off } from './pose.js';
import { TOTAL } from './times.js';
const { abs, floor, max, min, sin } = Math;

export const CARD = {
  name: 'Steamjaw',
  line: 'A guard dog who has forgotten what he guards: always chewing on one old bolt, and proud of a bite he cannot open again.',
  weapon: 'Rears up, ratchets his jaw open down to the floor, leaps and snaps it shut.',
  tool: 'When he is stuck shut, knock the two brass caps out of his hinge: the jaw stays on the floor. Then his upper teeth fall out too.',
  helps:
    'At last somebody plays with him: tug of war with the little ones. He could win every time, and lets go every time.',
  size: [1.45, 2.7, 8.2],
};
export const REEL = {
  'CHOMP!': [
    ['notice', TOTAL.notice],
    ['wind', 1.9],
    ['strike', TOTAL.strike],
    ['recover', TOTAL.recover],
  ],
  'Spit!': [
    ['notice', 0.45],
    ['act', TOTAL.spit, { extra: { act: 'spit' } }],
  ],
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['act', TOTAL.fidget, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', TOTAL.laugh]],
  Gasp: [['gasp', TOTAL.gasp]],
  Panic: [['panic', 1.3]],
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
    spit: [spit, TOTAL.spit],
    fidget: [fidget, TOTAL.fidget],
    disarmed: [disarmed, TOTAL.disarmed],
    surrender: [surrender, TOTAL.surrender],
    helps: [helps, TOTAL.helps],
  };

// Everything one of him is and remembers.
function makeHim(me) {
  const J = me.joints,
    corners = cornersOfAll(me);
  return {
    me,
    J,
    lights: me.lights,
    live: (me.live = { valve: 0, side: 0, dizzy: 0 }),
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    // Springs: how far each part is off the pose right now.
    G: {
      nod: spring(17, 0.16, 0.12, 0.35),
      low: spring(21, 0.18, 0.12, 0.25),
      loose: spring(26, 0.1, 0, 0.12),
      lid: spring(40, 0.14, 0.4, 0.5),
      roof: spring(30, 0.12, 0.4, 0.2),
      y: spring(17, 0.3, 0.22, 0.14),
      rx: spring(10, 0.25, 0.25, 0.2),
      rz: spring(10, 0.22, 0.25, 0.2),
      swing: spring(8, 0.09, 0, 1),
      swing2: spring(9, 0.09, 0, 0.6),
    },
    corners, // of each piece, see pieces.js
    home: Object.keys(corners)
      .filter((n) => J[n])
      .map((n) => ({ j: J[n], at: J[n].position.clone() })), // where these joints belong
    hinge: J.lower.position.clone(),
    roofY: J.roof.position.y,
    legs: legsOf(J),
    pistons: pistonsOf(J),
    mouth: { up: 0, lo: 0, jig: 0, roll: 0, floor: 0 }, // see joints.js
    clip: { id: '', at: -9, move: 0, since: -9, from: null }, // which clip played last and when, since when it plays, the pose it came from
    heard: {}, // cues that have been played
    lost: { capL: 0, capR: 0 }, // seconds since a blow took a cap
    winks: 0,
    e: new T.Euler(), // for pieces.js and snacks.js. His own, because the bolt turns about its axes in the order that was used last
    speed: null,
    // Hit while he lies, sits or hangs in the opening, he gets from there into what follows joint by joint (kit/seam.js), and his own fade is off.
    seam: makeSeam(me, 'upper>body>lower upper>thigh*>shin*>foot*'),
    sway: new Sway(240),
    place: new T.Vector3(),
    placeWas: new T.Vector3(),
  };
}

// ---- the pose of this moment
function aim(him) {
  const { time: t = 0, phase = 'idle', move = 0, reduce = false, extra } = him.asked,
    flash = clamp01(him.asked.flash ?? 0),
    p = clamp01(him.asked.p ?? 0),
    P = (him.P = fresh()),
    idle = phase === 'idle';
  P.calm = reduce ? 0.35 : 1;
  P.t = t;
  // He is never quite still: a slow chew, a cap that breathes, weight from boot to boot.
  if (idle || phase === 'notice') {
    const w = 1 - min(1, move * 2);
    P.y = 0.03 * sin(2.4 * t) * w;
    P.x = -0.07 * sin(1.2 * t) * w;
    P.rz = 0.04 * sin(1.2 * t) * w;
    P.press = 0.14 + 0.07 * sin(2.4 * t);
    chew(P, t, w * (idle ? 1 : 1 - p));
  }
  if (idle) walk(him, t, move);
  const clip = phase === 'act' ? actOf('steamjaw', ACTS, extra?.act) : CLIPS[phase];
  if (clip) clip[0](him, p * clip[1]);
  else if (idle && extra?.calm && move < 0.01) {
    const u = (t % 16) - 6;
    if (u > 0 && u < TOTAL.fidget) fidget(him, u);
  }
  if (idle && flash > 0.42) P.F.mood = 'stun';
  if (idle || phase === 'recover') {
    P.rx -= 0.18 * flash;
    P.nod -= 0.15 * flash;
    P.lid += 0.3 * flash;
  }
}
function show(him) {
  const { seam, asked } = him;
  seam.free();
  apply(him);
  seam.mend(asked.time ?? 0);
}
// What flies cannot be faded, unless it lies there before and after: a cap, or the jaw.
const still = (flying, jawToo) => flying.every((f) => f.n.startsWith('cap') || (f.jaw && jawToo));
// What was cut short fades into what comes next; blows and leaps land on their first frame.
function begin(him, t, before) {
  const { asked, clip, seam, P } = him,
    downed = seam.next(asked, clip.id, clip.at),
    follows = !downed && asked.phase !== 'ouch' && t >= clip.at && t - clip.at < 0.12,
    bothOff = before.off && P.off,
    flying = P.fl.filter((f) => f.n !== 'denture' || f.t > 0.2 || !before.off);
  clip.from = follows && still(before.fl, bothOff) && still(flying, bothOff) ? before : null;
  clip.since = t;
  him.heard = {};
}
function pose(him, asked) {
  const { time: t = 0, phase = 'idle', move } = asked,
    { clip, lost } = him,
    before = him.P,
    id = phase + (asked.extra?.act ?? '');
  him.asked = asked;
  aim(him);
  for (const n in lost) if (!off(him, n)) lost[n] = 0;
  limp(him);
  if (id !== clip.id || t < clip.at || abs((move ?? 0) - clip.move) > 0.3) begin(him, t, before);
  clip.id = id;
  clip.at = t;
  clip.move = move ?? 0;
  const { P } = him,
    { from } = clip,
    left = from ? 1 - ease((t - clip.since) / 0.12) : 0;
  if (left > 0) for (const n in from) if (typeof P[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n], left);
  show(him);
}

// ---- time passes
const top = new T.Vector3(),
  turned = new T.Quaternion(); // only for the length of one call
// push = how he is thrown about: everything loose lags the other way.
function swing(him, dt, push) {
  const { G, P, lost } = him;
  run(G.rx, dt, P.rx, -push.z * 0.05);
  run(G.rz, dt, P.rz, push.x * 0.05);
  run(G.y, dt, P.sit > 0.5 ? 0 : P.y, -push.y * 0.04);
  for (const n in lost) if (off(him, n)) lost[n] += dt;
  run(G.loose, dt, 0, P.loose ? max(-60, min(60, -push.y)) * 0.5 : 0);
  run(G.nod, dt, P.nod - P.gape * (1 - P.share), push.y * 0.05);
  run(G.low, dt, P.gape * P.share * 0.4, -push.y * 0.05);
  run(G.lid, dt, P.lid, -push.y * (P.lid > 0.02 || push.y < -40 ? 0.7 : 0.1));
  if (P.lid + G.lid.x < 0) {
    G.lid.x = -P.lid;
    if (G.lid.v < 0) G.lid.v *= -0.35;
  }
  run(G.roof, dt, 0.24 * max(0, P.press - 0.2), -push.y * 0.12);
  run(G.swing, dt, 0, -push.z * 0.5 - push.y * 0.1);
  run(G.swing2, dt, 0, -push.x * 0.4);
}
function tick(him, dt) {
  const { me, J, P, asked, place, sway } = him;
  if (dt > 0) {
    dt = min(dt, 0.1);
    const size = me.root.scale.x || 1;
    J.upper.updateWorldMatrix(true, false);
    top.setFromMatrixPosition(J.upper.matrixWorld).divideScalar(size);
    J.body.getWorldQuaternion(turned).invert();
    const push = sway.follow(top, dt).applyQuaternion(turned);
    place.copy(me.root.position).divideScalar(size);
    him.speed = pace(him.speed, place, him.placeWas, dt);
    if (P.fl.length > 4) push.set(0, 0, 0);
    else push.multiplyScalar(P.calm);
    swing(him, dt, push);
    const winks = floor(((asked.time ?? 0) + 1.1) / 2.96);
    if (winks !== him.winks) {
      him.winks = winks;
      if (asked.phase === 'idle') me.face?.blink?.();
    }
    playNew(P.on, him.heard, him.asked, (name) => hear(him, name));
    show(him);
  }
  me.face?.tick?.(dt);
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
      G.nod.v -= 3 * power;
      G.low.v += 2 * power;
      G.lid.v += 5 * power;
    },
  };
}
