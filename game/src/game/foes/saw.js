import { Foe } from './foe.js';
import { floorAt } from '../course/solids.js';

const { sin, cos, atan2, hypot, abs, min } = Math;

const under = {};

// Two saws and a grin. He only runs straight, and he never looks where he is
// going.
export class Saw extends Foe {
  constructor(o) {
    super({ kind: 'saw', hp: 2, r: 0.8, h: 2.1, aimY: 1, sight: 12, pay: 3, speed: 15.5, run: 12, half: 0.95 }, o);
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
    if (this.phase === 'edge') return;
    super.settle(s, dt);
  }

  lane() {
    const { patrol } = this;
    if (patrol) {
      const to = this.back ? patrol[0] : patrol[1];
      return { yaw: atan2(to.x - this.x, to.z - this.z), len: hypot(to.x - this.x, to.z - this.z) };
    }
    return { yaw: this.toward(this.prey), len: this.run };
  }

  think(s, dt) {
    const h = s.hero;
    this.prey = h;
    if (!this.sense(s) && this.phase !== 'notice') return;
    switch (this.phase) {
      case 'notice':
      case 'rest':
      case 'idle': {
        const go = this.lane();
        this.turn(go.yaw, 7, dt);
        if (this.p < 1) break;
        if (this.patrol || (this.gap(h) < this.sight + 3 && abs(h.y - this.y) < 2 && s.mayAttack(this))) {
          this.tell(s, (this.patrol ? 0.72 : 0.92) / this.quick);
          s.emit({ type: 'sawRev', x: this.x, y: this.y, z: this.z });
          this.path = go;
          this.lock = false;
          this.encore = this.tier > 1 && !this.patrol;
        }
        break;
      }
      case 'wind':
        if (this.p < 0.62) {
          if (!this.patrol) this.path = this.lane();
        } else if (!this.lock) {
          this.lock = true;
          s.emit({ type: 'lock', kind: 'saw', x: this.x, y: this.y, z: this.z });
        }
        this.turn(this.path.yaw, 12, dt);
        if (this.p >= 1) {
          this.yaw = this.path.yaw;
          this.go('strike', this.path.len / this.speed);
          this.dashed = 0;
          this.struckBy = [];
          s.emit({ type: 'sawGo', x: this.x, y: this.y, z: this.z, yaw: this.yaw });
        }
        break;
      case 'strike': {
        const v = this.speed * min(1, 0.35 + this.age * 5) * dt;
        const px = this.x;
        const pz = this.z;
        this.x += sin(this.yaw) * v;
        this.z += cos(this.yaw) * v;
        this.dashed += v;
        const ground = floorAt(s.solids, this.x, this.z, this.y, 0.1, 0.4, under);
        if (!ground || under.y < this.y - 1) {
          this.go('edge', 0.85);
          this.vy = 0;
          s.emit({ type: 'edge', kind: 'saw', x: this.x, y: this.y, z: this.z });
          break;
        }
        if (!this.patrol) this.clobber(s, (f) => this.gap(f) < this.r + f.r * 0.8 && abs(f.y - this.y) < 1.4);
        if (this.gap(h) < this.r + 0.5 && h.y < this.y + 1.5 && h.y > this.y - 1.2 && s.blow(this, { push: 9 }) === 'caught') break;
        const wall = s.wallAt(this.x + sin(this.yaw) * 0.7, this.y + 0.9, this.z + cos(this.yaw) * 0.7);
        if (this.dashed >= this.path.len || wall) {
          if (wall) {
            this.x = px;
            this.z = pz;
          }
          this.back = !this.back;
          s.emit({ type: 'sawStop', x: this.x, y: this.y, z: this.z });
          // Round again before he has even stopped. After that he is spent.
          if (this.encore && !wall) {
            this.encore = false;
            this.tell(s, 0.7, 'back');
            this.path = this.lane();
            this.lock = false;
          } else this.go('recover', this.patrol ? 0.85 : this.mode === 'back' ? 1.5 : 1.15);
        }
        break;
      }
      case 'edge':
        // Gravity waits until he has seen the camera.
        if (this.p > 0.78) {
          this.vy -= 40 * dt;
          this.y += this.vy * dt;
        }
        if (this.p >= 1 && this.y < this.home.y - 9) this.lost(s);
        break;
      default:
        if (this.p >= 1) this.go('rest', 0.3 / this.quick);
    }
  }

  marks(m) {
    if (this.phase === 'wind') m.lane(this.x, this.y, this.z, this.path.yaw, this.path.len, this.half * 2, { p: this.p, locked: this.lock });
  }
}
