// One Hum: what the course says about him, what a fist or a hand can do to his
// cage, and how he turns.
import { wrapAngle } from '../../core/math.js';

const { atan2, abs, min, sign } = Math;
// What he sings. His breed decides, see actors/natives/breeds.js for the bodies.
const NOTES = [69, 78, 73, 71, 74];

export function makeHum(hums, data, index) {
  const large = data.kind === 'large';
  const size = large ? 2.5 : 1;
  const hum = {
    ...data, data, index, large, h: 1.3 * (large ? 1.64 : 1), free: false, state: data.held ? 'held' : 'idle', age: index * 0.7, act: '', p: 0, yaw: data.yaw || 0,
    mood: '', squash: 0, spin: 0, roll: 0, scale: 1, lookX: 0, lookY: 0, vx: 0, vy: 0, vz: 0, note: large ? 57 : NOTES[index % 5],
    sob: 9, wait: 1 + (index * 0.83) % 2.4, grab: 9, seen: false, hp: large ? 3 : 1, home: { x: data.x, y: data.y, z: data.z, yaw: data.yaw || 0 },
  };
  const open = !data.held || data.held === 'scene';
  hum.target = {
    kind: 'cage', x: data.x, y: data.y, z: data.z, r: 0.75 * size, h: 1.4 * size, aimY: 0.7 * size, minor: true, dead: open,
    hit: (s, b) => {
      hum.hp -= b.dmg || 1;
      hum.grab = 0;
      if (hum.hp > 0) hums.say('cageHit', hum);
      else hums.release(hum, b);
      return 'hit';
    },
  };
  hum.hold = {
    kind: 'cage', x: data.x, y: data.y + 0.75 * size, z: data.z, range: 4.6 * (large ? 1.25 : 1), w: 0.8 * size, off: open,
    rip: (s) => hums.release(hum, { yaw: atan2(hum.x - s.hero.x, hum.z - s.hero.z) }),
  };
  return hum;
}

export function turn(h, yaw, rate, dt) {
  const d = wrapAngle(yaw - h.yaw);
  h.yaw += sign(d) * min(abs(d), abs(d) * rate * dt + 0.2 * dt);
}
