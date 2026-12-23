// A body in the world: what he is made of, where he stands and how he walks.
import { wrapAngle } from '../../../core/math.js';
import { floorAt, pushOut } from '../../course/solids.js';

const { sin, cos, atan2, hypot, abs, min, max, sign } = Math;
const under = {};

export class Body {
  constructor(defaults, o) {
    Object.assign(this, {
      kind: '', x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, hp: 1, r: 0.6, h: 1.8, aimY: undefined,
      sight: 10, scale: 1, pay: 1, quick: 1, pause: 0.5, weight: 1,
      phase: 'idle', age: 0, time: 1, p: 0, move: 0, flash: 0, mode: '',
      dead: false, doomed: false, awake: false, ghost: false, floor: null, bully: true, extra: {},
    }, defaults, o);
    this.extra = { ...defaults.extra, ...o.extra };
    this.tier = o.tier ?? this.extra.tier ?? 1;
    this.extra.tier = this.tier;
    this.max = this.hp;
    this.home = { x: this.x, y: this.y, z: this.z, yaw: this.yaw };
  }

  // Whatever he is doing, he is in one phase of it, and `p` runs from 0 to 1.
  go(phase, time = 1) {
    this.phase = phase;
    this.time = time;
    this.age = 0;
    this.p = 0;
  }

  advance(dt) {
    this.age += dt;
    this.p = min(1, this.age / this.time);
  }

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
    const sx = sin(yaw);
    const cz = cos(yaw);
    this.move = 1;
    if (!floorAt(s.solids, this.x + sx * (this.r + 0.25), this.z + cz * (this.r + 0.25), this.y, 0, 0.4, under, this.solid) || under.y < this.y - 0.5) return false;
    this.x += sx * speed * dt;
    this.z += cz * speed * dt;
    return true;
  }

  gap(o) {
    return hypot(o.x - this.x, o.z - this.z);
  }

  toward(o) {
    return atan2(o.x - this.x, o.z - this.z);
  }

  turn(yaw, rate, dt) {
    const d = wrapAngle(yaw - this.yaw);
    this.yaw += sign(d) * min(abs(d), rate * dt);
    return abs(d);
  }

  // A spot in front of him, and `side` to his left.
  ahead(far, side = 0, out = {}) {
    const c = cos(this.yaw);
    const n = sin(this.yaw);
    out.x = this.x + n * far + c * side;
    out.z = this.z + c * far - n * side;
    return out;
  }

  // The knob, the boots or the net that Pip can get hold of.
  handle(x, y, z) {
    this.grab.x = x;
    this.grab.y = y;
    this.grab.z = z;
  }

  top() {
    return this.y + this.h;
  }
}
