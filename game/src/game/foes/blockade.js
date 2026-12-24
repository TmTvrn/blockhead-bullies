import { wrapAngle } from '../../core/math.js';
import { ahead, beside, flight } from './base/reach.js';
import { Foe } from './foe.js';

const { sin, cos, abs, min, max, PI } = Math;

const at = {};

// A man is only as brave as his door.
export class Blockade extends Foe {
  constructor(o) {
    super({ kind: 'blockade', hp: 2, r: 0.82, h: 1.95, aimY: 1, sight: 9, pay: 4, weight: 2.4, extra: { door: true, tug: 0 } }, o);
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

  // ---- With the door --------------------------------------------------------

  pulled(s) {
    const { hero } = s;
    return hero.state === 'tug' && hero.tugging.target === this.grab;
  }

  // Busy laughing is a fine time to lose a door.
  always(s) {
    this.world = s;
    const { grab, yaw } = this;
    this.ahead(1.13, 0, at);
    this.handle(at.x, this.y + 1.02, at.z);
    grab.front.x = -sin(yaw);
    grab.front.z = -cos(yaw);
    if (this.extra.door && this.phase !== 'tug' && this.pulled(s)) this.go('tug');
  }

  think(s, dt) {
    const h = s.hero;
    if (this.phase === 'bare') {
      this.panic(s, dt);
      return;
    }
    if (this.pulled(s)) {
      this.x += (h.x - this.x) * dt * 0.3;
      this.z += (h.z - this.z) * dt * 0.3;
      return;
    }
    if (this.phase === 'tug') {
      this.extra.tug = 0;
      this.go('rest', 0.3);
    }
    super.think(s, dt);
  }

  carryOn(s, dt) {
    this.grab.off = false;
    super.carryOn(s, dt);
  }

  on_idle(s, dt, h) {
    const gap = this.gap(h);
    const facing = abs(wrapAngle(this.toward(h) - this.yaw));
    this.turn(this.toward(h), 2.5, dt);
    if (this.p < 1 && this.phase !== 'idle') return;
    const charges = this.rush || (this.tier > 1 && !this.post);
    if (charges && gap > 3.2 && gap < this.sight + 3 && facing < 0.3 && s.mayAttack(this)) {
      this.charge = min(9, gap + 2.5);
      this.tell(s, 0.85 / this.quick);
    } else if (gap < 2.7 && facing < 0.7 && s.mayAttack(this)) {
      this.charge = 1.7;
      this.tell(s, 0.75 / this.quick);
    } else if (!this.post && gap > 2.4 && gap < this.sight) this.walk(s, this.toward(h), 1.3, dt);
  }

  on_wind(s, dt, h) {
    if (this.p < 0.6) this.turn(this.toward(h), 3, dt);
    if (this.p < 1) return;
    this.went = 0;
    this.go('strike', max(0.35, this.charge / 8.5));
    s.emit({ type: 'doorBash', x: this.x, y: this.y, z: this.z, yaw: this.yaw });
  }

  on_strike(s, dt, h) {
    const { yaw } = this;
    const v = min(this.charge - this.went, (this.charge / this.time) * dt);
    this.went += v;
    if (!this.walk(s, yaw, v / dt, dt)) this.age = this.time;
    this.ahead(0.95, 0, at);
    const struck = abs(beside(h, at.x, at.z, yaw)) < 1.2 && abs(ahead(h, at.x, at.z, yaw)) < 0.62 && h.y < this.y + 1.5 && h.y > this.y - 0.8;
    if (struck && s.blow(this, { push: 10.5 }) === 'caught') return;
    if (this.p >= 1) this.go('recover', 0.85);
  }

  // ---- Without it -----------------------------------------------------------

  undress() {
    const { world: s, extra } = this;
    extra.door = false;
    extra.tug = 0;
    extra.since = 0;
    this.grab.off = true;
    this.go('bare', 1);
    this.weight = 1;
    this.vy = 4;
    this.floor = null;
    this.vx = sin(this.yaw) * 3;
    this.vz = cos(this.yaw) * 3;
    s.emit({ type: 'doorOff', ...this.ahead(1.47), y: this.y + 1.11, yaw: this.yaw, foe: this });
    s.learn('door');
  }

  // First he notices. Then he runs in circles, both hands busy.
  panic(s, dt) {
    const h = s.hero;
    this.extra.since += dt;
    if (this.extra.since < 0.95) return;
    this.spin ??= this.x > h.x ? 1 : -1;
    const away = this.gap(h) < 3 ? this.toward(h) + PI : this.yaw + this.spin * 2.6 * dt * 6;
    this.turn(away, 5, dt);
    if (this.floor && !this.walk(s, this.yaw, 4.4, dt)) {
      this.yaw += this.spin * 9 * dt;
      this.spin *= this.age % 1 < 0.02 ? -1 : 1;
    }
  }

  marks(m, h) {
    const wind = this.phase === 'wind';
    if (!wind && !(h && this.phase === 'strike')) return;
    // The door meets him this far in front of where Blockade stands.
    const FRONT = 1.55;
    if (!wind && ahead(h, this.x, this.z, this.yaw) < 0) return;
    const speed = this.charge / max(0.35, this.charge / 8.5);
    const rest = wind ? this.time - this.age : 0;
    const left = h && rest + flight(h, this.x, this.z, this.yaw, FRONT, speed, FRONT + this.charge);
    this.ahead(0.7, 0, at);
    const far = wind ? this.charge : this.charge - this.went;
    m.lane(at.x, this.y, at.z, this.yaw, far + 0.6, 2, { p: wind ? this.p : 1, locked: !wind || this.p > 0.6, left });
  }
}
