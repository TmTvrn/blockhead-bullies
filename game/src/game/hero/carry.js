// Whatever is overhead: picked up, put down or thrown through a crowd.
import { wrapAngle } from '../../core/math.js';
import { floorAt } from '../course/solids.js';
import { HAUL } from '../tuning.js';
import { dropMitts } from './mitts.js';
import { heading, OFF, small } from './aim.js';

const { sin, cos, atan2, hypot, abs, max } = Math;

const under = {};

export function snatch(s) {
  const h = s.hero;
  if (h.state !== 'ground' || h.charged > 0) return null;
  const base = heading(s);
  return s.targets.find((t) => small(t) && !t.ghost && !t.dead && OFF.has(t.phase) && hypot(t.x - h.x, t.z - h.z) < HAUL.reach
    && abs(t.y - h.y) < 1 && abs(wrapAngle(atan2(t.x - h.x, t.z - h.z) - base)) < 1.1) || null;
}

const LIMP = { think() {}, settle() {}, watch() {} };

// Up he goes. While he is overhead or in the air he has no say in anything.
export function haul(s, foe) {
  Object.assign(foe, LIMP, { ghost: true, awake: true, driven: false, vx: 0, vy: 0, vz: 0, floor: null });
  pickUp(s, { kind: 'bully', foe, wide: 0.5 }, foe);
  s.emit({ type: 'haul', kind: foe.kind, x: foe.x, y: foe.y, z: foe.z });
  s.learn('haul');
}

function wake(foe) {
  for (const k of Object.keys(LIMP)) delete foe[k];
  foe.ghost = false;
}

// Dropped, not thrown. He picks himself up.
export function letGo(s) {
  const h = s.hero;
  const { foe } = h.carry;
  h.carry = null;
  wake(foe);
  foe.go('stun', 0.8);
}

export function hurl(s, foe, yaw, t) {
  const h = s.hero;
  const x = h.x + sin(yaw) * 0.4;
  const z = h.z + cos(yaw) * 0.4;
  const y = h.y + 1.5;
  const flat = t ? max(0.1, hypot(t.x - x, t.z - z)) : 9;
  const rise = t ? (t.y + (t.aimY ?? t.h * 0.55) - y - 0.5) / flat : -0.05;
  (s.hurled ||= []).push({ foe, t, age: 0, x, y, z, vx: sin(yaw) * HAUL.speed, vy: rise * HAUL.speed, vz: cos(yaw) * HAUL.speed, struck: [foe] });
}

// A thrown bully bowls through everybody in his way.
export function moveHurled(s, dt) {
  for (const b of s.hurled) {
    const { foe, t } = b;
    b.age += dt;
    if (t && !t.dead && !b.struck.includes(t)) {
      const dx = t.x - b.x;
      const dy = t.y + (t.aimY ?? t.h * 0.55) - b.y - 0.5;
      const dz = t.z - b.z;
      const l = hypot(dx, dy, dz) || 1;
      const k = Math.min(1, dt * 11);
      b.vx += (dx / l * HAUL.speed - b.vx) * k;
      b.vy += (dy / l * HAUL.speed - b.vy) * k;
      b.vz += (dz / l * HAUL.speed - b.vz) * k;
    } else b.vy -= 14 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    const f = floorAt(s.solids, b.x, b.z, b.y + 0.3, 0.2, 0.2, under);
    if (f && b.y < f.y) {
      b.y = f.y;
      b.vy = max(0, b.vy);
    }
    Object.assign(foe, { x: b.x, y: b.y, z: b.z, phase: 'thrown', p: Math.min(1, b.age / HAUL.time), yaw: atan2(b.vx, b.vz) });
    let clink = false;
    for (const o of s.targets) {
      if (o.dead || o.ghost || b.struck.includes(o) || hypot(o.x - b.x, o.z - b.z) > o.r + 0.85 || b.y + 1.2 < o.y || b.y > o.y + o.h) continue;
      b.struck.push(o);
      clink = o.hit(s, { dmg: 3, kind: 'throw', yaw: foe.yaw, x: b.x, y: b.y + 0.6, z: b.z, push: 7 }) === 'clink';
      if (clink) break;
    }
    const wall = b.age > 0.05 && s.wallAt(b.x, b.y + 0.7, b.z);
    if (!clink && !wall && b.struck.length < HAUL.most && b.age < HAUL.time) continue;
    b.done = true;
    foe.die(s, { yaw: foe.yaw, big: true });
  }
  s.hurled = s.hurled.filter((b) => !b.done);
}

// Something is now overhead: a caught cube, a rocket or a very worried bomb.
export function pickUp(s, carry, from) {
  const h = s.hero;
  h.carry = carry;
  h.fetch = 0.16;
  h.from = { x: from.x, y: from.y, z: from.z };
  dropMitts(s, 'hold');
}
