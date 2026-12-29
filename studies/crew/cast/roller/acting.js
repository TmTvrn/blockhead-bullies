// How the roller moves.
//   numbers.js, times.js             places and sizes, and when what happens
//   drive.js, trip.js                where his car is: after the strike, and in Helps
//   pose.js, clips-*.js, little.js   a clip writes the pose of this moment: plain numbers
//   joints.js, fork.js, flying.js, paint.js      put the pose onto his joints and the paint onto the floor
//   cues.js                          effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets time pass. All that one of him remembers is in `him`; the files keep nothing themselves, because two can live at once.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { actOf } from '../../kit/acts.js';
import { playNew } from '../../kit/cues.js';
import { placeIn } from '../../kit/joints.js';
import { sadMouth } from '../../kit/sadmouth.js';
import { makeSeam } from '../../kit/seam.js';
import { split } from '../../kit/split.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { Sway, pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { disarmed } from './clips-bare.js';
import { strike, wind } from './clips-coat.js';
import { dry } from './clips-dry.js';
import { die, surrender } from './clips-end.js';
import { fidget } from './clips-fidget.js';
import { helps } from './clips-helps.js';
import { dizzy, gasp, ouch, panic } from './clips-hurt.js';
import { coughs, drive, fume, held, laugh, notice, sleep, stand } from './clips-idle.js';
import { recover } from './clips-recover.js';
import { hear, scrape } from './cues.js';
import { cornersOfAll } from './flying.js';
import { sidesOf } from './fork.js';
import { apply } from './joints.js';
import { RW } from './model.js';
import { R, WALK } from './numbers.js';
import { SOLID, fresh } from './pose.js';
import { TOTAL } from './times.js';
import { DONE, ride } from './trip.js';
const { PI, floor, max, min, round, sin } = Math,
  V = () => new T.Vector3();

export const CARD = {
  name: 'Roller',
  line: 'A painter with one opinion: the world should be flat, green, and exactly straight.',
  weapon: 'Soaks his sponge drum in acid, swings it over his head, slams it down and rolls a perfect strip over you.',
  tool: 'Knock the two steel pins out of his fork while he admires his strip: the drum rolls away without him.',
  helps:
    'With one fork arm left he rolls a bumpy path flat for the little ones. Then he sees his own wheel prints on it, sighs, and mops his way back.',
  size: [1.5, 2.9, 9.6],
};
export const REEL = {
  'Fresh coat!': [
    ['notice', TOTAL.notice],
    ['wind', TOTAL.wind],
    ['strike', TOTAL.strike],
    ['recover', TOTAL.recover],
  ],
  'Spin dry!': [
    ['notice', 0.4],
    ['act', TOTAL.dry, { extra: { act: 'dry' } }],
  ],
  Walk: [['idle', 2.6, { move: 1 }]],
  Fidget: [['act', TOTAL.fidget, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', TOTAL.laugh]],
  Gasp: [['gasp', TOTAL.gasp]],
  Panic: [['panic', 1.4]],
  Punched: [['ouch', TOTAL.ouch, { hit: 1 }]],
  Dizzy: [['stun', TOTAL.stun, { hit: 1 }]],
  Disarmed: [['act', TOTAL.disarmed, { extra: { act: 'disarmed' }, hit: 1 }]],
  Surrender: [['act', TOTAL.surrender, { extra: { act: 'surrender' } }]],
  Helps: [['act', TOTAL.helps, { extra: { act: 'helps' } }]],
  'Knocked out': [['die', TOTAL.die, { hit: 1 }]],
};

// Which clip plays, and how many seconds its 0..1 are. Each is told the pose, the second, the 0..1 and what was asked for.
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
    held: [held, 1],
    thrown: [held, 1],
    die: [die, TOTAL.die],
  },
  ACTS = {
    dry: [dry, TOTAL.dry],
    fidget: [fidget, TOTAL.fidget],
    disarmed: [disarmed, TOTAL.disarmed],
    surrender: [surrender, TOTAL.surrender],
    helps: [helps, TOTAL.helps],
  };

// Springs: how far each part is off the pose right now.
const springs = () => ({
  rx: spring(13, 0.2, 0.2, 0.12),
  rz: spring(12, 0.2, 0.25, 0.12),
  y: spring(19, 0.24, 0.25, 0.16),
  lean: spring(15, 0.09, 0, 0.3), // the chimney, to the side and forward
  nod: spring(17, 0.1, 0, 0.3),
  cap: spring(24, 0.14, 0.25, 0.35),
  slop: spring(9, 0.07, 0, 0.5), // what is in his tray
  slop2: spring(10, 0.07, 0, 0.5),
  hang: spring(16, 0.12, 0.2, 0.3), // the arms of the fork
  hang2: spring(14, 0.12, 0.2, 0.3),
  droop: spring(12, 0.12, 0, 0.6), // the cylinder where the right one was
});
// Everything one of him is and remembers.
function makeHim(me) {
  const J = me.joints,
    G = springs(),
    corners = cornersOfAll(J),
    of = (look) => Object.fromEntries(Object.keys(corners).map((n) => [n, look(J[n])]));
  return {
    me,
    J,
    G,
    live: (me.live = { smoke: 0, side: 0, dizzy: 0, whirl: 0 }),
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    sides: sidesOf(J, G), // left and right of the fork
    corners, // of every part, for the floor
    homes: of((j) => j.position.clone()), // where every part belongs, in its parent
    rests: of((j) => placeIn(J.all, j)), // and in `all`
    carHome: J.car.position.clone(),
    speed: null, // how fast he really goes, null: not at all
    gone: 0, // how far he has driven
    trail: { long: 0, fresh: 0 }, // the strip behind him, and how wet it still is
    scraped: 0, // seconds since the last sparks under his fork
    winks: 0,
    heard: {},
    clip: { id: '', at: -9, since: -9, from: null }, // which clip played last and when, since when it plays, the pose it came from
    downed: false, // hit while he lies, sits or hangs in the opening: he gets from there into what follows joint by joint (kit/seam.js), so his own fade is off then
    seam: makeSeam(me, 'body>car'),
    sway: new Sway(200),
    rootWas: V(),
    mouth: null,
  };
}

// ---- the pose of this moment
function aim(him) {
  const { time: t = 0, phase = 'idle', move = 0, reduce = false, extra } = him.asked,
    p = clamp01(him.asked.p ?? 0),
    flash = him.asked.flash ?? 0,
    P = (him.P = fresh());
  P.t = t;
  P.calm = reduce ? 0.35 : 1;
  if (phase === 'idle' || phase === 'notice') stand(P, move);
  if (phase === 'idle') {
    if (move > 0.01) drive(P, move);
    else if (extra?.calm) {
      const u = (t % 17) - 7;
      if (u > 0 && u < TOTAL.fidget) fidget(P, u);
      else coughs(P, u + 4);
    }
  }
  const clip = phase === 'act' ? actOf('roller', ACTS, extra?.act) : CLIPS[phase];
  if (clip) clip[0](P, p * clip[1], p, him.asked);
  if (phase === 'idle' && flash > 0.42) P.F.mood = 'stun';
  if (phase === 'idle' || phase === 'recover') {
    P.rx -= 0.12 * clamp01(flash);
    P.cap += 0.25 * clamp01(flash);
  }
}
// A blow took a pin: that fork only hangs on by a hook. The drum sags to that side whatever he does and scrapes along, throwing sparks. +1 left, -1 right, 0 both or none.
const unpinned = ({ J: { pinL, pinR } }) => (pinL.userData.off ? 1 : 0) - (pinR.userData.off ? 1 : 0);
const AWAY = new Set(['act', 'die', 'held', 'thrown']); // here the clip says where the drum is
function sag(him) {
  const g = unpinned(him),
    { P } = him,
    { phase = 'idle' } = him.asked;
  if (!g || AWAY.has(phase) || P.lost || P.free) return;
  const strikes = phase === 'strike' ? 1 : 0;
  P.tilt -= g * (0.17 + 0.05 * strikes + 0.03 * sin(P.t * (strikes ? 47 : 6)) * P.calm);
  P.dy += 0.12;
  P.rz -= g * 0.05;
  P.by -= g * 0.05 * strikes;
  if (phase !== 'recover' || P.way.k) P.F.look = mix(P.F.look, 0.7 * g, 0.4);
}
// `a`, some whole steps further, as near to `b` as that gets it.
const near = (a, b, step) => a - round((a - b) / step) * step;
// What was cut short fades into what comes next; wheels and drum take the short way round.
function begin(him, before, id) {
  const { P, clip, asked } = him,
    { time: t = 0, phase } = asked,
    whole = before.lost ? P.lost : !before.fl.length && !P.fl.length;
  him.downed = him.seam.next(asked, clip.id, clip.at);
  clip.id = id;
  clip.since = t;
  him.heard = {};
  clip.from = null;
  if (him.downed || phase === 'ouch' || t < clip.at || t - clip.at >= 0.12 || !whole) return;
  before.drive = near(before.drive, P.drive, (2 * PI * RW) / 5);
  before.dr = near(before.dr, P.dr, (2 * PI * R) / 5);
  before.slL = before.slR = 0;
  before.ry = near(before.ry, P.ry, 2 * PI);
  clip.from = before;
}
// So much of the pose he was in still counts.
function blend({ P, clip: { from } }, left) {
  if (!from || !(left > 0)) return;
  for (const n in from) if (typeof P[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n], left);
}
function show(him) {
  him.seam.free();
  apply(him);
  him.seam.mend(him.asked.time ?? 0);
}
function pose(him, asked) {
  const { clip } = him,
    before = him.P,
    { time: t = 0, phase = 'idle', move, extra } = (him.asked = asked),
    id = phase + (extra?.act ?? '') + (phase === 'idle' && move > 0.3 ? 'go' : '');
  aim(him);
  sag(him);
  if (id !== clip.id || t < clip.at) begin(him, before, id);
  clip.at = t;
  blend(him, 1 - ease((t - clip.since) / 0.12));
  show(him);
}

// ---- time passes
const DOWN = -0.58, // the angle of the fork while it holds the drum
  top = V(), // only for the length of one call
  root = V(),
  turned = new T.Quaternion();
// push = how he is thrown about: everything loose lags the other way.
function swing({ P, G }, dt, push) {
  const a = P.fl.length > 4 ? push.set(0, 0, 0) : push.multiplyScalar(P.calm);
  run(G.rx, dt, P.rx, -a.z * 0.02);
  run(G.rz, dt, P.rz, a.x * 0.02);
  run(G.y, dt, P.y, -a.y * 0.03);
  run(G.lean, dt, 0, a.x * 0.12);
  run(G.nod, dt, 0, -a.z * 0.12);
  run(G.cap, dt, P.cap, -a.y * 0.12 + a.z * 0.05);
  run(G.slop, dt, 0, a.z * 0.12);
  run(G.slop2, dt, 0, a.x * 0.12);
  run(G.hang, dt, P.free ? P.aL : DOWN, -a.y * 0.05);
  run(G.hang2, dt, P.free ? P.aR : DOWN, -a.y * 0.05);
  run(G.droop, dt, P.offR, -a.y * 0.2);
}
// The road under his wheels: his real speed, or his own pace when he drives on the spot.
function goOn(him, dt) {
  const { asked, trail } = him,
    move = asked.phase === 'idle' ? clamp01(asked.move ?? 0) : 0,
    way = (move > 0.01 ? (him.speed ?? move * WALK) : 0) * dt;
  him.gone += way;
  if (way > 0) {
    if (!(trail.fresh > 0)) trail.long = 0;
    trail.long = min(9.2, trail.long + way);
    trail.fresh = 1;
  } else {
    trail.fresh = max(0, trail.fresh - dt * 1.6);
    if (!trail.fresh) trail.long = 0;
  }
}
function scrapes(him, dt) {
  const g = unpinned(him),
    { phase, move = 0 } = him.asked;
  if (!g || !(phase === 'strike' || (phase === 'idle' && move > 0.3))) return;
  him.scraped += dt;
  if (him.scraped <= (phase === 'strike' ? 0.05 : 0.2)) return;
  him.scraped = 0;
  scrape(him, g);
}
function tick(him, dt) {
  const { me, P, J, asked } = him;
  if (dt > 0) {
    dt = min(dt, 0.1);
    const size = me.root.scale.x || 1;
    J.body.updateWorldMatrix(true, false);
    top.set(0, 1.6, 0).applyMatrix4(J.body.matrixWorld).divideScalar(size);
    J.body.getWorldQuaternion(turned).invert();
    const push = him.sway.follow(top, dt).applyQuaternion(turned);
    root.copy(me.root.position).divideScalar(size);
    him.speed = pace(him.speed, root, him.rootWas, dt, 16);
    goOn(him, dt);
    swing(him, dt, push);
    const winks = floor(((asked.time ?? 0) + 0.7) / 3.3);
    if (winks !== him.winks) {
      him.winks = winks;
      if (asked.phase === 'idle') me.face?.blink?.();
    }
    scrapes(him, dt);
    playNew(P.on, him.heard, him.asked, (n) => hear(him, n));
    show(him);
  }
  me.face?.tick?.(dt);
  him.mouth.tick(dt, P.F.sad);
}

export function makeActing(me) {
  weld(me);
  split(me, 'discs', 2, (v) => (v.x > 0 ? 0 : 1)); // two disks, the sponge between them is a piece of its own
  const mouth = sadMouth(me);
  me.root.updateMatrixWorld(true);
  const him = makeHim(me),
    { G, J } = him;
  him.mouth = mouth;
  J.kid.visible = false; // the first little one, see model.js
  me.lane.plan(ride, DONE + 0.05); // once, while he is made: 1100 steps would be a hiccup in the middle of a game
  pose(him, him.asked);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    // A blow knocks at everything loose, whatever he is doing; its direction is in his own space.
    punch([x, , z], power = 1) {
      G.rx.v += 1.6 * z * power;
      G.rz.v -= 1.6 * x * power;
      G.lean.v += 4 * x * power;
      G.nod.v -= 4 * power;
      G.cap.v += 4 * power;
      G.slop.v += 3 * power;
    },
  };
}
