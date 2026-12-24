import { mix } from '../../core/math.js';
import { HEIGHTS } from '../tuning.js';
import { inDisc } from './base/reach.js';
import { Foe } from './foe.js';

const { sin, cos, atan2, abs, min, max } = Math;

const REACH = 2.05;
const BLAST = 1.6;
const SWEEP = 2.55;
// The head takes this long to come down and hurts from this far through it. The
// sweep takes longer and catches sooner.
const SLAM = { time: 0.24, lands: 0.58 };
const ROUND = { time: 0.52, lands: 0.18 };

// A hammer on a spring. Everything about him says "stand somewhere else".
export class Bonk extends Foe {
  constructor(o) {
    super({ kind: 'bonk', hp: 3, r: 0.86, h: 2.7, aimY: 1.5, sight: 9.5, pay: 3, weight: 1.35 }, o);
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

  on_notice(s, dt, h) {
    this.turn(this.toward(h), 6, dt);
    if (this.p >= 1) this.go('walk');
  }

  on_rest(s, dt, h) {
    this.on_notice(s, dt, h);
  }

  on_idle(s, dt, h) {
    const gap = this.gap(h);
    this.turn(this.toward(h), 6, dt);
    if (gap > REACH + 0.5 && gap < this.sight + 5) this.walk(s, this.toward(h), 2.5 * this.quick, dt);
    if (gap >= REACH + 1.1 || !this.floor || abs(h.y - this.y) >= 2.6 || !s.mayAttack(this)) return;
    if (gap < SWEEP + 0.7 && this.second(s, 'side', 'jump')) this.tell(s, 0.88 / this.quick, 'sweep');
    else {
      this.count = this.twice || this.tier > 2 ? 2 : 1;
      this.lift(s, h, 0.84 / this.quick);
    }
  }

  on_wind(s, dt, h) {
    if (this.mode === 'sweep') this.coil(s, dt, h);
    else this.aim(s, dt, h);
  }

  on_strike(s, dt, h) {
    if (this.mode === 'sweep') this.sweep(s, h);
    else this.slam(s, h);
  }

  breathe() {
    if (this.p >= 1) this.go('rest', 0.35);
  }

  // ---- The slam -------------------------------------------------------------

  lift(s, h, time) {
    this.tell(s, time);
    this.mark = { x: h.x, z: h.z, locked: false };
  }

  aim(s, dt, h) {
    const m = this.mark;
    if (this.p < 0.62) {
      const a = this.toward(h);
      const d = min(REACH + 0.45, max(1.2, this.gap(h)));
      const k = min(1, dt * 12);
      m.x = mix(m.x, this.x + sin(a) * d, k);
      m.z = mix(m.z, this.z + cos(a) * d, k);
    } else if (!m.locked) {
      m.locked = true;
      s.emit({ type: 'lock', kind: 'bonk', x: m.x, y: this.y, z: m.z });
    }
    // The hammer swings across his body, so he turns a little past Pip.
    this.turn(atan2(m.x - this.x, m.z - this.z) + 0.45, 10, dt);
    if (this.p < 1) return;
    this.go('strike', SLAM.time);
    this.struck = false;
    s.emit({ type: 'strike', kind: 'bonk', x: this.x, y: this.y, z: this.z });
  }

  slam(s, h) {
    if (this.p > SLAM.lands && !this.struck) {
      const { x, z } = this.mark;
      this.struck = true;
      s.emit({ type: 'slam', kind: 'bonk', x, y: this.y, z, power: BLAST });
      this.struckBy = [];
      this.clobber(s, (f) => inDisc(f, x, this.y, z, BLAST));
      if (inDisc(h, x, this.y, z, BLAST) && s.blow(this, { push: 9, dmg: this.tier > 2 ? 2 : 1 }) === 'caught') return;
    }
    if (this.p < 1) return;
    this.count--;
    if (this.count > 0) this.lift(s, h, 0.62);
    else this.go('recover', 2 / this.quick);
  }

  // Nailed to the floor by his own hammer, his foot flies up on its spring.
  // The sole has the same badge as every other bounce pad.
  get upended() {
    return this.phase === 'recover' && this.stuck && this.p > 0.13 && this.p < 0.47;
  }

  pad(out) {
    if (!this.upended) return false;
    this.ahead(0.94, -0.23, out);
    out.x += 0.4;
    out.z += 0.4;
    out.r = 1.15;
    out.top = this.y + 2.55;
    return true;
  }

  stomp() {
    if (this.upended) return { height: HEIGHTS.bonk, power: 2, press: 0.07, low: 2.2 };
    return { height: 1.3, power: 0 };
  }

  // ---- The sweep ------------------------------------------------------------

  coil(s, dt, h) {
    this.turn(this.toward(h), 6, dt);
    if (this.p < 1) return;
    this.go('strike', ROUND.time);
    this.struckBy = [];
    s.emit({ type: 'sweep', kind: 'bonk', x: this.x, y: this.y, z: this.z, power: SWEEP });
  }

  sweep(s, h) {
    if (this.p > ROUND.lands && this.p < 0.8) {
      const low = (o) => this.gap(o) < SWEEP + 0.2 && o.y < this.y + 0.62 && o.y > this.y - 0.6;
      this.clobber(s, low);
      if (low(h) && s.blow(this, { push: 9 }) === 'caught') return;
    }
    if (this.p >= 1) this.go('recover', 1.5);
  }

  marks(m) {
    const { phase, p, x, y, z, mark, age } = this;
    const wind = phase === 'wind';
    const { time, lands } = this.mode === 'sweep' ? ROUND : SLAM;
    const left = max(0, (wind ? this.time - age + time * lands : time * lands - age));
    if (this.mode !== 'sweep') {
      if (wind || (phase === 'strike' && !this.struck)) m.disc(mark.x, y, mark.z, BLAST, { p: wind ? p : 1, locked: !wind || mark.locked, left });
    } else if (wind || (phase === 'strike' && p < 0.8)) m.disc(x, y, z, SWEEP, { p: wind ? p : 1, locked: !wind || p > 0.7, jump: true, left });
  }
}
