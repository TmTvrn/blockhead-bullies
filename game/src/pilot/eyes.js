// What the pilot sees coming. He sees what a player sees, and no sooner: the
// tell of whoever is winding up, how far off he is, and what is in the air.
import { dist } from '../core/math.js';
import { STAMPS } from '../game/foes/walker.js';

const { abs, sin, cos, hypot } = Math;

// A blow that a clap would stop. `d` is how far off he is, `left` how many
// seconds there are until it lands.
const STRIKE = {
  boing: (f, h, d, left) => d < 2.2 && left < 0.24 && left > 0.02,
  bonk: (f, h, d) => d < 4 && f.p < 0.5,
  timber: (f, h, d, left) => left < 0.13 && d < f.length + 1.5,
  saw: (f, h, d) => d < 3.2,
  blockade: (f, h, d) => d < 3,
  imp: (f, h, d) => d < 2.6 && f.y < h.y + 2.4,
};
const strike = (f, h, d, left) => f.phase === 'strike' && STRIKE[f.kind](f, h, d, left);
const TELL = {
  ...Object.fromEntries(Object.keys(STRIKE).map((kind) => [kind, strike])),
  walker(f, h, d) {
    if (f.phase !== 'wind' || d >= 4.2 || f.step >= 4) return false;
    return (STAMPS[f.step] - f.p) * f.time < 0.12 && dist(f.foot(f.step), h) < 1.7;
  },
  king(f, h, d, left) {
    if (f.phase === 'wind' && f.mode === 'lane' && left < 0.05) return true;
    if (f.phase === 'leap' && left < 0.1 && hypot(f.leap.tx - h.x, f.leap.tz - h.z) < 2.9) return true;
    if (f.phase === 'spin' && d < 3.3) return true;
    return f.fists.some((fist) => fist.on && fist.phase === 'dash' && dist(fist, h) < 2.9);
  },
};

const shot = (b, h) => {
  if (b.owner === 'pip' || b.kind === 'bomb' || abs(b.y - h.y - 0.9) > 1.4) return false;
  return dist(b, h) < hypot(b.vx, b.vz) * 0.13 + 0.9 && (h.x - b.x) * b.vx + (h.z - b.z) * b.vz > 0;
};

export function threat({ s, h }) {
  for (const f of s.foes) {
    if (!f.dead && !f.ghost && TELL[f.kind]?.(f, h, dist(f, h), (1 - f.p) * f.time)) return true;
  }
  return s.shots.some((b) => shot(b, h));
}

// A ring along the floor that is about to reach his boots.
export function ringComing(h, w) {
  const d = dist(w, h);
  return !w.hit && d > w.r && d - w.r < 1.5;
}

// ---- The three hires ------------------------------------------------------------

// They fall for a bit of patience. How far off he waits for each.
export const HIRE = { oi: 5.6, conk: 5.2, yoink: 2.8 };

// Oi's shout is about to go over his head.
export function shoutComing(f, h) {
  if (f.phase !== 'strike' || dist(f, h) >= 9.6) return false;
  const past = (h.x - f.x) * sin(f.yaw) + (h.z - f.z) * cos(f.yaw) - f.front;
  return past > -0.4 && past < 2.4;
}

export const ballComing = (f, h, within) => f.phase === 'strike' && hypot(f.aim.x - h.x, f.aim.z - h.z) < within;

// Where Yoink's net comes down.
export const netComing = (f, h, within) => dist(f.ahead(2.7), h) < within;
