// How Cinder Top moves. He is a real top: he stands on two boots or on one point, his axis leans and goes round, and how far he can fall over is found from what touches the floor first.
//   numbers.js, times.js, dance.js     places and sizes; when what happens; the physics of his dance, worked out once
//   pose.js, clips-*.js                a clip writes the pose of this moment: plain numbers
//   joints.js, flights.js, rope.js     put the pose onto his joints; what has come off flies; the rope he winds for a little one
//   hulls.js                           the outermost corners of each piece, for floors and falls
//   cues.js                            effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets time pass. All that one Cinder Top remembers is in `him`; the files keep nothing themselves, because two of them can live at once.
import { PI, abs, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { playNew } from '../../kit/cues.js';
import { sadMouth } from '../../kit/sadmouth.js';
import { makeSeam } from '../../kit/seam.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { disarmed } from './clips-bare.js';
import { pirouette, wind } from './clips-dance.js';
import { die } from './clips-end.js';
import { helps } from './clips-helps.js';
import { surrender } from './clips-hide.js';
import { dizzy, gasp, held, ouch, panic, thrown } from './clips-hurt.js';
import { fidget, fume, laugh, notice, sleep, stand, walk } from './clips-idle.js';
import { waltz } from './clips-waltz.js';
import { hear } from './cues.js';
import { LOOP } from './dance.js';
import { hullsOf } from './hulls.js';
import { apply } from './joints.js';
import { Q, TAU, V } from './numbers.js';
import { fresh, off } from './pose.js';
import { TOTAL } from './times.js';
const { floor, hypot, round } = Math;

export const CARD = {
  name: 'Cinder Top',
  line: 'A star dancer, offended by silence: his face never spins, his skirt never stops, and every fall was meant to be part of it.',
  weapon: 'Pirouette: winds up his skirt, throws out three curved blades and whirls round you on one steel point.',
  tool: 'After each dance he topples and lies there posing. Punch out a blade pin, then the brass buckle on top: the skirt flies off in two halves, and a top without a flywheel falls over.',
  helps:
    'He is a rope winder: he turns slowly on his point and lays a tangled rope round his skirt for a little one. He gives it back as a perfect ring; one tug, and it is a heap again.',
  pace: 1.15,
  size: [1.75, 3.0, 9.2],
};
export const REEL = {
  'Pirouette!': [
    ['notice', TOTAL.notice],
    ['wind', TOTAL.wind],
    ['strike', LOOP],
    ['recover', TOTAL.recover],
  ],
  'Waltz!': [
    ['notice', 0.45],
    ['act', TOTAL.waltz, { extra: { act: 'waltz' } }],
  ],
  Walk: [['idle', 3.2, { move: 1 }]],
  Fidget: [['act', TOTAL.fidget, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', TOTAL.laugh]],
  Gasp: [['gasp', TOTAL.gasp]],
  Panic: [['panic', TOTAL.panic]],
  Punched: [['ouch', TOTAL.ouch, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: [['act', TOTAL.disarmed, { extra: { act: 'disarmed' }, hit: 1 }]],
  Surrender: [['act', TOTAL.surrender, { extra: { act: 'surrender' } }]],
  Helps: [['act', TOTAL.helps, { extra: { act: 'helps' } }]],
  'Knocked out': [['die', TOTAL.die, { hit: 1 }]],
};

// Which clip plays, and how many seconds its 0..1 are.
const recover = (him, u) => pirouette(him, LOOP + u); // still the same dance
const CLIPS = {
    notice: [notice, 1],
    wind: [wind, TOTAL.wind],
    strike: [pirouette, LOOP],
    recover: [recover, TOTAL.recover],
    laugh: [laugh, TOTAL.laugh],
    gasp: [gasp, TOTAL.gasp],
    panic: [panic, TOTAL.panic],
    ouch: [ouch, TOTAL.ouch],
    stun: [dizzy, 2],
    sleep: [sleep, 1],
    fume: [fume, 1],
    held: [held, 1],
    thrown: [thrown, 1],
    die: [die, TOTAL.die],
  },
  ACTS = {
    waltz: [waltz, TOTAL.waltz],
    fidget: [fidget, TOTAL.fidget],
    disarmed: [disarmed, TOTAL.disarmed],
    surrender: [surrender, TOTAL.surrender],
    helps: [helps, TOTAL.helps],
  };

// Everything one Cinder Top is and remembers.
function makeHim(me) {
  const J = me.joints;
  return {
    me,
    J,
    lights: me.lights,
    live: (me.live = { spin: 0, dizzy: 0 }),
    mouth: sadMouth(me, 26),
    ...hullsOf(me),
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    G: {
      lx: spring(9, 0.24, 0.22, 0.14),
      lz: spring(9, 0.24, 0.22, 0.14),
      y: spring(17, 0.3, 0.2, 0.12),
      tx: spring(13, 0.14, 0.35, 0.09),
      tz: spring(13, 0.14, 0.35, 0.09),
      drop: spring(24, 0.16, 0, 0.09),
      spin: spring(11, 0.2, 0.1, 0.35),
      A: spring(15, 0.12, 0, 0.3),
      B: spring(17, 0.12, 0, 0.3),
      C: spring(13, 0.12, 0, 0.3),
      key: spring(20, 0.1, 0, 0.6),
    },
    clip: { id: '', at: -9, since: -9, from: null, downed: false, way: 0 }, // which clip played last and when, since when it plays, the pose it came from, how far his skirt still has to go round
    heard: {}, // which cues of this clip have been played
    lost: {}, // which parts he has lost, and which was the last
    lastLost: null,
    halves: [
      { p: V(), q: Q(), off: 0 },
      { p: V(), q: Q(), off: 0 },
    ], // of his skirt, while he hides behind them
    folded: null, // the corners of the two halves with their blade folded, see clips-hide.js
    own: {}, // where each flying part would be if it had not come off
    skirtTurn: 0,
    speed: null, // how fast he really goes
    root: V(),
    rootWas: V(),
    way: { seen: false, top: V(), vel: V(), spin: 0, fast: 0, turned: 0 }, // of his head and his skirt in the last picture
    winks: 0,
    // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows joint by joint (kit/seam.js), so his own fade is off then.
    seam: makeSeam(me, 'body>hip*>leg*>foot*'),
  };
}

// ---- the pose of this moment
function aim(him) {
  const { time: t = 0, phase = 'idle', move = 0, reduce = false, extra } = him.asked,
    p = clamp01(him.asked.p ?? 0),
    flash = clamp01(him.asked.flash ?? 0),
    P = (him.P = fresh());
  P.calm = reduce ? 0.35 : 1;
  P.t = t;
  if (phase === 'idle' || phase === 'notice') stand(P, 1 - min(1, move * 2));
  const clip = phase === 'act' ? ACTS[extra?.act] : CLIPS[phase];
  if (clip) clip[0](him, p * clip[1]);
  if (phase !== 'idle') return;
  walk(him, move);
  const u = (t % 17) - 7;
  if (extra?.calm && move < 0.01 && u > 0 && u < TOTAL.fidget) {
    him.P = Object.assign(fresh(), { calm: P.calm, t });
    fidget(him, u);
  }
  if (flash > 0.42) him.P.F.mood = 'stun';
  him.P.lz -= 0.16 * flash;
  him.P.open -= 0.4 * flash;
}
const SOLID = new Set(['t', 'calm', 'off', 'rope', 'dead', 'boom', 'flat', 'hu', 'laid', 'keyTurn', 'w', 'spin']);
// Out of the pose he was in into the new one. The skirt takes the short way round, and more time than the rest of him.
function blend({ P, clip }, t) {
  const { from, since, way } = clip;
  if (way && t - since < 0.5) P.spin += way * (1 - ease((t - since) / 0.5));
  const left = from ? 1 - ease((t - since) / 0.12) : 0;
  if (!(left > 0)) return;
  for (const n in from)
    if (typeof P[n] === 'number' && typeof from[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n], left);
  for (const i of [0, 1]) {
    const far = hypot(from['x' + i] - P['x' + i], from['z' + i] - P['z' + i]);
    if (P['a' + i] < 0.02 && far > 0.03 && P['y' + i] < 0.05) P['y' + i] = max(P['y' + i], 0.07 * sin(PI * left));
  }
}
function show(him) {
  him.seam.free();
  apply(him);
  him.seam.mend(him.asked.time ?? 0);
}
function pose(him, s) {
  const { clip, seam, lost } = him,
    { time: t = 0, phase = 'idle' } = s,
    id = phase + (s.extra?.act ?? '') + (phase === 'idle' && (s.move ?? 0) > 0.01 ? '+' : ''),
    old = him.P;
  him.asked = s;
  for (const n of ['bladeA', 'buckle', 'bladeB']) {
    if (off(him, n) && !lost[n]) him.lastLost = n;
    lost[n] = off(him, n);
  }
  aim(him);
  const { P } = him;
  if (id !== clip.id || t < clip.at) {
    clip.downed = seam.next(s, clip.id, clip.at);
    const whole = !old.fl.length && !P.fl.length && !old.rope && !P.rope,
      follows = !clip.downed && t >= clip.at && t - clip.at < 0.12 && whole;
    clip.from = follows ? { ...old, key: P.key } : null;
    clip.way = follows ? old.spin - P.spin - TAU * round((old.spin - P.spin) / TAU) : 0;
    clip.since = t;
    him.heard = {};
  }
  clip.id = id;
  clip.at = t;
  blend(him, t);
  show(him);
}

// ---- time passes
const top = V(), // only for the length of one tick
  went = V(),
  push = V(),
  turned = Q();
// How his head is thrown about, seen from his body.
function thrownAbout(him, dt) {
  const { J, me, way } = him,
    size = me.root.scale.x || 1;
  J.head.updateWorldMatrix(true, false);
  top.setFromMatrixPosition(J.head.matrixWorld).divideScalar(size);
  J.body.getWorldQuaternion(turned).invert();
  push.set(0, 0, 0);
  if (way.seen && top.distanceTo(way.top) < 40 * dt + 0.3) {
    went.copy(top).sub(way.top).divideScalar(dt);
    push
      .copy(went)
      .sub(way.vel)
      .divideScalar(max(dt, 1 / 60))
      .clampLength(0, 160)
      .applyQuaternion(turned);
    way.vel.copy(went);
  } else way.vel.set(0, 0, 0);
  way.top.copy(top);
  way.seen = true;
  him.root.copy(me.root.position).divideScalar(size);
  him.speed = pace(him.speed, him.root, him.rootWas, dt);
}
function swing(him, dt) {
  const { P, G, way } = him,
    a = P.fl.length > 5 ? push.set(0, 0, 0) : push.multiplyScalar(P.calm),
    step = P.spin - way.spin - TAU * round((P.spin - way.spin) / TAU),
    fast = max(-40, min(40, step / dt)),
    jerk = abs(fast - way.fast) < 60 ? fast - way.fast : 0,
    slowly = 1 - min(1, abs(fast) / 14),
    onBoots = P.tip > 0.5 ? 0 : 1;
  way.spin = P.spin;
  way.fast = fast;
  if (!onBoots || P.flat) G.lx.was = G.lz.was = null;
  run(G.lx, dt, P.lx, a.x * 0.03 * onBoots);
  run(G.lz, dt, P.lz, a.z * 0.03 * onBoots);
  run(G.y, dt, P.dy, -a.y * 0.04);
  run(G.tx, dt, P.lx * onBoots, -a.x * 0.02 * slowly);
  run(G.tz, dt, P.lz * onBoots, -a.z * 0.02 * slowly);
  run(G.drop, dt, 0, a.y * 0.12 * slowly);
  if (slowly < 0.5) G.spin.was = null;
  way.turned += step;
  run(G.spin, dt, way.turned);
  for (const k of 'ABC') run(G[k], dt, 0, -jerk * 1.6 * P.calm);
  run(G.key, dt, 0, -a.x * 0.4);
}
function tick(him, dt) {
  const { face } = him.me;
  if (dt > 0) {
    dt = min(dt, 0.1);
    thrownAbout(him, dt);
    swing(him, dt);
    const winks = floor(((him.asked.time ?? 0) + 1.1) / 2.96);
    if (winks !== him.winks) {
      him.winks = winks;
      if (him.asked.phase === 'idle') face?.blink?.();
    }
    playNew(him.P.on, him.heard, (n) => hear(him, n));
    show(him);
  }
  face?.tick?.(dt);
  him.mouth.tick(dt, him.P.sad);
}

export function makeActing(me) {
  weld(me);
  const him = makeHim(me),
    { G } = him;
  pose(him, him.asked);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    punch([x, , z], power = 1) {
      G.lx.v += 1.6 * x * power;
      G.lz.v += 1.6 * z * power;
      G.spin.v += 4 * x * power;
      G.drop.v += 2 * power;
      G.key.v += 8 * power;
      for (const k of 'ABC') G[k].v += 3 * power;
    },
  };
}
