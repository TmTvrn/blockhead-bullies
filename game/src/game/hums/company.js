// Out of the cage, a cheer, some company, and home. One function per state,
// called once a tick.
import { clamp01, ease } from '../../core/math.js';
import { turn } from './hum.js';

const { sin, cos, atan2, hypot, abs, min, max, sign, PI } = Math;
const POP = 0.62;
const CHEER = 1.5;
const STAY = 13;
const HOME = 3.4;
const CREW = 3;
const SLOTS = [[-1.55, 1.75, 0.1], [1.6, 2.05, -0.25], [-0.5, 2.75, -1.1]];
// So far to the side Pip can be seen past him.
const WIDE = 1.7;

// He cheers where he was freed, and that may be right in front of the lens,
// which looks north and down.
function aside(h, hero, dt) {
  const size = h.large ? 1.64 : 1;
  const x = h.x - hero.x;
  const z = h.z - hero.z;
  if (z < 0.1 || z > 7 || abs(x) > WIDE * size || abs(0.83 * (h.y - hero.y) - 0.56 * z) > 1.5 * size) return 0;
  return ((x || h.index % 2 - 0.5) > 0 ? WIDE * size - x : -WIDE * size - x) * 6 * dt;
}

function join(hums, h, hero) {
  if (hums.crew.length >= CREW) leave(hums, hums.crew[0]);
  h.state = 'follow';
  // The nearest place that is free, and he keeps it. Nobody changes sides.
  const off = (slot) => abs(hero.x + slot[0] - h.x);
  h.slot = SLOTS.filter((slot) => !hums.crew.some((o) => o.slot === slot)).reduce((a, b) => (off(b) < off(a) ? b : a));
  hums.crew.push(h);
}

export function leave(hums, h) {
  hums.crew = hums.crew.filter((o) => o !== h);
  h.state = 'home';
  h.age = 0;
  h.at = { x: h.x, y: h.y, z: h.z, yaw: h.yaw };
  hums.say('humCheer', h);
}

export const company = {
  pop(hums, h, dt) {
    const { hero } = hums.stage;
    const { from } = h;
    const u = min(1, h.age / POP);
    const up = 1 - (1 - u) ** 2;
    h.y = from.y + 2.3 * up;
    from.x += aside(h, hero, dt);
    h.x = from.x + sin(from.yaw) * 0.9 * u;
    h.z = from.z + cos(from.yaw) * 0.9 * u;
    h.spin = -2 * PI * ease(u);
    h.squash = -0.34 * sin(PI * u);
    h.mood = u < 0.4 ? 'startled' : 'joy';
    if (h.age < POP) return;
    h.spin = 0;
    h.state = 'cheer';
    h.age = 0;
    h.at = { x: h.x, y: h.y, z: h.z };
    hums.say('humCheer', h);
  },
  cheer(hums, h, dt) {
    const { hero } = hums.stage;
    // Two bounces on nothing at all, then round once.
    const u = h.age / CHEER;
    const hop = abs(sin(min(1, u / 0.62) * 2 * PI));
    h.y = h.at.y - 0.5 * ease(u * 3) + 0.62 * hop;
    h.x += aside(h, hero, dt);
    h.squash = -0.2 * hop + 0.16 * (1 - hop) * (u < 0.62 ? 1 : 0);
    h.mood = 'joy';
    if (u < 0.62) turn(h, atan2(hero.x - h.x, hero.z - h.z), 14, dt);
    else h.yaw += 2 * PI * dt / (CHEER * 0.38);
    if (u < 1) return;
    h.squash = 0;
    h.age = 0;
    h.vx = h.vy = h.vz = 0;
    if (h.large) leave(hums, h);
    else join(hums, h, hero);
  },
  follow(hums, h, dt) {
    const { hero, boss } = hums.stage;
    const [dx, dy, dz] = h.slot;
    const lift = 0.14 * sin(h.age * 3.1 + h.index * 2);
    // On a spring, so he swings wide in the bends and is late for every stop.
    const k = 34;
    const c = 8.5;
    // Late means south of Pip, and there is the lens. He goes round the picture
    // on his own side, not through it.
    const front = clamp01((h.z - hero.z - 0.1) / 0.4);
    const wide = sign(dx) * max(abs(dx), WIDE * front);
    h.vx += (k * (1 + 2 * front) * (hero.x + wide - h.x) - c * (1 + 0.7 * front) * (h.vx - hero.vx * front)) * dt;
    h.vy += (k * (hero.y + dy + lift - h.y) - c * h.vy) * dt;
    h.vz += (k * (hero.z + dz - h.z) - c * h.vz) * dt;
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    h.z += h.vz * dt;
    const v = hypot(h.vx, h.vz);
    turn(h, v > 1.6 ? atan2(h.vx, h.vz) : atan2(hero.x - h.x, hero.z - h.z), 9, dt);
    h.spin = min(0.5, v * 0.045);
    h.mood = h.glee > 0 ? 'joy' : boss || h.scare > 0 ? 'startled' : v > 5 ? 'joy' : 'hum';
    h.glee = max(0, (h.glee || 0) - dt);
    h.scare = max(0, (h.scare || 0) - dt);
    if (h.age > STAY || hypot(hero.x - h.x, hero.y - h.y, hero.z - h.z) > 24) leave(hums, h);
  },
  // A wave, a loop, and off over the hills.
  home(hums, h, dt) {
    const u = h.age / HOME;
    const { at } = h;
    h.mood = 'joy';
    if (u < 0.24) {
      turn(h, 0, 8, dt);
      h.y = at.y + 0.5 * ease(u / 0.24);
      h.roll = 0.3 * sin(u * 60);
      h.spin *= 0.9;
      return;
    }
    const w = (u - 0.24) / 0.76;
    const side = h.index % 2 ? 1 : -1;
    const loop = min(1, w / 0.5);
    const off = max(0, w - 0.42) / 0.58;
    h.roll = 0;
    h.yaw = PI;
    h.spin = 2 * PI * ease(loop) * -1 + 0.6 * ease(off * 3);
    h.x = at.x + side * (1.2 * sin(loop * PI) + 16 * off * off);
    h.y = at.y + 0.5 + 1.5 * (1 - cos(loop * 2 * PI)) + 17 * off ** 1.7;
    h.z = at.z - 1.6 * sin(loop * 2 * PI) - 42 * off * off;
    h.scale = 1 - 0.75 * ease((off - 0.6) / 0.4);
    if (u >= 1) h.state = 'gone';
  },
};
