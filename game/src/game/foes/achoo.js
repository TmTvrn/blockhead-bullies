import { wrapAngle } from '../../core/math.js';
import { Foe } from './foe.js';

const { sin, cos, abs, min, max } = Math;

const ONE = [0];
const FAN = [-0.46, 0, 0.46];

// Bless him. He sneezes blocks.
export class Achoo extends Foe {
  constructor(o) {
    super({ kind: 'achoo', hp: 2, r: 0.82, h: 1.95, aimY: 1, sight: 17, pay: 4, weight: 3, shot: 10.5, volley: 1 }, o);
  }

  get light() {
    return !this.fixed;
  }

  think(s, dt) {
    const h = s.hero;
    if (!this.sense(s, this.drop ?? 4) && this.phase !== 'notice') return;
    const gap = this.gap(h);
    switch (this.phase) {
      case 'notice':
      case 'rest':
      case 'idle':
        if (!this.fixed) this.turn(this.toward(h), 3.2, dt);
        if (this.p >= 1 && gap < this.sight + 4 && this.sees(h) && (this.fixed || s.mayAttack(this))) {
          this.left = this.volley;
          this.sniff = 0;
          this.prey = h;
          this.tell(s, 1.15 / this.quick, !this.fixed && this.second(s) ? 'fan' : '');
        }
        break;
      case 'wind': {
        if (!this.fixed && this.p < 0.76) this.turn(this.toward(h), 3.2, dt);
        const n = this.p < 0.3 ? 1 : this.p < 0.6 ? 2 : 3;
        if (n > this.sniff && this.time > 0.7) {
          this.sniff = n;
          s.emit({ type: 'ah', x: this.x, y: this.y + 1, z: this.z, power: n });
        }
        if (this.p >= 1) this.sneeze(s);
        break;
      }
      case 'strike':
        if (this.p >= 1) {
          this.left--;
          if (this.left > 0) {
            this.sniff = 3;
            this.go('wind', 0.42);
          } else this.go('recover', 1);
        }
        break;
      default:
        if (this.p >= 1) this.go('rest', (this.pause ?? 0.7) / this.quick);
    }
  }

  get lag() {
    return max(0, this.gap(this.prey ?? this) - 2) / this.shot;
  }

  sees(h) {
    return !this.fixed || abs(wrapAngle(this.toward(h) - this.yaw)) < 0.6;
  }

  sneeze(s) {
    const { yaw } = this;
    this.go('strike', this.left > 1 ? 0.24 : 0.45);
    s.emit({ type: 'achoo', x: this.x + sin(yaw) * 1.3, y: this.y + 1, z: this.z + cos(yaw) * 1.3, yaw });
    for (const a of this.spread) {
      s.launch({
        kind: 'cube', owner: 'foe', from: this, x: this.x + sin(yaw + a) * 1.7, y: this.y + 0.82, z: this.z + cos(yaw + a) * 1.7,
        vx: sin(yaw + a) * this.shot, vy: 0, vz: cos(yaw + a) * this.shot,
      });
    }
  }

  // A shaken head sprays. There is room for one Pip between two cubes.
  get spread() {
    return this.mode === 'fan' ? FAN : ONE;
  }

  marks(m) {
    if (this.phase === 'wind') {
      for (const a of this.spread) {
        const yaw = this.yaw + a;
        m.lane(this.x + sin(yaw) * 1.4, this.y, this.z + cos(yaw) * 1.4, yaw, this.fixed ? this.sight : min(this.sight, a ? 9 : 12), 0.95, { p: this.p, locked: this.p > 0.76 });
      }
    }
  }
}
