// The new hires. Each has one tool, one bad habit and one thing Pip's hands
// can do about it. Oi is answered with a clap, Yoink with a grab, Conk with
// a punch.
import { mix } from '../../core/math.js';
import { Foe, inDisc } from '../foe.js';

const { sin, cos, hypot, atan2, abs, min, max, PI } = Math;

// Shared legs: look, come closer or keep off, and have a go when allowed.
class Hire extends Foe {
  think(s, dt) {
    if (!this.sense(s) && this.phase !== 'notice') return;
    const h = s.hero;
    const own = this[`on_${this.phase}`];
    if (own) {
      own.call(this, s, dt, h);
      return;
    }
    this.turn(this.toward(h), 5, dt);
    if (this.phase !== 'walk' && this.phase !== 'idle') {
      if (this.p >= 1) this.go('walk', this.pause);
      return;
    }
    const gap = this.gap(h);
    if (gap > this.near[1]) this.walk(s, this.toward(h), this.pace * this.quick, dt);
    else if (gap < this.near[0]) this.walk(s, this.toward(h) + PI, this.pace * 0.7, dt);
    if (this.p >= 1 && gap < this.near[1] + 0.8 && this.floor && abs(h.y - this.y) < 2.4 && s.mayAttack(this)) this.begin(s, h);
  }

  ahead(f, side = 0) {
    const c = cos(this.yaw);
    const n = sin(this.yaw);
    return { x: this.x + n * f + c * side, z: this.z + c * f - n * side };
  }
}

// ---- Oi ---------------------------------------------------------------------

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
    const dx = h.x - this.x;
    const dz = h.z - this.z;
    const along = dx * sin(this.yaw) + dz * cos(this.yaw);
    const off = abs(dx * cos(this.yaw) - dz * sin(this.yaw));
    if (along >= was - 0.3 && along < this.front + 0.1 && along < SHOUT.reach && off < SHOUT.wide / 2 + 0.15 && abs(h.y - this.y) < 2.2) {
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

  marks(m) {
    if (this.phase !== 'wind') return;
    m.lane(this.x, this.y, this.z, this.yaw, SHOUT.reach, SHOUT.wide, { p: this.p, locked: this.p > 0.7 });
  }
}

// ---- Yoink ------------------------------------------------------------------

export const NET = { reach: 2.7, r: 1.25 };

// Everything he sees is his. The net lies on the floor for a moment after he
// misses, and it fits over his own head.
export class Yoink extends Hire {
  constructor(o) {
    super({ kind: 'yoink', hp: 3, r: 0.55, h: 2.3, aimY: 1.2, sight: 11, pay: 4, pace: 3.5, near: [1.6, 2.9], pause: 0.5 }, o);
    this.grab = {
      kind: 'knob', foe: this, x: 0, y: 0, z: 0, range: 5.2, cone: 1.4, bias: -2, off: true,
      pull: (p) => {
        this.extra.tug = p;
      },
      done: () => this.hood(),
    };
  }

  begin(s) {
    this.tell(s, 0.9 / this.quick);
  }

  always(s) {
    this.world = s;
    const at = this.ahead(NET.reach);
    Object.assign(this.grab, { x: at.x, y: this.y + 0.35, z: at.z, off: this.phase !== 'recover' });
  }

  on_wind(s, dt, h) {
    if (this.p < 0.66) this.turn(this.toward(h), 7, dt);
    if (this.p >= 1) this.go('strike', 0.16);
  }

  on_strike(s, dt, h) {
    if (this.p < 1) return;
    const at = this.ahead(NET.reach);
    s.emit({ type: 'net', kind: 'yoink', x: at.x, y: this.y, z: at.z, power: 1 });
    this.extra.tug = 0;
    this.go('recover', 2.1);
    if (inDisc(h, at.x, this.y, at.z, NET.r)) s.blow(this, { at: { x: at.x, y: this.y, z: at.z }, push: 6, clap: false });
  }

  on_recover(s) {
    const { hero: h } = s;
    if (h.state === 'tug' && h.tugging.target === this.grab) {
      // As long as somebody pulls, he holds on. That is the problem.
      this.age = min(this.age, 1);
      return;
    }
    this.extra.tug = 0;
    if (this.p >= 1) this.go('walk', this.pause);
  }

  hood() {
    const s = this.world;
    this.grab.off = true;
    this.go('hooded', 3.2);
    this.run = this.yaw + PI;
    this.struckBy = [];
    s.emit({ type: 'hooded', kind: 'yoink', x: this.x, y: this.y + 1.6, z: this.z });
  }

  get soft() {
    return this.phase === 'hooded' || super.soft;
  }

  // Blind, fast and sorry. He does not look for the edge.
  on_hooded(s, dt) {
    if (this.age < 0.35) return;
    this.run += 1.5 * sin(this.age * 5.3) * dt * 3;
    this.yaw = this.run;
    this.x += sin(this.run) * 5.4 * dt;
    this.z += cos(this.run) * 5.4 * dt;
    this.move = 1;
    this.clobber(s, (f) => this.gap(f) < this.r + f.r + 0.15 && abs(f.y - this.y) < 1.4, 1);
    if (this.p < 1) return;
    this.go('stun', 1.2);
  }

  marks(m) {
    if (this.phase !== 'wind') return;
    const at = this.ahead(NET.reach);
    m.disc(at.x, this.y, at.z, NET.r, { p: this.p, locked: this.p > 0.66 });
  }
}

// ---- Conk -------------------------------------------------------------------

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
