import { Foe, inLane } from './foe.js';
import { rect, Solid, turned } from '../course/solids.js';

const { sin, cos, abs, max } = Math;

// Four toy blocks and a big opinion. He falls on you. Flat out he is a bridge.
export class Timber extends Foe {
  constructor(o) {
    super({ kind: 'timber', hp: 4, r: 0.66, h: 4.6, aimY: 0.62, sight: 7.6, pay: 3, weight: 4, extra: { blocks: 4, drop: 0 } }, o);
    this.r *= this.scale;
    this.aimY *= this.scale;
    this.h *= this.scale;
    this.solid = new Solid({
      id: 'timber', skin: 'none', foe: true, slick: this.slick ?? true, on: false, poly: rect(1, 1), top: 0, depth: 1.15 * this.scale,
    });
  }

  get length() {
    return 1.15 * this.scale * this.extra.blocks;
  }

  top() {
    return this.y + (this.phase === 'down' ? 1.15 * this.scale : this.length);
  }

  // The giant is a landmark. Mittens only make him itch.
  guard() {
    return !!this.bridge;
  }

  stomp(s) {
    return this.phase === 'down' ? null : super.stomp(s);
  }

  settle(s, dt) {
    if (this.scale > 1.5) return;
    super.settle(s, dt);
  }

  hit(s, b) {
    const down = this.phase === 'down';
    const out = super.hit(s, down ? { ...b, dmg: b.dmg + 1 } : b);
    if (out === 'hit' && !this.dead) {
      this.extra.blocks = max(1, this.hp);
      this.extra.drop = 1;
      this.h = 1.15 * this.scale * this.hp;
    }
    return out;
  }

  think(s, dt) {
    const h = s.hero;
    this.extra.drop = max(0, this.extra.drop - dt * 5.5);
    if (!this.sense(s, 6) && this.phase !== 'notice') return;
    const reach = this.length + 0.6 * this.scale;
    switch (this.phase) {
      case 'notice':
      case 'rest':
      case 'idle':
        if (!this.fixed) this.turn(this.toward(h), 2.6, dt);
        if (this.p >= 1 && this.gap(h) < reach + (this.bridge ? 3.4 : 1.2) && abs(h.y - this.y) < 3 && s.mayAttack(this)) this.tell(s, (this.bridge ? 1.45 : 1.2) / this.quick);
        else if (this.p >= 1 && this.tier > 1 && !this.bridge && !this.fixed && this.extra.blocks > 2 && this.gap(h) < 11 && abs(h.y - this.y) < 1.4 && s.mayAttack(this)) {
          this.tell(s, 1.05 / this.quick, 'kick');
        }
        break;
      case 'wind':
        if (this.mode === 'kick') {
          if (this.p < 0.72) this.turn(this.toward(h), 3.4, dt);
          if (this.p >= 1) this.boot(s);
          break;
        }
        if (this.p < 0.66 && !this.fixed) this.turn(this.toward(h), 2.6, dt);
        if (this.p >= 1) {
          this.go('strike', 0.42);
          s.emit({ type: 'strike', kind: 'timber', x: this.x, y: this.y, z: this.z });
        }
        break;
      case 'strike':
        if (this.p < 1) break;
        if (this.mode === 'kick') this.go('recover', 0.8);
        else this.crash(s);
        break;
      case 'down': {
        // A bridge stays down while Pip is on it, and once he is past it.
        const ahead = (h.x - this.x) * sin(this.yaw) + (h.z - this.z) * cos(this.yaw);
        const used = this.bridge && (h.floor === this.solid || ahead < 1.5);
        if (this.p >= 1 && !used) {
          this.solid.on = false;
          this.go('recover', 0.9);
        }
        break;
      }
      default:
        if (this.p >= 1) this.go('rest', 0.8 / this.quick);
    }
  }

  // Out of reach? Then he spends a block of himself. It makes him shorter, and
  // Pip can catch it.
  boot(s) {
    const { yaw } = this;
    this.hp--;
    this.extra.blocks = this.hp;
    this.extra.drop = 1;
    this.h = 1.15 * this.scale * this.hp;
    this.go('strike', 0.45);
    s.emit({ type: 'kick', kind: 'timber', x: this.x + sin(yaw), y: this.y + 0.6, z: this.z + cos(yaw), yaw });
    s.launch({
      kind: 'cube', owner: 'foe', from: this, x: this.x + sin(yaw) * 1.1, y: this.y + 0.78, z: this.z + cos(yaw) * 1.1,
      vx: sin(yaw) * 11, vy: 0, vz: cos(yaw) * 11,
    });
  }

  get lag() {
    return this.mode === 'kick' ? 0.3 : 0.42;
  }

  crash(s) {
    const { yaw } = this;
    const near = 0.575 * this.scale;
    const far = near + this.length;
    const half = 0.575 * this.scale;
    s.emit({ type: 'timberFall', x: this.x + sin(yaw) * far * 0.7, y: this.y, z: this.z + cos(yaw) * far * 0.7, yaw, power: this.length });
    this.struckBy = [];
    this.clobber(s, (f) => inLane(f, this.x, this.y, this.z, yaw, near, far, half));
    const got = inLane(s.hero, this.x, this.y, this.z, yaw, near, far, half, 1.15 * this.scale) && s.blow(this, { push: 8 });
    if (got === 'caught') return;
    this.go('down', this.bridge ? 3.4 : 2.4);
    const mid = near + this.length / 2;
    Object.assign(this.solid, {
      x: this.x + sin(yaw) * mid, z: this.z + cos(yaw) * mid, top: this.y + 1.15 * this.scale, on: true,
    });
    this.solid.shape(turned(rect(half * 2 - 0.05, this.length), yaw));
  }

  die(s, b) {
    this.solid.on = false;
    super.die(s, b);
  }

  marks(m) {
    if (this.phase !== 'wind') return;
    if (this.mode === 'kick') {
      m.lane(this.x + sin(this.yaw) * 0.8, this.y, this.z + cos(this.yaw) * 0.8, this.yaw, 9, 0.95, { p: this.p, locked: this.p > 0.72 });
      return;
    }
    const near = 0.575 * this.scale;
    m.lane(this.x + sin(this.yaw) * near, this.y, this.z + cos(this.yaw) * near, this.yaw, this.length, 1.15 * this.scale, { p: this.p, locked: this.p > 0.66 });
  }
}
