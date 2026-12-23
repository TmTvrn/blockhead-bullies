import { clamp01, hop, mix } from '../../core/math.js';
import { Foe } from './foe.js';
import { floorAt } from '../course/solids.js';
import { pickUp } from '../hero/carry.js';

const { sin, cos, min, floor } = Math;

const under = {};

const LEAP = 0.85;

// A fuse on legs. Run, or grab him and make him somebody else's problem.
export class Bomb extends Foe {
  constructor(o) {
    super({ kind: 'bomb', hp: 9, r: 0.62, h: 1.7, aimY: 0.9, sight: 9, pay: 1, blast: 2.7, extra: { fuse: 0 } }, o);
    this.grab = {
      kind: 'bomb', foe: this, x: 0, y: 0, z: 0, range: 4.6, cone: 1.25, bias: -1.5, off: true,
      take: (s) => this.take(s),
    };
  }

  take(s) {
    this.grab.off = true;
    this.ghost = true;
    this.phase = 'held';
    this.fuse = min(this.fuse ?? 3, 3);
    this.lit = true;
    pickUp(s, { kind: 'bomb', foe: this, wide: 0.5 }, this);
    s.emit({ type: 'grab', x: this.x, y: this.y, z: this.z });
    s.learn('grab');
  }

  settle(s, dt) {
    if (this.phase !== 'held') super.settle(s, dt);
  }

  get due() {
    return this.lit && this.phase !== 'held' ? this.fuse : Infinity;
  }

  // The last second is not for walking.
  leap(s) {
    const h = s.hero;
    const d = min(6, this.gap(h));
    const a = this.toward(h);
    const x = this.x + sin(a) * d;
    const z = this.z + cos(a) * d;
    if (!floorAt(s.solids, x, z, this.y, 0, 0.6, under) || under.y < this.y - 1) return;
    this.arc = { x: this.x, y: this.y, z: this.z, tx: x, ty: under.y, tz: z };
    this.yaw = a;
    this.fuse = LEAP;
    this.grab.off = true;
    this.mode = 'leap';
    this.go('strike', LEAP);
    s.emit({ type: 'hop', kind: 'bomb', x: this.x, y: this.y, z: this.z, power: 1 });
    s.emit({ type: 'lock', kind: 'bomb', x, y: under.y, z });
  }

  soar() {
    const { arc } = this;
    this.x = mix(arc.x, arc.tx, this.p);
    this.z = mix(arc.z, arc.tz, this.p);
    this.y = mix(arc.y, arc.ty, this.p) + 2.6 * hop(this.p);
    this.vx = this.vz = this.vy = 0;
  }

  hit(s, b) {
    if (this.dead || this.ghost) return null;
    this.flash = 1;
    this.lit = true;
    this.fuse = min(this.fuse ?? 1.2, 0.75);
    if (this.phase !== 'strike') {
      this.go('wind', 3);
      this.age = 3 - this.fuse;
    }
    this.vx = sin(b.yaw) * 11;
    this.vz = cos(b.yaw) * 11;
    this.vy = 4;
    this.floor = null;
    s.emit({ type: 'hit', kind: 'bomb', x: b.x, y: b.y, z: b.z, yaw: b.yaw, power: 1 });
    return 'hit';
  }

  think(s, dt) {
    const h = s.hero;
    Object.assign(this.grab, { x: this.x, y: this.y + 0.9, z: this.z });
    if (this.lit) {
      const before = this.fuse;
      this.fuse -= dt;
      const total = 3;
      this.extra.fuse = clamp01(1 - this.fuse / total);
      if (floor(before) !== floor(this.fuse) && this.fuse > 0) {
        s.emit({ type: 'fuse', x: this.x, y: this.y, z: this.z, power: 3 - floor(this.fuse) });
      }
      if (this.fuse <= 0) {
        this.pop(s);
        return;
      }
    }
    if (this.phase === 'held') return;
    if (this.phase === 'strike') {
      this.soar();
      return;
    }
    if (!this.sense(s) && this.phase !== 'notice') return;
    this.grab.off = false;
    const gap = this.gap(h);
    this.turn(this.toward(h), 5, dt);
    if (this.phase === 'notice' && this.p < 1) return;
    if (this.lit && this.tier > 1 && this.floor && this.fuse < 1 && this.fuse > 0.75 && gap > 1.6 && gap < 7) {
      this.leap(s);
      return;
    }
    if (!this.lit && gap < 4.2) {
      this.lit = true;
      this.fuse = 2.6;
      this.go('wind', 2.6);
      s.emit({ type: 'fuse', x: this.x, y: this.y, z: this.z, power: 1 });
    } else if (this.phase === 'notice') this.go('walk');
    if (gap > 1.2 && (!this.lit || this.fuse > 0.8)) this.walk(s, this.yaw, this.lit ? 3.4 : 2.6, dt);
  }

  get light() {
    return this.phase !== 'strike';
  }

  // Thrown at somebody. That was the whole point of him.
  die(s) {
    this.pop(s, true);
  }

  pop(s, own = false) {
    if (this.dead) return;
    if (s.hero.carry?.foe === this) s.drop(s.hero);
    this.dead = true;
    s.boom(this.x, this.y + 0.4, this.z, this.blast, own);
    s.kos++;
    s.pay(this, this.pay);
    if (this.again) s.later(3.4, () => s.revive(this));
  }

  marks(m) {
    if (this.phase === 'strike') m.disc(this.arc.tx, this.arc.ty, this.arc.tz, this.blast, { p: this.p, locked: true });
    else if (this.lit && this.phase !== 'held' && this.fuse < 1.6) m.disc(this.x, this.y, this.z, this.blast, { p: 1 - this.fuse / 1.6, locked: this.fuse < 0.5 });
  }
}
