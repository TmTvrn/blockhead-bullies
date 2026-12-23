import { mix } from '../../core/math.js';
import { HEIGHTS } from '../tuning.js';
import { Foe, inDisc } from './foe.js';

const { sin, cos, atan2, abs, min, max } = Math;

const SWEEP = 2.55;

// A hammer on a spring. Everything about him says "stand somewhere else".
export class Bonk extends Foe {
  constructor(o) {
    super({ kind: 'bonk', hp: 3, r: 0.86, h: 2.7, aimY: 1.5, sight: 9.5, pay: 3, weight: 1.35, reach: 2.05, blast: 1.6 }, o);
  }

  // Punches ring off the hammer until he has nailed himself down. Let him
  // miss, or catch the hammer.
  get open() {
    return this.soft;
  }

  // The slam wants a step aside. The sweep comes in at the shins.
  get asks() {
    return this.mode === 'sweep' ? 'jump' : 'side';
  }

  get lag() {
    return this.mode === 'sweep' ? 0.1 : 0.14;
  }

  get stuck() {
    return this.mode !== 'sweep';
  }

  guard(s, b) {
    if (this.open || b.big || b.kind === 'throw' || b.kind === 'boom') return false;
    if (this.phase === 'walk' || this.phase === 'rest') {
      this.vx += sin(b.yaw) * 1.6;
      this.vz += cos(b.yaw) * 1.6;
    }
    return true;
  }

  // Nailed to the floor by his own hammer, his foot flies up on its spring.
  // The sole has the same badge as every other bounce pad.
  get upended() {
    return this.phase === 'recover' && this.stuck && this.p > 0.13 && this.p < 0.47;
  }

  pad(out) {
    if (!this.upended) return false;
    const s = sin(this.yaw);
    const c = cos(this.yaw);
    out.x = this.x + s * 0.94 - c * 0.23 + 0.4;
    out.z = this.z + c * 0.94 + s * 0.23 + 0.4;
    out.r = 1.15;
    out.top = this.y + 2.55;
    return true;
  }

  stomp() {
    if (this.upended) return { height: HEIGHTS.bonk, power: 2, press: 0.07, low: 2.2 };
    return { height: 1.3, power: 0 };
  }

  think(s, dt) {
    if (!this.sense(s) && this.phase !== 'notice') return;
    const h = s.hero;
    const gap = this.gap(h);
    switch (this.phase) {
      case 'notice':
      case 'rest':
        this.turn(this.toward(h), 6, dt);
        if (this.p >= 1) this.go('walk');
        break;
      case 'idle':
      case 'walk':
        this.turn(this.toward(h), 6, dt);
        if (gap > this.reach + 0.5 && gap < this.sight + 5) this.walk(s, this.toward(h), 2.5 * this.quick, dt);
        if (gap < this.reach + 1.1 && this.floor && abs(h.y - this.y) < 2.6 && s.mayAttack(this)) {
          if (gap < SWEEP + 0.7 && this.second(s, 'side', 'jump')) {
            this.tell(s, 0.88 / this.quick, 'sweep');
            break;
          }
          this.count = this.twice || this.tier > 2 ? 2 : 1;
          this.tell(s, 0.84 / this.quick);
          this.mark = { x: h.x, z: h.z, locked: false };
        }
        break;
      case 'wind': {
        if (this.mode === 'sweep') {
          this.turn(this.toward(h), 6, dt);
          if (this.p >= 1) {
            this.go('strike', 0.52);
            this.struckBy = [];
            s.emit({ type: 'sweep', kind: 'bonk', x: this.x, y: this.y, z: this.z, power: SWEEP });
          }
          break;
        }
        const m = this.mark;
        if (this.p < 0.62) {
          const a = this.toward(h);
          const d = min(this.reach + 0.45, max(1.2, gap));
          const k = min(1, dt * 12);
          m.x = mix(m.x, this.x + sin(a) * d, k);
          m.z = mix(m.z, this.z + cos(a) * d, k);
        } else if (!m.locked) {
          m.locked = true;
          s.emit({ type: 'lock', kind: 'bonk', x: m.x, y: this.y, z: m.z });
        }
        // The hammer swings across his body, so he turns a little past Pip.
        this.turn(atan2(m.x - this.x, m.z - this.z) + 0.45, 10, dt);
        if (this.p >= 1) {
          this.go('strike', 0.24);
          this.struck = false;
          s.emit({ type: 'strike', kind: 'bonk', x: this.x, y: this.y, z: this.z });
        }
        break;
      }
      case 'strike':
        if (this.mode === 'sweep') {
          const low = (o) => this.gap(o) < SWEEP + 0.2 && o.y < this.y + 0.62 && o.y > this.y - 0.6;
          if (this.p > 0.18 && this.p < 0.8) {
            this.clobber(s, low);
            if (low(h) && s.blow(this, { push: 9 }) === 'caught') return;
          }
          if (this.p >= 1) this.go('recover', 1.5);
          break;
        }
        if (this.p > 0.58 && !this.struck) {
          this.struck = true;
          const m = this.mark;
          s.emit({ type: 'slam', kind: 'bonk', x: m.x, y: this.y, z: m.z, power: this.blast });
          this.struckBy = [];
          this.clobber(s, (f) => inDisc(f, m.x, this.y, m.z, this.blast));
          if (inDisc(h, m.x, this.y, m.z, this.blast) && s.blow(this, { push: 9, dmg: this.tier > 2 ? 2 : 1 }) === 'caught') return;
          if (this.ring) s.wave(m.x, this.y, m.z, this.ring, 7.6, this);
        }
        if (this.p >= 1) {
          this.count--;
          if (this.count > 0) {
            this.tell(s, 0.62);
            this.mark = { x: h.x, z: h.z, locked: false };
          } else this.go('recover', 2 / this.quick);
        }
        break;
      default:
        if (this.p >= 1) this.go('rest', 0.35);
    }
  }

  marks(m) {
    if (this.mode === 'sweep') {
      if (this.phase === 'wind' || (this.phase === 'strike' && this.p < 0.8)) {
        m.disc(this.x, this.y, this.z, SWEEP, { p: this.phase === 'wind' ? this.p : 1, locked: this.phase === 'strike' || this.p > 0.7, jump: true });
      }
    } else if (this.phase === 'wind') m.disc(this.mark.x, this.y, this.mark.z, this.blast, { p: this.p, locked: this.mark.locked });
  }
}
