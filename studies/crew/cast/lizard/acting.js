// How the reel sneak moves. He cannot keep a secret: whatever he is up to, his tail says it first.
//   numbers.js, times.js, shapes.js      places, how long each clip takes, the shapes his tail can take
//   pose.js, clips-*.js                  a clip writes the pose of this moment: plain numbers
//   joints.js, legs.js, plunger.js       put the pose onto his joints
//   coil.js, clear.js, burst.js          the tail: how it lies, how it keeps out of his head, how it all flies apart
//   mouth.js, cues.js                    the crooked mouth; effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets time pass. All that one of him remembers is in `him`; the files keep nothing themselves, because two can live at once.
import * as T from 'three';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { actOf } from '../../kit/acts.js';
import { playNew } from '../../kit/cues.js';
import { makeSeam } from '../../kit/seam.js';
import { split } from '../../kit/split.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { Sway, pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { forget, noPush, settle } from './clear.js';
import { boing } from './clips-boing.js';
import { die, surrender } from './clips-end.js';
import { helps } from './clips-helps.js';
import { disarmed, dizzy, gasp, ouch, panic, tailOnly, unarmed } from './clips-hurt.js';
import { fidget, fume, held, laugh, notice, rest, sleep, walk } from './clips-idle.js';
import { recover } from './clips-recover.js';
import { strike, wind } from './clips-shot.js';
import { hear } from './cues.js';
import { apply, cornersOf, showFace } from './joints.js';
import { makeMouth, mouth } from './mouth.js';
import { SOLID, fresh } from './pose.js';
import { RINGS } from './tail.js';
import { TOTAL } from './times.js';
const { abs, cos, floor, hypot, max, min, sin } = Math,
  V = () => new T.Vector3(),
  row = (n) => Array.from({ length: n }, V);

export const REEL = {
  'Got you!': [
    ['notice', TOTAL.notice],
    ['wind', TOTAL.wind],
    ['strike', TOTAL.strike],
    ['recover', TOTAL.recover],
  ],
  'Boing!': [['act', TOTAL.boing, { extra: { act: 'boing' } }]],
  Walk: [['idle', 2.6, { move: 1 }]],
  Fidget: [['act', TOTAL.fidget, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', TOTAL.laugh]],
  Gasp: [['gasp', TOTAL.gasp]],
  Panic: [['panic', 1.5]],
  Punched: [['ouch', TOTAL.ouch, { hit: 1 }]],
  Dizzy: [['stun', TOTAL.stun, { hit: 1 }]],
  Disarmed: [['act', TOTAL.disarmed, { extra: { act: 'disarmed' }, hit: 1 }]],
  Surrender: [['act', TOTAL.surrender, { extra: { act: 'surrender' } }]],
  Helps: [['act', TOTAL.helps, { extra: { act: 'helps' } }]],
  'Knocked out': [['die', TOTAL.die, { hit: 1 }]],
};
export const CARD = {
  name: 'Reel Sneak',
  line: 'He cannot keep a secret: whatever he is up to, his tail says it first.',
  weapon: 'Winds up his spring tail, shoots a suction cup out of his chin and wants to reel you in.',
  tool: 'Knock the brass pin out of his chin and the cable drum rolls away. His tail alone is only good for one swing.',
  helps: 'Lowers his suction cup into the old well, very carefully, and pulls out a little one who loves falling in.',
  size: [2.7, 3.1, 13.5],
};

// Which clip plays, and how many seconds its 0..1 are.
const CLIPS = {
    notice: [notice, TOTAL.notice],
    wind: [wind, TOTAL.wind],
    strike: [strike, TOTAL.strike],
    recover: [recover, TOTAL.recover],
    laugh: [laugh, TOTAL.laugh],
    gasp: [gasp, TOTAL.gasp],
    panic: [panic, 1],
    ouch: [ouch, TOTAL.ouch],
    stun: [dizzy, TOTAL.stun],
    sleep: [sleep, 1],
    fume: [fume, 3],
    held: [held, 6],
    thrown: [held, 6],
    die: [die, TOTAL.die],
  },
  ACTS = {
    boing: [boing, TOTAL.boing],
    fidget: [fidget, TOTAL.fidget],
    disarmed: [disarmed, TOTAL.disarmed],
    surrender: [surrender, TOTAL.surrender],
    helps: [helps, TOTAL.helps],
  },
  // Without his drum the whole attack is one clip; so far it has come when each part begins.
  BARE = { wind: 0, strike: TOTAL.wind, recover: TOTAL.wind + TOTAL.strike };

// Everything one of him is and remembers.
function makeHim(me) {
  return {
    me,
    J: me.joints,
    live: (me.live = { dizzy: 0 }),
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    // Springs: how far each part is off the pose right now.
    G: {
      rx: spring(11, 0.25, 0.25, 0.16),
      rz: spring(11, 0.22, 0.25, 0.16),
      y: spring(17, 0.3, 0.2, 0.14),
      hx: spring(15, 0.18, 0.22, 0.3),
      hy: spring(14, 0.3, 0.12, 0.3),
      hz: spring(13, 0.16, 0.2, 0.25),
      tw: spring(11, 0.13, 0.2, 0.45),
      ts: spring(7, 0.12, 0, 1.2),
      tn: spring(8.5, 0.1, 0, 1.2),
      cup: spring(24, 0.12, 0.3, 0.45),
      swing: spring(6.5, 0.08, 0, 1.1),
      sway: spring(5.8, 0.08, 0, 1.0),
    },
    corners: cornersOf(me),
    // Where body and head stand, see joints.js.
    bodyQ: new T.Quaternion(),
    headQ: new T.Quaternion(),
    bodyAt: V(),
    headAt: V(),
    bar: { p: row(RINGS), d: row(RINGS), w: row(RINGS) }, // the tail, ring by ring: place, direction, width axis
    push: noPush(), // how his head pushes it away
    cable: row(me.rope.n),
    mouth: makeMouth(),
    lost: null, // seconds since the pin was knocked off, or null
    lostAt: 0,
    fell: { x: 0, z: 0, yaw: 0 }, // where he stood then
    hides: { age: 0, limp: false }, // how Surrender began: is all of it on the floor already, the tail too?
    speed: null, // how fast he really goes, null: not at all
    winks: 0,
    heard: {},
    // Which clip played last and when, since when it plays, the pose it came from and how long it takes to leave it.
    // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows (kit/seam.js): first the weight, a moment later boots and hands (names that end in a figure).
    clip: { id: '', at: -9, since: -9, from: null, fade: 0.12, downed: false },
    seam: makeSeam(me, 'body>head body>jaw head>pin body>thigh*>shin*>foot*', 'drum'),
    sway: new Sway(200),
    rootWas: V(),
  };
}

// ---- the pose of this moment
function aim(him) {
  const { time: t = 0, phase = 'idle', move = 0, reduce = false, extra } = him.asked,
    asked = him.asked.p ?? 0,
    p = Number.isFinite(asked) ? clamp01(asked) : 0,
    flash = clamp01(him.asked.flash ?? 0),
    bare = him.lost !== null;
  him.P = fresh();
  him.P.t = t;
  him.P.calm = reduce ? 0.35 : 1;
  // Never still: he breathes with the spring, shifts his weight, and his eyes go everywhere but to you.
  if (phase === 'idle' || phase === 'notice') rest(him, move);
  if (phase === 'idle') walk(him, move);
  const clip = phase === 'act' ? actOf('lizard', ACTS, extra?.act) : CLIPS[phase];
  if (bare && phase in BARE) tailOnly(him, BARE[phase] + p * TOTAL[phase]);
  else if (clip) clip[0](him, p * clip[1]);
  else if (phase === 'idle' && extra?.calm && move < 0.01) {
    const u = (t % 17) - 7;
    if (u > 0 && u < TOTAL.fidget) fidget(him, u);
  }
  if (bare && extra?.act !== 'helps') unarmed(him);
  const { P } = him;
  if (phase === 'idle' && flash > 0.42) P.F.mood = 'stun';
  if (phase === 'idle' || phase === 'recover') {
    P.hx -= 0.2 * flash;
    P.rx -= 0.08 * flash;
  }
}
// Has his pin gone, and how long ago? `follows`: this picture comes straight after the last one.
function look(him, t, follows) {
  const { me, J, fell } = him,
    { root } = me,
    size = root.scale.x || 1;
  if (!J.pin.userData.off) {
    him.lost = null;
    return;
  }
  if (him.lost === null) {
    him.lostAt = follows ? t : t - 99;
    fell.x = root.position.x / size;
    fell.z = root.position.z / size;
    fell.yaw = root.rotation.y;
  }
  if (t < him.lostAt) him.lostAt = t - 99;
  him.lost = t - him.lostAt;
}
// He has gone on: what he lost stays where it fell.
function leaveBehind({ P, me: { root }, fell, lost }) {
  const size = root.scale.x || 1,
    x = fell.x - root.position.x / size,
    z = fell.z - root.position.z / size,
    r = root.rotation.y,
    k = ease(lost / 0.5);
  if (abs(x) + abs(z) + abs(fell.yaw - r) > 1e-3)
    P.away = { x: k * (x * cos(r) - z * sin(r)), z: k * (x * sin(r) + z * cos(r)), yaw: k * (fell.yaw - r) };
}
const HURT = new Set(['ouch', 'stun', 'die']),
  LIMB = /\d$/;
// How long he takes from the last clip into this one.
function fadeOf({ id, from }, now, phase) {
  if (now.startsWith('idle') && id.startsWith('idle')) return 0.22;
  return from && max(from.tap, from.hand, from.claw) > 0.3 && !HURT.has(phase) ? 0.26 : 0.12;
}
// Out of the pose he was in into the new one.
function blend({ P, clip, seam }, t) {
  const { from, downed, since, fade } = clip;
  if (!from) return;
  const left = downed ? seam.k(t) : 1 - ease((t - since) / fade),
    late = downed ? seam.lag(t) : left;
  if (!(left > 0)) return;
  const { x0, z0, x1, z1, wag } = P;
  for (const n in from) {
    if (typeof P[n] !== 'number' || typeof from[n] !== 'number' || SOLID.has(n)) continue;
    if ((n === 'out' || n === 'hook') && P[n] === 1) continue;
    P[n] = mix(P[n], from[n], LIMB.test(n) ? late : left);
  }
  // Two beats of the tail cross over, each in its own time.
  P.wag = wag * (1 - left);
  P.wag2 = from.wag * left;
  P.wagf2 = from.wagf;
  if (left >= 1) return;
  // A boot that has to stand somewhere else now is lifted there.
  P.y0 += min(0.4, 0.6 * hypot(x0 - from.x0, z0 - from.z0)) * hop(left);
  P.y1 += min(0.4, 0.6 * hypot(x1 - from.x1, z1 - from.z1)) * hop(left);
}
function show(him) {
  him.seam.free();
  apply(him);
  him.seam.mend(him.asked.time ?? 0);
}
function pose(him, asked) {
  const { clip, seam } = him,
    before = him.P,
    { time: t = 0, phase = 'idle', p = 0, move = 0, extra } = (him.asked = asked),
    id = phase + (extra?.act ?? '') + (phase === 'idle' && move >= 0.01 ? 'walk' : ''),
    begins = id !== clip.id || t < clip.at,
    follows = t >= clip.at && t - clip.at < 0.5;
  look(him, t, follows);
  if (id === 'actsurrender' && begins) {
    const down = him.lost === null ? (follows && before.off === 2) || p > 0.15 : him.lost > 2;
    him.hides = { age: down ? 9 : 0, limp: follows && before.limp > 0.5 };
  }
  aim(him);
  if (him.lost !== null && him.P.off === 2) leaveBehind(him);
  if (begins) {
    clip.downed = seam.next(asked, clip.id, clip.at);
    clip.from = t >= clip.at && t - clip.at < 0.12 && !before.bang && !him.P.bang ? before : null;
    clip.since = t;
    clip.fade = fadeOf(clip, id, phase);
    him.heard = {};
    if (!clip.from) forget(him.push);
  }
  clip.id = id;
  clip.at = t;
  blend(him, t);
  show(him);
  showFace(him);
}

// ---- time passes
const top = V(), // only for the length of one call
  root = V(),
  turned = new T.Quaternion();
// push = how he is thrown about: everything loose lags the other way.
function swing({ P, G }, dt, push) {
  const a = P.bang ? push.set(0, 0, 0) : push.multiplyScalar(P.calm),
    hangs = P.hang > 0.2;
  if (P.sit > 0.5 || P.hook > 0 || P.air > 0.5) {
    run(G.rx, dt, 0, 0);
    run(G.rz, dt, 0, 0);
    run(G.y, dt, 0, 0);
  } else {
    run(G.rx, dt, P.rx, -a.z * 0.05);
    run(G.rz, dt, P.rz, a.x * 0.05);
    run(G.y, dt, P.y, -a.y * 0.04);
  }
  run(G.hx, dt, P.hx, a.y * 0.05 - a.z * 0.05);
  run(G.hy, dt, P.hy);
  run(G.hz, dt, P.hz, a.x * 0.06);
  run(G.tw, dt, P.wind, (-a.y * 0.1 + a.z * 0.08) * P.loose);
  run(G.ts, dt, P.ty0 + P.ry, a.x * 0.35 * P.loose);
  run(G.tn, dt, P.rx, a.y * 0.16 + a.z * 0.1);
  run(G.cup, dt, P.poke, -a.z * 0.1);
  run(G.swing, dt, 0, hangs ? -a.z * 0.35 : 0);
  run(G.sway, dt, 0, hangs ? -a.x * 0.35 : 0);
}
function tick(him, dt) {
  const { me, P, J, asked } = him;
  if (dt > 0) {
    dt = min(dt, 0.1);
    const size = me.root.scale.x || 1;
    J.body.updateWorldMatrix(true, false);
    top.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size);
    J.body.getWorldQuaternion(turned).invert();
    const push = him.sway.follow(top, dt).applyQuaternion(turned);
    him.speed = pace(him.speed, root.copy(me.root.position).divideScalar(size), him.rootWas, dt);
    swing(him, dt, push);
    const winks = floor(((asked.time ?? 0) + 1.1) / 2.7);
    if (winks !== him.winks) {
      him.winks = winks;
      if (asked.phase === 'idle') me.face?.blink?.();
    }
    playNew(P.on, him.heard, him.asked, (n) => hear(him, n));
    settle(him, dt);
    show(him);
  }
  me.face?.tick?.(dt);
  mouth(him, dt);
}

export function makeActing(me) {
  weld(me);
  split(me, me.strip.mesh, 6, null, { ring: 16, rings: me.strip.n, cuts: () => [18, 36, 54, 72, 90] }); // he bursts: the tail breaks up; every other part hangs on `all` for good
  const him = makeHim(me),
    { G } = him;
  pose(him, him.asked);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    // A blow knocks at everything loose, whatever he is doing. The direction is in his own space.
    punch([x, , z], power = 1) {
      G.rx.v += 2.2 * z * power;
      G.rz.v -= 2.2 * x * power;
      G.hx.v -= 4 * power;
      G.hz.v -= 3 * x * power;
      G.tw.v += 7 * power;
      G.ts.v += 5 * x * power;
      G.cup.v += 6 * power;
    },
  };
}
