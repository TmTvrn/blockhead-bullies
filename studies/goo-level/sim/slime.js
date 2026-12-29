// Slime: a level surface inside an outline. It only ever moves slowly and says so before.
//   new Pool({ poly: [[x, z], ...] | r, x, z | w, d, x, z,  y, deep, over, high })
//   high: the highest it can come. Ground below that is no safe place to come back to.
//   pool.to(y, seconds)   rises or sinks there      pool.breathe({ low, high, rest, rise, stay, fall })   does it for ever; pool.phase says what it does now, pool.p how far (0..1)
import { ease } from '../../../game/src/core/math.js';

const { hypot, abs, min, max } = Math;

export class Pool {
  constructor(o) {
    Object.assign(this, { deep: 8, over: 40, vy: 0, on: true, phase: 'still', p: 0, calm: 1 }, o);
    this.y0 = this.y;
    if (this.poly) {
      const xs = this.poly.map((p) => p[0]);
      const zs = this.poly.map((p) => p[1]);
      this.x = (min(...xs) + max(...xs)) / 2;
      this.z = (min(...zs) + max(...zs)) / 2;
      this.w = max(...xs) - min(...xs);
      this.d = max(...zs) - min(...zs);
    }
  }
  inside(x, z) {
    if (this.r) return hypot(x - this.x, z - this.z) < this.r;
    if (abs(x - this.x) > this.w / 2 || abs(z - this.z) > this.d / 2) return false;
    if (!this.poly) return true;
    let odd = false;
    for (let i = 0, p = this.poly, j = p.length - 1; i < p.length; j = i++)
      if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0])
        odd = !odd;
    return odd;
  }
  // For good: it no longer rises, so what it leaves dry is no danger.
  to(y, time) {
    this.go = { from: this.y, y, time, t: 0 };
    this.wave = null;
    this.high = undefined;
  }
  breathe(o) {
    this.wave = { rest: 4, rise: 5, stay: 3, fall: 5, t: 0, ...o };
    this.high = o.high;
    return this;
  }
  tick(L, dt) {
    const was = this.y;
    if (this.go) {
      const g = this.go;
      g.t += dt;
      this.p = ease(g.t / g.time);
      this.y = g.from + (g.y - g.from) * this.p;
      if (g.t >= g.time) {
        this.go = null;
        this.phase = 'still';
      }
    } else if (this.wave) {
      const w = this.wave;
      const all = w.rest + w.rise + w.stay + w.fall;
      const old = this.phase;
      w.t = (w.t + dt) % all;
      let t = w.t;
      if (t < w.rest) {
        this.phase = 'low';
        this.p = t / w.rest;
        this.y = w.low;
      } else if ((t -= w.rest) < w.rise) {
        this.phase = 'rise';
        this.p = t / w.rise;
        this.y = w.low + (w.high - w.low) * ease(this.p);
      } else if ((t -= w.rise) < w.stay) {
        this.phase = 'high';
        this.p = t / w.stay;
        this.y = w.high;
      } else {
        this.phase = 'fall';
        this.p = (t - w.stay) / w.fall;
        this.y = w.high + (w.low - w.high) * ease(this.p);
      }
      if (this.phase !== old) L.emit('tide', { x: this.x, y: this.y, z: this.z, phase: this.phase, pool: this.id });
    }
    this.vy = (this.y - was) / dt;
  }
}
