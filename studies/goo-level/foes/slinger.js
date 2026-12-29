// Slinger: a catapult on two bird legs. He throws sponge at whatever is far away and has no idea what to do with anybody who is close:
// one flat shot, and then something sticks. He turns his left side to him and cranks at the big key there: that is his weak spot.
// His sponge stays where it lands. Whoever picks it up and throws it back, stuffs it into his spoon: it sticks, he pulls and pulls, and there is time for
// everything (4.6 s, mode 'stuffed', four fists instead of three). Then he has
// his face to the thrower: straight on it is his face that suffers, from his left it is the key.
//   duty: (L) => null | { p }     while this returns something he is busy throwing (part 4: his shots are the steps) and only acts it
//   extra.load 0..1 the arm, 1 = pulled down     mode 'key' while he winds      cube { on, x, y, z, yaw, squash } the sponge that lies about
import { floorAt } from '../../../game/src/game/course/solids.js';
import { pickUp } from '../../../game/src/game/hero/carry.js';
import { Bully } from './kit.js';

const { sin, cos, PI, max, abs } = Math;
const under = {};
const V = 13;

export class Slinger extends Bully {
  constructor(k, at, o) {
    super(
      k,
      {
        kind: 'slinger',
        body: 'slinger',
        stand: 'walker',
        hp: 10,
        size: 1,
        r: 1.05,
        h: 3.2,
        aimY: 1.7,
        sight: 9,
        weight: 2.4,
        pay: 5,
        gawk: 3.2,
        mounts: {
          key: { at: PI / 2, wide: 0.9, hp: 7, open: () => this.phase === 'recover' || this.phase === 'stun' },
        },
      },
      at,
      o,
    );
    this.extra.load = 0;
    this.reach = 11;
    const c = (this.cube = { on: false, x: at[0], y: at[1], z: at[2], yaw: 0, vy: 0, squash: 0, age: 0 });
    const L = k.L;
    this.shot = null;
    k.thing({
      view: 'spare',
      at: c,
      cube: c,
      range: 45,
      tick: (_, dt) => this.spare(dt),
      hold: (c.hold = {
        kind: 'block',
        range: 2.5,
        cone: 1.2,
        x: 0,
        y: 0,
        z: 0,
        off: true,
        take: (s) => {
          c.on = false;
          c.hold.off = true;
          pickUp(s, { kind: 'cube', wide: 0.46, sponge: true, foe: {} }, c);
          L.emit('haul', { kind: 'block', x: c.x, y: c.y, z: c.z });
        },
      }),
    });
  }
  get patience() {
    return this.mode === 'stuffed' ? 4 : 3;
  }
  set patience(_) {}
  // The sponge he has shot: when it is through, it drops, bounces once and lies there until the next one comes.
  spare(dt) {
    const c = this.cube;
    const o = this.shot;
    if (o?.dead) {
      this.shot = null;
      const h = this.L.s.hero;
      if (!(h.carry && h.fetch > 0)) {
        const f = floorAt(this.L.solids, o.x, o.z, o.y, 0.3, 0.4, under);
        if (f && o.y - f.y < 2.4)
          Object.assign(c, {
            on: true,
            x: o.x,
            y: max(f.y, o.y - 0.4),
            z: o.z,
            yaw: o.age * 9,
            vy: 3,
            squash: 0,
            age: 0,
          });
      }
    }
    if (!c.on) return;
    c.age += dt;
    c.squash = max(0, c.squash - dt * 3);
    const y = floorAt(this.L.solids, c.x, c.z, c.y + 0.3, 0.2, 0.3, under)?.y ?? -9;
    c.vy -= 26 * dt;
    c.y += c.vy * dt;
    if (c.y <= y) {
      if (c.vy < -4) {
        c.squash = 1;
        this.L.emit('squish', { x: c.x, y, z: c.z, power: 0.5, n: 0 });
      }
      c.y = y;
      c.vy = c.vy < -4 ? 2 : 0;
    }
    if (y < 0 || c.age > 40) c.on = false;
    c.hold.off = !c.on || c.age < 0.35 || (this.open && this.awake && this.gap(c) < 3);
    c.hold.x = c.x;
    c.hold.y = c.y + 0.5;
    c.hold.z = c.z;
  }
  hit(s, b) {
    if (b.kind !== 'throw' || this.over || this.dead || this.ghost || this.phase === 'recover' || this.phase === 'stun')
      return super.hit(s, b);
    this.awake = true;
    this.peace = 0;
    this.onduty = false;
    this.taken = 0;
    this.mood = null;
    this.mode = 'stuffed';
    this.go('stun', 4.6);
    this.flash = 0.7;
    s.freeze = max(s.freeze, 0.09);
    this.L.emit('stuffed', { foe: this, x: this.x, y: this.y + 2.6, z: this.z });
    this.L.emit('squish', { x: this.x, y: this.y + 2.6, z: this.z, power: 1.4, n: 0 });
    return 'hit';
  }
  // How far the floor goes on in front of him. There his shot ends, and the mark as well.
  room(yaw) {
    let d = 2;
    for (; d < 11; d += 0.5)
      if (
        !floorAt(
          this.L.solids,
          this.x + sin(yaw) * (d + 0.5),
          this.z + cos(yaw) * (d + 0.5),
          this.y,
          0.1,
          0.4,
          under,
        ) ||
        under.y < this.y - 0.4
      )
        break;
    return d;
  }
  get lag() {
    return 0.1;
  }
  tick(s, dt) {
    const job = !this.over && !this.dead && !this.doomed && this.duty?.(this.L);
    if (!job) {
      if (this.onduty && !this.met) {
        this.met = true;
        this.peace = 1.9;
      }
      return super.tick(s, dt);
    } /* who has just arrived may look round first */
    this.flash = max(0, this.flash - dt * 7);
    this.awake = true;
    this.advance(dt);
    this.turn(this.toward(s.hero), 3, dt);
    this.extra.load = job.p;
    const now = job.p < 0.12 ? 'strike' : 'wind';
    if (this.phase !== now) this.go(now, 1);
    this.p = now === 'wind' ? job.p : job.p / 0.12;
    this.settle(s, dt);
    this.onduty = true;
  }
  on_idle(s, dt, h) {
    this.turn(this.toward(h), 4, dt);
    if (this.onduty) {
      this.onduty = false;
      this.go('notice', 0.7);
      return;
    }
    const d = this.gap(h);
    if (d < 4) this.walk(s, this.toward(h) + PI, 2, dt);
    this.extra.load = 0;
    if (this.p >= 1 && d < 11 && abs(h.y - this.y) < 2 && s.mayAttack(this)) this.tell(s, 1.3);
  }
  on_wind(s, dt, h) {
    if (this.onduty) {
      this.onduty = false;
      this.go('notice', 0.7);
      return;
    }
    this.extra.load = this.p;
    if (this.p < 0.66) {
      this.turn(this.toward(h), 6, dt);
      this.reach = this.room(this.yaw);
    }
    if (this.p < 1) return;
    this.go('strike', 0.35);
    const v = V;
    this.cube.on = false;
    this.cube.hold.off = true;
    s.launch({
      kind: 'cube',
      owner: 'foe',
      from: this,
      sponge: true,
      x: this.x + sin(this.yaw) * 1.1,
      y: this.y + 1,
      z: this.z + cos(this.yaw) * 1.1,
      vx: sin(this.yaw) * v,
      vy: 0,
      vz: cos(this.yaw) * v,
      life: max(0.2, (this.reach - 1.1) / v),
    });
    this.shot = s.shots.at(-1);
    this.L.emit('sling', { x: this.x, y: this.y + 2, z: this.z, near: true });
  }
  on_strike() {
    this.extra.load = max(0, 1 - this.p * 3);
    if (this.onduty) {
      this.onduty = false;
      this.go('notice', 0.7);
      return;
    }
    if (this.p >= 1) {
      this.mode = 'key';
      this.go('recover', 2.4);
    }
  }
  on_recover(s, dt, h) {
    this.turn(this.toward(h) - PI / 2, 5, dt);
    this.extra.load = 0;
    if (this.p >= 1) {
      this.mode = '';
      this.go('rest', 0.5);
    }
  }
  on_stun() {
    if (this.p >= 1) {
      this.mode = '';
      this.go('rest', 0.4);
    }
  }
  marks(m) {
    if (this.phase === 'wind' && !this.onduty)
      m.lane(this.x, this.y, this.z, this.yaw, this.reach, 1.1, { p: this.p, locked: this.p > 0.66 });
  }
}
export const slinger = (k, at, o) => new Slinger(k, at, o);
