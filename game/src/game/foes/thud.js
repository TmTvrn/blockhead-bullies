import { ease } from '../../core/math.js';
import { Solid, rect } from '../course/solids.js';
import { Foe } from './foe.js';

const { abs, min, max, floor } = Math;

const WIDE = 2.6;
const WAIT = 0.4;

// A press with feelings. Under him is the last place to be. On top of him is
// the best one.
export class Thud extends Foe {
  // `lift` is how high he hangs, `rests` how long he lies there and `climb` how
  // long the way back takes. With a `cycle` he drops on the beat.
  constructor(o) {
    super({
      kind: 'thud', hp: 99, r: 1.3, h: 1.9, aimY: 1, ghost: true, minor: true, pay: 0,
      lift: 3.4, rests: 1, climb: 1.15, cycle: 0, offset: 0, extra: { coil: 1, rider: false },
    }, o);
    this.ground = this.y;
    this.y = this.ground + this.lift;
    this.heave = 0;
    this.fun = 0;
    // The anchor plate sits just above where he rests.
    this.anchor = this.y + this.h + 1.1;
    this.solid = new Solid({
      id: 'thud', skin: 'none', foe: true, slick: false, poly: rect(WIDE, WIDE), x: this.x, z: this.z,
      top: this.y + this.h, depth: this.h, move: true,
    });
    this.go('idle', WAIT);
    this.awake = true;
  }

  settle() {}

  stomp() {
    return null;
  }

  beneath(h, pad = 0) {
    return abs(h.x - this.x) < WIDE / 2 + pad && abs(h.z - this.z) < WIDE / 2 + pad;
  }

  think(s, dt) {
    const h = s.hero;
    const { solid, y: before } = this;
    this.extra.rider = h.floor === solid;
    // He cannot leave his post, but he can enjoy the view.
    this.fun = max(0, (h.state === 'hurt' && s.near(this, 14) ? 1.6 : this.fun) - dt);
    this.extra.joy = min(1, this.fun * 4);
    this.carryOn(s, dt);
    const top = this.y + this.h + this.heave;
    solid.vy = (top - solid.top) / dt;
    solid.top = top;
    // A falling press must not swallow whoever it is about to flatten.
    solid.on = this.phase !== 'strike' || h.y >= before + this.h - 0.4 || !this.beneath(h, 0.5);
    this.extra.coil = this.anchor - this.y - this.h;
  }

  // On a beat he keeps time for you. Otherwise he waits for company.
  on_idle(s, dt, h) {
    if (this.wanted(s, dt, h) && s.near(this, 24)) this.tell(s, 0.55);
  }

  wanted(s, dt, h) {
    if (!this.cycle) return this.p >= 1 && this.beneath(h, 0.5) && h.y < this.y && h.y > this.ground - 1 && h.hp > 0;
    const t = s.time + this.offset;
    return floor(t / this.cycle) !== floor((t - dt) / this.cycle);
  }

  // He hauls himself up another hand's width before he lets go.
  on_wind(s) {
    this.heave = 0.34 * ease((this.p - 0.42) / 0.34);
    if (this.p < 1) return;
    this.from = this.y;
    this.go('strike', 0.19);
    s.emit({ type: 'strike', kind: 'thud', x: this.x, y: this.y, z: this.z });
  }

  on_strike(s, dt, h) {
    this.y = this.from + (this.ground - this.from) * this.p ** 2;
    this.heave = 0.34 * (1 - ease(this.p / 0.3));
    if (this.beneath(h, 0.12) && h.y > this.ground - 0.7 && h.y + 1.3 > this.y && h.y < this.y + 0.3) this.squeeze(s, h);
    if (this.p < 1) return;
    this.y = this.ground;
    this.heave = 0;
    this.clobber(s, (f) => this.beneath(f, 0.1) && abs(f.y - this.ground) < 1, 3);
    this.go('slam', this.rests);
    s.emit({ type: 'thudSlam', x: this.x, y: this.y, z: this.z, power: WIDE / 2 });
  }

  // Out on the side he is nearest to.
  squeeze(s, h) {
    if (s.blow(this, { push: 8, flat: true, clap: false, dmg: 2 }) !== 'hurt') return;
    if (abs(h.x - this.x) > abs(h.z - this.z)) h.vx = (h.x < this.x ? -1 : 1) * 9;
    else h.vz = (h.z < this.z ? -1 : 1) * 9;
  }

  on_slam() {
    if (this.p >= 1) this.go('rise', this.climb);
  }

  on_rise() {
    this.y = this.ground + this.lift * ease(this.p);
    if (this.p >= 1) this.go('idle', WAIT);
  }

  marks(m) {
    if (this.phase === 'wind') m.disc(this.x, this.ground, this.z, WIDE / 2, { p: this.p, locked: this.p > 0.5, square: WIDE });
  }
}
