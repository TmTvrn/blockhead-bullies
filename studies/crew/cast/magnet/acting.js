// How the magnet moves. Two things carry the acting: the face block swings under the hub like a clapper, and the poles are feet AND hands.
//   numbers.js, times.js       what he is made of, and when what happens
//   pose.js, clips-*.js        a clip writes the pose of this moment: plain numbers (hub, soles, swing of the face block)
//   joints.js, limbs.js        reach for them with two joints per arm
//   loot.js, broken.js, shards.js, flight.js, glow.js      what he carries, what comes off him, how things fall, what shines
//   cues.js                    effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets the loose things swing. All that one magnet remembers is in `him`; the files keep nothing themselves, because two can live at once.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { makeSeam } from '../../kit/seam.js';
import { Sway, pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { after, count, notice, pull, shoot } from './clips-attack.js';
import { die, surrender } from './clips-end.js';
import { helps } from './clips-helps.js';
import { disarmed, gasp, ouch, panic, stun } from './clips-hurt.js';
import { fidget, laugh, sleep, walk } from './clips-idle.js';
import { wrong } from './clips-wrong.js';
import { happen } from './cues.js';
import { apply } from './joints.js';
import { boxesOf, cornersOf } from './limbs.js';
import { ANKLE } from './model.js';
import { M4, NAMES, Q, V } from './numbers.js';
import { SOLID, fresh } from './pose.js';
import { REST } from './shards.js';
import { BONK, D, LOOT, POP, SHOT } from './times.js';
const { PI, abs, exp, floor, hypot, max, min, round, sign, sin } = Math;

// Only for the length of one call.
const v = V(),
  q = Q(),
  one = V(1, 1, 1);

export const CARD = {
  name: 'Grabber',
  line: 'A horseshoe magnet with sticky feet: everything steel is his, and if it is not, it soon will be.',
  weapon:
    'Pulls all the steel in the room onto himself, counts it lovingly, then throws his poles over and shoots it all back.',
  tool: 'Punch the brass pin out of his hub while he squats and hums: one pole drops off, and a magnet with one pole holds nothing.',
  helps:
    'Combs lost nuts and bolts out of the grass, so that a little one can roll in it. Then he cannot get rid of the crate: it has steel bands.',
  needs: ['steel'],
  size: [1.75, 2.9, 8.2],
};
export const REEL = {
  'Give me!': [
    ['notice', D.notice],
    ['wind', D.pull],
    ['wind', D.count, { mode: 'count' }],
    ['strike', D.shoot],
    ['recover', D.after],
  ],
  'Wrong pole!': [['act', D.wrong, { extra: { act: 'wrong' } }]],
  Walk: [['idle', 3.2, { move: 1 }]],
  Fidget: [['act', D.fidget, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', D.laugh]],
  Gasp: [['gasp', D.gasp]],
  Panic: [['panic', D.panic]],
  Punched: [['ouch', D.ouch, { hit: 1 }]],
  Dizzy: [['stun', D.stun, { hit: 1 }]],
  Disarmed: [['act', D.disarmed, { hit: 1, extra: { act: 'disarmed' } }]],
  Surrender: [['act', D.surrender, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', D.helps, { extra: { act: 'helps' } }],
    ['act', D.helps, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', D.die]],
};

// Which clip plays, and how many seconds its 0..1 are.
const CLIPS = {
    notice: [notice, D.notice],
    wind: [pull, D.pull],
    strike: [shoot, D.shoot],
    recover: [after, D.after],
    laugh: [laugh, D.laugh],
    gasp: [gasp, D.gasp],
    panic: [panic, D.panic],
    ouch: [ouch, D.ouch],
    stun: [stun, D.stun],
    die: [die, D.die],
    sleep: [sleep, 1],
  },
  COUNT = [count, D.count],
  ACTS = {
    fidget: [fidget, D.fidget],
    wrong: [wrong, D.wrong],
    disarmed: [disarmed, D.disarmed],
    surrender: [surrender, D.surrender],
    helps: [helps, D.helps],
  };
function clipOf({ phase = 'idle', mode, extra }) {
  if (phase === 'act') return ACTS[extra?.act] ?? CLIPS.notice;
  return phase === 'wind' && mode === 'count' ? COUNT : CLIPS[phase];
}

// ---- springs. They follow nothing and only swing when they are pushed.
const spring = (w, damp, limit) => ({ x: 0, v: 0, w, damp, limit });
function run(s, dt, push = 0) {
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (!Number.isFinite(s.x + s.v)) s.x = s.v = 0;
  if (abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= -0.3;
  }
}

// Everything one magnet is and remembers.
const START = { time: 0, phase: 'idle', p: 0 };
function makeHim(me) {
  const J = me.joints;
  return {
    me,
    J,
    live: (me.live = { dizzy: 0 }),
    asked: START, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    // Springs: how far each part is off the pose right now.
    G: {
      sx: spring(4.6, 0.16, 0.3),
      sz: spring(4.4, 0.16, 0.2),
      bp: spring(10, 0.14, 0.35),
      lever: spring(38, 0.13, 0.5),
      hy: spring(20, 0.3, 0.12),
      rz: spring(13, 0.22, 0.12),
      rx: spring(13, 0.22, 0.14),
    },
    loose: 1, // how much the springs count: 0 while he takes his poses in remember()
    hub: V(), // where his hub is, how it is turned, and the way into its space and back
    hubQ: Q(),
    fromHub: M4(),
    toHub: M4(),
    boxes: boxesOf(J), // for the floor, see limbs.js
    corners: cornersOf(J.block),
    nail: [0, 1].map(() => ({ at: V(0, 1, 0), q: Q() })), // where his shoes lie when the floor holds them fast (Wrong pole!)
    nailed: true,
    launch: { shot: [], parts: {}, torn: null }, // poses that flights start from, see remember()
    key: { beat: 0.7, was: 0, off: 0 },
    winks: 0,
    clip: { id: '', at: -9, since: -9, from: null, downed: false, slow: 0.14, move: 0 }, // which clip played last and when, since when it plays, the pose it came from
    heard: new Set(), // the cues of this clip that are over
    heardAt: 0, // and how far the clip was then
    // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows joint by joint (kit/seam.js), so his own fade is off then.
    seam: makeSeam(me, 'block>hub>pin block>collar*>upper*>lower*>foot* block>screw'),
    sway: new Sway(90),
    speed: null,
    place: V(),
    placeWas: V(),
  };
}

// ---- the pose of this moment
function aim(him, s) {
  const { time: t = 0, phase: k = 'idle', move: m = 0, flash = 0, reduce = false, p = 0 } = s,
    calm = reduce ? 0.35 : 1,
    P = (him.P = fresh());
  P.t = t;
  P.calm = calm;
  // Standing about: he breathes, his weight goes from pole to pole, the face swings a little behind it.
  const b = sin(t * 1.9);
  P.hy += (0.03 * sin(t * 3.8) - 0.05) * calm;
  P.hx = 0.16 * b * calm;
  P.rz = -0.025 * b * calm;
  P.sz = 0.05 * sin(t * 1.9 - 0.7) * calm;
  P.sx = 0.03 * sin(t * 2.5) * calm;
  if (k === 'idle' || k === 'recover') walk(him, t, m, calm);
  const clip = clipOf(s);
  if (clip) clip[0](him, p * clip[1], t);
  else if (k === 'idle' && s.extra?.calm && m < 0.05) fidget(him, ((t % D.fidget) + D.fidget) % D.fidget, t);
  if (k === 'idle' && flash > 0.42) P.F.mood = 'stun';
  P.sx -= 0.35 * clamp01(flash) * calm;
}
// A sole that is on its way somewhere is off the floor. The way behind it and the way still to go (.1 s each) make one small arc: 0 where it leaves, 0 where it lands.
const AROUND = 0.1;
function aimWithSteps(him, s) {
  if ((s.phase ?? 'idle') === 'idle' && (s.move ?? 0) > 0.01) {
    aim(him, s);
    return;
  }
  const { time = 0, p = 0 } = s,
    long = clipOf(s)?.[1] ?? 1,
    near = (d) => {
      aim(him, { ...s, time: time + d, p: clamp01(p + d / long) });
      return him.P;
    },
    before = near(-AROUND),
    behind = near(AROUND);
  aim(him, s);
  const { P } = him;
  if (P.fix || P.own) return;
  for (const i of [0, 1]) {
    const w = 'w' + i,
      z = 'z' + i,
      turn = 'q' + i,
      y = 'y' + i,
      way = (o) => hypot(P[w] - o[w], P[z] - o[z], 0.6 * (P[turn] - o[turn])),
      a = way(before),
      b = way(behind);
    P[y] = hypot(P[y], 0.2 * (1 - exp((-12 * a * b) / (a + b + 1e-4))) * (1 - clamp01(P['l' + i] / 0.6)));
  }
}
// A new clip begins, or he stops walking: what of the old pose goes along.
function begin(him, s, id, old, halt) {
  const { P, clip } = him,
    { time: t = 0, phase = 'idle' } = s,
    off = P.free && !old.free && P.free.u < 0.1,
    follows = t >= clip.at && t - clip.at < 0.12 && !old.burst;
  clip.downed = him.seam.next(s, clip.id, clip.at);
  clip.slow = halt ? 0.36 : phase === 'ouch' ? 0.06 : 0.14;
  clip.from = !clip.downed && follows && (off || !old.free === !P.free) ? old : null;
  him.launch.torn = clip.from && off ? tornOff(him) : null;
  // Both poles held him back; one is gone. So he starts from where he really was, not from where he wanted to be.
  if (him.launch.torn) {
    old.hx = him.hub.x;
    old.hy = him.hub.y - him.G.hy.x;
    old.hz = him.hub.z;
  }
  clip.since = t;
  if (id !== clip.id) him.heard.clear();
}
// Where arm and pin were when they were hit off, in the middle of whatever he did.
const snap = ({ J }, n) => M4().compose(J[n].position, J[n].quaternion, one),
  tornOff = (him) => ({
    arm: snap(him, 'lowerL'),
    pin: snap(him, 'pin'),
    rest: ['collarL', 'upperL', 'footL'].map((n) => [n, snap(him, n)]),
  });
// Out of the pose he was in into the new one.
function blend({ P, clip }, t) {
  const { from } = clip,
    left = from ? 1 - ease((t - clip.since) / clip.slow) : 0;
  if (!(left > 0)) return;
  const was = [0, 1].map((i) => [P['w' + i], P['z' + i]]);
  for (const n in P) {
    if (typeof P[n] !== 'number' || SOLID.has(n)) continue;
    let o = from[n] ?? P[n];
    if (n === 'bp') o -= 2 * PI * round((o - P.bp) / (2 * PI));
    P[n] = mix(P[n], o, left);
  }
  for (const i of [0, 1])
    if (!P['l' + i]) {
      const far = hypot(from['w' + i] - was[i][0], from['z' + i] - was[i][1]);
      P['y' + i] = hypot(P['y' + i], min(0.3, far * 2) * sin(PI * left) ** 0.7);
    }
}
function show(him) {
  him.seam.free();
  apply(him);
  him.seam.mend(him.asked.time ?? 0);
}
function pose(him, s) {
  const { clip } = him,
    { time: t = 0, phase = 'idle', mode = '', move = 0, extra } = s,
    old = him.P,
    id = phase + mode + (extra?.act ?? ''),
    halt = id === clip.id && t >= clip.at && phase === 'idle' && abs(move - clip.move) > 0.3;
  him.asked = s;
  aimWithSteps(him, s);
  if (id !== clip.id || t < clip.at || halt) begin(him, s, id, old, halt);
  clip.move = move;
  clip.id = id;
  clip.at = t;
  blend(him, t);
  show(him);
}
// Poses that later flights start from: without springs.
function remember(him) {
  const { J, launch, nail } = him,
    still = (phase, p, extra) => {
      him.asked = { time: 0, phase, p, extra };
      aim(him, him.asked);
      apply(him);
    };
  him.loose = 0;
  launch.pin = launch.arm = M4();
  still('idle', 0);
  launch.pin = snap(him, 'pin');
  launch.arm = snap(him, 'lowerL');
  still('strike', (SHOT - 1e-4) / D.shoot);
  launch.shot = LOOT.map((_, i) => snap(him, 'p' + i));
  still('recover', (BONK - 1e-4) / D.after);
  launch.bonk = snap(him, 'p4');
  him.nailed = false;
  still('act', 1.7 / D.wrong, { act: 'wrong' });
  him.nailed = true;
  for (const i of [0, 1]) {
    const { position, quaternion } = J['foot' + NAMES[i]];
    nail[i].q.copy(quaternion);
    nail[i].at.set(0, ANKLE, 0).applyQuaternion(quaternion).add(position);
  }
  still('die', (POP - 1e-4) / D.die);
  for (const n in REST) launch.parts[n] = snap(him, n);
  him.loose = 1;
  him.asked = START;
}

// ---- time passes
function swing(him, dt) {
  const { P, G, key, place } = him,
    { root } = him.me;
  place.copy(root.position).divideScalar(root.scale.x || 1);
  // How the hub is thrown about tells what hangs from it which way to lag. What the pose does by itself counts a little, his travel fully.
  v.copy(him.hub).multiplyScalar(0.45).add(place);
  const push = him.sway.follow(v, dt).applyQuaternion(q.copy(root.quaternion).invert());
  him.speed = pace(him.speed, place, him.placeWas, dt);
  const k = P.calm * (P.burst !== null ? 0 : 1);
  run(G.sx, dt, push.z * 0.3 * k * P.hang);
  run(G.sz, dt, -push.x * 0.3 * k * P.hang);
  run(G.bp, dt, -push.z * 0.35 * k + push.y * 0.08 * k);
  run(G.lever, dt, -push.z * 2 * k);
  run(G.hy, dt);
  run(G.rz, dt);
  run(G.rx, dt);
  key.off = abs(key.off) < 14 * dt ? 0 : key.off - sign(key.off) * 14 * dt;
}
function tick(him, dt) {
  const { me, asked } = him;
  if (dt > 0) {
    swing(him, min(dt, 0.1));
    happen(him);
    const winks = floor(((asked.time ?? 0) + 1.3) / 3.1);
    if (winks !== him.winks) {
      him.winks = winks;
      if (asked.phase === 'idle') me.face?.blink?.();
    }
    show(him);
  }
  me.face?.tick?.(min(dt, 0.1));
}

export function makeActing(me) {
  weld(me);
  const him = makeHim(me),
    { G } = him;
  remember(him);
  pose(him, START);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    // A blow sets the clapper swinging. The direction is in his own space.
    punch([x, , z], power = 1) {
      G.sx.v -= 2.4 * z * power;
      G.sz.v += 1.8 * x * power;
      G.bp.v -= 2.4 * z * power;
      G.rx.v += 0.8 * z * power;
      G.rz.v -= 0.8 * x * power;
      G.lever.v += 7 * power;
    },
  };
}
