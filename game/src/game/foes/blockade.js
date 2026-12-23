import { wrapAngle } from '../../core/math.js';
import { Foe } from './foe.js';

const { sin, cos, abs, min, max, PI } = Math;

// A man is only as brave as his door.
export class Blockade extends Foe {
  constructor(o) {
    super({
      kind: 'blockade', hp: 2, r: 0.82, h: 1.95, aimY: 1, sight: 9, pay: 4, weight: 2.4,
      extra: { door: true, tug: 0 },
    }, o);
    this.grab = {
      kind: 'knob', foe: this, x: 0, y: 0, z: 0, range: 5.6, cone: 1.25, bias: -2, off: true, front: { x: 0, z: 0 },
      pull: (p) => {
        this.extra.tug = p;
      },
      done: () => this.undress(),
    };
  }

  get lag() {
    return 0.2;
  }

  guard(s, b) {
    if (!this.extra.door) return false;
    // From behind he is just a man in his underwear.
    const front = abs(wrapAngle(b.yaw + PI - this.yaw)) < 1.35;
    if (front && this.phase !== 'stun') this.vx = this.vz = 0;
    return front;
  }

  undress() {
    const s = this.world;
    this.extra.door = false;
    this.extra.tug = 0;
    this.extra.since = 0;
    this.grab.off = true;
    this.go('bare', 1);
    this.weight = 1;
    this.vy = 4;
    this.floor = null;
    this.vx = sin(this.yaw) * 3;
    this.vz = cos(this.yaw) * 3;
    const out = 1.47;
    s.emit({ type: 'doorOff', x: this.x + sin(this.yaw) * out, y: this.y + 1.11, z: this.z + cos(this.yaw) * out, yaw: this.yaw, foe: this });
  }

  // Busy laughing is a fine time to lose a door.
  always(s) {
    this.world = s;
    const { grab } = this;
    const sx = sin(this.yaw);
    const cz = cos(this.yaw);
    Object.assign(grab, { x: this.x + sx * 1.13, y: this.y + 1.02, z: this.z + cz * 1.13 });
    grab.front.x = -sx;
    grab.front.z = -cz;
    if (this.extra.door && this.phase !== 'tug' && s.hero.state === 'tug' && s.hero.tugging.target === grab) this.go('tug');
  }

  think(s, dt) {
    const h = s.hero;
    const sx = sin(this.yaw);
    const cz = cos(this.yaw);
    const { grab } = this;
    if (this.phase === 'bare') {
      this.extra.since += dt;
      this.panic(s, dt);
      return;
    }
    if (h.state === 'tug' && h.tugging.target === grab) {
      this.x += (h.x - this.x) * dt * 0.3;
      this.z += (h.z - this.z) * dt * 0.3;
      return;
    }
    if (this.phase === 'tug') {
      this.extra.tug = 0;
      this.go('rest', 0.3);
    }
    if (!this.sense(s) && this.phase !== 'notice') return;
    grab.off = false;
    const gap = this.gap(h);
    const facing = abs(wrapAngle(this.toward(h) - this.yaw));
    switch (this.phase) {
      case 'notice':
      case 'rest':
      case 'idle':
      case 'walk':
        this.turn(this.toward(h), 2.5, dt);
        if (this.p < 1 && this.phase !== 'idle') break;
        if ((this.rush || (this.tier > 1 && !this.post)) && gap > 3.2 && gap < this.sight + 3 && facing < 0.3 && s.mayAttack(this)) {
          this.charge = min(9, gap + 2.5);
          this.tell(s, 0.85 / this.quick);
        } else if (gap < 2.7 && facing < 0.7 && s.mayAttack(this)) {
          this.charge = 1.7;
          this.tell(s, 0.75 / this.quick);
        } else if (!this.post && gap > 2.4 && gap < this.sight) this.walk(s, this.toward(h), 1.3, dt);
        break;
      case 'wind':
        if (this.p < 0.6) this.turn(this.toward(h), 3, dt);
        if (this.p >= 1) {
          this.went = 0;
          this.go('strike', max(0.35, this.charge / 8.5));
          s.emit({ type: 'doorBash', x: this.x, y: this.y, z: this.z, yaw: this.yaw });
        }
        break;
      case 'strike': {
        const v = min(this.charge - this.went, (this.charge / this.time) * dt);
        this.went += v;
        if (!this.walk(s, this.yaw, v / dt, dt)) this.age = this.time;
        const fx = this.x + sx * 0.95;
        const fz = this.z + cz * 0.95;
        const dx = h.x - fx;
        const dz = h.z - fz;
        if (abs(dx * cz - dz * sx) < 1.2 && abs(dx * sx + dz * cz) < 0.62 && h.y < this.y + 1.5 && h.y > this.y - 0.8) {
          if (s.blow(this, { push: 10.5 }) === 'caught') return;
        }
        if (this.p >= 1) this.go('recover', 0.85);
        break;
      }
      default:
        if (this.p >= 1) this.go('rest', 0.5 / this.quick);
    }
  }

  // First he notices. Then he runs in circles, both hands busy.
  panic(s, dt) {
    const h = s.hero;
    if (this.extra.since < 0.95) return;
    this.spin = (this.spin ?? (this.x > h.x ? 1 : -1));
    const away = this.gap(h) < 3 ? this.toward(h) + PI : this.yaw + this.spin * 2.6 * dt * 6;
    this.turn(away, 5, dt);
    if (this.floor && !this.walk(s, this.yaw, 4.4, dt)) {
      this.yaw += this.spin * 9 * dt;
      this.spin *= this.age % 1 < 0.02 ? -1 : 1;
    }
  }

  marks(m) {
    if (this.phase === 'wind') {
      m.lane(this.x + sin(this.yaw) * 0.7, this.y, this.z + cos(this.yaw) * 0.7, this.yaw, this.charge + 0.6, 2, { p: this.p, locked: this.p > 0.6 });
    }
  }
}
