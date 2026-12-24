import { mix } from '../../core/math.js';
import { ahead, beside, flight } from './base/reach.js';
import { Hire } from './base/hire.js';

const { abs, min, max } = Math;

// A lane, so that the mark on the floor is the whole truth.
export const SHOUT = { reach: 9, wide: 2.4, speed: 17 };

// The smallest foreman on the tallest ladder. His shout blows Pip off his
// feet. Clapped straight back into the horn, it takes out the whole site.
export class Oi extends Hire {
  constructor(o) {
    super({ kind: 'oi', hp: 2, r: 0.7, h: 2.9, aimY: 1, sight: 11, pay: 4, weight: 1.6, pace: 1.7, near: [4.4, 7], pause: 1.1 }, o);
  }

  get lag() {
    return min(0.5, max(0, (this.gapNow || 5) - 1.2) / SHOUT.speed);
  }

  begin(s, h) {
    this.gapNow = this.gap(h);
    this.tell(s, 0.95);
    s.emit({ type: 'inhale', kind: 'oi', x: this.x, y: this.y + 2.4, z: this.z });
  }

  on_wind(s, dt, h) {
    if (this.p < 0.7) {
      this.turn(this.toward(h), 4, dt);
      this.gapNow = this.gap(h);
    }
    if (this.p < 1) return;
    this.front = 1.1;
    this.go('strike', (SHOUT.reach - 1.1) / SHOUT.speed + 0.25);
    const at = this.ahead(1.1);
    s.emit({ type: 'shout', kind: 'oi', x: at.x, y: this.y + 1.3, z: at.z, yaw: this.yaw, power: SHOUT.reach });
  }

  on_strike(s, dt, h) {
    const was = this.front;
    this.front = min(SHOUT.reach, was + SHOUT.speed * dt);
    this.extra.front = this.front;
    const along = ahead(h, this.x, this.z, this.yaw);
    const off = abs(beside(h, this.x, this.z, this.yaw));
    const heard = along >= was - 0.3 && along < this.front + 0.1 && along < SHOUT.reach && off < SHOUT.wide / 2 + 0.15 && abs(h.y - this.y) < 2.2;
    if (heard) {
      const at = { x: mix(h.x, this.x, 0.2), y: h.y, z: mix(h.z, this.z, 0.2) };
      if (s.blow(this, { at, push: 12 }) === 'caught') return;
    }
    if (this.p >= 1) this.go('recover', 1.1);
  }

  // Feedback. Everybody within earshot gets the bill.
  stun(s, time) {
    const caught = this.phase === 'strike';
    super.stun(s, time ?? 2.4);
    if (!caught) return;
    s.emit({ type: 'feedback', kind: 'oi', x: this.x, y: this.y + 2.4, z: this.z, power: 8 });
    for (const f of s.foes) {
      if (f === this || f.dead || f.ghost || f.boss || f.numb || this.gap(f) > 8.5 || abs(f.y - this.y) > 4) continue;
      f.awake = true;
      f.stun(s, 2.2);
    }
  }

  // One leg is all it takes.
  flinch(s) {
    if (this.phase === 'down') return;
    this.go('down', 2);
    s.emit({ type: 'ladder', kind: 'oi', x: this.x, y: this.y, z: this.z });
  }

  on_down() {
    if (this.p >= 1) this.go('walk', 0.8);
  }

  marks(m, h) {
    const wind = this.phase === 'wind';
    if (!wind && !(h && this.phase === 'strike')) return;
    const from = wind ? 1.2 : this.front + 0.1;
    const rest = wind ? this.time - this.age : 0;
    const left = h && rest + flight(h, this.x, this.z, this.yaw, from, SHOUT.speed, SHOUT.reach);
    // Once the shout is past him there is nothing left to say.
    if (!wind && ahead(h, this.x, this.z, this.yaw) < from - 0.6) return;
    m.lane(this.x, this.y, this.z, this.yaw, SHOUT.reach, SHOUT.wide, { p: wind ? this.p : 1, locked: !wind || this.p > 0.7, left });
  }
}
