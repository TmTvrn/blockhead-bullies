import { mix } from '../../core/math.js';
import { Hire } from './hire.js';

const { sin, cos, hypot, atan2, abs, min, max, PI } = Math;

const BALL = { r: 0.72, out: 0.5, reach: 7.4 };

// Half the wrecking ball he would like to be. Punch it while it flies and it
// remembers who threw it.
export class Conk extends Hire {
  constructor(o) {
    super({ kind: 'conk', hp: 3, r: 0.75, h: 1.9, aimY: 1, sight: 12, pay: 5, weight: 1.8, pace: 2, near: [4, 6.6], pause: 0.9, extra: { f: 0.9, s: 0.9, y: 0.7 } }, o);
    this.ball = { x: this.x, y: this.y + 0.7, z: this.z };
  }

  get lag() {
    return BALL.out;
  }

  begin(s, h) {
    this.aim = { x: h.x, z: h.z };
    this.tell(s, 1.05);
  }

  // Where the ball is, for the picture: forward and sideways from him.
  always() {
    const { ball, extra } = this;
    if (!['strike', 'returned', 'recover'].includes(this.phase)) {
      const spin = this.phase === 'wind' ? this.age * mix(5, 15, this.p) : 0;
      const wide = this.phase === 'wind' ? 1.7 : 0.95;
      const a = this.phase === 'wind' ? spin + 0.8 : 0.85;
      Object.assign(ball, this.ahead(cos(a) * wide, sin(a) * wide), { y: this.y + (this.phase === 'wind' ? 2.3 : BALL.r) });
    }
    const dx = ball.x - this.x;
    const dz = ball.z - this.z;
    const c = cos(this.yaw);
    const n = sin(this.yaw);
    extra.f = dx * n + dz * c;
    extra.s = dx * c - dz * n;
    extra.y = ball.y - this.y;
  }

  on_wind(s, dt, h) {
    if (this.p < 0.72) {
      this.turn(this.toward(h), 6, dt);
      const d = min(BALL.reach, this.gap(h));
      const a = this.toward(h);
      this.aim.x = this.x + sin(a) * d;
      this.aim.z = this.z + cos(a) * d;
    }
    if (this.p < 1) return;
    this.from = { ...this.ball };
    this.hurtful = true;
    this.go('strike', BALL.out);
    s.emit({ type: 'strike', kind: 'conk', x: this.x, y: this.y + 1, z: this.z });
  }

  on_strike(s, dt, h) {
    const { ball, from, aim, p } = this;
    ball.x = mix(from.x, aim.x, p);
    ball.z = mix(from.z, aim.z, p);
    ball.y = mix(from.y, this.y + BALL.r, p) + 1.1 * sin(PI * p);
    // A fist in its way counts for more than a face.
    for (const m of s.mitts) {
      if (m.phase !== 'out' || hypot(m.x - ball.x, m.z - ball.z) > BALL.r + 0.75 || abs(m.y - ball.y) > 1.5) continue;
      this.sendBack(s);
      return;
    }
    if (this.hurtful && hypot(h.x - ball.x, h.z - ball.z) < BALL.r + 0.4 && abs(h.y + 0.7 - ball.y) < 1.25) {
      this.hurtful = false;
      const out = s.blow(this, { at: { x: ball.x, y: h.y, z: ball.z }, push: 9, silent: true });
      if (out === 'caught') {
        this.sendBack(s);
        return;
      }
    }
    if (p < 1) return;
    s.emit({ type: 'slam', kind: 'conk', x: ball.x, y: this.y, z: ball.z, power: 1.4 });
    this.go('recover', 1.6);
  }

  sendBack(s) {
    const { ball } = this;
    this.from = { ...ball };
    this.struckBy = [];
    this.go('returned', 0.3);
    s.freeze = max(s.freeze, 0.08);
    s.emit({ type: 'conkBack', kind: 'conk', x: ball.x, y: ball.y, z: ball.z, yaw: atan2(this.x - ball.x, this.z - ball.z), power: 2 });
  }

  on_returned(s) {
    const { ball, from, p } = this;
    ball.x = mix(from.x, this.x, p);
    ball.z = mix(from.z, this.z, p);
    ball.y = mix(from.y, this.y + 1.2, p) + 0.5 * sin(PI * p);
    // His friends should not have stood there.
    this.clobber(s, (f) => hypot(f.x - ball.x, f.z - ball.z) < BALL.r + f.r && abs(f.y - this.y) < 2.5, 3);
    if (p < 1) return;
    const yaw = atan2(this.x - from.x, this.z - from.z);
    this.hit(s, { dmg: 3, big: true, kind: 'throw', yaw, x: this.x, y: this.y + 1.2, z: this.z });
    if (!this.doomed && !this.dead) this.go('stun', 1.8);
  }

  // Hauled home hand over hand.
  on_recover() {
    const { ball, p } = this;
    if (p > 0.45) {
      const home = this.ahead(cos(0.85) * 0.95, sin(0.85) * 0.95);
      const k = (p - 0.45) * 0.12;
      ball.x = mix(ball.x, home.x, k);
      ball.z = mix(ball.z, home.z, k);
    }
    if (p >= 1) this.go('walk', this.pause);
  }

  marks(m) {
    if (this.phase === 'wind' && this.p > 0.15) m.disc(this.aim.x, this.y, this.aim.z, BALL.r + 0.4, { p: this.p, locked: this.p > 0.72 });
  }
}
