// What every way of playing is made of: where things are, which way to push the
// stick, what the thumbs do by themselves, and how to wait for something.
import { floorAt } from '../game/course/solids.js';
import { dist } from '../core/math.js';
import { ringComing, threat } from './eyes.js';

const { sin, cos, hypot } = Math;
const spot = {};
export const NONE = { x: 0, z: 0, jump: false, jumpHeld: false, hand: false, handHeld: false, clap: false };

export class Fingers {
  constructor(stage) {
    this.s = stage;
    this.keys = { ...NONE };
    this.beat = '';
    this.log = null;
  }

  get h() { return this.s.hero; }

  // ---- The stick --------------------------------------------------------------

  // A direction in the world. The inverse of Stage.steer().
  push(dx, dz, m = 1) {
    const l = hypot(dx, dz);
    if (l < 1e-4) return;
    const { yaw } = this.s.camera;
    const x = dx / l * m;
    const z = dz / l * m;
    this.keys.x = x * cos(yaw) - z * sin(yaw);
    this.keys.z = z * cos(yaw) + x * sin(yaw);
  }

  // Which way in the world the stick points now.
  pushed() {
    const { keys } = this;
    const { yaw } = this.s.camera;
    return { x: keys.x * cos(yaw) + keys.z * sin(yaw), z: keys.z * cos(yaw) - keys.x * sin(yaw) };
  }

  to(x, z, m = 1) {
    this.push(x - this.h.x, z - this.h.z, m);
  }

  // One small step is enough to turn round.
  face(o) {
    const { h } = this;
    const d = this.gap(o) || 1;
    if (sin(h.yaw) * (o.x - h.x) + cos(h.yaw) * (o.z - h.z) < 0.96 * d) this.to(o.x, o.z, 0.32);
  }

  // ---- The buttons ------------------------------------------------------------

  jump() {
    this.keys.jump = this.keys.jumpHeld = true;
  }

  // Up to somebody, and hold of him as soon as the hands can reach.
  take(o, m) {
    if (this.s.focus === o.grab) this.keys.hand = true;
    else this.to(o.x, o.z, m);
  }

  // Reflexes shared by every fight: hop the rings, clap the rest.
  react() {
    const { s, h, keys } = this;
    if (h.state === 'ground' && s.waves.some((w) => Math.abs(h.y - w.y) < 1 && ringComing(h, w))) {
      this.jump();
      return true;
    }
    if (h.state === 'air') keys.jumpHeld = true;
    if (h.carry || h.clapWait > 0 || !threat(this)) return false;
    keys.clap = true;
    return true;
  }

  // Not more often than every so many seconds.
  often() {
    let next = 0;
    return (gap) => {
      if (this.s.time <= next) return false;
      next = this.s.time + gap;
      return true;
    };
  }

  // ---- Where he is --------------------------------------------------------------

  gap(o) { return dist(o, this.h); }

  ground(x, z, up = 0.5, drop = 1.2) {
    const f = floorAt(this.s.solids, x, z, this.h.y, 0.05, up, spot);
    return !!f && f.y > this.h.y - drop;
  }

  // Is there ground so many metres on, towards somebody?
  groundTo(o, by, up, drop) {
    const { h } = this;
    const d = this.gap(o) || 1;
    return this.ground(h.x + (o.x - h.x) / d * by, h.z + (o.z - h.z) / d * by, up, drop);
  }

  get lost() { return this.h.state === 'fall' || this.h.state === 'dead'; }

  // ---- Waiting --------------------------------------------------------------------

  mark(name) {
    this.beat = name;
    this.log?.(name);
  }

  fail(why) {
    const { h } = this;
    throw new Error(`${this.beat}: ${why} at ${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)} (${h.state})`);
  }

  * wait(time) {
    for (let t = this.s.time + time; this.s.time < t;) yield;
  }

  * until(test, limit = 8, why = 'waited too long') {
    const end = this.s.time + limit;
    while (!test()) {
      if (this.s.time > end) this.fail(why);
      yield;
    }
  }
}
