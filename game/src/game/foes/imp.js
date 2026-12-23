import { ease, mix } from '../../core/math.js';
import { Foe, inDisc } from './foe.js';
import { floorAt } from '../course/solids.js';

const { sin, cos, atan2, hypot, min, max, PI } = Math;

const under = {};

const STAMP = 1.15;

// A beanie with boots. He swoops at your head. His boots are right there.
export class Imp extends Foe {
  constructor(o) {
    super({ kind: 'imp', hp: 1, r: 0.72, h: 1.5, aimY: 0.6, sight: 11, pay: 2 }, o);
    this.grab = { kind: 'boots', foe: this, x: 0, y: 0, z: 0, range: 8.5, cone: 1.2, bias: -1, off: !o.taxi };
    if (o.taxi) {
      this.pay = 0;
      this.minor = true;
      this.awake = true;
    }
    this.course = this.yaw;
    this.pull = 0;
  }

  settle() {}

  get flies() {
    return true;
  }

  get light() {
    return !this.taxi;
  }

  get lag() {
    return this.mode === 'drop' ? 0.3 : 0.32;
  }

  stomp() {
    return { height: 2.4, power: 0 };
  }

  always() {
    Object.assign(this.grab, { x: this.x, y: this.y - 0.42, z: this.z });
  }

  // Straight up over Pip's head, a wave, and then no propeller at all.
  hover(s, dt) {
    const h = s.hero;
    const d = this.path;
    if (this.p < 0.7) {
      if (floorAt(s.solids, h.x, h.z, h.y, 0, 0.4, under) && under.y > h.y - 2.5) Object.assign(d, { x: h.x, y: under.y, z: h.z });
    } else if (!this.lock) {
      this.lock = true;
      s.emit({ type: 'lock', kind: 'imp', x: d.x, y: d.y, z: d.z });
    }
    const k = min(1, dt * 7);
    this.x += (d.x - this.x) * k;
    this.z += (d.z - this.z) * k;
    this.y += (d.y + 3.1 - this.y) * k;
    this.turn(this.toward(h), 5, dt);
    if (this.p < 1) return;
    Object.assign(this, { x: d.x, z: d.z, from: { y: this.y } });
    this.go('strike', 0.3);
    s.emit({ type: 'foeDrop', kind: 'imp', x: this.x, y: this.y, z: this.z });
  }

  stamp(s) {
    const d = this.path;
    this.y = mix(this.from.y, d.y, this.p ** 2);
    if (this.p < 1) return;
    s.emit({ type: 'slam', kind: 'imp', x: d.x, y: d.y, z: d.z, power: STAMP });
    this.struckBy = [];
    this.clobber(s, (f) => inDisc(f, d.x, d.y, d.z, STAMP));
    if (inDisc(s.hero, d.x, d.y, d.z, STAMP) && s.blow(this, { push: 8 }) === 'caught') return;
    this.go('recover', 1.6);
  }

  guard() {
    return this.rider;
  }

  think(s, dt) {
    const h = s.hero;
    if (this.taxi) {
      this.drive(s, dt);
      return;
    }
    const bob = 0.16 * sin(s.time * 3.1 + this.home.x);
    // Down on his boots after a stamp, or on his way there.
    const low = this.mode === 'drop' && this.phase !== 'rest' && this.phase !== 'idle';
    if (this.phase !== 'strike' && !low) {
      const k = min(1, dt * 2.2);
      this.y += (this.home.y + bob - this.y) * k;
      if (this.phase !== 'wind') {
        this.x += (this.home.x - this.x) * k;
        this.z += (this.home.z - this.z) * k;
      }
    }
    if (!this.sense(s, 6) && this.phase !== 'notice') return;
    this.vy = 0;
    switch (this.phase) {
      case 'notice':
      case 'rest':
      case 'idle':
        this.turn(this.toward(h), 5, dt);
        if (this.p >= 1 && this.gap(h) < this.sight + 2 && s.mayAttack(this)) {
          const drop = this.second(s) && floorAt(s.solids, h.x, h.z, h.y, 0, 0.4, under) && under.y > h.y - 2.5;
          this.tell(s, (drop ? 1.05 : 0.85) / this.quick, drop ? 'drop' : '');
          this.lock = false;
          this.path = { yaw: this.toward(h), x: h.x, y: drop ? under.y : h.y, z: h.z };
        }
        break;
      case 'wind': {
        if (this.mode === 'drop') {
          this.hover(s, dt);
          break;
        }
        const a = this.toward(h);
        if (this.p < 0.66) this.path = { yaw: a, x: h.x, y: h.y, z: h.z };
        else if (!this.lock) {
          this.lock = true;
          s.emit({ type: 'lock', kind: 'imp', x: this.x, y: this.y, z: this.z });
        }
        this.turn(this.path.yaw, 10, dt);
        this.x -= sin(this.path.yaw) * dt * 0.9;
        this.z -= cos(this.path.yaw) * dt * 0.9;
        if (this.p >= 1) {
          const d = hypot(this.path.x - this.x, this.path.z - this.z);
          this.from = { x: this.x, y: this.y, z: this.z, d: 2 * d + 1.5 };
          this.go('strike', max(0.75, (2 * d + 1.5) / 12.5));
          s.emit({ type: 'strike', kind: 'imp', x: this.x, y: this.y, z: this.z });
        }
        break;
      }
      case 'strike': {
        if (this.mode === 'drop') {
          this.stamp(s);
          break;
        }
        // One long scoop through the spot where Pip stood.
        const f = this.from;
        this.x = f.x + sin(this.path.yaw) * f.d * this.p;
        this.z = f.z + cos(this.path.yaw) * f.d * this.p;
        this.y = f.y - (f.y - this.path.y - 0.5) * sin(PI * this.p) ** 1.4;
        if (this.gap(h) < 0.95 && h.y < this.y + 1 && h.y > this.y - 1.7) s.blow(this, { push: 8 });
        if (this.phase === 'strike' && this.p >= 1) this.go('recover', 1.1);
        break;
      }
      default:
        if (this.p >= 1) this.go('rest', 0.5);
    }
  }

  // He did not sign up for this. Follows his route with Pip hanging on.
  drive(s, dt) {
    const { taxi, home } = this;
    const px = this.x;
    const py = this.y;
    const pz = this.z;
    this.grab.off = this.rider || this.phase === 'gone';
    if (this.rider) {
      if (this.phase !== 'carry') {
        this.go('carry');
        this.leg = 0;
        this.arrived = false;
        this.shift = 0;
      }
      const to = taxi.path[this.leg];
      const from = this.leg ? taxi.path[this.leg - 1] : home;
      const lx = to.x - from.x;
      const lz = to.z - from.z;
      const l = hypot(lx, lz) || 1;
      this.course = atan2(lx, lz);
      this.shift = max(-2.4, min(2.4, (this.shift || 0) + (this.pull || 0) * dt));
      this.far = (this.far || 0) + min(taxi.speed ?? 5.6, 1.5 + this.age * 5) * dt;
      const u = min(1, this.far / l);
      const nx = -lz / l;
      const nz = lx / l;
      const k = min(1, dt * 7);
      this.x = mix(this.x, from.x + lx * u + nx * this.shift, k);
      this.z = mix(this.z, from.z + lz * u + nz * this.shift, k);
      this.y = mix(this.y, mix(from.y, to.y, ease(u)) + 0.12 * sin(s.time * 6), k);
      this.turn(this.course, 5, dt);
      if (u >= 1) {
        this.leg++;
        this.far = 0;
        if (this.leg >= taxi.path.length) this.arrived = true;
      }
    } else if (this.phase === 'carry') this.go('gone', 1.6);
    else if (this.phase === 'gone') {
      // Freed, he flees, and is back at his stop a moment later.
      this.y += dt * 4.5;
      if (this.p >= 1) {
        Object.assign(this, { x: home.x, y: home.y + 5, z: home.z, arrived: false, leg: 0, far: 0, shift: 0 });
        this.go('idle');
      }
    } else {
      this.x = home.x;
      this.z = home.z;
      this.y += (home.y + 0.14 * sin(s.time * 3) - this.y) * min(1, dt * 3);
      this.turn(s.near(this, 12) ? this.toward(s.hero) : home.yaw, 3, dt);
    }
    this.vx = (this.x - px) / dt;
    this.vy = (this.y - py) / dt;
    this.vz = (this.z - pz) / dt;
  }

  rig() {
    return this.phase === 'gone' ? 'recover' : super.rig();
  }

  marks(m) {
    if (this.mode === 'drop') {
      if (this.phase === 'wind' || this.phase === 'strike') m.disc(this.path.x, this.path.y, this.path.z, STAMP, { p: this.phase === 'wind' ? this.p : 1, locked: this.lock });
    } else if (this.phase === 'wind' && !this.taxi) {
      const d = hypot(this.path.x - this.x, this.path.z - this.z);
      m.lane(this.x, this.path.y, this.z, this.path.yaw, 2 * d + 1.5, 1.5, { p: this.p, locked: this.lock });
    }
  }

  die(s, b) {
    super.die(s, b);
    if (this.taxi || this.again) s.later(2.5, () => s.revive(this));
  }
}
