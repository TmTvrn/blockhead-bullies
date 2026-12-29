// The pose of one moment: plain numbers, and the words the clips write them with.
import { mix } from '../../../../game/src/core/math.js';
import { SIDE } from './model.js';
import { PINS, rnd } from './numbers.js';
const { hypot, min, sqrt } = Math;

// Paint on the floor (road() in slime.js): a strip from z0 to z1, a flaw in it, a splat, a dab, tracks through it, how dry it is.
const freshWay = () => ({
  trail: false,
  z0: 0,
  z1: 0,
  w: 1.5,
  k: 0,
  wave: 0,
  at: 0,
  fade: 99,
  freq: 1,
  flaw: null,
  wide: 0,
  splat: null,
  dab: null,
  tr: null,
  dry: 0,
});
// A new pose: he stands and holds his drum on the floor.
export const fresh = () => ({
  t: 0,
  calm: 1,
  // The car on the floor.
  x: 0,
  z: 0,
  ry: 0,
  // How far wheels and drum have rolled; spin of the wheels that goes nowhere; `steer`: they turn when he does; lying outwards; fallen flat, hubs up; tipped over the one that stays down; `kick`: both off the floor, and he with them.
  drive: 0,
  dr: 0,
  slL: 0,
  slR: 0,
  steer: 1,
  splay: 0,
  flop: 0,
  tip: 0,
  kick: 0,
  // His body.
  y: 0,
  rx: 0,
  rz: 0,
  by: 0,
  bz: 0,
  shake: 0,
  // The drum: over the floor, further out, its axle tilted and turned; `hold`: held in his own space at angle and length (ha, hl).
  dy: 0,
  dz: 0,
  tilt: 0,
  turn: 0,
  hold: 0,
  ha: 1,
  hl: 3.5,
  // The sponge on it: thick, wrung, how high it is soaked, trembling, dripping, throwing off, in the tray.
  swell: 0,
  twist: 0,
  wet: -0.72,
  shiver: 0,
  drip: 0,
  whirl: 0,
  dip: 0,
  // The fork without a drum: angle, length and how far inwards of each arm; `lost`: where the drum has rolled.
  free: 0,
  aL: -0.4,
  lL: 2.5,
  iL: 0,
  aR: -0.4,
  lR: 2.5,
  iR: 0,
  lost: null,
  // Arms that have come off, and the angle of the cylinder that hangs there.
  offL: 0,
  offR: 0,
  offA: 0,
  // The cap: shut, held; the ring of his left arm on its stud, and how far ahead of it.
  cap: 0,
  capHeld: 0,
  grip: 0,
  lead: 0,
  // Chimney, tray and what is in it.
  lean: 0,
  nodd: 0,
  pop: 0,
  out: 0,
  level: 0.72,
  smoke: 0.12,
  side: 0,
  dizzy: 0,
  crack: 0,
  dead: 0,
  // The little one: there, and where (x, y, z, yaw, roll, pitch); the path it wants flat.
  kid: 0,
  kidAt: null,
  lane: null,
  F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0, k: 1, sad: 0 }, // his face
  on: {}, // what happens now (cues.js)
  fl: [], // what flies (flying.js)
  sp: [], // blobs: x, y, z, size, how long drawn, and which way they fly
  way: freshWay(),
});
// Numbers that may not fade: switches.
export const SOLID = new Set(['t', 'calm', 'free', 'offR', 'offL', 'dead', 'kid', 'dip']);

// Something happens; a piece flies.
export const cue = (P, name, when = true) => {
  if (when) P.on[name] = true;
};
export const fling = (P, n, t, to, lie, up = 14, spin = [1, 0, 0], turns = 1) => {
  if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns });
};
// He drives, wheels and drum with him.
export const roll = (P, z) => {
  P.z = z;
  P.drive = z;
  P.dr = z;
};
// The drum: over the floor and further out; or in his own space, at an angle and a length.
export const reach = (P, y, z, w = 1) => {
  P.dy = mix(P.dy, y, w);
  P.dz = mix(P.dz, z, w);
};
export const over = (P, w, a = 1.02, l = 3.62) => {
  P.hold = w;
  P.ha = a;
  P.hl = l;
};
// The drum is off its fork: how far it has gone on its way out and how far it has rolled; so many seconds since the pins flew.
export const lose = (P, k = 1, dist = 3.66, pins = 9) => {
  P.free = 1;
  P.lost = { k, dist };
  for (const [n] of SIDE) fling(P, 'pin' + n, pins, ...PINS[n], n === 'L' ? 13 : 16, [0, 1, 0.4], 2);
};
// A blob thrown at time 0 from a place, lands, lies there and soaks away.
export const spill = (P, t, x, y, z, vx, vy, vz, r, stay = 0.7) => {
  if (t <= 0) return;
  const g = 46,
    t1 = (vy + sqrt(vy * vy + 2 * g * y)) / g;
  if (t < t1) {
    const w = vy - g * t;
    P.sp.push([
      x + vx * t,
      y + vy * t - (g * t * t) / 2,
      z + vz * t,
      r,
      min(2.6, 1 + 0.06 * hypot(vx, w, vz)),
      vx,
      w,
      vz,
    ]);
    return;
  }
  const k = (t - t1) / stay;
  if (k < 1) P.sp.push([x + vx * t1, 0, z + vz * t1, r * (1.25 - 0.9 * k * k), 1]);
};
// n blobs at once from a line across him at z: half its width w, thrown up with `up`.
export const splash = (P, s, z, n, x = 0, w = 1.4, up = 9) => {
  for (let i = 0; i < n; i++) {
    const a = rnd(i) * 2 - 1;
    spill(
      P,
      s,
      x + a * w,
      0.25,
      z + 0.5 * (rnd(i + 40) - 0.2),
      a * 7 * (0.5 + rnd(i + 9)),
      up * (0.5 + 0.8 * rnd(i + 20)),
      (rnd(i + 30) - 0.25) * 9,
      0.07 + 0.11 * rnd(i + 60),
    );
  }
};
