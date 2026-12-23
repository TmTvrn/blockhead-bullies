// Shared legs of Oi, Yoink and Conk: look, come closer or keep off, and have a
// go when allowed. `near` is the distance he likes, `begin` starts his attack.
import { Foe } from '../foe.js';

const { abs, PI } = Math;

export class Hire extends Foe {
  on_idle(s, dt, h) {
    this.turn(this.toward(h), 5, dt);
    const gap = this.gap(h);
    if (gap > this.near[1]) this.walk(s, this.toward(h), this.pace * this.quick, dt);
    else if (gap < this.near[0]) this.walk(s, this.toward(h) + PI, this.pace * 0.7, dt);
    if (this.p >= 1 && gap < this.near[1] + 0.8 && this.floor && abs(h.y - this.y) < 2.4 && s.mayAttack(this)) this.begin(s, h);
  }

  on_notice(s, dt, h) {
    this.breathe(s, dt, h);
  }

  on_rest(s, dt, h) {
    this.breathe(s, dt, h);
  }

  breathe(s, dt, h) {
    this.turn(this.toward(h), 5, dt);
    if (this.p >= 1) this.go('walk', this.pause);
  }
}
