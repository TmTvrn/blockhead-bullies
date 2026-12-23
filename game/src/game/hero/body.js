// Pip's body: what he is made of, and the few things that can happen to it in
// any state.
import { PIP } from '../tuning.js';
import { sendHome } from './mitts.js';

const { atan2, max, sqrt, PI } = Math;

export const NEVER = Infinity;

const FREE = new Set(['ground', 'air']);

export const isFree = (h) => FREE.has(h.state);
export const riseTo = (height) => sqrt(2 * PIP.up * height);

export function makePipState(at) {
  return {
    x: at.x, y: at.y, z: at.z, yaw: at.yaw ?? PI, vx: 0, vy: 0, vz: 0, run: 0,
    state: 'ground', age: 0, air: 0, land: NEVER, handup: NEVER, clap: NEVER, caught: NEVER,
    punch: [NEVER, NEVER], charged: 0, carry: null, inv: 0, stretch: 0, groundY: at.y, crowned: false,
    hp: PIP.hp, max: PIP.hp,
    floor: null, coyote: 0, spent: false, cut: true, stall: 0, flat: 0,
    safe: { x: at.x, y: at.y, z: at.z, yaw: at.yaw ?? PI }, steady: 0, stepAt: 0,
  };
}

export function setState(h, state) {
  h.state = state;
  h.age = 0;
}

export function leave(s, h) {
  // Keep the momentum of whatever was underneath.
  if (h.floor) {
    h.vx += h.floor.vx;
    h.vz += h.floor.vz;
    h.vy += max(0, h.floor.vy);
  }
  h.floor = null;
  h.coyote = 0;
  h.air = 0;
  h.soar = false;
  setState(h, 'air');
}

// Sink into the cushion for a moment first. The wait is what sells the spring.
export function press(s, h, pad) {
  h.pad = pad;
  h.vx *= 0.7;
  h.vz *= 0.7;
  h.vy = 0;
  h.floor = null;
  h.land = 0;
  h.spent = false;
  setState(h, 'press');
}

export function bounce(s, h, height, power, at = h) {
  h.vy = riseTo(height);
  h.floor = null;
  h.coyote = 0;
  h.air = 0;
  h.spent = false;
  h.cut = true;
  h.handup = NEVER;
  h.stall = 0;
  setState(h, 'air');
  s.emit({ type: 'bounce', x: at.x, y: h.y, z: at.z, power });
  if (power === 1) s.learn('bounce');
}

export function land(s, h, floor, y) {
  const speed = -h.vy;
  h.y = y;
  h.vy = 0;
  h.floor = floor;
  h.spent = false;
  h.stall = 0;
  h.handup = NEVER;
  h.soar = false;
  if (h.state !== 'ground') {
    setState(h, 'ground');
    h.land = 0;
    s.emit({ type: 'land', x: h.x, y, z: h.z, power: speed });
  }
}

// Letting go of a thing at speed.
export function fling(s, h, kind) {
  h.air = 0.1;
  h.spent = false;
  h.cut = true;
  h.handup = NEVER;
  h.stall = 0;
  h.yaw = atan2(h.vx, h.vz);
  sendHome(s);
  setState(h, 'air');
  s.emit({ type: 'fling', kind, x: h.x, y: h.y + 1, z: h.z, yaw: h.yaw });
}
