// GUZZLER, side boss of the drain. An anglerfish of red iron who wants everything: he sleeps in the dark with his lamp out, and whoever walks
// to the warm light walks to him. He cannot be punched (it tickles). He eats.
//   a soaked sponge   swells him by a third. After the third one he knows what comes, and he is afraid: he shakes, he holds his breath, and
//                     his seams go                                                                -> 'burst'
//   a dry one         sticks in his throat: he coughs, and the amber pins of his jaw rattle, half out, at both sides. Two fists each and the jaw
//                     falls off, one side for each dry sponge: nothing to suck with, he hides behind his fins                   -> 'friend'
//   What he finds on the floor by himself is only a snack: it fills him for a moment. Only what Pip has had in his hands counts.
// Tricks by stage: 0 sucks, mouth always open · from 1 on he shuts his mouth in between, burps three blobs, and jumps: a ring along the floor
// that wrings every sponge lying about, and the one in your hands too unless you jump with it.
// The surprise: with the second sponge he swallows his own lamp. It is pitch dark, and the monster of the pit is afraid of the dark. He whimpers until
// the lamp comes up again (phase 'dark', 3.4 s, mouth wide open).
//   guzzler(k, at, { pit: { x, z, r, y }, blocks: () => [block] })     block: see parts/drain/blocks-play.js
//   extra.full 0..1 how fat   extra.open 0..1 mouth   extra.suck 0..1   extra.lamp { x, y, z, on }   extra.blobs [{ from, to, t, time }]   extra.jaw false = off
// Events: dark swell gulp { n 1..3, 0: a snack or the hero } cough burp flop snore wake
import { Bully, inDisc } from './kit.js';

const { sin, cos, hypot, min, max, PI, exp } = Math;
const SUCK = 2.9;
const DARK = 3.4;
const FEAR = 3;
const REACH = 17;

export class Guzzler extends Bully {
  constructor(k, at, o) {
    const pin = (a) => ({ at: a, wide: 1.0, hp: 3, open: () => this.phase === 'stun' });
    super(
      k,
      {
        kind: 'guzzler',
        body: 'guzzler',
        stand: 'bomb',
        big: true,
        boss: true,
        patience: 99,
        hp: 9,
        r: 2.1,
        h: 3.3,
        aimY: 1.75,
        sight: 9.5,
        weight: 40,
        fixed: true,
        pay: 12,
        size: 1.7,
        gawk: 3.6,
        stays: true,
        mounts: { right: pin(-PI / 2 + 0.25), left: pin(PI / 2 - 0.25) },
      },
      at,
      o,
    );
    this.stage = 0;
    this.turn_ = 0;
    this.fed = 0;
    this.snack = 0;
    this.tickled = -9;
    this.laughed = -1;
    this.boo = false;
    Object.assign(this.extra, {
      full: 0,
      open: 0.15,
      suck: 0,
      jaw: true,
      stage: 0,
      asleep: true,
      lamp: { x: at[0], y: at[1] + 2.2, z: at[2] + 4, on: 1, vx: 0, vz: 0 },
      blobs: [0, 1, 2].map(() => ({ from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0 }, t: 9, time: 1 })),
    });
  }
  get feeling() {
    return false;
  }
  get numb() {
    return true;
  } // no feelings but his own: everything here is timed by himself
  get inPit() {
    const h = this.L.s.hero;
    const p = this.pit;
    return h.y < p.y + 9 && h.y > p.y - 3 && hypot(h.x - p.x, h.z - p.z) < p.r + 1;
  }
  get mouth() {
    const m = (this.maw ??= { x: 0, y: 0, z: 0 });
    m.x = this.x + sin(this.yaw) * 1.9;
    m.y = this.y + 0.9;
    m.z = this.z + cos(this.yaw) * 1.9;
    return m;
  }
  // Open enough for something to fly in?
  get gapes() {
    return this.phase === 'dark' || this.stage === 0
      ? this.phase !== 'ouch' && this.phase !== 'stun'
      : this.phase === 'recover' || (this.mode === 'suck' && (this.phase === 'wind' || this.phase === 'strike'));
  }
  tick(s, dt) {
    this.beat = dt;
    const x = this.extra;
    const l = x.lamp;
    const home = 1.9 + (x.asleep ? 1.6 : 0);
    x.stage = this.stage;
    this.snack = max(0, this.snack - dt * 0.12);
    const fear = this.phase === 'swell' ? 0.25 + 0.45 * this.p * this.p + 0.04 * sin(this.age * 40) * this.p : 0;
    x.full += (this.fed / 3 + this.snack + fear - x.full) * min(1, dt * (fear ? 6 : 3));
    if (!this.dead) {
      // the lamp hangs from its rod and swings; asleep it sways low over the floor in front of him
      const t = this.L.time;
      const tx = this.x + sin(this.yaw) * home + sin(t * 1.1) * (x.asleep ? 1.3 : 0.35);
      const tz = this.z + cos(this.yaw) * home + cos(t * 0.8) * 0.35;
      const ty =
        this.y +
        (x.asleep ? 1.5 + 0.12 * sin(t * 2.2) : 3.6 + x.full * 0.8 + (this.phase === 'wind' ? 0.4 * this.p : 0));
      l.vx += ((tx - l.x) * 30 - l.vx * 4) * dt;
      l.vz += ((tz - l.z) * 30 - l.vz * 4) * dt;
      l.x += l.vx * dt;
      l.z += l.vz * dt;
      l.y += (ty - l.y) * (1 - exp(-3.5 * dt));
      l.on =
        this.phase === 'dark'
          ? this.age < DARK - 0.5
            ? max(0, 1 - this.age * 5)
            : (this.age * 9) % 1 > 0.5
              ? 0.9
              : 0.1
          : this.over
            ? 0.75
            : this.phase === 'stun'
              ? 0.35 + 0.3 * sin(t * 30)
              : 1;
    }
    for (const b of x.blobs)
      if (b.t < b.time) {
        b.t += dt;
        if (b.t >= b.time) {
          this.L.emit('plop', { ...b.to });
          if (inDisc(s.hero, b.to.x, b.to.y, b.to.z, 1.05)) s.blow(b.to, { push: 7, clap: false });
        }
      }
    super.tick(s, dt);
    const wide = this.over
      ? 0.2
      : this.phase === 'strike' && this.mode === 'suck'
        ? 1
        : this.phase === 'wind' && this.mode === 'suck'
          ? 0.3 + 0.7 * this.p
          : this.phase === 'stun'
            ? 0.75
            : this.gapes
              ? 0.5
              : 0.08;
    x.open += (wide - x.open) * min(1, dt * 9);
    if (this.phase !== 'strike') x.suck = max(0, x.suck - dt * 3);
  }
  sense(s) {
    if (this.awake) return true;
    if (this.phase !== 'idle') this.go('idle', 1);
    if ((this.zzz = (this.zzz ?? 0) - this.beat) < 0) {
      this.zzz = 3.1;
      if (this.inPit) this.L.emit('snore', { x: this.x, y: this.y + 2, z: this.z });
    }
    const h = s.hero;
    if (this.inPit && h.state === 'ground' && this.gap(h) < this.sight) this.wake(s);
    return false;
  }
  wake(s) {
    if (this.awake) return;
    this.awake = true;
    this.extra.asleep = false;
    this.go('notice', 1.3);
    this.L.emit('wake', { x: this.x, y: this.y + 3, z: this.z, foe: this });
    s.emit({ type: 'notice', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z, power: 2 });
  }
  settle(s, dt) {
    this.x = this.home.x;
    this.z = this.home.z;
    this.vx = this.vz = 0;
    if (this.phase === 'strike' && this.mode === 'flop') return;
    this.y += (this.home.y - this.y) * min(1, dt * 14);
  }
  on_notice() {
    if (this.p >= 1) {
      this.next = 0;
      this.go('rest', 0.5);
    }
  }
  on_idle(s, dt, h) {
    if (!this.inPit) {
      this.go('idle', 0.6);
      return;
    }
    this.turn(max(-0.55, min(0.55, this.toward(h))), 1.6, dt);
    if (this.p < 1 || s.hero.state === 'dead') return;
    const plan = [['suck'], ['flop', 'burp', 'suck'], ['flop', 'suck', 'flop', 'burp']][min(2, this.stage)];
    const what = plan[this.turn_++ % plan.length];
    this.tell(s, { suck: 1.1, burp: 1.0, flop: 1.0 }[what], what);
    if (what === 'burp')
      this.extra.blobs.forEach((b, i) => {
        b.t = 9;
        b.slot = i - 1;
      });
  }
  on_wind(s, dt, h) {
    if (this.mode === 'suck') this.turn(max(-0.55, min(0.55, this.toward(h))), 2.2, dt);
    if (this.mode === 'burp' && this.p < 0.7) {
      const a = this.toward(h) + PI / 2;
      for (const b of this.extra.blobs) {
        b.to.x = h.x + sin(a) * 2.7 * b.slot;
        b.to.z = h.z + cos(a) * 2.7 * b.slot;
        b.to.y = this.y;
      }
    }
    if (this.p < 1) return;
    this.go('strike', { suck: SUCK, burp: 0.5, flop: 0.62 }[this.mode]);
    if (this.mode === 'burp') {
      const m = this.mouth;
      for (const b of this.extra.blobs) {
        Object.assign(b.from, { x: m.x, y: m.y + 0.6, z: m.z });
        b.time = 0.75 + 0.12 * (b.slot + 1);
        b.t = 0;
      }
      this.L.emit('burp', { ...m, yaw: this.yaw });
    }
    if (this.mode === 'suck') this.L.emit('suck', { ...this.mouth, time: SUCK });
  }
  on_strike(s, dt, h) {
    if (this.mode === 'suck') {
      const x = this.extra;
      const m = this.mouth;
      x.suck = min(1, this.age / 0.4) * min(1, (1 - this.p) * 5);
      this.turn(max(-0.55, min(0.55, this.toward(h))), 0.8, dt);
      const pull = (o, v) => {
        const dx = m.x - o.x;
        const dz = m.z - o.z;
        const d = hypot(dx, dz) || 1;
        if (d > REACH) return d;
        const k = min(d, v * x.suck * dt * (0.55 + 0.45 * (1 - d / REACH))) / d;
        o.x += dx * k;
        o.z += dz * k;
        return d;
      };
      if (
        this.inPit &&
        h.y < this.y + 2.6 &&
        (h.state === 'ground' || h.state === 'air') &&
        !h.floor?.move /* whoever stands in the bubble is out of it */
      ) {
        const d = pull(h, 3.4 + this.stage * 0.8);
        if (d < 1.25 && h.inv <= 0) {
          this.L.emit('gulp', { ...m, n: 0, hero: true });
          s.blow(m, { push: 15, clap: false });
          this.go('recover', 1.6);
          return;
        }
      }
      for (const b of this.blocks())
        if (b.mode === 'loose') {
          b.pulled = 0.2;
          const d = pull(b, 6.5);
          if (d < 1.0) {
            this.eat(s, b);
            return;
          }
        }
      if (this.p >= 1) this.go('recover', 1.5);
      return;
    }
    if (this.mode === 'flop') {
      const u = this.p;
      this.y = this.home.y + 2.4 * 4 * u * (1 - u);
      if (u < 1) return;
      this.y = this.home.y;
      this.L.emit('flop', { x: this.x, y: this.y, z: this.z, power: 2 });
      s.wave(this.x, this.y, this.z, 20, 8.5, this);
      for (const b of this.blocks())
        if (b.mode === 'loose' || b.mode === 'held') b.shake?.(hypot(b.x - this.x, b.z - this.z) / 8.5);
    }
    if (this.p >= 1) this.go('recover', this.mode === 'flop' ? 1.9 : 1.2);
  }
  on_recover() {
    if (this.p >= 1) {
      this.mode = '';
      this.go('rest', max(0.5, 1.1 - this.stage * 0.2));
    }
  }
  on_laugh() {
    if (this.p >= 1) this.go('rest', 0.5);
  }
  on_ouch() {
    if (this.p >= 1) {
      if (this.fed >= 3) {
        this.go('swell', FEAR);
        this.L.emit('swell', { x: this.x, y: this.y + 1.5, z: this.z, time: FEAR });
      } else if (this.fed === 2 && !this.boo) {
        this.boo = true;
        this.mode = '';
        this.go('dark', DARK);
        this.L.emit('dark', { x: this.x, y: this.y + 2, z: this.z, time: DARK });
      } else this.go('rest', 0.6);
    }
  }
  on_dark() {
    if (this.p >= 1) {
      this.L.emit('burp', { ...this.mouth, lamp: true });
      this.go('rest', 0.9);
    }
  }
  on_swell() {
    if (this.p >= 1) {
      this.beaten = true;
      this.L.flags.guzzler = 'burst';
      this.die(this.L.s, { yaw: this.yaw + PI, dmg: 9, fell: true });
    }
  }
  on_stun(s, dt, h) {
    if (this.p < 1) return;
    const b = this.throat;
    this.throat = null;
    if (b) {
      const m = this.mouth;
      const a = this.toward(h);
      const d = min(9, this.gap(h) + 1.5);
      b.spit(m, { x: this.x + sin(a) * d, z: this.z + cos(a) * d });
      this.L.emit('burp', { ...m, dry: true });
    }
    this.go('recover', 0.9);
  }
  // Something has reached his mouth.
  eat(s, b) {
    if (this.phase === 'ouch' || this.phase === 'stun' || this.phase === 'swell' || this.doomed) return;
    if (this.phase === 'dark' && b.w <= 0.6) {
      b.mode = 'loose';
      return;
    }
    b.mode = 'eaten';
    b.gone = 0;
    const m = this.mouth;
    if (b.w > 0.6 && !b.mine) {
      this.snack = 0.22;
      this.flash = 0.6;
      this.go('recover', 1.5);
      this.L.emit('gulp', { ...m, n: 0, snack: true });
      return;
    }
    b.mine = false;
    if (b.w > 0.6) {
      this.fed++;
      this.stage = max(this.stage, this.fed);
      this.turn_ = 0;
      this.extra.dents = this.fed / 3;
      this.flash = 1;
      b.mode = 'eaten';
      this.mode = 'gulp';
      this.go('ouch', 1.2);
      s.freeze = max(s.freeze, 0.08);
      this.L.emit('gulp', { ...m, n: this.fed });
    } else {
      b.mode = 'throat';
      this.throat = b;
      this.mode = 'cough';
      this.go('stun', 4.5);
      this.L.emit('cough', { ...m });
    }
  }
  hit(s, b) {
    if (this.dead || this.ghost || this.over) return null;
    if (b.kind === 'throw') {
      const o = this.blocks().find((q) => q.mode === 'flown' && hypot(q.x - b.x, q.z - b.z) < 1.2);
      if (!o) return null;
      this.wake(s);
      if (this.gapes) {
        this.eat(s, o);
        return 'hit';
      }
      this.L.emit('boing', { x: b.x, y: b.y, z: b.z, power: 0.5 });
      return 'clink';
    }
    if (!this.awake) {
      this.wake(s);
      this.flash = 0.6;
      s.emit({ type: 'hit', kind: this.kind, x: b.x, y: b.y, z: b.z, yaw: b.yaw, power: 1 });
      return 'hit';
    }
    if (this.phase === 'stun') {
      const m = this.mountAt(b) ?? null;
      if (m) return super.hit(s, { ...b, mount: m, push: 0 });
    }
    // It tickles. Once per sponge he laughs at it; who goes on tickling gets sucked in.
    this.flash = 0.35;
    this.L.emit('boing', { x: b.x, y: b.y, z: b.z, power: 0.4, tickle: true });
    s.freeze = max(s.freeze, 0.02);
    if (this.phase !== 'idle' && this.phase !== 'rest') return 'hit';
    if (this.laughed !== this.stage) {
      this.laughed = this.stage;
      this.tickled = this.L.time;
      this.go('laugh', 1.1);
      s.emit({ type: 'laugh', kind: this.kind, x: this.x, y: this.y + 3, z: this.z });
    } else if (this.L.time - this.tickled > 0.5) {
      this.tickled = this.L.time;
      this.tell(s, 0.7, 'suck');
    }
    return 'hit';
  }
  // One pin gone: half his jaw hangs, and the shock blows the sponge out. The other side needs a second one, and from now on
  // he jumps and burps as after a meal.
  onHalf() {
    this.stage = max(1, this.stage);
    this.turn_ = 0;
    this.time = this.age + 0.7;
    return 'stay';
  }
  flinch() {}
  stun() {}
  onOver(s, how) {
    this.L.flags.guzzler = how;
    this.extra.jaw = how !== 'friend';
    if (this.throat) this.throat.mode = 'loose';
    this.throat = null;
    this.mode = '';
    this.L.emit('guzzler', { how, x: this.x, y: this.y + 1, z: this.z });
  }
  marks(m) {
    if (this.phase === 'wind' && this.mode === 'burp')
      for (const b of this.extra.blobs) m.disc(b.to.x, this.y, b.to.z, 1.3, { p: this.p, locked: this.p > 0.7 });
    if (this.phase !== 'wind')
      for (const b of this.extra.blobs) if (b.t < b.time) m.disc(b.to.x, this.y, b.to.z, 1.3, { p: 1, locked: true });
    if (this.phase === 'wind' && this.mode === 'suck') m.lane(this.x, this.y, this.z, this.yaw, 9, 3.4, { p: this.p });
    if (this.phase === 'wind' && this.mode === 'flop')
      m.disc(this.x, this.y, this.z, 3.4, { p: this.p, locked: this.p > 0.6 });
  }
}
export const guzzler = (k, at, o) => new Guzzler(k, at, o);
