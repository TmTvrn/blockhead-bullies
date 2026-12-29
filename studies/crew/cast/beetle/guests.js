// The little ones of Helps, second by second: two peep over the tree, the smallest cannot; through under it; the smallest smells the flower and is blown on;
// up on the tree, a cheer, and down again on the side they came from.
import { beat, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { blend, fall, hop, walk, wave } from '../../kit/little.js';
import { tween } from '../../kit/fall.js';
import { TREE } from './props.js';
import { HELPS, TOTAL } from './times.js';
const { atan2, hypot, floor } = Math;

const { lift, stuck, blow, land } = HELPS,
  TOP = TREE.y + TREE.r - 0.04,
  HANG = TREE.z - 0.95,
  PEEP = 1.42;
// Per head: size; where he waits behind the tree; when he walks through and where to; when he jumps up, where he stands there, how many hops for joy before he jumps down again.
const WHO = [
  { size: 1.5, from: [-2.65, HANG], go: [1.75, 2.5], to: [-3.2, 5.7], climb: 4.72, at: -2.75, hops: 2 },
  { size: 1.5, from: [-0.2, HANG], go: [1.9, 2.8], to: [2.1, 6.5], climb: 4.78, at: -0.3, hops: 2 },
  { size: 1.15, from: [-1.45, HANG], go: [2.1, 2.65], to: [-1.0, 5.6], climb: 4.98, at: -1.5, hops: 1 },
];
const RUN = 0.22, // from where he stands to the foot of the tree
  JUMP = 0.3,
  GLAD = 0.27, // one hop for joy
  AWAY = 0.34,
  BLOWN = [-1.6, 7.2]; // where the smallest one lands

const wayOf = (a, b) => atan2(b[0] - a[0], b[1] - a[1]);
const legs = (a, b, k, size) => ({
  ...(k > 0 && k < 1 ? walk(k * hypot(b[0] - a[0], b[1] - a[1]), size) : { step: 0, amp: 0 }),
  yaw: wayOf(a, b),
});

// Behind the tree: chin over it, feet paddling; the smallest one jumps to see over it.
function waits({ size, from: [x, z] }, i, t) {
  const p = { x, z, size, yaw: 0 };
  if (i === 2) return { ...p, ...hop(t * 2.5 + 0.1, 1.75) };
  return {
    ...p,
    y: PEEP + 0.05 * sin((10 * Math.PI * t) / TOTAL.helps + i * 2),
    arms: [0.25, 2.0, 0.25, 2.0],
    step: t * 2.5 + i * 0.4,
    amp: 0.07,
    mouth: -0.5,
    look: [i ? -0.3 : 0.3, 0.1],
  };
}
// The tree goes up: they let go, and look after it.
function gapes(who, i, t) {
  const {
      size,
      from: [x, z],
    } = who,
    s = clamp01((t - lift - 0.05) / 0.16),
    y = i === 2 ? 0 : PEEP * (1 - s * s);
  return {
    x,
    z,
    y,
    size,
    yaw: 0,
    sq: 0.2 * beat(s, 0.9, 1, 1, 1.1) * (1 - tween(t, stuck, stuck + 0.15)),
    rx: -0.14 * tween(t, stuck, stuck + 0.2),
    mood: 'wide',
    look: [0, 0.9],
    mouth: 0.5,
    arms: [0.6, 0.2, 0.6, 0.2],
  };
}
function through({ size, from, go, to }, i, t) {
  const k = clamp01((t - go[0]) / (go[1] - go[0])),
    p = { x: mix(from[0], to[0], k), z: mix(from[1], to[1], k), size, yaw: 0, mouth: 1, look: [0, 0.3] },
    up = 2.2 + 0.3 * sin(t * 16 + i);
  return { ...p, arms: [up, 0, up, 0], mood: i === 0 ? 'squeezed' : 'open', ...legs(from, to, k, size) };
}
// The two on the other side turn round: come on!
function calls({ size, to: [x, z] }, i, t) {
  const side = i ? -1 : 1,
    worry = tween(t, HELPS.shake + 0.2, HELPS.shake + 0.4);
  return {
    x,
    z,
    size,
    ...wave(t, i ? 1 : -1),
    yaw: side * 1.75,
    mood: worry > 0.5 ? 'wide' : 'open',
    mouth: worry > 0.5 ? 1 : 0.6,
    look: [0, 0.2],
  };
}
const smells = ({ size, to: [x, z] }, t) => ({
  x,
  z,
  size,
  yaw: 0.75,
  rx: 0.3 + 0.07 * sin(t * 6),
  sq: 0.05 * sin(t * 6),
  mood: 'squeezed',
  mouth: 0.25,
  arms: [0.2, -0.5, 0.2, -0.5],
});
// Blown on his way: up, over, on his nose, and on his feet again.
function flies(who, t) {
  const s = (t - blow - 0.04) / 0.34,
    k = clamp01(s),
    lies = fall(0.35 * k + clamp01((t - blow - 0.42) / 0.24) * 0.65);
  return {
    ...lies,
    size: who.size,
    x: mix(who.to[0], BLOWN[0], k),
    z: mix(who.to[1], BLOWN[1], k),
    y: 1.1 * 4 * k * (1 - k),
    yaw: mix(0.75, 0, k),
    mood: s < 1 ? 'wide' : lies.mood,
  };
}
// The tree is down: a start, then up onto it.
function climbs({ size, to, climb, at }, i, t) {
  const from = i === 2 ? BLOWN : to,
    foot = [at, TREE.z + 1.35],
    r = clamp01((t - climb) / RUN),
    j = clamp01((t - climb - RUN) / JUMP),
    start = hop(clamp01((t - land) / 0.24), 0.35),
    side = i ? -1 : 1,
    looks = i === 2 ? 0 : side * 1.75,
    way = side * (wayOf(from, foot) * side < 0 ? 2 * Math.PI + wayOf(from, foot) * side : wayOf(from, foot) * side); // he turns on the side on which he looks at us
  if (t < climb) return { x: from[0], z: from[1], size, yaw: looks, ...start, mood: 'wide' };
  if (j <= 0)
    return {
      x: mix(from[0], at, r),
      z: mix(from[1], foot[1], r),
      size,
      ...legs(from, foot, r, size),
      yaw: mix(looks, way, ease(r * 1.6)),
    };
  const h = hop(0.18 + 0.6 * j, 0.7);
  return {
    x: at,
    size,
    ...h,
    z: mix(foot[1], TREE.z, j),
    y: TOP * ease(j * 1.35) + h.y,
    yaw: way * (1 - ease(j * 1.1)),
  };
}
function cheers({ size, at, climb }, t) {
  const u = (t - climb - RUN - JUMP) / GLAD,
    h = hop(u - floor(u), 0.4);
  return { ...h, x: at, z: TREE.z, size, yaw: 0, y: TOP + h.y, arms: [2.5, 0, 2.5, 0], mouth: 1 };
}
const leaveOf = ({ climb, hops }) => climb + RUN + JUMP + hops * GLAD;
function leaves(who, i, t) {
  const k = clamp01((t - leaveOf(who)) / AWAY),
    end = waits(who, i, t),
    p = blend({ ...cheers(who, who.climb + RUN + JUMP), mood: 'squeezed' }, end, k);
  return { ...p, y: mix(TOP, end.y ?? 0, k * k) + 0.55 * 4 * k * (1 - k) };
}
// Out of one into the next within `long` seconds.
const melt = (a, b, t, at, long = 0.12) => (t < at + long ? blend(a, b, tween(t, at, at + long)) : b);

function one(i, t) {
  const who = WHO[i],
    { go, climb } = who;
  if (t < lift) return waits(who, i, t);
  if (t < go[0]) return melt(waits(who, i, lift), gapes(who, i, t), t, lift, 0.08);
  if (t < go[1]) return melt(gapes(who, i, go[0]), through(who, i, t), t, go[0]);
  if (i < 2 && t < land) return melt(through(who, i, go[1]), calls(who, i, t), t, go[1], 0.2);
  if (i === 2 && t < blow + 0.04) return melt(through(who, i, go[1]), smells(who, t), t, go[1], 0.15);
  if (i === 2 && t < land) return flies(who, t);
  if (t < climb + RUN + JUMP) return climbs(who, i, t);
  return t < leaveOf(who) ? cheers(who, t) : leaves(who, i, t);
}
export const guests = (t) => [one(0, t), one(1, t), one(2, t)];
