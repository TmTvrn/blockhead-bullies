// Something to hit: taking a punch, being dizzy, flying off and coming apart.
import { wrapAngle } from '../../../core/math.js';
import { Body } from './body.js';

const { sin, cos, hypot, abs, max, PI } = Math;

// Nobody has his guard up while he is busy with himself.
const SOFT = new Set(['recover', 'stun', 'down', 'bare', 'edge', 'act', 'laugh', 'gasp', 'panic', 'fume']);
// How long a beaten bully is in the air before he comes apart.
const FLY = 0.34;

export class Target extends Body {
  // He missed, he is laughing, or he never saw it coming.
  get soft() {
    return !this.big && !this.boss && (SOFT.has(this.phase) || !this.awake);
  }

  // Small enough for Pip to follow through the air, catch and throw.
  get light() {
    return false;
  }

  // `guard` is what bounces off him, `flinch` what a blow does to his plans.
  hit(s, b) {
    if (this.dead || this.ghost) return null;
    if (this.guard?.(s, b)) {
      s.emit({ type: 'clink', kind: this.kind, x: b.x, y: b.y, z: b.z });
      return 'clink';
    }
    // Read him right and one punch is enough.
    const counter = this.soft && b.kind === 'punch' && !b.big && b.dmg > 0;
    const dmg = b.dmg + (counter ? 2 : 0);
    this.awake = true;
    this.driven = false;
    this.hp -= dmg;
    this.flash = 1;
    this.extra.from = wrapAngle(b.yaw - this.yaw);
    s.freeze = max(s.freeze, b.big || counter ? 0.09 : b.dmg > 1 ? 0.06 : 0.035);
    s.emit({ type: 'hit', kind: this.kind, x: b.x, y: b.y, z: b.z, yaw: b.yaw, power: dmg });
    if (counter) s.emit({ type: 'counter', kind: this.kind, x: b.x, y: b.y, z: b.z, yaw: b.yaw, power: this.hp <= 0 ? 2 : 1 });
    const k = (b.push ?? (b.big ? 9 : 4.6)) / this.weight;
    this.vx = sin(b.yaw) * k;
    this.vz = cos(b.yaw) * k;
    if (this.hp <= 0) this.die(s, b);
    else this.flinch(s, b);
    return 'hit';
  }

  flinch() {}

  // Caught between two palms.
  stun(s, time = 1.7) {
    this.go('stun', time);
    this.vx = this.vz = 0;
    s.emit({ type: 'stun', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z });
  }

  // Pip came down on his head. Rude, harmless, and a little boost.
  stomp() {
    return { height: 1.15, power: 0 };
  }

  die(s, b) {
    if (this.dead || this.doomed) return;
    this.doomed = this.ghost = true;
    this.driven = false;
    this.out = b?.yaw ?? this.yaw + PI;
    this.force = b?.big ? 2 : 1;
    this.extra.from = wrapAngle(this.out - this.yaw);
    this.go('die', this.big ? 1 : FLY);
    if (!this.minor) for (const f of s.foes) if (f !== this) f.mourn?.(s, this);
    if (this.boss || b?.fell) {
      this.burst(s);
      return;
    }
    const light = max(1, this.weight * 0.6);
    const v = this.big ? 0 : (this.force > 1 ? 16.5 : 12.5) / light;
    this.vx = sin(this.out) * v;
    this.vz = cos(this.out) * v;
    this.vy = this.big ? 0 : 5.2 / light;
    this.floor = null;
    s.emit({ type: 'knock', kind: this.kind, x: this.x, y: this.y + this.h * 0.5, z: this.z, yaw: this.out, power: this.force });
  }

  // Off he goes. Anybody standing in the way is a skittle.
  fly(s, dt) {
    this.advance(dt);
    const l = hypot(this.vx, this.vz);
    const x = this.x + this.vx * dt;
    const z = this.z + this.vz * dt;
    const wall = l > 1 && s.wallAt(x + this.vx / l * 0.4, this.y + 0.7, z + this.vz / l * 0.4);
    if (!wall) {
      this.x = x;
      this.z = z;
    }
    if (!this.big) {
      this.vy -= 24 * dt;
      this.y += this.vy * dt;
    }
    if (l > 5) this.bowl(s);
    if (this.p >= 1 || wall) this.burst(s);
  }

  bowl(s) {
    for (const f of s.foes) {
      if (!this.topples(f) || this.gap(f) > this.r + f.r + 0.1 || abs(f.y - this.y) > 2.2) continue;
      s.emit({ type: 'bowl', kind: this.kind, x: f.x, y: f.y + f.h * 0.5, z: f.z, yaw: this.out });
      f.hit(s, { dmg: 2, kind: 'throw', friend: true, yaw: this.out, x: f.x, y: f.y + f.h * 0.5, z: f.z, push: 8 });
      this.vx *= 0.35;
      this.vz *= 0.35;
    }
  }

  // Bullies are in each other's way. The big ones do not notice.
  topples(f) {
    return f !== this && !f.dead && !f.ghost && !f.boss && !f.big && !f.numb;
  }

  // And that was him.
  burst(s) {
    if (this.dead) return;
    this.dead = true;
    s.kos++;
    s.emit({
      type: this.boss ? 'bossKO' : 'ko', kind: this.kind, foe: this, x: this.x, y: this.y, z: this.z, yaw: this.out, power: this.force,
    });
    s.pay(this, this.pay);
  }

  // Off the edge. It still counts.
  lost(s) {
    this.die(s, { yaw: this.yaw, dmg: 9, fell: true });
  }
}
