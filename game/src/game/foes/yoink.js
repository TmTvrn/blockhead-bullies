import { Hire } from './base/hire.js';
import { inDisc } from './base/reach.js';

const { sin, cos, abs, min, PI } = Math;

export const NET = { reach: 2.7, r: 1.25 };

const at = {};

// Everything he sees is his. The net lies on the floor for a moment after he
// misses, and it fits over his own head.
export class Yoink extends Hire {
  constructor(o) {
    super({ kind: 'yoink', hp: 3, r: 0.55, h: 2.3, aimY: 1.2, sight: 11, pay: 4, pace: 3.5, near: [1.6, 2.9], pause: 0.5 }, o);
    this.grab = {
      kind: 'knob', foe: this, x: 0, y: 0, z: 0, range: 5.2, cone: 1.4, bias: -2, off: true,
      pull: (p) => {
        this.extra.tug = p;
      },
      done: () => this.hood(),
    };
  }

  begin(s) {
    this.tell(s, 0.9 / this.quick);
  }

  always(s) {
    this.world = s;
    this.ahead(NET.reach, 0, at);
    this.handle(at.x, this.y + 0.35, at.z);
    this.grab.off = this.phase !== 'recover';
  }

  on_wind(s, dt, h) {
    if (this.p < 0.66) this.turn(this.toward(h), 7, dt);
    if (this.p >= 1) this.go('strike', 0.16);
  }

  on_strike(s, dt, h) {
    if (this.p < 1) return;
    this.ahead(NET.reach, 0, at);
    s.emit({ type: 'net', kind: 'yoink', x: at.x, y: this.y, z: at.z, power: 1 });
    this.extra.tug = 0;
    this.go('recover', 2.1);
    if (inDisc(h, at.x, this.y, at.z, NET.r)) s.blow(this, { at: { x: at.x, y: this.y, z: at.z }, push: 6, clap: false });
  }

  on_recover(s) {
    const { hero: h } = s;
    if (h.state === 'tug' && h.tugging.target === this.grab) {
      // As long as somebody pulls, he holds on. That is the problem.
      this.age = min(this.age, 1);
      return;
    }
    this.extra.tug = 0;
    if (this.p >= 1) this.go('walk', this.pause);
  }

  hood() {
    const s = this.world;
    this.grab.off = true;
    this.go('hooded', 3.2);
    this.run = this.yaw + PI;
    this.struckBy = [];
    s.emit({ type: 'hooded', kind: 'yoink', x: this.x, y: this.y + 1.6, z: this.z });
  }

  get soft() {
    return this.phase === 'hooded' || super.soft;
  }

  // Blind, fast and sorry. He does not look for the edge.
  on_hooded(s, dt) {
    if (this.age < 0.35) return;
    this.run += 1.5 * sin(this.age * 5.3) * dt * 3;
    this.yaw = this.run;
    this.x += sin(this.run) * 5.4 * dt;
    this.z += cos(this.run) * 5.4 * dt;
    this.move = 1;
    this.clobber(s, (f) => this.gap(f) < this.r + f.r + 0.15 && abs(f.y - this.y) < 1.4, 1);
    if (this.p < 1) return;
    this.go('stun', 1.2);
  }

  marks(m) {
    if (this.phase !== 'wind') return;
    this.ahead(NET.reach, 0, at);
    m.disc(at.x, this.y, at.z, NET.r, { p: this.p, locked: this.p > 0.66 });
  }
}
