import { clampSym, ease, mix } from '../../core/math.js';
import { floorAt } from '../course/solids.js';
import { ahead, flight, inDisc } from './base/reach.js';
import { Foe } from './foe.js';

const { sin, cos, atan2, hypot, min, max, PI } = Math;

const under = {};

const STAMP = 1.15;
const SWOOP = 12.5;
const DROP = 0.3;

// Is there a floor he could come down on where Pip is?
const landing = (s, h) => floorAt(s.solids, h.x, h.z, h.y, 0, 0.4, under) && under.y > h.y - 2.5;

// A beanie with boots. He swoops at your head. His boots are right there.
export class Imp extends Foe {
  constructor(o) {
    super({ kind: 'imp', hp: 1, r: 0.72, h: 1.5, aimY: 0.6, sight: 11, eyes: 6, pay: 2 }, o);
    this.grab = { kind: 'boots', foe: this, x: 0, y: 0, z: 0, range: 8.5, cone: 1.2, bias: -1, off: !o.taxi };
    if (o.taxi) {
      this.pay = 0;
      this.minor = true;
      this.awake = true;
    }
    // `pull` is how Pip leans, `course` where the ride is going.
    this.pull = this.far = 0;
    this.course = this.yaw;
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

  guard() {
    return this.rider;
  }

  always() {
    this.handle(this.x, this.y - 0.42, this.z);
  }

  think(s, dt) {
    if (this.taxi) this.drive(s, dt);
    else {
      this.float(s, dt);
      super.think(s, dt);
    }
  }

  // Back to his own spot in the air, unless he is down there after a stamp or
  // on his way to one.
  float(s, dt) {
    const { phase, home } = this;
    if (phase === 'strike' || (this.mode === 'drop' && phase !== 'rest' && phase !== 'idle')) return;
    const k = min(1, dt * 2.2);
    this.y += (home.y + 0.16 * sin(s.time * 3.1 + home.x) - this.y) * k;
    if (phase === 'wind') return;
    this.x += (home.x - this.x) * k;
    this.z += (home.z - this.z) * k;
  }

  carryOn(s, dt) {
    this.vy = 0;
    super.carryOn(s, dt);
  }

  on_idle(s, dt, h) {
    this.turn(this.toward(h), 5, dt);
    if (this.p < 1 || this.gap(h) >= this.sight + 2 || !s.mayAttack(this)) return;
    const drop = this.second(s) && landing(s, h);
    this.tell(s, (drop ? 1.05 : 0.85) / this.quick, drop ? 'drop' : '');
    this.lock = false;
    this.path = { yaw: this.toward(h), x: h.x, y: drop ? under.y : h.y, z: h.z };
  }

  on_wind(s, dt, h) {
    if (this.mode === 'drop') this.hover(s, dt, h);
    else this.aim(s, dt, h);
  }

  on_strike(s, dt, h) {
    if (this.mode === 'drop') this.stamp(s, h);
    else this.swoop(s, h);
  }

  // ---- One long scoop through the spot where Pip stood ----------------------

  aim(s, dt, h) {
    const { path } = this;
    if (this.p < 0.66) {
      path.yaw = this.toward(h);
      path.x = h.x;
      path.y = h.y;
      path.z = h.z;
    } else if (!this.lock) {
      this.lock = true;
      s.emit({ type: 'lock', kind: 'imp', x: this.x, y: this.y, z: this.z });
    }
    this.turn(path.yaw, 10, dt);
    this.x -= sin(path.yaw) * dt * 0.9;
    this.z -= cos(path.yaw) * dt * 0.9;
    if (this.p < 1) return;
    const { reach } = this;
    this.from = { x: this.x, y: this.y, z: this.z, reach };
    this.go('strike', max(0.75, reach / SWOOP));
    s.emit({ type: 'strike', kind: 'imp', x: this.x, y: this.y, z: this.z });
  }

  // As far behind Pip as he starts in front of him, and a bit.
  get reach() {
    return 2 * this.gap(this.path) + 1.5;
  }

  swoop(s, h) {
    const { from: f, path, p } = this;
    this.x = f.x + sin(path.yaw) * f.reach * p;
    this.z = f.z + cos(path.yaw) * f.reach * p;
    this.y = f.y - (f.y - path.y - 0.5) * sin(PI * p) ** 1.4;
    if (this.gap(h) < 0.95 && h.y < this.y + 1 && h.y > this.y - 1.7) s.blow(this, { push: 8 });
    if (this.phase === 'strike' && this.p >= 1) this.go('recover', 1.1);
  }

  // ---- Straight up over Pip's head, a wave, and then no propeller at all ----

  hover(s, dt, h) {
    const d = this.path;
    if (this.p < 0.7) {
      if (landing(s, h)) {
        d.x = h.x;
        d.y = under.y;
        d.z = h.z;
      }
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
    this.x = d.x;
    this.z = d.z;
    this.from = { y: this.y };
    this.go('strike', DROP);
    s.emit({ type: 'foeDrop', kind: 'imp', x: this.x, y: this.y, z: this.z });
  }

  stamp(s, h) {
    const d = this.path;
    this.y = mix(this.from.y, d.y, this.p ** 2);
    if (this.p < 1) return;
    s.emit({ type: 'slam', kind: 'imp', x: d.x, y: d.y, z: d.z, power: STAMP });
    this.struckBy = [];
    this.clobber(s, (f) => inDisc(f, d.x, d.y, d.z, STAMP));
    if (inDisc(h, d.x, d.y, d.z, STAMP) && s.blow(this, { push: 8 }) === 'caught') return;
    this.go('recover', 1.6);
  }

  // ---- The taxi. He did not sign up for this --------------------------------

  drive(s, dt) {
    const px = this.x;
    const py = this.y;
    const pz = this.z;
    this.grab.off = this.rider || this.phase === 'gone';
    if (this.rider) this.carry(s, dt);
    else if (this.phase === 'carry') this.go('gone', 1.6);
    else if (this.phase === 'gone') this.flee(dt);
    else this.queue(s, dt);
    this.vx = (this.x - px) / dt;
    this.vy = (this.y - py) / dt;
    this.vz = (this.z - pz) / dt;
  }

  // Along his route, with Pip hanging on and steering a little.
  carry(s, dt) {
    const { taxi, home } = this;
    if (this.phase !== 'carry') {
      this.go('carry');
      this.leg = this.shift = 0;
    }
    const to = taxi.path[this.leg];
    const from = this.leg ? taxi.path[this.leg - 1] : home;
    const lx = to.x - from.x;
    const lz = to.z - from.z;
    const l = hypot(lx, lz) || 1;
    this.shift = clampSym(this.shift + (this.pull || 0) * dt, 2.4);
    this.far += min(taxi.speed ?? 5.6, 1.5 + this.age * 5) * dt;
    const u = min(1, this.far / l);
    const k = min(1, dt * 7);
    this.x = mix(this.x, from.x + lx * u - lz / l * this.shift, k);
    this.z = mix(this.z, from.z + lz * u + lx / l * this.shift, k);
    this.y = mix(this.y, mix(from.y, to.y, ease(u)) + 0.12 * sin(s.time * 6), k);
    this.course = atan2(lx, lz);
    this.turn(this.course, 5, dt);
    if (u < 1) return;
    this.leg++;
    this.far = 0;
    if (this.leg >= taxi.path.length) this.arrived = true;
  }

  // Freed, he flees, and is back at his stop a moment later.
  flee(dt) {
    const { home } = this;
    this.y += dt * 4.5;
    if (this.p < 1) return;
    this.x = home.x;
    this.y = home.y + 5;
    this.z = home.z;
    this.far = 0;
    this.arrived = false;
    this.go('idle');
  }

  queue(s, dt) {
    const { home } = this;
    this.x = home.x;
    this.z = home.z;
    this.y += (home.y + 0.14 * sin(s.time * 3) - this.y) * min(1, dt * 3);
    this.turn(s.near(this, 12) ? this.toward(s.hero) : home.yaw, 3, dt);
  }

  rig() {
    return this.phase === 'gone' ? 'recover' : super.rig();
  }

  marks(m, h) {
    const { path, phase, p, age, lock: locked } = this;
    const wind = phase === 'wind';
    const rest = wind ? this.time - age : -age;
    if (this.mode === 'drop') {
      if (wind || phase === 'strike') m.disc(path.x, path.y, path.z, STAMP, { p: wind ? p : 1, locked, left: max(0, wind ? rest + DROP : this.time - age) });
    } else if (wind && !this.taxi) {
      // He covers the whole lane in one swoop, however long it is.
      const speed = this.reach / max(0.75, this.reach / SWOOP);
      const left = h && rest + flight(h, this.x, this.z, path.yaw, 0.95, speed);
      m.lane(this.x, path.y, this.z, path.yaw, this.reach, 1.5, { p, locked, left });
    } else if (phase === 'strike' && h && !this.taxi) {
      const { from } = this;
      const all = from.reach * (1 - p);
      const left = flight(h, this.x, this.z, path.yaw, 0.95, from.reach / this.time);
      if (ahead(h, this.x, this.z, path.yaw) > 0) m.lane(this.x, path.y, this.z, path.yaw, all, 1.5, { p: 1, locked: true, left });
    }
  }

  die(s, b) {
    super.die(s, b);
    if (this.taxi || this.again) s.later(2.5, () => s.revive(this));
  }
}
