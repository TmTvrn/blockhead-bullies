// Pig Iron. A pig full of hot air, with Nut on the pedals and Bolt at the
// hatch. It is out of reach, but everything it drops can go back up.
import { ease, mix } from '../../core/math.js';
import { Boing } from '../foes/bullies.js';
import { Foe } from '../foes/foe.js';
import { Freight } from './freight.js';
import { farewell } from '../camera/royalShots.js';
import { eject } from '../royals/helpers.js';

const { sin, cos, hypot, atan2, abs, min, max, PI } = Math;
const OUT = 13.5;
const HIGH = 3.5;
// It swings to and fro where the camera looks, never behind it.
const SWAY = 1.05;
const FALL = 0.85;
const DIZZY = 2.6;
const HANG = 4.6;
const MOST = 3;
const LIMP = { think() {}, settle() {}, watch() {} };

export class Airship extends Foe {
  // Placed by the middle of the floor it is after.
  constructor(o) {
    super({
      kind: 'airship', title: 'Pig Iron', boss: true, big: true, hp: 3, r: 2.3, h: 3, aimY: 1.3, weight: 99, sight: 12, pay: 24, ghost: true,
      view: { lift: 2, dist: 4 }, extra: { hits: 0, hatch: 0 },
    }, o);
    this.freight = new Freight(o.hums);
    this.extra.load = o.hums?.length || 0;
    this.swing = 0;
    this.parcels = [];
    this.crew = [];
    this.z = this.home.z - 40;
    this.y = this.home.y + 14;
    this.yaw = 0;
  }

  settle() {}

  stun() {}

  get hits() {
    return this.max - this.hp;
  }

  // Tin. Nothing but their own people makes a dent.
  hit(s, b) {
    if (this.dead || this.ghost) return null;
    if (b.kind !== 'throw') {
      s.emit({ type: 'clink', kind: 'airship', x: b.x, y: b.y, z: b.z });
      return 'clink';
    }
    this.hp--;
    this.flash = 1;
    this.extra.hits = this.hits;
    s.freeze = max(s.freeze, 0.12);
    s.emit({ type: 'hit', kind: 'airship', x: b.x, y: b.y, z: b.z, yaw: b.yaw, power: 3 });
    s.emit({ type: 'leak', kind: 'airship', x: this.x, y: this.y + 1.5, z: this.z, power: this.hits });
    this.from = { x: this.x, y: this.y, z: this.z };
    if (this.hp > 0) {
      s.emit({ type: 'bicker', kind: 'airship', who: 'nut', x: this.x, y: this.y, z: this.z });
      this.go('hurt', 2);
    } else {
      this.ghost = true;
      this.go('haywire', 2.8);
      s.emit({ type: 'haywire', kind: 'airship', x: this.x, y: this.y, z: this.z });
    }
    return 'hit';
  }

  berth(a = SWAY * sin(this.swing)) {
    const { home } = this;
    return { x: home.x + OUT * sin(a), y: home.y + HIGH + 0.25 * sin(this.life * 1.7), z: home.z - OUT * cos(a) };
  }

  think(s, dt) {
    const h = s.hero;
    this.life = (this.life || 0) + dt;
    if (this.extra.load) this.freight.ride(s, this.yaw, (i) => ({ x: this.x - 1.1 + 2.2 * i, y: this.y - 1.9, z: this.z }));
    this.carry(s);
    if (!this.awake) {
      if (this.gap2(h) > this.sight || abs(h.y - this.home.y) > 2.5 || h.state === 'fly') return;
      this.awake = true;
      this.hum = 'prop';
      s.startBoss(this);
      this.go('roar', 2.4);
      s.emit({ type: 'engineOn', kind: 'airship', x: this.x, y: this.y, z: this.z });
      s.emit({ type: 'entrance', who: 'nut', kind: 'airship', foe: this, title: 'Pig Iron', sub: 'Nut and Bolt, now with wings', x: this.x, y: this.y, z: this.z });
      return;
    }
    this[`on_${this.phase}`]?.(s, dt, h);
  }

  gap2(h) {
    return hypot(h.x - this.home.x, h.z - this.home.z);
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

  on_cruise(s, dt, h) {
    this.swing += dt * (0.9 + 0.35 * this.hits);
    this.drift(dt);
    this.turn(this.toward(h), 3, dt);
    this.crew = this.crew.filter((f) => !f.dead && !f.doomed);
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

  on_wind(s, dt, h) {
    this.drift(dt);
    this.extra.hatch = min(1, this.p * 2);
    this.turn(this.toward(h), 3, dt);
    if (this.p < 1) return;
    for (const to of this.spots) {
      const foe = new Boing({ kind: 'boing', x: this.x, y: this.y - 0.8, z: this.z, yaw: this.yaw, pay: 0, sight: 30 });
      Object.assign(foe, LIMP, { ghost: true, awake: true });
      this.parcels.push({ foe, to, from: { x: this.x, y: this.y - 0.8, z: this.z }, at: s.time });
      this.crew.push(foe);
      s.foes.push(foe);
    }
    s.emit({ type: 'foeOut', kind: 'boing', x: this.x, y: this.y - 0.8, z: this.z });
    this.go('hang', HANG);
  }

  // On their heads, every time. That is the whole weakness.
  carry(s) {
    this.parcels = this.parcels.filter(({ foe, to, from, at }) => {
      const u = min(1, (s.time - at) / FALL);
      Object.assign(foe, { x: mix(from.x, to.x, u), y: mix(from.y, to.y, u * u) + 1.6 * sin(PI * u), z: mix(from.z, to.z, u), phase: 'thrown', p: u });
      if (u < 1) return true;
      for (const k of Object.keys(LIMP)) delete foe[k];
      foe.ghost = false;
      foe.home = { ...foe.home, ...to };
      foe.stun(s, DIZZY);
      s.emit({ type: 'foeDrop', kind: 'boing', x: to.x, y: to.y, z: to.z, groundY: to.y });
      const h = s.hero;
      if (hypot(h.x - to.x, h.z - to.z) < 0.9 && abs(h.y - to.y) < 1.2) s.blow(foe, { push: 6, clap: false });
      return false;
    });
  }

  // They wait to see how it goes. This is when to throw.
  on_hang(s, dt, h) {
    this.extra.hatch = max(0, this.extra.hatch - dt * 1.5);
    this.drift(dt);
    this.turn(this.toward(h), 3, dt);
    this.crew = this.crew.filter((f) => !f.dead && !f.doomed);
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
    const one = eject(s, { x: this.x, y: this.y, z: this.z }, 0, { x: 12, y: 30, z: -34 });
    s.kos++;
    this.freight.open(s, atan2(home.x - this.x, home.z - this.z));
    this.extra.load = 0;
    this.hum = null;
    s.emit({ type: 'bossKO', kind: 'airship', x: this.x, y: this.y, z: this.z, yaw: this.yaw, power: 2, groundY: home.y, moment: farewell(one) });
    s.emit({ type: 'blastOff', who: 'trio', kind: 'airship', x: this.x, y: this.y, z: this.z, power: 2 });
    s.emit({ type: 'airshipDown', kind: 'airship', x: home.x, y: home.y, z: home.z });
    s.pay({ x: home.x, y: home.y + 1, z: home.z }, this.pay);
    // Nobody left up there to tell them what to do.
    for (const f of this.crew) if (!f.dead && !f.doomed && !f.ghost) f.hit(s, { dmg: 9, kind: 'throw', yaw: PI, x: f.x, y: f.y + 0.6, z: f.z, push: 7 });
    if (s.boss === this) s.boss = null;
    this.dead = true;
  }

  marks(m) {
    if (this.phase === 'wind') for (const p of this.spots) m.disc(p.x, p.y, p.z, 0.9, { p: this.p, locked: this.p > 0.6 });
    for (const { to } of this.parcels) m.disc(to.x, to.y, to.z, 0.9, { p: 1, locked: true });
  }

  rig() {
    return this.phase;
  }
}
