import { ease } from '../../core/math.js';
import { Foe } from './foe.js';
import { Solid, rect } from '../course/solids.js';

const { abs, min, max, floor } = Math;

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
