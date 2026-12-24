import { floorAt } from '../course/solids.js';
import { ahead, flight } from './base/reach.js';
import { Foe } from './foe.js';

const { sin, cos, abs, min, max, sqrt } = Math;

const under = {};
const RUN = 12;

// Two saws and a grin. He only runs straight, and he never looks where he is
// going.
export class Saw extends Foe {
  constructor(o) {
    super({ kind: 'saw', hp: 2, r: 0.8, h: 2.1, aimY: 1, sight: 12, pay: 3, pause: 0.3, speed: 15.5 }, o);
    if (o.patrol) this.awake = true;
  }

  guard() {
    return this.phase === 'strike';
  }

  // With his wheels turning he is nobody's ball.
  get light() {
    return this.phase === 'stun' || this.phase === 'recover';
  }

  settle(s, dt) {
    if (this.phase !== 'edge') super.settle(s, dt);
  }

  // Up and down between two posts, or straight at Pip.
  lane(h) {
    if (!this.patrol) return { yaw: this.toward(h), len: RUN };
    const to = this.patrol[this.back ? 0 : 1];
    return { yaw: this.toward(to), len: this.gap(to) };
  }

  on_idle(s, dt, h) {
    const path = this.lane(h);
    this.turn(path.yaw, 7, dt);
    if (this.p < 1 || !(this.patrol || (this.gap(h) < this.sight + 3 && abs(h.y - this.y) < 2 && s.mayAttack(this)))) return;
    this.tell(s, (this.patrol ? 0.72 : 0.92) / this.quick);
    s.emit({ type: 'sawRev', x: this.x, y: this.y, z: this.z });
    this.path = path;
    this.lock = false;
    this.encore = this.tier > 1 && !this.patrol;
  }

  on_wind(s, dt, h) {
    if (this.p < 0.62) {
      if (!this.patrol) this.path = this.lane(h);
    } else if (!this.lock) {
      this.lock = true;
      s.emit({ type: 'lock', kind: 'saw', x: this.x, y: this.y, z: this.z });
    }
    this.turn(this.path.yaw, 12, dt);
    if (this.p < 1) return;
    this.yaw = this.path.yaw;
    this.go('strike', this.path.len / this.speed);
    this.dashed = 0;
    this.struckBy = [];
    s.emit({ type: 'sawGo', x: this.x, y: this.y, z: this.z, yaw: this.yaw });
  }

  on_strike(s, dt, h) {
    const { x, z } = this;
    const sx = sin(this.yaw);
    const cz = cos(this.yaw);
    const v = this.speed * min(1, 0.35 + this.age * 5) * dt;
    this.x += sx * v;
    this.z += cz * v;
    this.dashed += v;
    if (!floorAt(s.solids, this.x, this.z, this.y, 0.1, 0.4, under) || under.y < this.y - 1) {
      this.go('edge', 0.85);
      this.vy = 0;
      s.emit({ type: 'edge', kind: 'saw', x: this.x, y: this.y, z: this.z });
      return;
    }
    if (!this.patrol) this.clobber(s, (f) => this.gap(f) < this.r + f.r * 0.8 && abs(f.y - this.y) < 1.4);
    if (this.gap(h) < this.r + 0.5 && h.y < this.y + 1.5 && h.y > this.y - 1.2 && s.blow(this, { push: 9 }) === 'caught') return;
    const wall = s.wallAt(this.x + sx * 0.7, this.y + 0.9, this.z + cz * 0.7);
    if (wall) {
      this.x = x;
      this.z = z;
    }
    if (wall || this.dashed >= this.path.len) this.brake(s, h, wall);
  }

  // Round again before he has even stopped. After that he is spent.
  brake(s, h, wall) {
    this.back = !this.back;
    s.emit({ type: 'sawStop', x: this.x, y: this.y, z: this.z });
    if (this.encore && !wall) {
      this.encore = false;
      this.tell(s, 0.7, 'back');
      this.path = this.lane(h);
      this.lock = false;
    } else this.go('recover', this.patrol ? 0.85 : this.mode === 'back' ? 1.5 : 1.15);
  }

  // Gravity waits until he has seen the camera.
  on_edge(s, dt) {
    if (this.p > 0.78) {
      this.vy -= 40 * dt;
      this.y += this.vy * dt;
    }
    if (this.p >= 1 && this.y < this.home.y - 9) this.lost(s);
  }

  // Seconds to run `far` metres, getting up to speed as on_strike does.
  dash(far) {
    const start = this.speed * 0.0878;
    return far < start ? (sqrt(0.1225 + 10 * far / this.speed) - 0.35) / 5 : 0.13 + (far - start) / this.speed;
  }

  marks(m, h) {
    const { phase, path } = this;
    if (phase === 'wind') {
      const left = h && this.time - this.age + this.dash(max(0, min(path.len, ahead(h, this.x, this.z, path.yaw) - this.r - 0.5)));
      m.lane(this.x, this.y, this.z, path.yaw, path.len, 1.9, { p: this.p, locked: this.lock, left });
    } else if (phase === 'strike' && h && ahead(h, this.x, this.z, this.yaw) > 0) {
      const far = max(0, path.len - this.dashed);
      const left = flight(h, this.x, this.z, this.yaw, this.r + 0.5, this.speed);
      m.lane(this.x, this.y, this.z, this.yaw, far, 1.9, { p: 1, locked: true, left });
    }
  }
}
