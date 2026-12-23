// The regulars. Each has one move. The first time you meet him it is slow and
// he is alone. From the second tier on he has learned another one.
import { clamp01, ease, hop, mix, wrapAngle } from '../../core/math.js';
import { HEIGHTS } from '../tuning.js';
import { Foe, inDisc, inLane } from './foe.js';
import { Solid, floorAt, rect, turned } from '../course/solids.js';
import { pickUp } from '../hero/hands.js';

const { sin, cos, atan2, hypot, abs, min, max, floor, PI } = Math;
const under = {};

const SKY = 1.2;
const DIVE = 1.05;

// A head on a spring. Asleep he is a trampoline. Awake he is a rude one.
export class Boing extends Foe {
  constructor(o) {
    super({ kind: 'boing', hp: 1, r: 0.52, h: 1.35, sight: 9, extra: { awake: false } }, o);
    if (o.sleep || o.line) this.go('sleep');
    if (o.line) {
      this.pay = 0;
      this.minor = true;
    }
    if (o.sleep) this.minor = true;
    this.extra.awake = !o.sleep;
  }

  stomp(s) {
    this.press = 0;
    if (!this.line) this.go('squash', 0.3);
    s.freeze = max(s.freeze, 0.02);
    return { height: this.lift ?? HEIGHTS.boing, power: 1, press: 0.13, low: 0.52 };
  }

  get light() {
    return !this.line && !this.sleep && this.scale < 1.3;
  }

  settle(s, dt) {
    if (!this.line && !this.sleep) super.settle(s, dt);
  }

  get lag() {
    return this.mode === 'sky' ? SKY : 0.29;
  }

  think(s, dt) {
    if (this.press !== undefined) {
      this.press += dt;
      if (this.press > 0.3) this.press = undefined;
    }
    if (this.line) return this.dance(s);
    if (this.sleep) {
      if (this.phase === 'squash' && this.p >= 1) this.go('sleep');
      return undefined;
    }
    const h = s.hero;
    if (!this.sense(s) && this.phase !== 'notice') return undefined;
    if (this.phase === 'squash') {
      if (this.p >= 1) this.go('rest', 0.7);
    } else if (this.phase === 'notice' || this.phase === 'rest' || this.phase === 'idle') {
      this.turn(this.toward(h), 9, dt);
      if (this.p >= 1 && this.floor && this.gap(h) < this.sight + 4 && s.mayAttack(this)) {
        const sky = this.second(s);
        this.tell(s, 0.6 / this.quick, sky ? 'sky' : '');
      }
    } else if (this.phase === 'wind') {
      this.turn(this.toward(h), 9, dt);
      if (this.p >= 1) this.spring(s);
    } else if (this.phase === 'strike') this.hopOver(s, dt);
    else if (this.phase === 'recover' && this.p >= 1) this.go('rest', 0.5 / this.quick);
    return undefined;
  }

  spring(s) {
    const h = s.hero;
    if (this.mode === 'sky') {
      this.jump = { x: this.x, y: this.y, z: this.z, tx: this.x, tz: this.z, locked: false };
      this.go('strike', SKY);
      s.emit({ type: 'hop', kind: 'boing', x: this.x, y: this.y, z: this.z, power: 2 });
      return;
    }
    const reach = min(this.reach ?? 3, this.gap(h));
    const yaw = this.toward(h);
    let d = reach;
    // Never hop into the drop.
    while (d > 0.2 && !(floorAt(s.solids, this.x + sin(yaw) * d, this.z + cos(yaw) * d, this.y, 0, 0.5, under) && under.y > this.y - 0.6)) d -= 0.4;
    d = max(0, d);
    this.jump = { x: this.x, y: this.y, z: this.z, dx: sin(yaw) * d, dz: cos(yaw) * d };
    this.yaw = yaw;
    this.go('strike', 0.56);
    s.emit({ type: 'strike', kind: 'boing', x: this.x, y: this.y, z: this.z });
  }

  // Out of the picture, a look round, and down on whoever is under him.
  dive(s, dt) {
    const j = this.jump;
    const h = s.hero;
    if (this.p < 0.52) {
      const d = min(7, hypot(h.x - j.x, h.z - j.z));
      const a = atan2(h.x - j.x, h.z - j.z);
      const x = j.x + sin(a) * d;
      const z = j.z + cos(a) * d;
      if (floorAt(s.solids, x, z, j.y, 0, 0.5, under) && under.y > j.y - 0.6) {
        j.tx = x;
        j.tz = z;
      }
    } else if (!j.locked) {
      j.locked = true;
      s.emit({ type: 'lock', kind: 'boing', x: j.tx, y: j.y, z: j.tz });
    }
    const k = min(1, dt * 9);
    this.x += (j.tx - this.x) * k;
    this.z += (j.tz - this.z) * k;
    this.vy = 0;
    this.y = j.y + 4.6 * (this.p < 0.28 ? ease(this.p / 0.28) : this.p < 0.68 ? 1 : 1 - ((this.p - 0.68) / 0.32) ** 2);
    if (this.p < 1) return;
    s.emit({ type: 'slam', kind: 'boing', x: this.x, y: j.y, z: this.z, power: DIVE });
    this.struckBy = [];
    this.clobber(s, (f) => inDisc(f, this.x, j.y, this.z, DIVE));
    if (inDisc(h, this.x, j.y, this.z, DIVE) && s.blow(this, { push: 8 }) === 'caught') return;
    this.go('recover', 1.05);
    this.floor = null;
  }

  marks(m) {
    const j = this.jump;
    if (this.phase === 'strike' && this.mode === 'sky') m.disc(j.tx, j.y, j.tz, DIVE, { p: this.p, locked: j.locked });
  }

  hopOver(s, dt) {
    if (this.mode === 'sky') {
      this.dive(s, dt);
      return;
    }
    const j = this.jump;
    this.x = j.x + j.dx * this.p;
    this.z = j.z + j.dz * this.p;
    this.y = j.y + 1.5 * hop(this.p);
    this.vy = 0;
    const h = s.hero;
    if (this.p > 0.52 && this.gap(h) < 0.82 && h.y < this.y + 0.75 && h.y > this.y - 1.5) s.blow(this, { push: 6 });
    if (this.phase === 'strike' && this.p >= 1) {
      this.go('recover', 0.36);
      this.floor = null;
      s.emit({ type: 'land', kind: 'boing', x: this.x, y: this.y, z: this.z, power: 6 });
    }
  }

  // The conga line. Everybody hops to the next post on the same beat.
  dance(s) {
    const { posts, beat = 1, offset = 0 } = this.line;
    const t = s.time / beat + offset;
    const i = floor(t);
    const u = t - i;
    const a = posts[((i % posts.length) + posts.length) % posts.length];
    const b = posts[(((i + 1) % posts.length) + posts.length) % posts.length];
    const air = clamp01((u - 0.42) / 0.58);
    const px = this.x;
    const pz = this.z;
    this.x = mix(a.x, b.x, air);
    this.z = mix(a.z, b.z, air);
    this.y = mix(a.y, b.y, air) + 0.95 * hop(air);
    this.vx = (this.x - px) * 120;
    this.vz = (this.z - pz) * 120;
    const yaw = atan2(b.x - a.x, b.z - a.z);
    this.yaw += wrapAngle(yaw - this.yaw) * 0.08;
    this.phase = air > 0 ? 'strike' : u < 0.17 ? 'recover' : 'wind';
    this.p = air > 0 ? air : u < 0.17 ? u / 0.17 : (u - 0.17) / 0.25;
    if (this.press !== undefined && this.press < 0.3) {
      this.phase = 'squash';
      this.p = this.press / 0.3;
    }
  }

  die(s, b) {
    super.die(s, b);
    if (this.sleep || this.line || this.again) s.later(this.line ? 2.5 : 3.2, () => s.revive(this));
  }
}

const SWEEP = 2.55;

// A hammer on a spring. Everything about him says "stand somewhere else".
export class Bonk extends Foe {
  constructor(o) {
    super({ kind: 'bonk', hp: 3, r: 0.86, h: 2.7, aimY: 1.5, sight: 9.5, pay: 3, weight: 1.35, reach: 2.05, blast: 1.6 }, o);
  }

  // Punches ring off the hammer until he has nailed himself down. Let him
  // miss, or catch the hammer.
  get open() {
    return this.soft;
  }

  // The slam wants a step aside. The sweep comes in at the shins.
  get asks() {
    return this.mode === 'sweep' ? 'jump' : 'side';
  }

  get lag() {
    return this.mode === 'sweep' ? 0.1 : 0.14;
  }

  get stuck() {
    return this.mode !== 'sweep';
  }

  guard(s, b) {
    if (this.open || b.big || b.kind === 'throw' || b.kind === 'boom') return false;
    if (this.phase === 'walk' || this.phase === 'rest') {
      this.vx += sin(b.yaw) * 1.6;
      this.vz += cos(b.yaw) * 1.6;
    }
    return true;
  }

  // Nailed to the floor by his own hammer, his foot flies up on its spring.
  // The sole has the same badge as every other bounce pad.
  get upended() {
    return this.phase === 'recover' && this.stuck && this.p > 0.13 && this.p < 0.47;
  }

  pad(out) {
    if (!this.upended) return false;
    const s = sin(this.yaw);
    const c = cos(this.yaw);
    out.x = this.x + s * 0.94 - c * 0.23 + 0.4;
    out.z = this.z + c * 0.94 + s * 0.23 + 0.4;
    out.r = 1.15;
    out.top = this.y + 2.55;
    return true;
  }

  stomp() {
    if (this.upended) return { height: HEIGHTS.bonk, power: 2, press: 0.07, low: 2.2 };
    return { height: 1.3, power: 0 };
  }

  think(s, dt) {
    if (!this.sense(s) && this.phase !== 'notice') return;
    const h = s.hero;
    const gap = this.gap(h);
    switch (this.phase) {
      case 'notice':
      case 'rest':
        this.turn(this.toward(h), 6, dt);
        if (this.p >= 1) this.go('walk');
        break;
      case 'idle':
      case 'walk':
        this.turn(this.toward(h), 6, dt);
        if (gap > this.reach + 0.5 && gap < this.sight + 5) this.walk(s, this.toward(h), 2.5 * this.quick, dt);
        if (gap < this.reach + 1.1 && this.floor && abs(h.y - this.y) < 2.6 && s.mayAttack(this)) {
          if (gap < SWEEP + 0.7 && this.second(s, 'side', 'jump')) {
            this.tell(s, 0.88 / this.quick, 'sweep');
            break;
          }
          this.count = this.twice || this.tier > 2 ? 2 : 1;
          this.tell(s, 0.84 / this.quick);
          this.mark = { x: h.x, z: h.z, locked: false };
        }
        break;
      case 'wind': {
        if (this.mode === 'sweep') {
          this.turn(this.toward(h), 6, dt);
          if (this.p >= 1) {
            this.go('strike', 0.52);
            this.struckBy = [];
            s.emit({ type: 'sweep', kind: 'bonk', x: this.x, y: this.y, z: this.z, power: SWEEP });
          }
          break;
        }
        const m = this.mark;
        if (this.p < 0.62) {
          const a = this.toward(h);
          const d = min(this.reach + 0.45, max(1.2, gap));
          const k = min(1, dt * 12);
          m.x = mix(m.x, this.x + sin(a) * d, k);
          m.z = mix(m.z, this.z + cos(a) * d, k);
        } else if (!m.locked) {
          m.locked = true;
          s.emit({ type: 'lock', kind: 'bonk', x: m.x, y: this.y, z: m.z });
        }
        // The hammer swings across his body, so he turns a little past Pip.
        this.turn(atan2(m.x - this.x, m.z - this.z) + 0.45, 10, dt);
        if (this.p >= 1) {
          this.go('strike', 0.24);
          this.struck = false;
          s.emit({ type: 'strike', kind: 'bonk', x: this.x, y: this.y, z: this.z });
        }
        break;
      }
      case 'strike':
        if (this.mode === 'sweep') {
          const low = (o) => this.gap(o) < SWEEP + 0.2 && o.y < this.y + 0.62 && o.y > this.y - 0.6;
          if (this.p > 0.18 && this.p < 0.8) {
            this.clobber(s, low);
            if (low(h) && s.blow(this, { push: 9 }) === 'caught') return;
          }
          if (this.p >= 1) this.go('recover', 1.5);
          break;
        }
        if (this.p > 0.58 && !this.struck) {
          this.struck = true;
          const m = this.mark;
          s.emit({ type: 'slam', kind: 'bonk', x: m.x, y: this.y, z: m.z, power: this.blast });
          this.struckBy = [];
          this.clobber(s, (f) => inDisc(f, m.x, this.y, m.z, this.blast));
          if (inDisc(h, m.x, this.y, m.z, this.blast) && s.blow(this, { push: 9, dmg: this.tier > 2 ? 2 : 1 }) === 'caught') return;
          if (this.ring) s.wave(m.x, this.y, m.z, this.ring, 7.6, this);
        }
        if (this.p >= 1) {
          this.count--;
          if (this.count > 0) {
            this.tell(s, 0.62);
            this.mark = { x: h.x, z: h.z, locked: false };
          } else this.go('recover', 2 / this.quick);
        }
        break;
      default:
        if (this.p >= 1) this.go('rest', 0.35);
    }
  }

  marks(m) {
    if (this.mode === 'sweep') {
      if (this.phase === 'wind' || (this.phase === 'strike' && this.p < 0.8)) {
        m.disc(this.x, this.y, this.z, SWEEP, { p: this.phase === 'wind' ? this.p : 1, locked: this.phase === 'strike' || this.p > 0.7, jump: true });
      }
    } else if (this.phase === 'wind') m.disc(this.mark.x, this.y, this.mark.z, this.blast, { p: this.p, locked: this.mark.locked });
  }
}

// Four toy blocks and a big opinion. He falls on you. Flat out he is a bridge.
export class Timber extends Foe {
  constructor(o) {
    super({ kind: 'timber', hp: 4, r: 0.66, h: 4.6, aimY: 0.62, sight: 7.6, pay: 3, weight: 4, extra: { blocks: 4, drop: 0 } }, o);
    this.r *= this.scale;
    this.aimY *= this.scale;
    this.h *= this.scale;
    this.solid = new Solid({
      id: 'timber', skin: 'none', foe: true, slick: this.slick ?? true, on: false, poly: rect(1, 1), top: 0, depth: 1.15 * this.scale,
    });
  }

  get length() {
    return 1.15 * this.scale * this.extra.blocks;
  }

  top() {
    return this.y + (this.phase === 'down' ? 1.15 * this.scale : this.length);
  }

  // The giant is a landmark. Mittens only make him itch.
  guard() {
    return !!this.bridge;
  }

  stomp(s) {
    return this.phase === 'down' ? null : super.stomp(s);
  }

  settle(s, dt) {
    if (this.scale > 1.5) return;
    super.settle(s, dt);
  }

  hit(s, b) {
    const down = this.phase === 'down';
    const out = super.hit(s, down ? { ...b, dmg: b.dmg + 1 } : b);
    if (out === 'hit' && !this.dead) {
      this.extra.blocks = max(1, this.hp);
      this.extra.drop = 1;
      this.h = 1.15 * this.scale * this.hp;
    }
    return out;
  }

  think(s, dt) {
    const h = s.hero;
    this.extra.drop = max(0, this.extra.drop - dt * 5.5);
    if (!this.sense(s, 6) && this.phase !== 'notice') return;
    const reach = this.length + 0.6 * this.scale;
    switch (this.phase) {
      case 'notice':
      case 'rest':
      case 'idle':
        if (!this.fixed) this.turn(this.toward(h), 2.6, dt);
        if (this.p >= 1 && this.gap(h) < reach + (this.bridge ? 3.4 : 1.2) && abs(h.y - this.y) < 3 && s.mayAttack(this)) this.tell(s, (this.bridge ? 1.45 : 1.2) / this.quick);
        else if (this.p >= 1 && this.tier > 1 && !this.bridge && !this.fixed && this.extra.blocks > 2 && this.gap(h) < 11 && abs(h.y - this.y) < 1.4 && s.mayAttack(this)) {
          this.tell(s, 1.05 / this.quick, 'kick');
        }
        break;
      case 'wind':
        if (this.mode === 'kick') {
          if (this.p < 0.72) this.turn(this.toward(h), 3.4, dt);
          if (this.p >= 1) this.boot(s);
          break;
        }
        if (this.p < 0.66 && !this.fixed) this.turn(this.toward(h), 2.6, dt);
        if (this.p >= 1) {
          this.go('strike', 0.42);
          s.emit({ type: 'strike', kind: 'timber', x: this.x, y: this.y, z: this.z });
        }
        break;
      case 'strike':
        if (this.p < 1) break;
        if (this.mode === 'kick') this.go('recover', 0.8);
        else this.crash(s);
        break;
      case 'down': {
        // A bridge stays down while Pip is on it, and once he is past it.
        const ahead = (h.x - this.x) * sin(this.yaw) + (h.z - this.z) * cos(this.yaw);
        const used = this.bridge && (h.floor === this.solid || ahead < 1.5);
        if (this.p >= 1 && !used) {
          this.solid.on = false;
          this.go('recover', 0.9);
        }
        break;
      }
      default:
        if (this.p >= 1) this.go('rest', 0.8 / this.quick);
    }
  }

  // Out of reach? Then he spends a block of himself. It makes him shorter, and
  // Pip can catch it.
  boot(s) {
    const { yaw } = this;
    this.hp--;
    this.extra.blocks = this.hp;
    this.extra.drop = 1;
    this.h = 1.15 * this.scale * this.hp;
    this.go('strike', 0.45);
    s.emit({ type: 'kick', kind: 'timber', x: this.x + sin(yaw), y: this.y + 0.6, z: this.z + cos(yaw), yaw });
    s.launch({
      kind: 'cube', owner: 'foe', from: this, x: this.x + sin(yaw) * 1.1, y: this.y + 0.78, z: this.z + cos(yaw) * 1.1,
      vx: sin(yaw) * 11, vy: 0, vz: cos(yaw) * 11,
    });
  }

  get lag() {
    return this.mode === 'kick' ? 0.3 : 0.42;
  }

  crash(s) {
    const { yaw } = this;
    const near = 0.575 * this.scale;
    const far = near + this.length;
    const half = 0.575 * this.scale;
    s.emit({ type: 'timberFall', x: this.x + sin(yaw) * far * 0.7, y: this.y, z: this.z + cos(yaw) * far * 0.7, yaw, power: this.length });
    this.struckBy = [];
    this.clobber(s, (f) => inLane(f, this.x, this.y, this.z, yaw, near, far, half));
    const got = inLane(s.hero, this.x, this.y, this.z, yaw, near, far, half, 1.15 * this.scale) && s.blow(this, { push: 8 });
    if (got === 'caught') return;
    this.go('down', this.bridge ? 3.4 : 2.4);
    const mid = near + this.length / 2;
    Object.assign(this.solid, {
      x: this.x + sin(yaw) * mid, z: this.z + cos(yaw) * mid, top: this.y + 1.15 * this.scale, on: true,
    });
    this.solid.shape(turned(rect(half * 2 - 0.05, this.length), yaw));
  }

  die(s, b) {
    this.solid.on = false;
    super.die(s, b);
  }

  marks(m) {
    if (this.phase !== 'wind') return;
    if (this.mode === 'kick') {
      m.lane(this.x + sin(this.yaw) * 0.8, this.y, this.z + cos(this.yaw) * 0.8, this.yaw, 9, 0.95, { p: this.p, locked: this.p > 0.72 });
      return;
    }
    const near = 0.575 * this.scale;
    m.lane(this.x + sin(this.yaw) * near, this.y, this.z + cos(this.yaw) * near, this.yaw, this.length, 1.15 * this.scale, { p: this.p, locked: this.p > 0.66 });
  }
}

// Two saws and a grin. He only runs straight, and he never looks where he is
// going.
export class Saw extends Foe {
  constructor(o) {
    super({ kind: 'saw', hp: 2, r: 0.8, h: 2.1, aimY: 1, sight: 12, pay: 3, speed: 15.5, run: 12, half: 0.95 }, o);
    if (o.patrol) this.awake = true;
  }

  guard() {
    return this.phase === 'strike';
  }

  // With his wheels turning he is nobody's ball.
  get light() {
    return this.phase === 'stun' || this.phase === 'recover';
  }

  settle(s, dt) {
    if (this.phase === 'edge') return;
    super.settle(s, dt);
  }

  lane() {
    const { patrol } = this;
    if (patrol) {
      const to = this.back ? patrol[0] : patrol[1];
      return { yaw: atan2(to.x - this.x, to.z - this.z), len: hypot(to.x - this.x, to.z - this.z) };
    }
    return { yaw: this.toward(this.prey), len: this.run };
  }

  think(s, dt) {
    const h = s.hero;
    this.prey = h;
    if (!this.sense(s) && this.phase !== 'notice') return;
    switch (this.phase) {
      case 'notice':
      case 'rest':
      case 'idle': {
        const go = this.lane();
        this.turn(go.yaw, 7, dt);
        if (this.p < 1) break;
        if (this.patrol || (this.gap(h) < this.sight + 3 && abs(h.y - this.y) < 2 && s.mayAttack(this))) {
          this.tell(s, (this.patrol ? 0.72 : 0.92) / this.quick);
          s.emit({ type: 'sawRev', x: this.x, y: this.y, z: this.z });
          this.path = go;
          this.lock = false;
          this.encore = this.tier > 1 && !this.patrol;
        }
        break;
      }
      case 'wind':
        if (this.p < 0.62) {
          if (!this.patrol) this.path = this.lane();
        } else if (!this.lock) {
          this.lock = true;
          s.emit({ type: 'lock', kind: 'saw', x: this.x, y: this.y, z: this.z });
        }
        this.turn(this.path.yaw, 12, dt);
        if (this.p >= 1) {
          this.yaw = this.path.yaw;
          this.go('strike', this.path.len / this.speed);
          this.dashed = 0;
          this.struckBy = [];
          s.emit({ type: 'sawGo', x: this.x, y: this.y, z: this.z, yaw: this.yaw });
        }
        break;
      case 'strike': {
        const v = this.speed * min(1, 0.35 + this.age * 5) * dt;
        const px = this.x;
        const pz = this.z;
        this.x += sin(this.yaw) * v;
        this.z += cos(this.yaw) * v;
        this.dashed += v;
        const ground = floorAt(s.solids, this.x, this.z, this.y, 0.1, 0.4, under);
        if (!ground || under.y < this.y - 1) {
          this.go('edge', 0.85);
          this.vy = 0;
          s.emit({ type: 'edge', kind: 'saw', x: this.x, y: this.y, z: this.z });
          break;
        }
        if (!this.patrol) this.clobber(s, (f) => this.gap(f) < this.r + f.r * 0.8 && abs(f.y - this.y) < 1.4);
        if (this.gap(h) < this.r + 0.5 && h.y < this.y + 1.5 && h.y > this.y - 1.2 && s.blow(this, { push: 9 }) === 'caught') break;
        const wall = s.wallAt(this.x + sin(this.yaw) * 0.7, this.y + 0.9, this.z + cos(this.yaw) * 0.7);
        if (this.dashed >= this.path.len || wall) {
          if (wall) {
            this.x = px;
            this.z = pz;
          }
          this.back = !this.back;
          s.emit({ type: 'sawStop', x: this.x, y: this.y, z: this.z });
          // Round again before he has even stopped. After that he is spent.
          if (this.encore && !wall) {
            this.encore = false;
            this.tell(s, 0.7, 'back');
            this.path = this.lane();
            this.lock = false;
          } else this.go('recover', this.patrol ? 0.85 : this.mode === 'back' ? 1.5 : 1.15);
        }
        break;
      }
      case 'edge':
        // Gravity waits until he has seen the camera.
        if (this.p > 0.78) {
          this.vy -= 40 * dt;
          this.y += this.vy * dt;
        }
        if (this.p >= 1 && this.y < this.home.y - 9) this.lost(s);
        break;
      default:
        if (this.p >= 1) this.go('rest', 0.3 / this.quick);
    }
  }

  marks(m) {
    if (this.phase === 'wind') m.lane(this.x, this.y, this.z, this.path.yaw, this.path.len, this.half * 2, { p: this.p, locked: this.lock });
  }
}

const LEAP = 0.85;

// A fuse on legs. Run, or grab him and make him somebody else's problem.
export class Bomb extends Foe {
  constructor(o) {
    super({ kind: 'bomb', hp: 9, r: 0.62, h: 1.7, aimY: 0.9, sight: 9, pay: 1, blast: 2.7, extra: { fuse: 0 } }, o);
    this.grab = {
      kind: 'bomb', foe: this, x: 0, y: 0, z: 0, range: 4.6, cone: 1.25, bias: -1.5, off: true,
      take: (s) => this.take(s),
    };
  }

  take(s) {
    this.grab.off = true;
    this.ghost = true;
    this.phase = 'held';
    this.fuse = min(this.fuse ?? 3, 3);
    this.lit = true;
    pickUp(s, { kind: 'bomb', foe: this, wide: 0.5 }, this);
    s.emit({ type: 'grab', x: this.x, y: this.y, z: this.z });
    s.learn('grab');
  }

  settle(s, dt) {
    if (this.phase !== 'held') super.settle(s, dt);
  }

  get due() {
    return this.lit && this.phase !== 'held' ? this.fuse : Infinity;
  }

  // The last second is not for walking.
  leap(s) {
    const h = s.hero;
    const d = min(6, this.gap(h));
    const a = this.toward(h);
    const x = this.x + sin(a) * d;
    const z = this.z + cos(a) * d;
    if (!floorAt(s.solids, x, z, this.y, 0, 0.6, under) || under.y < this.y - 1) return;
    this.arc = { x: this.x, y: this.y, z: this.z, tx: x, ty: under.y, tz: z };
    this.yaw = a;
    this.fuse = LEAP;
    this.grab.off = true;
    this.mode = 'leap';
    this.go('strike', LEAP);
    s.emit({ type: 'hop', kind: 'bomb', x: this.x, y: this.y, z: this.z, power: 1 });
    s.emit({ type: 'lock', kind: 'bomb', x, y: under.y, z });
  }

  soar() {
    const { arc } = this;
    this.x = mix(arc.x, arc.tx, this.p);
    this.z = mix(arc.z, arc.tz, this.p);
    this.y = mix(arc.y, arc.ty, this.p) + 2.6 * hop(this.p);
    this.vx = this.vz = this.vy = 0;
  }

  hit(s, b) {
    if (this.dead || this.ghost) return null;
    this.flash = 1;
    this.lit = true;
    this.fuse = min(this.fuse ?? 1.2, 0.75);
    if (this.phase !== 'strike') {
      this.go('wind', 3);
      this.age = 3 - this.fuse;
    }
    this.vx = sin(b.yaw) * 11;
    this.vz = cos(b.yaw) * 11;
    this.vy = 4;
    this.floor = null;
    s.emit({ type: 'hit', kind: 'bomb', x: b.x, y: b.y, z: b.z, yaw: b.yaw, power: 1 });
    return 'hit';
  }

  think(s, dt) {
    const h = s.hero;
    Object.assign(this.grab, { x: this.x, y: this.y + 0.9, z: this.z });
    if (this.lit) {
      const before = this.fuse;
      this.fuse -= dt;
      const total = 3;
      this.extra.fuse = clamp01(1 - this.fuse / total);
      if (floor(before) !== floor(this.fuse) && this.fuse > 0) {
        s.emit({ type: 'fuse', x: this.x, y: this.y, z: this.z, power: 3 - floor(this.fuse) });
      }
      if (this.fuse <= 0) {
        this.pop(s);
        return;
      }
    }
    if (this.phase === 'held') return;
    if (this.phase === 'strike') {
      this.soar();
      return;
    }
    if (!this.sense(s) && this.phase !== 'notice') return;
    this.grab.off = false;
    const gap = this.gap(h);
    this.turn(this.toward(h), 5, dt);
    if (this.phase === 'notice' && this.p < 1) return;
    if (this.lit && this.tier > 1 && this.floor && this.fuse < 1 && this.fuse > 0.75 && gap > 1.6 && gap < 7) {
      this.leap(s);
      return;
    }
    if (!this.lit && gap < 4.2) {
      this.lit = true;
      this.fuse = 2.6;
      this.go('wind', 2.6);
      s.emit({ type: 'fuse', x: this.x, y: this.y, z: this.z, power: 1 });
    } else if (this.phase === 'notice') this.go('walk');
    if (gap > 1.2 && (!this.lit || this.fuse > 0.8)) this.walk(s, this.yaw, this.lit ? 3.4 : 2.6, dt);
  }

  get light() {
    return this.phase !== 'strike';
  }

  // Thrown at somebody. That was the whole point of him.
  die(s) {
    this.pop(s, true);
  }

  pop(s, own = false) {
    if (this.dead) return;
    if (s.hero.carry?.foe === this) s.drop(s.hero);
    this.dead = true;
    s.boom(this.x, this.y + 0.4, this.z, this.blast, own);
    s.kos++;
    s.pay(this, this.pay);
    if (this.again) s.later(3.4, () => s.revive(this));
  }

  marks(m) {
    if (this.phase === 'strike') m.disc(this.arc.tx, this.arc.ty, this.arc.tz, this.blast, { p: this.p, locked: true });
    else if (this.lit && this.phase !== 'held' && this.fuse < 1.6) m.disc(this.x, this.y, this.z, this.blast, { p: 1 - this.fuse / 1.6, locked: this.fuse < 0.5 });
  }
}

const STAMP = 1.15;

// A beanie with boots. He swoops at your head. His boots are right there.
export class Imp extends Foe {
  constructor(o) {
    super({ kind: 'imp', hp: 1, r: 0.72, h: 1.5, aimY: 0.6, sight: 11, pay: 2 }, o);
    this.grab = { kind: 'boots', foe: this, x: 0, y: 0, z: 0, range: 8.5, cone: 1.2, bias: -1, off: !o.taxi };
    if (o.taxi) {
      this.pay = 0;
      this.minor = true;
      this.awake = true;
    }
    this.course = this.yaw;
    this.pull = 0;
  }

  settle() {}

  get flies() {
    return true;
  }

  get light() {
    return !this.taxi;
  }

  get lag() {
    return this.mode === 'drop' ? 0.3 : 0.32;
  }

  stomp() {
    return { height: 2.4, power: 0 };
  }

  always() {
    Object.assign(this.grab, { x: this.x, y: this.y - 0.42, z: this.z });
  }

  // Straight up over Pip's head, a wave, and then no propeller at all.
  hover(s, dt) {
    const h = s.hero;
    const d = this.path;
    if (this.p < 0.7) {
      if (floorAt(s.solids, h.x, h.z, h.y, 0, 0.4, under) && under.y > h.y - 2.5) Object.assign(d, { x: h.x, y: under.y, z: h.z });
    } else if (!this.lock) {
      this.lock = true;
      s.emit({ type: 'lock', kind: 'imp', x: d.x, y: d.y, z: d.z });
    }
    const k = min(1, dt * 7);
    this.x += (d.x - this.x) * k;
    this.z += (d.z - this.z) * k;
    this.y += (d.y + 3.1 - this.y) * k;
    this.turn(this.toward(h), 5, dt);
    if (this.p < 1) return;
    Object.assign(this, { x: d.x, z: d.z, from: { y: this.y } });
    this.go('strike', 0.3);
    s.emit({ type: 'foeDrop', kind: 'imp', x: this.x, y: this.y, z: this.z });
  }

  stamp(s) {
    const d = this.path;
    this.y = mix(this.from.y, d.y, this.p ** 2);
    if (this.p < 1) return;
    s.emit({ type: 'slam', kind: 'imp', x: d.x, y: d.y, z: d.z, power: STAMP });
    this.struckBy = [];
    this.clobber(s, (f) => inDisc(f, d.x, d.y, d.z, STAMP));
    if (inDisc(s.hero, d.x, d.y, d.z, STAMP) && s.blow(this, { push: 8 }) === 'caught') return;
    this.go('recover', 1.6);
  }

  guard() {
    return this.rider;
  }

  think(s, dt) {
    const h = s.hero;
    if (this.taxi) {
      this.drive(s, dt);
      return;
    }
    const bob = 0.16 * sin(s.time * 3.1 + this.home.x);
    // Down on his boots after a stamp, or on his way there.
    const low = this.mode === 'drop' && this.phase !== 'rest' && this.phase !== 'idle';
    if (this.phase !== 'strike' && !low) {
      const k = min(1, dt * 2.2);
      this.y += (this.home.y + bob - this.y) * k;
      if (this.phase !== 'wind') {
        this.x += (this.home.x - this.x) * k;
        this.z += (this.home.z - this.z) * k;
      }
    }
    if (!this.sense(s, 6) && this.phase !== 'notice') return;
    this.vy = 0;
    switch (this.phase) {
      case 'notice':
      case 'rest':
      case 'idle':
        this.turn(this.toward(h), 5, dt);
        if (this.p >= 1 && this.gap(h) < this.sight + 2 && s.mayAttack(this)) {
          const drop = this.second(s) && floorAt(s.solids, h.x, h.z, h.y, 0, 0.4, under) && under.y > h.y - 2.5;
          this.tell(s, (drop ? 1.05 : 0.85) / this.quick, drop ? 'drop' : '');
          this.lock = false;
          this.path = { yaw: this.toward(h), x: h.x, y: drop ? under.y : h.y, z: h.z };
        }
        break;
      case 'wind': {
        if (this.mode === 'drop') {
          this.hover(s, dt);
          break;
        }
        const a = this.toward(h);
        if (this.p < 0.66) this.path = { yaw: a, x: h.x, y: h.y, z: h.z };
        else if (!this.lock) {
          this.lock = true;
          s.emit({ type: 'lock', kind: 'imp', x: this.x, y: this.y, z: this.z });
        }
        this.turn(this.path.yaw, 10, dt);
        this.x -= sin(this.path.yaw) * dt * 0.9;
        this.z -= cos(this.path.yaw) * dt * 0.9;
        if (this.p >= 1) {
          const d = hypot(this.path.x - this.x, this.path.z - this.z);
          this.from = { x: this.x, y: this.y, z: this.z, d: 2 * d + 1.5 };
          this.go('strike', max(0.75, (2 * d + 1.5) / 12.5));
          s.emit({ type: 'strike', kind: 'imp', x: this.x, y: this.y, z: this.z });
        }
        break;
      }
      case 'strike': {
        if (this.mode === 'drop') {
          this.stamp(s);
          break;
        }
        // One long scoop through the spot where Pip stood.
        const f = this.from;
        this.x = f.x + sin(this.path.yaw) * f.d * this.p;
        this.z = f.z + cos(this.path.yaw) * f.d * this.p;
        this.y = f.y - (f.y - this.path.y - 0.5) * sin(PI * this.p) ** 1.4;
        if (this.gap(h) < 0.95 && h.y < this.y + 1 && h.y > this.y - 1.7) s.blow(this, { push: 8 });
        if (this.phase === 'strike' && this.p >= 1) this.go('recover', 1.1);
        break;
      }
      default:
        if (this.p >= 1) this.go('rest', 0.5);
    }
  }

  // He did not sign up for this. Follows his route with Pip hanging on.
  drive(s, dt) {
    const { taxi, home } = this;
    const px = this.x;
    const py = this.y;
    const pz = this.z;
    this.grab.off = this.rider || this.phase === 'gone';
    if (this.rider) {
      if (this.phase !== 'carry') {
        this.go('carry');
        this.leg = 0;
        this.arrived = false;
        this.shift = 0;
      }
      const to = taxi.path[this.leg];
      const from = this.leg ? taxi.path[this.leg - 1] : home;
      const lx = to.x - from.x;
      const lz = to.z - from.z;
      const l = hypot(lx, lz) || 1;
      this.course = atan2(lx, lz);
      this.shift = max(-2.4, min(2.4, (this.shift || 0) + (this.pull || 0) * dt));
      this.far = (this.far || 0) + min(taxi.speed ?? 5.6, 1.5 + this.age * 5) * dt;
      const u = min(1, this.far / l);
      const nx = -lz / l;
      const nz = lx / l;
      const k = min(1, dt * 7);
      this.x = mix(this.x, from.x + lx * u + nx * this.shift, k);
      this.z = mix(this.z, from.z + lz * u + nz * this.shift, k);
      this.y = mix(this.y, mix(from.y, to.y, ease(u)) + 0.12 * sin(s.time * 6), k);
      this.turn(this.course, 5, dt);
      if (u >= 1) {
        this.leg++;
        this.far = 0;
        if (this.leg >= taxi.path.length) this.arrived = true;
      }
    } else if (this.phase === 'carry') this.go('gone', 1.6);
    else if (this.phase === 'gone') {
      // Freed, he flees, and is back at his stop a moment later.
      this.y += dt * 4.5;
      if (this.p >= 1) {
        Object.assign(this, { x: home.x, y: home.y + 5, z: home.z, arrived: false, leg: 0, far: 0, shift: 0 });
        this.go('idle');
      }
    } else {
      this.x = home.x;
      this.z = home.z;
      this.y += (home.y + 0.14 * sin(s.time * 3) - this.y) * min(1, dt * 3);
      this.turn(s.near(this, 12) ? this.toward(s.hero) : home.yaw, 3, dt);
    }
    this.vx = (this.x - px) / dt;
    this.vy = (this.y - py) / dt;
    this.vz = (this.z - pz) / dt;
  }

  rig() {
    return this.phase === 'gone' ? 'recover' : super.rig();
  }

  marks(m) {
    if (this.mode === 'drop') {
      if (this.phase === 'wind' || this.phase === 'strike') m.disc(this.path.x, this.path.y, this.path.z, STAMP, { p: this.phase === 'wind' ? this.p : 1, locked: this.lock });
    } else if (this.phase === 'wind' && !this.taxi) {
      const d = hypot(this.path.x - this.x, this.path.z - this.z);
      m.lane(this.x, this.path.y, this.z, this.path.yaw, 2 * d + 1.5, 1.5, { p: this.p, locked: this.lock });
    }
  }

  die(s, b) {
    super.die(s, b);
    if (this.taxi || this.again) s.later(2.5, () => s.revive(this));
  }
}

