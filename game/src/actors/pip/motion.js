// What Pip remembers from one frame to the next: where he was, how his weight
// trails behind, where the camera is, how he feels. The sim says where he is.
// Everything that lags, swings or settles is worked out here.
import * as T from 'three';
import { clamp01, clampSym, ease, wrapAngle } from '../../core/math.js';
import { PAIR } from './pose.js';

const { PI, sin, cos, abs, max, min, hypot, exp, atan2, ceil, sign } = Math;
const UP = new T.Vector3(0, 1, 0);
// How long the bandana stays out of his face for a friend.
export const JOY = 1.2;

const lag = () => ({ at: 0, v: 0 });
// A second-order spring: it lags, overshoots and settles.
const pull = (o, goal, stiff, damp, s) => {
  o.v += ((goal - o.at) * stiff - o.v * damp) * s;
  o.at += o.v * s;
};
const snap = (o, goal) => {
  o.at = goal;
  o.v = 0;
};

export const remember = () => ({
  clock: 0,
  first: true,
  reduce: false,
  // A jump is a teleport. A cut is that, or a camera that is suddenly elsewhere.
  jump: false,
  cut: false,
  x: 0,
  y: 0,
  z: 0,
  dx: 0,
  dy: 0,
  dz: 0,
  yaw: 0,
  late: 0,
  rate: 0,
  turn: new T.Quaternion(),
  lens: 0,
  back: 0,
  cheat: 0, // where the camera is, as a yaw, and how he plays to it
  vx: lag(),
  vy: lag(),
  vz: lag(), // sprung copy of his velocity
  surge: 0,
  sway: 0,
  ahead: 0, // how far it trails, along and across; his speed ahead
  nodX: lag(),
  nodZ: lag(),
  swell: [lag(), lag()],
  big: 0,
  stride: 0,
  pace: 0,
  falling: 0,
  impact: 0,
  joy: 99,
  sore: false,
  rolls: true,
  still: null,
  wind: 0, // only for prints
  state: '',
  held: false,
  ages: [Infinity, 0, Infinity, Infinity, Infinity, Infinity, Infinity],
});

function trail(me, h, sy, cy) {
  const x = h.vx - me.vx.at,
    z = h.vz - me.vz.at;
  me.surge = x * sy + z * cy;
  me.sway = x * cy - z * sy;
}

function face(me, h, eye, dt) {
  // A cut in the film is a cut for him too: nothing eases in, because the
  // clock may be standing still on that very frame.
  const see = eye ? atan2(eye.x - h.x, eye.z - h.z) : 0,
    swing = wrapAngle(see - me.lens);
  me.cut = me.first || me.jump || abs(swing) > 0.7;
  me.lens += swing * (me.cut ? 1 : 1 - exp(-9 * dt));
  if (me.cut && abs(sin(me.lens - h.yaw)) > 0.5) me.rolls = false;
  // A snap turn becomes a very quick one.
  const fresh = me.first || me.jump,
    raw = me.first ? 0 : wrapAngle(h.yaw - me.yaw + me.late);
  if (abs(raw) > 0.45 && !me.jump) me.late = clampSym(wrapAngle(me.yaw - h.yaw), PI);
  me.late = fresh ? 0 : me.late * exp(-dt / 0.035);
  const yaw = h.yaw + me.late;
  if (dt > 0) {
    const r = wrapAngle(yaw - me.yaw) / dt;
    me.rate += (clampSym(me.first ? 0 : r, 14) - me.rate) * (1 - exp(-dt / 0.06));
  }
  me.yaw = yaw;
  me.turn.setFromAxisAngle(UP, yaw);
  // An actor's trick: seen from the side he turns his eyes a little to the lens.
  const side = sin(me.lens - yaw);
  me.cheat = sign(side) * ease((abs(side) - 0.25) / 0.5);
  me.back = wrapAngle(me.lens - yaw);
}

function swellTo(me, h, m, i, n, s) {
  const o = me.swell[i],
    big = max(Number(m.big) || 0, h.charged > 0 ? 1 : 0),
    low = h.charged > 0 && h.charged < 1.4;
  const goal = big * (1 + (me.reduce ? 0.02 : 0.07) * sin(me.clock * (low ? 26 : 9) + i * PI) * (low ? 1.8 : 1));
  if (me.first) o.at = goal;
  for (let j = 0; j < n; j++) pull(o, goal, 420, 21, s);
  o.at = max(-0.1, o.at);
}

export function follow(me, h, hs, dt, reduce, eye) {
  me.clock += dt;
  me.joy += dt;
  me.reduce = reduce;
  me.dx = h.x - me.x;
  me.dy = h.y - me.y;
  me.dz = h.z - me.z;
  me.x = h.x;
  me.y = h.y;
  me.z = h.z;
  me.jump = !me.first && hypot(me.dx, me.dy, me.dz) > 3;
  const fresh = me.first || me.jump;
  if (fresh) {
    snap(me.vx, h.vx);
    snap(me.vy, h.vy);
    snap(me.vz, h.vz);
  }
  face(me, h, eye, dt);

  // Springs move in small steps, whatever the frame rate.
  const n = dt > 0 ? max(1, ceil(dt * 120)) : 0,
    s = dt / (n || 1),
    sy = sin(me.yaw),
    cy = cos(me.yaw);
  for (let i = 0; i < n; i++) {
    pull(me.vx, h.vx, 230, 15, s);
    pull(me.vy, h.vy, 230, 15, s);
    pull(me.vz, h.vz, 230, 15, s);
    trail(me, h, sy, cy);
    pull(me.nodX, me.surge, 260, 13, s);
    pull(me.nodZ, me.sway, 260, 13, s);
  }
  trail(me, h, sy, cy);
  me.ahead = h.vx * sy + h.vz * cy;
  for (const i of PAIR) swellTo(me, h, hs[i], i, n, s);
  me.big = clamp01(max(me.swell[0].at, me.swell[1].at));

  if (h.state === 'ground') me.stride = (me.stride + min(hypot(h.vx, h.vz) * 3.6, 30) * dt) % (2 * PI);
  else me.falling = max(0, -h.vy);
  if (h.land < me.ages[1]) me.impact = clamp01(0.25 + me.falling / 15);
  const run = clamp01(h.run || 0);
  me.pace = fresh ? run : me.pace + (run - me.pace) * (1 - exp(-dt / 0.045));
}

// Has another pose begun? Any of his little clocks that jumped back says so.
export function seam(me, h) {
  let yes = h.state !== me.state || me.held !== !!h.carry;
  me.state = h.state;
  me.held = !!h.carry;
  for (let i = 0; i < 7; i++) {
    const age = i === 0 ? h.air : i === 1 ? h.land : i === 2 ? h.handup : i === 3 ? h.clap : i === 4 ? h.caught : h.punch[i - 5];
    if (age < me.ages[i]) yes = true;
    me.ages[i] = age;
  }
  return yes && !me.cut;
}

// Things that happened to somebody else but show on his face.
export function hear(me, e) {
  if (e.type === 'hurt') me.sore = true;
  if (e.type !== 'humFree') return;
  // Two friends at once hold the grin, they do not start it over.
  me.joy = me.joy < 0.96 ? min(me.joy, 0.5) : me.joy < JOY ? 0.3 : 0;
}
