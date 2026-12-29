// Saw: two wheels with teeth and a race nobody else is running. The first bully of the level, so he is slow, loud and polite about it: he
// looks, revs, his lane lies on the floor exactly as far as he will go, and he brakes with his boots over the edge, every time. That is when
// he is busy with himself. From the front the fists find his face, from the side a hub: that blade rolls away. "I have another one!" With one
// blade he is louder, shorter of breath and lopsided. Without any he gives up.
//   extra.haste 0..1 how fast the wheels run     mode 'rim' while he brakes at an edge, 'stuck' when a blade sits in a bumper or a wall
import { floorAt } from '../../../game/src/game/course/solids.js';
import { Bully } from './kit.js';

const { sin, cos, abs, min, max, PI } = Math;
const under = {};

class Saw extends Bully {
  constructor(k, at, o) {
    super(
      k,
      {
        kind: 'saw',
        body: 'saw',
        stand: 'saw',
        hp: 7,
        size: 0.9,
        r: 0.85,
        h: 2.5,
        aimY: 1.2,
        sight: 8,
        weight: 1.6,
        pay: 5,
        pause: 0.7,
        speed: 11,
        far: 11,
        gawk: 5.2,
        mounts: { left: { at: PI / 2, wide: 0.75, hp: 2 }, right: { at: -PI / 2, wide: 0.75, hp: 2 } },
      },
      at,
      o,
    );
    this.path = { yaw: 0, len: 0 };
  }
  get lag() {
    return 0.12;
  }
  get half() {
    return this.mounts.some((m) => m.off);
  }
  // How far it is from here to the last place where both boots still stand.
  // `this.bumper`: it is not an edge that ends it but something as low as a sponge bumper or as high as a wall.
  room(s, yaw) {
    const x = sin(yaw);
    const z = cos(yaw);
    let d = 0;
    this.bumper = null;
    for (; d < this.far; d += 0.25) {
      const u = this.x + x * (d + 1.2);
      const v = this.z + z * (d + 1.2);
      if ((this.bumper = s.wallAt(u, this.y + 0.3, v) ?? s.wallAt(u, this.y + 0.9, v) ?? null)) break;
      if (
        !floorAt(s.solids, this.x + x * (d + 1.05), this.z + z * (d + 1.05), this.y, 0.1, 0.4, under) ||
        under.y < this.y - 0.4
      )
        break;
    }
    return d;
  }
  on_idle(s, dt, h) {
    this.turn(this.toward(h), 5, dt);
    if (this.p < 1 || this.gap(h) > this.sight + 3 || abs(h.y - this.y) > 2 || !s.mayAttack(this)) return;
    // Nose at the edge there is nothing to race for: he comes back in first.
    if (this.room(s, this.toward(h)) < 2.2) {
      this.walk(s, this.toward(this.home), 3, dt);
      if (this.gap(this.home) > 0.6) return;
    }
    this.tell(s, this.tier > 1 ? 0.85 : 1.15);
    this.lock = false;
    s.emit({ type: 'sawRev', x: this.x, y: this.y, z: this.z });
  }
  on_wind(s, dt, h) {
    if (this.p < 0.62) {
      this.path.yaw = this.toward(h);
      this.path.len = this.room(s, this.path.yaw);
      this.into = this.bumper;
    } else if (!this.lock) {
      this.lock = true;
      s.emit({ type: 'lock', kind: 'saw', x: this.x, y: this.y, z: this.z });
    }
    this.turn(this.path.yaw, 9, dt);
    if (this.p < 1) return;
    this.yaw = this.path.yaw;
    this.dashed = 0;
    this.go('strike', max(0.3, this.path.len / this.speed + 0.1));
    s.emit({ type: 'sawGo', x: this.x, y: this.y, z: this.z, yaw: this.yaw });
  }
  on_strike(s, dt, h) {
    const left = this.path.len - this.dashed;
    const v = min(this.speed * min(1, 0.35 + this.age * 5), max(1.5, left * 9)) * dt;
    this.x += sin(this.yaw) * v;
    this.z += cos(this.yaw) * v;
    this.dashed += v;
    this.vx = this.vz = 0;
    const dx = h.x - this.x;
    const dz = h.z - this.z;
    const along = dx * sin(this.yaw) + dz * cos(this.yaw);
    const beside = abs(dx * cos(this.yaw) - dz * sin(this.yaw));
    if (
      along > -0.7 &&
      along < 1.1 &&
      beside < 1.35 &&
      h.y < this.y + 1.5 &&
      h.y > this.y - 1.2 &&
      s.blow(this, { push: 9 }) === 'caught'
    )
      return;
    if (left > 0.05) return;
    this.mode = this.into ? 'stuck' : 'rim';
    if (this.into) {
      this.L.emit('squish', {
        x: this.x + sin(this.yaw) * 1.2,
        y: this.y + 0.4,
        z: this.z + cos(this.yaw) * 1.2,
        power: 1.4,
        n: 0,
      });
      s.emit({ type: 'sawStuck', x: this.x, y: this.y, z: this.z });
    } else s.emit({ type: 'sawStop', x: this.x, y: this.y, z: this.z });
    this.go('recover', this.into || this.half ? 2.5 : 2.0);
  }
  on_recover(s, dt, h) {
    if (this.p > 0.8) this.turn(this.toward(h), 4, dt);
    if (this.p >= 1) {
      this.mode = '';
      this.go('rest', 0.6);
    }
  }
  on_stun() {
    if (this.p >= 1) this.go('rest', 0.4);
  }
  // One gone: he looks after it, and then he shows him the other one. Never brag beside somebody who has fists.
  onHalf() {
    this.first ??= this.mounts.find((m) => m.off).name;
    this.brag = true;
  }
  emote(s, dt) {
    if (this.brag && this.phase === 'ouch' && this.p >= 1) {
      this.brag = false;
      this.taken = 0;
      this.go('boast', 1.7);
      s.emit({ type: 'laugh', kind: 'saw', x: this.x, y: this.y + this.h, z: this.z });
    } else super.emote(s, dt);
  }
  on_boast(s, dt, h) {
    this.turn(this.toward(h), 5, dt);
    if (this.p >= 1) this.go('rest', 0.3);
  }
  marks(m) {
    const o = this.path;
    if (this.phase === 'wind')
      m.lane(this.x, this.y, this.z, o.yaw, o.len + 0.9, 2.5, { p: this.p, locked: this.lock });
    else if (this.phase === 'strike')
      m.lane(this.x, this.y, this.z, this.yaw, max(0.1, o.len - this.dashed) + 0.9, 2.5, { p: 1, locked: true });
  }
}
export const saw = (k, at, o) => new Saw(k, at, o);
