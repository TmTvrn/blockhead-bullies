// Slinger: a catapult on two bird legs. He throws sponge at whatever is far away and has no idea what to do with anybody who is close:
// one flat shot, and then something sticks. He turns his left side to him and cranks at the big key there: that is his weak spot.
//   duty: (L) => null | { p }     while this returns something he is busy throwing (part 4: his shots are the steps) and only acts it
//   extra.load 0..1 the arm, 1 = pulled down     mode 'key' while he winds
import { Bully } from './kit.js';
const { sin, cos, PI, hypot, max, min } = Math;
export class Slinger extends Bully {
  constructor(k, at, o) { super(k, { kind: 'slinger', body: 'slinger', stand: 'walker', hp: 7, size: 1, r: 1.05, h: 3.2, aimY: 1.7, sight: 9, weight: 2.4, pay: 5, gawk: 3.2, mounts: { key: { at: PI / 2, wide: 0.9, hp: 4, open: () => this.phase === 'recover' || this.phase === 'stun' } } }, at, o); this.extra.load = 0; }
  get lag() { return 0.1; }
  tick(s, dt) {
    const job = !this.over && !this.dead && !this.doomed && this.duty?.(this.L); if (!job) return super.tick(s, dt);
    this.flash = max(0, this.flash - dt * 7); this.awake = true; this.advance(dt); this.turn(this.toward(s.hero), 3, dt); this.extra.load = job.p; const now = job.p < 0.12 ? 'strike' : 'wind'; if (this.phase !== now) this.go(now, 1); this.p = now === 'wind' ? job.p : job.p / 0.12; this.settle(s, dt); this.onduty = true;
  }
  on_idle(s, dt, h) {
    this.turn(this.toward(h), 4, dt); if (this.onduty) { this.onduty = false; this.go('notice', 0.7); return; } const d = this.gap(h); if (d < 4) this.walk(s, this.toward(h) + PI, 2, dt); this.extra.load = 0;
    if (this.p >= 1 && d < 11 && Math.abs(h.y - this.y) < 2 && s.mayAttack(this)) this.tell(s, 1.3);
  }
  on_wind(s, dt, h) {
    if (this.onduty) { this.onduty = false; this.go('notice', 0.7); return; } this.extra.load = this.p; if (this.p < 0.66) this.turn(this.toward(h), 6, dt); if (this.p < 1) return;
    this.go('strike', 0.35); const v = 13; s.launch({ kind: 'cube', owner: 'foe', from: this, sponge: true, x: this.x + sin(this.yaw) * 1.1, y: this.y + 1, z: this.z + cos(this.yaw) * 1.1, vx: sin(this.yaw) * v, vy: 0, vz: cos(this.yaw) * v, life: 1.1 }); this.L.emit('sling', { x: this.x, y: this.y + 2, z: this.z, near: true });
  }
  on_strike() { this.extra.load = max(0, 1 - this.p * 3); if (this.onduty) { this.onduty = false; this.go('notice', 0.7); return; } if (this.p >= 1) { this.mode = 'key'; this.go('recover', 2.4); } }
  on_recover(s, dt, h) { this.turn(this.toward(h) - PI / 2, 5, dt); this.extra.load = 0; if (this.p >= 1) { this.mode = ''; this.go('rest', 0.5); } }
  on_stun() { if (this.p >= 1) this.go('rest', 0.4); }
  marks(m) { if (this.phase === 'wind' && !this.onduty) m.lane(this.x, this.y, this.z, this.yaw, 11, 1.1, { p: this.p, locked: this.p > 0.66 }); }
}
export const slinger = (k, at, o) => new Slinger(k, at, o);
void hypot; void min;
