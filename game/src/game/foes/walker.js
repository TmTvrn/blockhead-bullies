// The Works' foreman. Four stamps, then four rockets, always in that order.
// Everything the act taught about clapping, set to a beat.
import { mix, wrapAngle } from '../../core/math.js';
import { Foe, inDisc } from './foe.js';

const { sin, cos, hypot, abs, min } = Math;
// These match the model's own feet and ports.
const STAMPS = [0.08, 0.28, 0.48, 0.68];
const SHOTS = [0.02, 0.157, 0.314, 0.471];
const FEET = [[-1, -1], [1, -1], [-1, 1], [1, 1]];

export class Walker extends Foe {
  constructor(o) {
    super({
      kind: 'walker', title: 'Salvo Walker', big: true, hp: 14, r: 1.25, h: 3.6, aimY: 2.2, scale: 1.35,
      sight: 9.5, weight: 40, pay: 14, extra: { leg: 0 },
    }, o);
    this.round = 0;
  }

  // Steel shins. He is soft while he cools down, and softer on his knees.
  get open() {
    return ['recover', 'buckle', 'stun', 'laugh', 'gasp', 'panic'].includes(this.phase);
  }

  guard(s, b) {
    return !this.open && !b.big && b.kind !== 'throw' && b.kind !== 'boom';
  }

  stomp() {
    return { height: 2.2, power: 0 };
  }

  get lag() {
    return 0;
  }

  foot(i) {
    const [d, f] = FEET[i];
    const s = sin(this.yaw);
    const c = cos(this.yaw);
    const a = d * 1.5;
    const b = f * 1.4;
    return { x: this.x + c * a + s * b, z: this.z - s * a + c * b };
  }

  think(s, dt) {
    const h = s.hero;
    if (!this.awake) {
      if (!this.sense(s, 5)) return;
    }
    const pace = 1 + 0.16 * min(3, this.round);
    const gap = this.gap(h);
    switch (this.phase) {
      case 'notice':
        if (this.p >= 1) {
          s.emit({ type: 'roar', kind: 'walker', x: this.x, y: this.y, z: this.z });
          this.go('walk', 1.1);
        }
        break;
      case 'idle':
      case 'rest':
      case 'walk':
        this.turn(this.toward(h), 2.4, dt);
        if (gap > 4.4) this.walk(s, this.toward(h), 2.1 * pace, dt);
        if (this.p >= 1 && h.hp > 0) {
          this.step = 0;
          this.tell(s, 2.1 / pace);
        }
        break;
      case 'wind': {
        this.turn(this.toward(h), 1.1, dt);
        const hit = STAMPS[this.step];
        if (hit !== undefined && this.p >= hit) {
          const f = this.foot(this.step);
          const last = this.step === 3;
          this.step++;
          s.emit({ type: 'slam', kind: 'walker', x: f.x, y: this.y, z: f.z, power: last ? 2 : 1.3 });
          if (inDisc(h, f.x, this.y, f.z, 1.3) && s.blow(this, { push: 8 }) === 'caught') return;
          if (last) s.wave(this.x, this.y, this.z, 8.5, 7.4, this);
        }
        if (this.p >= 1) {
          this.shot = 0;
          this.go('strike', (this.round ? 5.3 : 6.4) / pace);
        }
        break;
      }
      case 'strike':
        this.turn(this.toward(h), 1.8, dt);
        if (this.p >= SHOTS[this.shot]) this.fire(s, this.shot++);
        if (this.p > 0.62) {
          this.round++;
          this.go('recover', 1.9);
        }
        break;
      case 'buckle':
        if (this.p >= 1) this.go('walk', 0.5);
        break;
      default:
        if (this.p >= 1) this.go('walk', 0.8);
    }
  }

  fire(s, i) {
    const side = i % 2 ? 1 : -1;
    const sy = sin(this.yaw);
    const cy = cos(this.yaw);
    const x = this.x + cy * side * 1.2 + sy * 1.5;
    const z = this.z - sy * side * 1.2 + cy * 1.5;
    s.emit({ type: 'rocket', x, y: this.y + 2.6, z, yaw: this.yaw, power: i });
    s.launch({
      kind: 'rocket', owner: 'foe', from: this, x, y: this.y + 2.6, z,
      vx: sy * 8.6, vy: 0, vz: cy * 8.6, seek: 1.75, life: 4.6, dmg: 2,
    });
  }

  flinch(s, b) {
    if (b.kind !== 'throw' && !b.big) return;
    this.extra.leg = (this.extra.leg + 1) % 4;
    this.go('buckle', 2.5);
    s.emit({ type: 'buckle', x: this.x, y: this.y, z: this.z, power: this.extra.leg });
  }

  marks(m) {
    if (this.phase !== 'wind') return;
    for (let i = this.step; i < 4; i++) {
      const f = this.foot(i);
      const lead = (STAMPS[i] - this.p) * this.time;
      if (lead < 0.75) m.disc(f.x, this.y, f.z, 1.3, { p: 1 - lead / 0.75, locked: lead < 0.3 });
    }
  }
}

// Shared by the rockets and anything else that hunts at chest height.
export function seek(shot, h, dt) {
  const want = Math.atan2(h.x - shot.x, h.z - shot.z);
  const have = Math.atan2(shot.vx, shot.vz);
  const d = wrapAngle(want - have);
  const turn = Math.sign(d) * min(abs(d), shot.seek * dt);
  const v = hypot(shot.vx, shot.vz);
  shot.vx = sin(have + turn) * v;
  shot.vz = cos(have + turn) * v;
  shot.y = mix(shot.y, h.y + 0.95, min(1, dt * 2.6));
}

