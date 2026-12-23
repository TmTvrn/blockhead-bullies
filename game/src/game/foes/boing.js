import { clamp01, ease, hop, mix, wrapAngle } from '../../core/math.js';
import { HEIGHTS } from '../tuning.js';
import { Foe, inDisc } from './foe.js';
import { floorAt } from '../course/solids.js';

const { sin, cos, atan2, hypot, min, max, floor } = Math;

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
