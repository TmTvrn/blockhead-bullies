// The little one in the cart: afraid at every click, wild with joy when it is free; then it steers into the mud again on purpose and wants more.
import * as T from 'three';
import { PI, beat, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01 } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { blend } from '../../kit/little.js';
import { FLOOR } from './props.js';
import { CL, FREE, HELPS, RIDE } from './times.js';

const SIZE = 1.45,
  HOME = FREE + RIDE - HELPS, // second in which it is stuck again
  SEAT = new T.Matrix4(),
  M = new T.Matrix4();

// Hands on the rim, eyes on the road.
const holds = (s) => {
  let jolt = 0;
  for (const at of CL.slice(0, 3)) jolt += beat(s, at, at + 0.06, at + 0.08, at + 0.35);
  const slip = beat(s, 2.13, 2.24, 2.35, 2.65),
    breath = tween(s, 2.75, 2.95);
  return {
    yaw: 0,
    rx: -0.22 * jolt + 0.4 * slip,
    arms: [0.35, 1.3, 0.35, 1.3],
    sq: -0.12 * breath + 0.12 * slip + 0.03 * breath * sin(s * 40),
    mood: breath > 0.5 ? 'squeezed' : jolt + slip > 0.2 ? 'wide' : 'open',
    mouth: jolt + slip > 0.2 ? 0.8 : -0.5,
    look: [0.2, 0],
  };
};
// Free: arms up.
const flies = (s) => ({
  yaw: 0.35 * sin(s * 7),
  rx: -0.16,
  arms: [2.5 + 0.3 * sin(s * 19), 0, 2.5 - 0.3 * sin(s * 19), 0],
  mood: s < FREE + 0.35 ? 'wide' : 'squeezed',
  mouth: 1,
});
// He leans into the bend and has seen the mud.
const steers = (s) => ({
  rz: -0.22,
  yaw: 0.3,
  rx: 0.1 * tween(s, 5.2, 5.6),
  arms: [0.4, 1.5, 0.4, 1.5],
  mood: 'open',
  mouth: 0.7,
  look: [0.8, 0],
});
// Turned round to him: again!
const again = (s) => ({
  yaw: 1.95,
  arms: [2.55 + 0.35 * sin(s * 20), 0, 2.55 - 0.35 * sin(s * 20), 0],
  mood: s < HOME + 0.12 ? 'squeezed' : 'open',
  mouth: 1,
  look: [-0.2, 0.7],
  hop: 0.28 * Math.abs(sin((s - HOME) * PI * 3)),
});

function moves(s) {
  if (s < HOME) return blend(steers(s + HELPS), { ...steers(s), rx: 0.25, mood: 'squeezed' }, clamp01(s / HOME));
  if (s < 0.95) return blend({ ...steers(0), rx: 0.25 }, again(s), tween(s, HOME, HOME + 0.14));
  if (s < FREE) return blend(again(0.95), holds(s), tween(s, 0.95, 1.1));
  if (s < 4.6) return blend(holds(FREE), flies(s), tween(s, FREE, FREE + 0.12));
  return blend(flies(4.6), steers(s), tween(s, 4.6, 4.8));
}
// s: second in the round; cart: how the cart stands.
export function rider(s, cart) {
  const p = moves(s);
  SEAT.makeTranslation(0, FLOOR + (p.hop ?? 0), -0.12);
  return { ...p, sit: 0, size: SIZE, m: M.multiplyMatrices(cart, SEAT) };
}
