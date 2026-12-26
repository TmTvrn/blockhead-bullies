// Punchy: a box with one enormous glove on a scissor arm, and very proud of it. The glove flies out along its lane, hangs there for a
// moment and pulls him off his feet if it hits nothing. That is when the arm can be struck: three good ones and it is off.
//   extra.reach 0..1 how far the arm is out     mode 'out' while it hangs
import { Bully, inLane } from './kit.js';
const { sin, cos, min, max, PI } = Math, FAR = 5.2, OFF = 1.2; // the arm sits on his left shoulder: its lane runs that far beside his nose, and he aims with the arm, not with the nose
export class Punchy extends Bully {
  constructor(k, at, o) {
    super(k, { kind: 'punchy', body: 'punchy', stand: 'saw', hp: 5, r: 0.8, h: 1.9, aimY: 0.95, sight: 9, weight: 1.2, mounts: { arm: { at: 0, wide: 0, hp: 3 } } }, at, o); this.extra.reach = 0;
    // The arm in the air is a thing of its own to aim at.
    this.arm = k.target({ x: at[0], y: at[1], z: at[2], r: 0.5, h: 1.5, minor: false, kind: 'punchy', hit: (b) => this.hit(k.L.s, { ...b, mount: this.mounts[0] }) ?? undefined });
    k.thing({ at: this, range: 40, target: this.arm, before: () => { const a = this.arm, d = this.r + 0.5 + this.extra.reach * 2; a.dead = this.over || this.dead || this.extra.reach < 0.35 || this.phase === 'wind'; a.x = this.ax + sin(this.yaw) * d; a.z = this.az + cos(this.yaw) * d; a.y = this.y; } });
  }
  get lag() { return 0.12; }
  get ax() { return this.x + cos(this.yaw) * OFF; }
  get az() { return this.z - sin(this.yaw) * OFF; }
  aim(h) { const d = this.gap(h); return this.toward(h) - Math.asin(min(0.7, OFF / max(d, OFF))); }
  on_idle(s, dt, h) {
    this.turn(this.toward(h), 5, dt); const d = this.gap(h); if (d > 3.8 && d < this.sight + 4) this.walk(s, this.toward(h), 2.7, dt); else if (d < 1.7) this.walk(s, this.toward(h) + PI, 1.8, dt); this.extra.reach = max(0, this.extra.reach - dt * 4);
    if (this.p >= 1 && d < 4.9 && Math.abs(h.y - this.y) < 1.8 && s.mayAttack(this)) this.tell(s, this.tier > 1 ? 0.8 : 0.95);
  }
  on_wind(s, dt, h) { if (this.p < 0.62) this.turn(this.aim(h), 7, dt); this.extra.reach = 0; if (this.p >= 1) { this.go('strike', 0.5); this.struck = false; this.L.emit('glove', { x: this.x, y: this.y + 0.9, z: this.z, yaw: this.yaw }); } }
  on_strike(s, dt, h) {
    const out = this.extra.reach = min(1, this.age / 0.15);
    if (!this.struck && this.age < 0.3 && inLane(h, this.ax, this.y, this.az, this.yaw, 0, this.r + out * (FAR - this.r), 0.55, 1.5)) { this.struck = true; if (s.blow(this, { push: 10 }) === 'caught') return; }
    if (this.age > 0.2 && !this.struck) this.walk(s, this.yaw, 2.6 * (1 - this.p), dt); if (this.p >= 1) { this.mode = 'out'; this.go('recover', this.tier > 1 ? 1.25 : 1.55); }
  }
  on_recover() { this.extra.reach = this.p < 0.7 ? 1 : 1 - (this.p - 0.7) / 0.3; if (this.p >= 1) { this.mode = ''; this.go('rest', 0.7); } }
  on_stun() { this.extra.reach = 0.8; if (this.p >= 1) { this.extra.reach = 0; this.go('rest', 0.5); } }
  marks(m) { if (this.phase === 'wind' || (this.phase === 'strike' && this.age < 0.2)) m.lane(this.ax, this.y, this.az, this.yaw, FAR, 1.3, { p: this.phase === 'wind' ? this.p : 1, locked: this.p > 0.62 || this.phase === 'strike' }); }
}
export const punchy = (k, at, o) => new Punchy(k, at, o);
