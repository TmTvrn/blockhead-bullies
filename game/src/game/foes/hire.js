import { Foe } from './foe.js';

const { sin, cos, abs, PI } = Math;

// Shared legs: look, come closer or keep off, and have a go when allowed.
export class Hire extends Foe {
  think(s, dt) {
    if (!this.sense(s) && this.phase !== 'notice') return;
    const h = s.hero;
    const own = this[`on_${this.phase}`];
    if (own) {
      own.call(this, s, dt, h);
      return;
    }
    this.turn(this.toward(h), 5, dt);
    if (this.phase !== 'walk' && this.phase !== 'idle') {
      if (this.p >= 1) this.go('walk', this.pause);
      return;
    }
    const gap = this.gap(h);
    if (gap > this.near[1]) this.walk(s, this.toward(h), this.pace * this.quick, dt);
    else if (gap < this.near[0]) this.walk(s, this.toward(h) + PI, this.pace * 0.7, dt);
    if (this.p >= 1 && gap < this.near[1] + 0.8 && this.floor && abs(h.y - this.y) < 2.4 && s.mayAttack(this)) this.begin(s, h);
  }

  ahead(f, side = 0) {
    const c = cos(this.yaw);
    const n = sin(this.yaw);
    return { x: this.x + n * f + c * side, z: this.z + c * f - n * side };
  }
}
