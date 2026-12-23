// The heavier trades: a door, a nose and a press.
import { ease, wrapAngle } from '../../core/math.js';
import { Foe } from './foe.js';
import { Solid, rect } from '../course/solids.js';

const { sin, cos, abs, min, max, floor, PI } = Math;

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

// A press with feelings. Under him is the last place to be. On top of him is
// the best one.
export class Thud extends Foe {
  constructor(o) {
    super({
      kind: 'thud', hp: 99, r: 1.3, h: 1.9, aimY: 1, ghost: true, minor: true, pay: 0,
      lift: 3.4, w: 2.6, d: 2.6, wait: 0.4, extra: { coil: 1, rider: false },
    }, o);
    this.ground = this.y;
    this.y = this.ground + this.lift;
    this.heave = 0;
    // The anchor plate sits just above where he rests.
    this.anchor = this.y + this.h + (o.slack ?? 1.1);
    this.solid = new Solid({
      id: 'thud', skin: 'none', foe: true, slick: false, poly: rect(this.w, this.d), x: this.x, z: this.z,
      top: this.y + this.h, depth: this.h, move: true,
    });
    this.go('idle', this.wait);
    this.awake = true;
  }

  settle() {}

  beneath(h, pad = 0) {
    return abs(h.x - this.x) < this.w / 2 + pad && abs(h.z - this.z) < this.d / 2 + pad;
  }

  think(s, dt) {
    const h = s.hero;
    const { solid } = this;
    const before = this.y;
    this.extra.rider = h.floor === solid;
    // He cannot leave his post, but he can enjoy the view.
    if (h.state === 'hurt' && s.near(this, 14)) this.fun = 1.6;
    this.fun = max(0, (this.fun || 0) - dt);
    this.extra.joy = min(1, this.fun * 4);
    switch (this.phase) {
      case 'idle': {
        // On a beat he keeps time for you. Otherwise he waits for company.
        const due = this.cycle
          ? floor((s.time + (this.offset || 0)) / this.cycle) !== floor((s.time + (this.offset || 0) - dt) / this.cycle)
          : this.p >= 1 && this.beneath(h, 0.5) && h.y < this.y && h.y > this.ground - 1 && h.hp > 0;
        if (due && s.near(this, 24)) this.tell(s, this.fuse ?? 0.55);
        break;
      }
      case 'wind':
        // He hauls himself up another hand's width before he lets go.
        this.heave = 0.34 * ease((this.p - 0.42) / 0.34);
        if (this.p >= 1) {
          this.from = this.y;
          this.go('strike', 0.19);
          s.emit({ type: 'strike', kind: 'thud', x: this.x, y: this.y, z: this.z });
        }
        break;
      case 'strike':
        this.y = this.from + (this.ground - this.from) * this.p ** 2;
        this.heave = 0.34 * (1 - ease(this.p / 0.3));
        if (this.beneath(h, 0.12) && h.y > this.ground - 0.7 && h.y + 1.3 > this.y && h.y < this.y + 0.3) {
          if (s.blow(this, { push: 8, flat: true, clap: false, dmg: 2 }) === 'hurt') {
            const side = abs(h.x - this.x) / this.w > abs(h.z - this.z) / this.d;
            if (side) h.vx = (h.x < this.x ? -1 : 1) * 9;
            else h.vz = (h.z < this.z ? -1 : 1) * 9;
          }
        }
        if (this.p >= 1) {
          this.y = this.ground;
          this.heave = 0;
          this.clobber(s, (f) => this.beneath(f, 0.1) && abs(f.y - this.ground) < 1, 3);
          this.go('slam', this.rests ?? 1);
          s.emit({ type: 'thudSlam', x: this.x, y: this.y, z: this.z, power: this.w / 2 });
        }
        break;
      case 'slam':
        if (this.p >= 1) this.go('rise', this.climb ?? 1.15);
        break;
      case 'rise':
        this.y = this.ground + this.lift * (this.p < 1 ? this.p * this.p * (3 - 2 * this.p) : 1);
        if (this.p >= 1) this.go('idle', this.wait);
        break;
      default:
        this.y = before;
    }
    const top = this.y + this.h + this.heave;
    solid.vy = (top - solid.top) / dt;
    solid.top = top;
    // A falling press must not swallow whoever it is about to flatten.
    solid.on = this.phase !== 'strike' || h.y >= before + this.h - 0.4 || !this.beneath(h, 0.5);
    this.extra.coil = this.anchor - this.y - this.h;
  }

  stomp() {
    return null;
  }

  marks(m) {
    if (this.phase === 'wind') m.disc(this.x, this.ground, this.z, this.w / 2, { p: this.p, locked: this.p > 0.5, square: this.w });
  }
}

