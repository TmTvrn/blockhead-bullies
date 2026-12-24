import { rect, Solid, turned } from '../course/solids.js';
import { ahead, flight, inLane } from './base/reach.js';
import { Foe } from './foe.js';

const { abs, max } = Math;

const BLOCK = 1.15;
const FALL = 0.42;
const CUBE = 11;

const at = {};

// Four toy blocks and a big opinion. He falls on you. Flat out he is a bridge.
export class Timber extends Foe {
  constructor(o) {
    super({ kind: 'timber', hp: 4, r: 0.66, h: 4.6, aimY: 0.62, sight: 7.6, eyes: 6, pay: 3, pause: 0.8, weight: 4, extra: { blocks: 4, drop: 0 } }, o);
    this.r *= this.scale;
    this.aimY *= this.scale;
    this.h *= this.scale;
    this.solid = new Solid({
      id: 'timber', skin: 'none', foe: true, slick: this.slick ?? true, on: false, poly: rect(1, 1), top: 0, depth: this.side,
    });
  }

  // One block of him, and all of them.
  get side() {
    return BLOCK * this.scale;
  }

  get length() {
    return this.side * this.extra.blocks;
  }

  get lag() {
    return this.mode === 'kick' ? 0.3 : 0.42;
  }

  top() {
    return this.y + (this.phase === 'down' ? this.side : this.length);
  }

  // The giant is a landmark. Mittens only make him itch.
  guard() {
    return !!this.bridge;
  }

  stomp(s) {
    return this.phase === 'down' ? null : super.stomp(s);
  }

  settle(s, dt) {
    if (this.scale <= 1.5) super.settle(s, dt);
  }

  hit(s, b) {
    const out = super.hit(s, this.phase === 'down' ? { ...b, dmg: b.dmg + 1 } : b);
    if (out === 'hit' && !this.dead) this.shrink();
    return out;
  }

  // As many blocks as he has hit points. The rest of the stack comes down.
  shrink() {
    this.extra.blocks = max(1, this.hp);
    this.extra.drop = 1;
    this.h = this.side * this.hp;
  }

  think(s, dt) {
    this.extra.drop = max(0, this.extra.drop - dt * 5.5);
    super.think(s, dt);
  }

  on_idle(s, dt, h) {
    if (!this.fixed) this.turn(this.toward(h), 2.6, dt);
    if (this.p < 1) return;
    const { bridge } = this;
    const gap = this.gap(h);
    const off = abs(h.y - this.y);
    if (gap < this.length + 0.6 * this.scale + (bridge ? 3.4 : 1.2) && off < 3 && s.mayAttack(this)) this.tell(s, (bridge ? 1.45 : 1.2) / this.quick);
    else if (this.tier > 1 && !bridge && !this.fixed && this.extra.blocks > 2 && gap < 11 && off < 1.4 && s.mayAttack(this)) this.tell(s, 1.05 / this.quick, 'kick');
  }

  on_wind(s, dt, h) {
    if (this.mode === 'kick') {
      if (this.p < 0.72) this.turn(this.toward(h), 3.4, dt);
      if (this.p >= 1) this.boot(s);
      return;
    }
    if (this.p < 0.66 && !this.fixed) this.turn(this.toward(h), 2.6, dt);
    if (this.p < 1) return;
    this.go('strike', FALL);
    s.emit({ type: 'strike', kind: 'timber', x: this.x, y: this.y, z: this.z });
  }

  on_strike(s, dt, h) {
    if (this.p < 1) return;
    if (this.mode === 'kick') this.go('recover', 0.8);
    else this.crash(s, h);
  }

  // A bridge stays down while Pip is on it, and once he is past it.
  on_down(s, dt, h) {
    const used = this.bridge && (h.floor === this.solid || ahead(h, this.x, this.z, this.yaw) < 1.5);
    if (this.p < 1 || used) return;
    this.solid.on = false;
    this.go('recover', 0.9);
  }

  // Out of reach? Then he spends a block of himself. It makes him shorter, and
  // Pip can catch it.
  boot(s) {
    const { yaw } = this;
    const foot = this.ahead(1);
    const { x, z } = this.ahead(1.1);
    this.hp--;
    this.shrink();
    this.go('strike', 0.45);
    s.emit({ type: 'kick', kind: 'timber', x: foot.x, y: this.y + 0.6, z: foot.z, yaw });
    s.launch({ kind: 'cube', owner: 'foe', from: this, x, y: this.y + 0.78, z, vx: Math.sin(yaw) * CUBE, vy: 0, vz: Math.cos(yaw) * CUBE });
  }

  // Everything he is, flat on the floor in front of him.
  crash(s, h) {
    const { x, y, z, yaw, side, length } = this;
    const near = side / 2;
    const far = near + length;
    s.emit({ type: 'timberFall', ...this.ahead(far * 0.7), y, yaw, power: length });
    this.struckBy = [];
    this.clobber(s, (f) => inLane(f, x, y, z, yaw, near, far, near));
    if (inLane(h, x, y, z, yaw, near, far, near, side) && s.blow(this, { push: 8 }) === 'caught') return;
    this.go('down', this.bridge ? 3.4 : 2.4);
    this.ahead(near + length / 2, 0, this.solid);
    this.solid.top = y + side;
    this.solid.on = true;
    this.solid.shape(turned(rect(side - 0.05, length), yaw));
  }

  die(s, b) {
    this.solid.on = false;
    super.die(s, b);
  }

  marks(m, h) {
    const wind = this.phase === 'wind';
    if (!wind && this.phase !== 'strike') return;
    const { y, yaw, side, age } = this;
    const p = wind ? this.p : 1;
    const kick = this.mode === 'kick';
    this.ahead(kick ? 0.8 : side / 2, 0, at);
    const rest = wind ? this.time - age : -age;
    if (kick) {
      // The cube leaves from a metre out and is wide enough to meet him early.
      const left = h && rest + flight(h, this.x, this.z, yaw, 1.96, CUBE, 9.8);
      if (!(left < 0)) m.lane(at.x, y, at.z, yaw, 9, 0.95, { p, locked: !wind || p > 0.72, left });
    } else m.lane(at.x, y, at.z, yaw, this.length, side, { p, locked: !wind || p > 0.66, left: wind ? rest + FALL : this.time - age });
  }
}
