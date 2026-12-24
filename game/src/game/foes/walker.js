import { inDisc } from './base/reach.js';
import { Foe } from './foe.js';

const { sin, cos, min } = Math;
// One round of stamping, told in the beats of the quickest round's need: a lead
// long enough that nobody is under the first foot unwarned, then the four stamps
// 0.42 s apart. His model and the pilot read these.
export const WIND = 2.82;
export const LEAD = 0.72;
export const STAMPS = [0, 1, 2, 3].map((i) => (LEAD + 0.17 + 0.42 * i) / WIND);
// From here on a disc is red, and a red disc does not move.
const RED = 0.3;
const SHOTS = [0.02, 0.157, 0.314, 0.471];
const FEET = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
const OPEN = new Set(['recover', 'buckle', 'stun', 'laugh', 'gasp', 'panic']);

const at = {};

// The Works' foreman. Four stamps, then four rockets, always in that order.
// Everything the act taught about clapping, set to a beat.
export class Walker extends Foe {
  constructor(o) {
    super({
      kind: 'walker', title: 'Salvo Walker', big: true, hp: 14, r: 1.25, h: 3.6, aimY: 2.2, scale: 1.35,
      sight: 9.5, eyes: 5, weight: 40, pay: 14, extra: { leg: 0 },
    }, o);
    this.round = 0;
  }

  // Steel shins. He is soft while he cools down, and softer on his knees.
  get open() {
    return OPEN.has(this.phase);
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

  // Every round is faster than the one before.
  get tempo() {
    return 1 + 0.16 * min(3, this.round);
  }

  foot(i, out) {
    const [d, f] = FEET[i];
    return this.ahead(f * 1.4, d * 1.5, out);
  }

  on_notice(s) {
    if (this.p < 1) return;
    s.emit({ type: 'roar', kind: 'walker', x: this.x, y: this.y, z: this.z });
    this.go('walk', 1.1);
  }

  on_idle(s, dt, h) {
    this.turn(this.toward(h), 2.4, dt);
    if (this.gap(h) > 4.4) this.walk(s, this.toward(h), 2.1 * this.tempo, dt);
    if (this.p < 1 || h.hp <= 0) return;
    this.step = 0;
    this.tell(s, WIND / this.tempo);
  }

  on_wind(s, dt, h) {
    // He aims while he shifts his weight. Once a disc is red he is committed.
    if ((STAMPS[0] - this.p) * this.time > RED) this.turn(this.toward(h), 1.1, dt);
    if (this.p >= STAMPS[this.step] && this.stamp(s, h) === 'caught') return;
    if (this.p < 1) return;
    this.shot = 0;
    this.go('strike', (this.round ? 5.3 : 6.4) / this.tempo);
  }

  stamp(s, h) {
    const last = this.step === 3;
    const { x, z } = this.foot(this.step++, at);
    s.emit({ type: 'slam', kind: 'walker', x, y: this.y, z, power: last ? 2 : 1.3 });
    const out = inDisc(h, x, this.y, z, 1.3) && s.blow(this, { push: 8 });
    if (last && out !== 'caught') s.wave(this.x, this.y, this.z, 8.5, 7.4, this);
    return out;
  }

  on_strike(s, dt, h) {
    this.turn(this.toward(h), 1.8, dt);
    if (this.p >= SHOTS[this.shot]) this.fire(s, this.shot++);
    if (this.p <= 0.62) return;
    this.round++;
    this.go('recover', 1.9);
  }

  fire(s, i) {
    const sx = sin(this.yaw);
    const cz = cos(this.yaw);
    const { x, z } = this.ahead(1.5, i % 2 ? 1.2 : -1.2, at);
    const y = this.y + 2.6;
    s.emit({ type: 'rocket', x, y, z, yaw: this.yaw, power: i });
    s.launch({ kind: 'rocket', owner: 'foe', from: this, x, y, z, vx: sx * 8.6, vy: 0, vz: cz * 8.6, seek: 1.75, life: 4.6, dmg: 2 });
  }

  flinch(s, b) {
    if (b.kind !== 'throw' && !b.big) return;
    this.extra.leg = (this.extra.leg + 1) % 4;
    this.go('buckle', 2.5);
    s.emit({ type: 'buckle', x: this.x, y: this.y, z: this.z, power: this.extra.leg });
  }

  on_buckle() {
    if (this.p >= 1) this.go('walk', 0.5);
  }

  breathe() {
    if (this.p >= 1) this.go('walk', 0.8);
  }

  marks(m) {
    if (this.phase !== 'wind') return;
    for (let i = this.step; i < 4; i++) {
      const lead = (STAMPS[i] - this.p) * this.time;
      if (lead >= 0.75) continue;
      this.foot(i, at);
      m.disc(at.x, this.y, at.z, 1.3, { p: 1 - lead / 0.75, locked: lead < RED, left: lead });
    }
  }
}
