// King Vertex, the last bully. Three rounds, and every one of them is about
// hands. The Queen watches, and that does not help him.
import { ease, hop, mix, wrapAngle } from '../core/math.js';
import { FINALE, POUND } from './beats.js';
import { Foe, inDisc } from './foe.js';
import { startFinale, tickFinale } from './finale.js';
import { farewell } from './royalShots.js';
import { startSling } from './pip.js';
import { pickUp } from './hands.js';

const { sin, cos, atan2, hypot, abs, min, max, PI } = Math;

// What he does, in order. A round loops until its share of health is gone, and
// no opening is worth more than FILL, so everybody gets to see every move.
const PLAN = {
  1: ['lane', 'slam', 'lane'],
  2: ['tantrum', 'pair', 'spin', 'slam'],
  3: ['loose', 'tantrum', 'spin', 'slam'],
};
const REACH = 9.4;
const HP = 54;
const FILL = 6;
const OPEN = new Set(['recover', 'stun', 'reel', 'dizzy', 'sob']);

// Seconds from the last sling to the twinkle.
const AWAY = 2.5;

export class Bruiser extends Foe {
  constructor(o) {
    super({
      kind: 'bruiser', title: 'King Vertex', boss: true, big: true, hp: HP, r: 1.35, h: 3.7, aimY: 2.1, scale: 1.3, sight: 12,
      weight: 60, pay: 0, arena: 11,
      extra: { stage: true, side: 1, reach: 0, both: false, fists: [true, true], strain: 0, crown: true },
    }, o);
    this.round = 1;
    this.step = 0;
    this.taken = 0;
    this.fists = [-1, 1].map((side) => ({ side, on: false, phase: 'home', age: 0, x: 0, y: 0, z: 0, yaw: 0, r: 0.8 }));
    this.go('taunt', 1);
  }

  get lady() {
    return this.wife?.dead ? null : this.wife;
  }

  // Which way she is, from where his face points.
  glance() {
    const q = this.lady;
    this.extra.look = q ? max(-1.1, min(1.1, wrapAngle(this.toward(q) - this.yaw))) : 0;
  }

  get open() {
    return OPEN.has(this.phase);
  }

  go(phase, time) {
    if (!OPEN.has(phase)) this.taken = 0;
    super.go(phase, time);
  }

  // Fists up. Only a tired, dizzy or stunned Bruiser can be hurt.
  guard(s, b) {
    return !this.open && b.kind !== 'throw';
  }

  stomp() {
    return this.phase === 'dizzy' || this.phase === 'sob' ? { height: 3, power: 0 } : { height: 2.2, power: 0 };
  }

  settle(s) {
    if (this.phase === 'blast') return false;
    // The arena rim holds him, whatever he does.
    const dx = this.x - this.home.x;
    const dz = this.z - this.home.z;
    const d = hypot(dx, dz);
    const rim = this.arena - 1.6;
    if (d > rim) {
      this.x = this.home.x + dx / d * rim;
      this.z = this.home.z + dz / d * rim;
      return true;
    }
    return s && false;
  }

  hit(s, b) {
    // Rounds end on their own beat, so no single blow skips one.
    const floorHp = HP / 3 * (3 - this.round);
    const dmg = min(b.dmg, max(0, this.hp - floorHp));
    if (this.dead || this.phase === 'last' || this.phase === 'rip' || this.phase === 'roar' || this.phase === 'meek' || this.phase === 'blast') return null;
    const out = super.hit(s, { ...b, dmg, push: 0 });
    if (out !== 'hit' || this.dead) return out;
    this.taken += dmg;
    if (this.hp <= floorHp) this.turnPage(s);
    else if (this.open && this.taken >= FILL) this.shrug(s);
    return out;
  }

  die(s, b) {
    if (this.finished) super.die(s, b);
    else {
      this.hp = 0;
      this.turnPage(s);
    }
  }

  // Enough. Arms out, chest up, guard back.
  shrug(s) {
    this.extra.reach = 0;
    this.go('shrug', 0.62);
    s.emit({ type: 'shrug', kind: 'bruiser', x: this.x, y: this.y, z: this.z });
    s.cheer('cheer');
  }

  on_shrug() {
    if (this.p >= 1) this.go('walk', 0.25);
  }

  turnPage(s) {
    this.extra.reach = 0;
    this.extra.both = false;
    this.y = this.home.y;
    s.clearShots();
    if (this.round < 3) {
      this.round++;
      this.step = 0;
      // First she tells him what she thinks of that.
      if (this.lady) {
        this.lady.do(s, 'scold');
        this.go('meek', 1.7);
      } else this.rouse();
      s.emit({ type: 'bossPhase', x: this.x, y: this.y + 2, z: this.z, power: this.round });
      s.cheer('ooh', 1.5);
    } else this.lastStand(s);
  }

  rouse() {
    this.go(this.round === 3 ? 'rip' : 'roar', this.round === 3 ? 3 : 1.7);
  }

  on_meek(s, dt, h) {
    this.turn(this.toward(h), 2, dt);
    this.glance();
    if (this.p < 1) return;
    if (s.boss === this) this.rouse();
    else this.enter(s);
  }

  next(s) {
    const plan = PLAN[this.round];
    const act = plan[this.step++ % plan.length];
    this.act = act;
    const quick = [0, 1, 1.16, 1.24][this.round];
    this.mode = act === 'pair' ? 'lane' : act;
    if (act === 'lane' || act === 'pair') {
      this.extra.side = act === 'pair' ? -1 : this.extra.side * -1;
      this.swings = act === 'pair' ? 2 : 1;
      this.tell(s, 1.05 / quick, this.mode);
    } else if (act === 'slam') {
      this.tell(s, 0.62 / quick, this.mode);
    } else if (act === 'spin') {
      this.tell(s, 1.05 / quick, this.mode);
    } else if (act === 'tantrum') {
      this.pounds = 0;
      this.go('tantrum', this.round === 3 ? 3.7 : 4.2);
      s.emit({ type: 'tantrum', who: 'king', kind: 'bruiser', x: this.x, y: this.y, z: this.z, power: this.round });
    } else {
      this.go('loose', 5.2);
      this.volley = 0;
    }
  }

  think(s, dt) {
    const h = s.hero;
    if (this.phase === 'taunt') {
      this.wife ??= s.foes.find((f) => f.kind === 'queen' && f.gap(this) < 30) || null;
      const q = this.lady;
      this.glance();
      // Half turned towards her, so that everybody can see what it does to him.
      this.turn(q ? this.toward(q) + 1.75 : this.toward(h), 3, dt);
      if (this.gap(h) < this.sight && abs(h.y - this.y) < 1.5 && h.state !== 'fly') {
        this.awake = true;
        if (q) {
          q.awake = true;
          q.do(s, 'point');
          this.go('meek', 1.2);
        } else this.enter(s);
      }
      return;
    }
    this.moveFists(s, dt);
    this[`on_${this.phase}`]?.(s, dt, h);
  }

  enter(s) {
    this.go('roar', 1.9);
    s.emit({ type: 'roar', kind: 'bruiser', x: this.x, y: this.y, z: this.z });
    s.startBoss(this);
    s.cheer('cheer');
  }

  // Flat on his tummy, and the whole ring has to jump.
  on_tantrum(s, dt, h) {
    const { count, at } = POUND;
    if (this.pounds < count && this.p >= (this.pounds + at) / count) {
      this.pounds++;
      const x = this.x + sin(this.yaw) * 1.6;
      const z = this.z + cos(this.yaw) * 1.6;
      s.emit({ type: 'slam', kind: 'bruiser', x, y: this.y, z, power: 2 });
      if (inDisc(h, x, this.y, z, 2.6)) s.blow(this, { push: 10, clap: false });
      s.wave(x, this.y, z, 14, 8.6, this);
    }
    if (this.p >= 1) {
      this.go('sob', 2.6);
      s.emit({ type: 'cry', who: 'king', kind: 'bruiser', x: this.x, y: this.y + 1, z: this.z });
      s.cheer('ooh', 1.6);
    }
  }

  on_sob() {
    if (this.p >= 1) this.go('walk', 0.4);
  }

  on_roar(s, dt, h) {
    this.turn(this.toward(h), 3, dt);
    if (this.p >= 1) this.go('walk', 0.7);
  }

  on_rip(s, dt, h) {
    this.turn(this.toward(h), 3, dt);
    // Left first. The right one he has to bite off.
    this.fists.forEach((f, i) => {
      if (f.on || this.p < (i ? 0.89 : 0.7)) return;
      f.on = true;
      this.extra.fists[i] = false;
      this.fistHome(f, 1);
      s.emit({ type: 'fistOff', x: f.x, y: f.y, z: f.z });
    });
    if (this.p >= 1) this.go('walk', 0.5);
  }

  on_walk(s, dt, h) {
    const gap = this.gap(h);
    this.turn(this.toward(h), 3.4, dt);
    if (gap > 4.6) {
      const v = [0, 2.3, 2.9, 3.4][this.round] * dt;
      this.x += sin(this.yaw) * v;
      this.z += cos(this.yaw) * v;
      this.move = 1;
    }
    // One thing at a time: nothing new while a fist is still out hunting.
    if (this.p >= 1 && h.hp > 0 && h.state !== 'dead' && !this.hunting) this.next(s);
  }

  get hunting() {
    return this.fists.some((f) => f.on && f.phase !== 'home' && f.phase !== 'held');
  }

  on_wind(s, dt, h) {
    const { mode } = this;
    if (mode === 'lane') {
      if (this.p < 0.68) this.turn(this.toward(h), 5, dt);
      else if (!this.locked) {
        this.locked = true;
        s.emit({ type: 'lock', kind: 'bruiser', x: this.x, y: this.y, z: this.z });
      }
      if (this.p >= 1) {
        this.locked = false;
        this.go('punch', 0.72);
        this.extra.reach = 0;
        this.struck = false;
        s.emit({ type: 'strike', kind: 'bruiser', x: this.x, y: this.y, z: this.z, yaw: this.yaw });
      }
    } else if (mode === 'slam') {
      this.turn(this.toward(h), 6, dt);
      if (this.p >= 1) {
        const a = this.toward(h);
        const d = min(8, max(1.4, this.gap(h)));
        this.leap = { x: this.x, z: this.z, tx: this.x + sin(a) * d, tz: this.z + cos(a) * d };
        this.go('leap', 0.86);
        this.mode = 'leap';
        s.emit({ type: 'jump', kind: 'bruiser', x: this.x, y: this.y, z: this.z });
      }
    } else {
      this.turn(this.toward(h), 4, dt);
      if (this.p >= 1) {
        const a = this.toward(h);
        this.vx = sin(a) * 6;
        this.vz = cos(a) * 6;
        this.go('spin', this.round === 3 ? 2.6 : 3);
        s.emit({ type: 'spin', x: this.x, y: this.y, z: this.z });
      }
    }
  }

  // Where the glove is right now: down the lane, a little to one side.
  glove(reach = this.extra.reach) {
    const s = sin(this.yaw);
    const c = cos(this.yaw);
    const side = this.extra.side * 1.365;
    return { x: this.x + c * side + s * reach, y: this.y + 1.235, z: this.z - s * side + c * reach };
  }

  on_punch(s, dt, h) {
    const before = this.extra.reach;
    // Out like a jack-in-the-box, a long wobble, then slowly home.
    this.extra.reach = REACH * ease(this.age / 0.19);
    if (!this.struck && this.age < 0.24) {
      for (let r = before; r <= this.extra.reach + 0.01; r += 0.5) {
        const g = this.glove(r);
        if (hypot(g.x - h.x, g.z - h.z) < 1.18 && h.y < this.y + 1.95) {
          this.struck = true;
          if (s.blow(this, { push: 11, at: g }) === 'caught') return;
          break;
        }
      }
    }
    if (this.p >= 1) {
      this.swings--;
      if (this.swings > 0) {
        this.extra.side *= -1;
        this.extra.reach = 0;
        this.tell(s, 0.52, 'lane');
      } else this.go('reel', this.round === 1 ? 1.7 : 1.4);
    }
  }

  // Reeling the spring back in. This is the opening.
  on_reel() {
    this.extra.reach = REACH * (1 - ease((this.p - 0.35) / 0.65));
    if (this.p >= 1) {
      this.extra.reach = 0;
      this.go('walk', 0.45);
    }
  }

  on_leap(s, dt, h) {
    const l = this.leap;
    if (this.p < 0.5) {
      // He steers while he rises, then commits.
      const k = min(1, dt * 5);
      l.tx = mix(l.tx, h.x, k);
      l.tz = mix(l.tz, h.z, k);
    }
    this.x = mix(l.x, l.tx, ease(this.p));
    this.z = mix(l.z, l.tz, ease(this.p));
    this.y = this.home.y + 4.6 * hop(this.p) ** 0.8;
    if (this.settle()) {
      l.tx = this.x;
      l.tz = this.z;
    }
    if (this.p < 1) return;
    this.y = this.home.y;
    s.emit({ type: 'slam', kind: 'bruiser', x: this.x, y: this.y, z: this.z, power: 3 });
    this.rings = this.round;
    this.go('slam', 0.34 + 0.5 * (this.rings - 1));
    if (inDisc(h, this.x, this.y, this.z, 2.4) && s.blow(this, { push: 11 }) === 'caught') return;
    s.wave(this.x, this.y, this.z, 14, 8.6, this);
    this.rings--;
  }

  on_slam(s) {
    const done = this.round - this.rings;
    if (this.rings > 0 && this.age > 0.5 * done) {
      s.wave(this.x, this.y, this.z, 14, 8.6, this);
      s.emit({ type: 'wave', x: this.x, y: this.y, z: this.z, power: done });
      this.rings--;
    }
    if (this.p >= 1) this.go('recover', this.round === 1 ? 1.7 : 1.3);
  }

  on_spin(s, dt, h) {
    const a = this.toward(h);
    const pull = this.round === 3 ? 15 : 11;
    this.vx += sin(a) * pull * dt;
    this.vz += cos(a) * pull * dt;
    const v = hypot(this.vx, this.vz);
    const top = this.round === 3 ? 7.4 : 6.4;
    if (v > top) {
      this.vx *= top / v;
      this.vz *= top / v;
    }
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    const dx = this.x - this.home.x;
    const dz = this.z - this.home.z;
    const d = hypot(dx, dz);
    if (d > this.arena - 1.7) {
      const out = (this.vx * dx + this.vz * dz) / d;
      if (out > 0) {
        this.vx -= 1.9 * out * dx / d;
        this.vz -= 1.9 * out * dz / d;
        s.emit({ type: 'rope', kind: 'bruiser', x: this.x + 1.2 * dx / d, y: this.y + 1, z: this.z + 1.2 * dz / d, power: 6 + out });
      }
    }
    if (this.gap(h) < 2.15 && h.y < this.y + 1.7 && s.blow(this, { push: 11 }) === 'caught') return;
    if (this.p >= 1) {
      this.vx = this.vz = 0;
      this.go('dizzy', this.round === 3 ? 2.5 : 3);
      s.emit({ type: 'topple', x: this.x, y: this.y, z: this.z });
      s.cheer('ooh', 1.3);
    }
  }

  on_dizzy() {
    if (this.p >= 1) this.go('walk', 0.4);
  }

  on_recover() {
    if (this.p >= 1) this.go('walk', 0.5);
  }

  on_stun() {
    this.extra.reach = max(0, this.extra.reach - 0.06);
    if (this.p >= 1) {
      this.extra.reach = 0;
      this.go('walk', 0.4);
    }
  }

  stun(s, time = 2.5) {
    this.y = this.home.y;
    super.stun(s, time);
    s.cheer('ooh', 1.3);
  }

  // Round three. The fists hunt on their own and he conducts.
  on_loose(s, dt, h) {
    this.turn(this.toward(h), 3, dt);
    const due = 0.35 + this.volley * 1.12;
    if (this.volley < 4 && this.age > due) {
      const f = this.fists[this.volley % 2];
      if (f.phase === 'home' && f.on) {
        f.phase = 'aim';
        f.age = 0;
        s.emit({ type: 'fistOut', x: f.x, y: f.y, z: f.z });
      }
      this.volley++;
    }
    if (this.p >= 1 && !this.hunting) this.go('recover', 1.3);
  }

  fistHome(f, k) {
    const s = sin(this.yaw);
    const c = cos(this.yaw);
    const t = this.age * 2.2 + f.side;
    const x = this.x + c * f.side * 2.2 + s * 0.6;
    const z = this.z - s * f.side * 2.2 + c * 0.6;
    f.x = mix(f.x, x, k);
    f.y = mix(f.y, this.y + 1.9 + 0.2 * sin(t), k);
    f.z = mix(f.z, z, k);
    f.yaw = this.yaw;
  }

  moveFists(s, dt) {
    const h = s.hero;
    for (const f of this.fists) {
      if (!f.on) continue;
      f.age += dt;
      if (f.phase === 'home') this.fistHome(f, min(1, dt * 9));
      else if (f.phase === 'aim') {
        const a = atan2(h.x - f.x, h.z - f.z);
        if (f.age < 0.55) f.yaw += wrapAngle(a - f.yaw) * min(1, dt * 12);
        f.y = mix(f.y, this.home.y + 1.05, min(1, dt * 7));
        f.x -= sin(f.yaw) * dt * 0.9;
        f.z -= cos(f.yaw) * dt * 0.9;
        if (f.age > 0.8) {
          f.phase = 'dash';
          f.age = 0;
          f.went = 0;
          s.emit({ type: 'strike', kind: 'fist', x: f.x, y: f.y, z: f.z, yaw: f.yaw });
        }
      } else if (f.phase === 'dash') {
        const v = 17 * dt;
        f.x += sin(f.yaw) * v;
        f.z += cos(f.yaw) * v;
        f.went += v;
        if (hypot(f.x - h.x, f.z - h.z) < 1.1 && h.y < f.y + 0.7 && h.y > f.y - 1.9) {
          const r = s.blow(this, { push: 10, at: f, silent: true });
          if (r === 'caught') {
            f.phase = 'held';
            pickUp(s, { kind: 'fist', foe: f, wide: 0.62 }, f);
            continue;
          }
          if (r === 'hurt') f.phase = 'back';
        }
        if (f.went > 13) f.phase = 'back';
        if (f.phase === 'back') f.age = 0;
      } else if (f.phase === 'back') {
        this.fistHome(f, min(1, dt * (1.5 + f.age * 6)));
        if (f.age > 0.9) {
          f.phase = 'home';
          s.emit({ type: 'fistBack', x: f.x, y: f.y, z: f.z });
        }
      }
    }
  }

  // Returned to sender.
  fistReturn(f) {
    f.phase = 'back';
    f.age = 0;
  }

  // Everybody grabs everybody.
  lastStand(s) {
    const h = s.hero;
    this.go('last', 1);
    this.hp = 0;
    this.extra.fists = [true, true];
    this.extra.strain = 0;
    for (const f of this.fists) f.on = false;
    if (h.carry) h.carry = null;
    const { x, z } = this.home;
    this.x = x;
    this.y = this.home.y;
    this.z = z - 3.4;
    this.yaw = 0;
    const from = { x, y: this.home.y, z: z + 2.6 };
    Object.assign(h, { x: from.x, y: from.y, z: from.z, yaw: PI, vx: 0, vy: 0, vz: 0, inv: 0 });
    h.state = 'ground';
    const fist = (side) => ({ x: x + side * 1.15, y: this.home.y + 1.35, z: z + 0.4 });
    this.duel = {
      x: from.x, y: from.y, z: from.z, dx: 0, dz: -1, posts: [fist(-1), fist(1)], duel: true,
      to: { x, y: this.home.y, z: z - 8.4 }, arc: 1.1, time: 0.5, back: 3.6,
      release: () => {
        this.finished = true;
        s.later(0.2, () => {
          s.freeze = 0.3;
          this.launchOff(s);
        });
      },
    };
    startSling(s, this.duel);
    this.lady?.do(s, 'aghast');
    s.cheer('ooh', 99);
    s.emit({ type: 'tugStart', x: this.x, y: this.y + 2, z: this.z });
    s.snapCamera();
  }

  on_last(s) {
    const h = s.hero;
    this.extra.strain = h.state === 'sling' ? h.stretch : this.extra.strain;
    this.extra.reach = 3.1 + 0.5 * this.extra.strain;
  }

  // His own springs throw him through the royal box and over the horizon. The
  // crown was never his size and stays behind.
  launchOff(s) {
    const q = this.lady;
    const { home } = this;
    this.ghost = true;
    this.awake = false;
    this.fled = { x: this.x, y: home.y, z: this.z, tx: q?.x ?? this.x, ty: (q?.y ?? home.y) + 1.2, tz: q ? q.z + 1.6 : this.z - 8, size: this.scale };
    this.go('blast', AWAY);
    s.hero.inv = AWAY + 1;
    const moment = q && s.course.oom ? startFinale(s, this) : farewell(this);
    s.kos++;
    s.emit({ type: 'bossKO', kind: 'bruiser', x: this.x, y: home.y + 1.6, z: this.z, yaw: PI, power: 2, moment });
  }

  on_blast(s) {
    if (this.exit) {
      tickFinale(s, this);
      return;
    }
    const { x, y, z, tx, ty, tz, size } = this.fled;
    const { p, home } = this;
    const q = this.lady;
    const near = 0.17;
    this.yaw = 0;
    if (p < near) {
      const u = p / near;
      this.x = mix(x, tx, u);
      this.y = mix(y, ty, u) + 1.4 * sin(PI * u);
      this.z = mix(z, tz, u);
      return;
    }
    if (q && q.phase !== 'gone') {
      q.sweep(s);
      s.emit({ type: 'blastOff', who: 'king', kind: 'bruiser', x: tx, y: ty, z: tz, power: 2 });
    }
    // Past the castle, not into it. Shrinking does the last three hundred metres.
    const u = (p - near) / (1 - near);
    this.x = tx - 34 * u;
    this.y = ty + 33 * u ** 0.8;
    this.z = tz - 3 * u;
    this.scale = size * (1 - 0.9 * u ** 0.6);
    // Together at last.
    if (q) {
      const k = this.scale / size;
      Object.assign(q, { x: this.x + 0.6 * k, y: this.y + 1.9 * k, z: this.z - 1.7 * k, yaw: this.age * 6, scale: q.size * k });
    }
    if (p < 1) return;
    s.emit({ type: 'twinkle', who: 'king', x: this.x, y: this.y, z: this.z, power: 2, groundY: home.y });
    this.dead = true;
    if (q) q.dead = true;
    if ((s.course.rules?.kind || 'journey') === 'journey') s.crownFalls({ x: home.x, y: home.y + 7, z: home.z - 6 });
  }

  rig() {
    switch (this.phase) {
      case 'taunt':
        return this.lady ? 'adore' : 'taunt';
      case 'walk':
        return 'idle';
      case 'reel':
        return 'recover';
      case 'dizzy':
        return 'recover';
      case 'shrug':
        return 'roar';
      case 'last':
        return 'tug';
      case 'blast':
        // In her lap, waiting for it.
        return this.exit && this.age > FINALE.bump && this.age < FINALE.sneeze ? 'meek' : 'blast';
      default:
        return this.phase;
    }
  }

  marks(m) {
    if (this.phase === 'wind' && this.mode === 'lane') {
      const g = this.glove(0.2);
      m.lane(g.x, this.y, g.z, this.yaw, REACH + 0.7, 1.9, { p: this.p, locked: this.p > 0.68 });
    }
    if (this.phase === 'leap') m.disc(this.leap.tx, this.y0 ?? this.home.y, this.leap.tz, 2.5, { p: this.p, locked: this.p > 0.5 });
    for (const f of this.fists) {
      if (f.on && f.phase === 'aim') m.lane(f.x, this.home.y, f.z, f.yaw, 13, 1.6, { p: min(1, f.age / 0.8), locked: f.age > 0.55 });
    }
  }
}
