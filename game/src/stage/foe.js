// What every bully shares: a body, a temper and a way to go down.
import { clamp01, wrapAngle } from '../core/math.js';
import { floorAt, pushOut } from './solids.js';

const { sin, cos, atan2, hypot, abs, min, max, sign, PI } = Math;
const under = {};

export class Foe {
  constructor(defaults, o) {
    Object.assign(this, {
      kind: '', x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, hp: 1, r: 0.6, h: 1.8, aimY: undefined,
      sight: 10, scale: 1, pay: 1, quick: 1, weight: 1,
      phase: 'idle', age: 0, time: 1, p: 0, move: 0, flash: 0, mode: '',
      dead: false, awake: false, ghost: false, floor: null, bully: true, extra: {},
    }, defaults, o);
    this.extra = { ...defaults.extra, ...o.extra };
    this.max = this.hp;
    this.home = { x: this.x, y: this.y, z: this.z, yaw: this.yaw };
  }

  go(phase, time = 1) {
    this.phase = phase;
    this.time = time;
    this.age = 0;
    this.p = 0;
  }

  tick(s, dt) {
    this.age += dt;
    this.p = min(1, this.age / this.time);
    this.flash = max(0, this.flash - dt * 7);
    this.move = 0;
    this.think(s, dt);
    if (!this.dead) this.settle(s, dt);
  }

  think() {}

  // Knockback, floor and walls. Flyers and fixed machines replace this.
  settle(s, dt) {
    const slow = max(0, 1 - dt * (this.floor ? 8 : 1));
    this.vx *= slow;
    this.vz *= slow;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    if (this.floor) {
      this.x += this.floor.vx * dt;
      this.z += this.floor.vz * dt;
    }
    const f = floorAt(s.solids, this.x, this.z, this.y, this.r * 0.4, this.floor ? 0.4 : max(0.06, -this.vy * dt + 0.02), under, this.solid);
    if (f && this.vy <= 0 && this.y - f.y < (this.floor ? 0.4 : 0.06)) {
      this.y = f.y;
      this.vy = 0;
      this.floor = f.solid;
    } else {
      this.floor = null;
      this.vy = max(-26, this.vy - 34 * dt);
      this.y += this.vy * dt;
      if (this.y < s.killY() - 1 || this.y < this.home.y - 14) this.lost(s);
    }
    if (!this.solid) pushOut(s.solids, this, this.r * 0.7, this.h, 0.42, null);
  }

  // Walk without stepping off the edge. Returns false when there is no floor.
  walk(s, yaw, speed, dt) {
    const x = this.x + sin(yaw) * speed * dt;
    const z = this.z + cos(yaw) * speed * dt;
    const ax = this.x + sin(yaw) * (this.r + 0.25);
    const az = this.z + cos(yaw) * (this.r + 0.25);
    this.move = 1;
    if (!floorAt(s.solids, ax, az, this.y, 0, 0.4, under, this.solid) || under.y < this.y - 0.5) return false;
    this.x = x;
    this.z = z;
    return true;
  }

  gap(h) {
    return hypot(h.x - this.x, h.z - this.z);
  }

  toward(h) {
    return atan2(h.x - this.x, h.z - this.z);
  }

  turn(yaw, rate, dt) {
    const d = wrapAngle(yaw - this.yaw);
    this.yaw += sign(d) * min(abs(d), rate * dt);
    return abs(d);
  }

  // One look, one hop of surprise, and he is in the game.
  sense(s, up = 3.4) {
    if (this.awake) return true;
    const h = s.hero;
    if (h.state === 'fly' || h.hp <= 0 || this.gap(h) > this.sight || abs(h.y - this.y) > up) return false;
    this.awake = true;
    this.vy = 3.4;
    this.floor = null;
    this.go('notice', 0.42);
    s.emit({ type: 'notice', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z });
    return false;
  }

  tell(s, time) {
    this.go('wind', time);
    s.emit({ type: 'wind', kind: this.kind, x: this.x, y: this.y, z: this.z });
  }

  hit(s, b) {
    if (this.dead || this.ghost) return null;
    if (this.guard?.(s, b)) {
      s.emit({ type: 'clink', kind: this.kind, x: b.x, y: b.y, z: b.z });
      return 'clink';
    }
    this.awake = true;
    this.hp -= b.dmg;
    this.flash = 1;
    s.freeze = max(s.freeze, b.big ? 0.09 : b.dmg > 1 ? 0.06 : 0.035);
    s.emit({ type: 'hit', kind: this.kind, x: b.x, y: b.y, z: b.z, yaw: b.yaw, power: b.dmg });
    const k = (b.push ?? (b.big ? 9 : 4.6)) / this.weight;
    this.vx = sin(b.yaw) * k;
    this.vz = cos(b.yaw) * k;
    if (this.hp <= 0) this.die(s, b);
    else this.flinch?.(s, b);
    return 'hit';
  }

  die(s, b) {
    if (this.dead) return;
    this.dead = true;
    this.phase = 'die';
    s.kos++;
    s.emit({
      type: this.boss ? 'bossKO' : 'ko', kind: this.kind, foe: this, x: this.x, y: this.y, z: this.z,
      yaw: b?.yaw ?? this.yaw + PI, power: b?.big ? 2 : 1,
    });
    s.pay(this, this.pay);
  }

  // Off the edge. It still counts.
  lost(s) {
    this.die(s, { yaw: this.yaw, dmg: 9 });
  }

  // Caught between two palms.
  stun(s, time = 1.7) {
    this.go('stun', time);
    this.vx = this.vz = 0;
    s.emit({ type: 'stun', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z });
  }

  // Pip came down on his head. Rude, harmless, and a little boost.
  stomp() {
    return { height: 1.15, power: 0 };
  }

  top() {
    return this.y + this.h;
  }

  marks() {}

  // What the model needs to know.
  rig() {
    const { phase } = this;
    return phase === 'notice' || phase === 'rest' || phase === 'walk' ? 'idle' : phase;
  }
}

// Is Pip standing where this lands?
export function inDisc(h, x, y, z, r) {
  return hypot(h.x - x, h.z - z) < r + 0.24 && h.y < y + 0.9 && h.y > y - 1.6;
}

export function inLane(h, x, y, z, yaw, from, to, half, tall = 1.1) {
  const dx = h.x - x;
  const dz = h.z - z;
  const along = dx * sin(yaw) + dz * cos(yaw);
  const off = abs(dx * cos(yaw) - dz * sin(yaw));
  return along > from - 0.2 && along < to + 0.2 && off < half + 0.24 && h.y < y + tall && h.y > y - 1.6;
}

export const rise = (p, a, b) => clamp01((p - a) / (b - a));
