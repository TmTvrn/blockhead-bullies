import { wrapAngle } from '../../core/math.js';
import { Foe } from './foe.js';

const { sin, cos, abs, min, max } = Math;

const ONE = [0];
const FAN = [-0.46, 0, 0.46];

// Bless him. He sneezes blocks.
export class Achoo extends Foe {
  constructor(o) {
    super({ kind: 'achoo', hp: 2, r: 0.82, h: 1.95, aimY: 1, sight: 17, eyes: 4, pay: 4, pause: 0.7, weight: 3, shot: 10.5 }, o);
  }

  get light() {
    return !this.fixed;
  }

  get lag() {
    return max(0, this.gap(this.prey ?? this) - 2) / this.shot;
  }

  sees(h) {
    return !this.fixed || abs(wrapAngle(this.toward(h) - this.yaw)) < 0.6;
  }

  on_idle(s, dt, h) {
    if (!this.fixed) this.turn(this.toward(h), 3.2, dt);
    if (this.p < 1 || this.gap(h) >= this.sight + 4 || !this.sees(h) || !(this.fixed || s.mayAttack(this))) return;
    this.sniff = 0;
    this.prey = h;
    this.tell(s, 1.15 / this.quick, !this.fixed && this.second(s) ? 'fan' : '');
  }

  on_wind(s, dt, h) {
    if (!this.fixed && this.p < 0.76) this.turn(this.toward(h), 3.2, dt);
    const n = this.p < 0.3 ? 1 : this.p < 0.6 ? 2 : 3;
    if (n > this.sniff) {
      this.sniff = n;
      s.emit({ type: 'ah', x: this.x, y: this.y + 1, z: this.z, power: n });
    }
    if (this.p >= 1) this.sneeze(s);
  }

  on_strike() {
    if (this.p >= 1) this.go('recover', 1);
  }

  sneeze(s) {
    const { x, y, z, yaw, shot } = this;
    this.go('strike', 0.45);
    s.emit({ type: 'achoo', x: x + sin(yaw) * 1.3, y: y + 1, z: z + cos(yaw) * 1.3, yaw });
    for (const a of this.spread) {
      const sx = sin(yaw + a);
      const cz = cos(yaw + a);
      s.launch({ kind: 'cube', owner: 'foe', from: this, x: x + sx * 1.7, y: y + 0.82, z: z + cz * 1.7, vx: sx * shot, vy: 0, vz: cz * shot });
    }
  }

  // A shaken head sprays. There is room for one Pip between two cubes.
  get spread() {
    return this.mode === 'fan' ? FAN : ONE;
  }

  marks(m) {
    if (this.phase !== 'wind') return;
    for (const a of this.spread) {
      const yaw = this.yaw + a;
      const far = this.fixed ? this.sight : min(this.sight, a ? 9 : 12);
      m.lane(this.x + sin(yaw) * 1.4, this.y, this.z + cos(yaw) * 1.4, yaw, far, 0.95, { p: this.p, locked: this.p > 0.76 });
    }
  }
}
