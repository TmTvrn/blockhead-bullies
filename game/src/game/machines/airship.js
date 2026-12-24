// Pig Iron. A pig full of hot air, with Nut on the pedals and Bolt at the
// hatch. It is out of reach, but everything it drops can go back up.
import { ease, mix } from '../../core/math.js';
import { discharge, dismiss, enlist, up } from '../royals/boings.js';
import { Machine } from './machine.js';

const { sin, cos, hypot, atan2, abs, min, max, PI } = Math;
const OUT = 13.5;
const HIGH = 3.5;
// It swings to and fro where the camera looks, never behind it.
const SWAY = 1.05;
const FALL = 0.85;
const DIZZY = 2.6;
const HANG = 4.6;
const MOST = 3;

export class Airship extends Machine {
  // Placed by the middle of the floor it is after.
  constructor(o) {
    super({
      kind: 'airship', title: 'Pig Iron', sub: 'Nut and Bolt, now with wings', engine: 'prop', hp: 3, r: 2.3, h: 3, aimY: 1.3, sight: 12, pay: 24, ghost: true,
      view: { lift: 2, dist: 4 }, extra: { hits: 0, hatch: 0 },
    }, o);
    this.life = 0;
    this.swing = 0;
    this.parcels = [];
    this.crew = [];
    this.z = this.home.z - 40;
    this.y = this.home.y + 14;
    this.yaw = 0;
  }

  // Tin. Nothing but their own people makes a dent.
  hit(s, b) {
    if (this.dead || this.ghost) return null;
    if (b.kind !== 'throw') {
      s.emit({ type: 'clink', kind: 'airship', x: b.x, y: b.y, z: b.z });
      return 'clink';
    }
    s.freeze = max(s.freeze, 0.12);
    this.dent(s, b, b.yaw);
    s.emit({ type: 'leak', kind: 'airship', x: this.x, y: this.y + 1.5, z: this.z, power: this.hits });
    this.from = { x: this.x, y: this.y, z: this.z };
    if (this.hp > 0) {
      this.bicker(s, this);
      this.go('hurt', 2);
    } else this.haywire(s, 2.8);
    return 'hit';
  }

  berth(a = SWAY * sin(this.swing)) {
    const { home } = this;
    return { x: home.x + OUT * sin(a), y: home.y + HIGH + 0.25 * sin(this.life * 1.7), z: home.z - OUT * cos(a) };
  }

  net(i) {
    return { x: this.x - 1.1 + 2.2 * i, y: this.y - 1.9, z: this.z, yaw: this.yaw };
  }

  // Whoever sets foot on its floor.
  sees(h) {
    const { home } = this;
    return hypot(h.x - home.x, h.z - home.z) <= this.sight && abs(h.y - home.y) <= 2.5 && h.state !== 'fly';
  }

  start(s) {
    s.startBoss(this);
    super.start(s, 2.4);
  }

  think(s, dt) {
    this.life += dt;
    if (this.parcels.length) this.carry(s);
    super.think(s, dt);
  }

  drift(dt, k = 3) {
    const b = this.berth();
    const u = min(1, dt * k);
    this.x += (b.x - this.x) * u;
    this.y += (b.y - this.y) * u;
    this.z += (b.z - this.z) * u;
  }

  on_roar(s, dt, h) {
    this.drift(dt, 1.9);
    this.turn(this.toward(h), 3, dt);
    if (this.p < 1) return;
    this.ghost = false;
    this.go('cruise', 1.2);
  }

  hover(s, dt) {
    this.drift(dt);
    this.turn(this.toward(s.hero), 3, dt);
    if (!this.crew.every(up)) this.crew = this.crew.filter(up);
  }

  on_cruise(s, dt, h) {
    this.swing += dt * (0.9 + 0.35 * this.hits);
    this.hover(s, dt);
    if (this.p < 1 || this.crew.length >= MOST) return;
    this.aim(h);
    this.go('wind', 1);
    s.emit({ type: 'wind', kind: 'airship', x: this.x, y: this.y, z: this.z, power: 1 });
  }

  // Between Pip and the pig, where he can pick them up on his way.
  aim(h) {
    const n = min(MOST - this.crew.length, this.hits ? 2 : 1);
    const { home } = this;
    this.spots = Array.from({ length: n }, (_, i) => {
      const u = 0.36;
      const across = n > 1 ? (i ? 2 : -2) : 0;
      const a = atan2(this.x - h.x, this.z - h.z);
      const p = { x: mix(h.x, this.x, u) + cos(a) * across - home.x, z: mix(h.z, this.z, u) - sin(a) * across - home.z };
      const k = min(1, 8 / (hypot(p.x, p.z) || 1));
      return { x: home.x + p.x * k, y: home.y, z: home.z + p.z * k };
    });
  }

  on_wind(s, dt) {
    this.extra.hatch = min(1, this.p * 2);
    this.hover(s, dt);
    if (this.p < 1) return;
    const from = { x: this.x, y: this.y - 0.8, z: this.z };
    for (const to of this.spots) {
      const foe = enlist(s, from.x, from.y, from.z, this.yaw);
      this.parcels.push({ foe, to, from, at: s.time });
      this.crew.push(foe);
    }
    s.emit({ type: 'foeOut', kind: 'boing', ...from });
    this.go('hang', HANG);
  }

  // On their heads, every time. That is the whole weakness.
  carry(s) {
    this.parcels = this.parcels.filter(({ foe, to, from, at }) => {
      const u = min(1, (s.time - at) / FALL);
      Object.assign(foe, { x: mix(from.x, to.x, u), y: mix(from.y, to.y, u * u) + 1.6 * sin(PI * u), z: mix(from.z, to.z, u), phase: 'thrown', p: u });
      if (u < 1) return true;
      foe.home = { ...foe.home, ...to };
      discharge(s, foe, DIZZY);
      s.emit({ type: 'foeDrop', kind: 'boing', x: to.x, y: to.y, z: to.z, groundY: to.y });
      const h = s.hero;
      if (hypot(h.x - to.x, h.z - to.z) < 0.9 && abs(h.y - to.y) < 1.2) s.blow(foe, { push: 6, clap: false });
      return false;
    });
  }

  // They wait to see how it goes. This is when to throw.
  on_hang(s, dt) {
    this.extra.hatch = max(0, this.extra.hatch - dt * 1.5);
    this.hover(s, dt);
    if (this.p >= 1 || (this.age > 1.2 && !this.crew.length && !s.hurled?.length)) this.go('cruise', 1.4);
  }

  // One lap of honour round the floor, backwards.
  on_hurt(s, dt) {
    const u = ease(this.p);
    const a = SWAY * sin(this.swing) + 2 * PI * u;
    const b = this.berth(a);
    const k = min(1, this.p * 5);
    this.x = mix(this.from.x, b.x, k);
    this.y = mix(this.from.y, b.y, k) + 2 * sin(PI * this.p);
    this.z = mix(this.from.z, b.z, k);
    this.yaw += dt * 9 * (1 - this.p);
    if (this.p >= 1) this.go('cruise', 0.8);
  }

  // Let go of a balloon and this is what it does.
  on_haywire(s, dt) {
    const { p, from, home } = this;
    const a = p * PI * 5;
    const r = 3.5 * sin(PI * min(1, p * 1.2));
    this.x = mix(from.x, home.x, 0.3 * p) + r * sin(a);
    this.y = from.y + 5 * p + 1.6 * sin(a * 1.3);
    this.z = mix(from.z, home.z - 15, p) + r * cos(a);
    this.yaw += dt * 13;
    if (p < 1) return;
    this.hum = null;
    this.abandon(s, this, { x: 12, y: 30, z: -34 }, { nets: this.toward(home), groundY: home.y });
    s.emit({ type: 'airshipDown', kind: 'airship', x: home.x, y: home.y, z: home.z });
    s.pay({ x: home.x, y: home.y + 1, z: home.z, ticket: this.ticket }, this.pay);
    dismiss(s, this.crew);
    if (s.boss === this) s.boss = null;
    this.dead = true;
  }

  marks(m) {
    if (this.phase === 'wind') for (const p of this.spots) m.disc(p.x, p.y, p.z, 0.9, { p: this.p, locked: this.p > 0.6 });
    for (const { to } of this.parcels) m.disc(to.x, to.y, to.z, 0.9, { p: 1, locked: true });
  }
}
