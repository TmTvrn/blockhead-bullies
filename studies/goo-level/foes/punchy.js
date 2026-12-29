// Punchy: a box with one enormous glove on a scissor arm, and very proud of it. The glove flies out along its lane, hangs there for a
// moment, and then it pulls him after it: he lands on his seat. While he tows it home the arm can be struck from the side: six good ones and it is off.
// From the second round on he has a trick, every other time: he only twitches, laughs at whoever jumped, and then he means it. Who does not jump may hit him while he laughs.
// All lengths are measured on the body (cast/punchy) and follow `size`: FAR = the front of the glove, OFF = how far the arm sits beside his nose.
//   extra.reach 0..1 how far the arm is out     mode 'out' while it hangs
//   ox, oz              his own fist drags him along: his body is that far from where his boots belong. The picture stands him on (x - ox, z - oz)
//   ax, az, far         where his arm begins and how far the front of the glove gets: the glove is at (ax, az) + (sin, cos)(yaw) * far * reach
// Whoever makes him punch out over an edge sees him sail after his own glove, look down, and go.
import { floorAt } from '../../../game/src/game/course/solids.js';
import { Bully, inLane } from './kit.js';

const { sin, cos, min, max } = Math;
const FAR = 3.15;
const OFF = 0.86; // his lane runs beside his nose, and he aims with the arm, not with the nose
// Where the fist has dragged him, along his nose, at size 1: [p, metres], read off the finished clips.
const TOW = {
  wind: [
    [0, 0],
    [1, -1.19],
  ],
  strike: [
    [0, -1.19],
    [0.07, -0.77],
    [0.27, -0.72],
    [0.34, -0.1],
    [0.48, 0.22],
    [0.62, 0.81],
    [0.68, 1.1],
    [0.75, 0.95],
    [1, 0.9],
  ],
  recover: [
    [0, 0.9],
    [0.25, 0.9],
    [0.31, 0.57],
    [0.37, -0.06],
    [0.43, -0.62],
    [0.56, -1.06],
    [0.8, -1.1],
    [0.93, -0.29],
    [1, 0],
  ],
};

const read = (l, p) => {
  let i = 1;
  while (i < l.length - 1 && p > l[i][0]) i++;
  const a = l[i - 1];
  const b = l[i];
  return a[1] + (b[1] - a[1]) * ((p - a[0]) / (b[0] - a[0]));
};
const under = {};

export class Punchy extends Bully {
  constructor(k, at, o) {
    super(
      k,
      {
        kind: 'punchy',
        body: 'punchy',
        stand: 'saw',
        hp: 9,
        size: 1.2,
        r: 0.85,
        h: 2.1,
        aimY: 1.1,
        sight: 9,
        weight: 1.5,
        mounts: { arm: { at: 0, wide: 0, hp: 6 } },
      },
      at,
      o,
    );
    this.extra.reach = 0;
    this.round = 0;
    this.sly = false;
    this.ox = this.oz = this.drag = 0;
    this.far = FAR * this.size;
    this.off = OFF * this.size;
    // The arm in the air is a thing of its own to aim at.
    this.arm = k.target({
      x: at[0],
      y: at[1],
      z: at[2],
      r: 0.6,
      h: 1.8,
      aimY: 0.8,
      minor: false,
      kind: 'punchy',
      hit: (b) => this.hit(k.L.s, { ...b, mount: this.mounts[0] }) ?? undefined,
    });
    k.thing({
      at: this,
      range: 40,
      target: this.arm,
      before: () => {
        const a = this.arm;
        const d = this.far * 0.52;
        a.dead = this.over || this.dead || this.extra.reach < 0.5 || this.phase === 'wind';
        a.x = this.ax + sin(this.yaw) * d;
        a.z = this.az + cos(this.yaw) * d;
        a.y = this.y;
      },
    });
  }
  get lag() {
    return 0.12;
  }
  get ax() {
    return this.x - this.ox + cos(this.yaw) * this.off;
  }
  get az() {
    return this.z - this.oz - sin(this.yaw) * this.off;
  }
  aim(h) {
    const d = this.gap(h);
    return this.toward(h) - Math.asin(min(0.7, this.off / max(d, this.off)));
  }
  relent(home) {
    if (home && !this.over && !this.dead && !this.falls) this.ox = this.oz = this.drag = 0;
    super.relent(home);
  }
  // All his thinking is done from where his boots belong.
  tick(s, dt) {
    if (this.falls) {
      if ((this.hang -= dt) > 0) return;
      this.p = min(1, this.p + dt);
      this.vy -= 30 * dt;
      this.y += this.vy * dt;
      if (this.y < s.killY() - 1 || this.y < this.home.y - 14) {
        this.falls = false;
        this.lost(s);
      }
      return;
    }
    this.x -= this.ox;
    this.z -= this.oz;
    super.tick(s, dt);
    const t = !this.over && !this.doomed && TOW[this.phase];
    this.drag = t ? read(t, this.p) * this.size : this.drag * max(0, 1 - dt * 9);
    this.ox = sin(this.yaw) * this.drag;
    this.oz = cos(this.yaw) * this.drag;
    this.x += this.ox;
    this.z += this.oz;
    if (
      this.phase === 'recover' &&
      this.p < 0.1 &&
      this.floor &&
      !floorAt(s.solids, this.x + sin(this.yaw) * 0.95, this.z + cos(this.yaw) * 0.95, this.y, 0, 0.5, under)
    ) {
      this.falls = this.ghost = true;
      this.hang = 0.7;
      this.vy = 0;
      this.phase = 'gasp';
      this.p = 0;
      s.emit({ type: 'gasp', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z });
    }
  }
  on_idle(s, dt, h) {
    this.turn(this.toward(h), 5, dt);
    const d = this.gap(h);
    if (d > this.far - 0.9 && d < this.sight + 4) this.walk(s, this.toward(h), 2.7, dt);
    else if (d < 1.2) this.walk(s, this.toward(h) + Math.PI, 1.8, dt);
    this.extra.reach = max(0, this.extra.reach - dt * 4);
    if (this.p >= 1 && d < this.far - 0.2 && Math.abs(h.y - this.y) < 1.8 && s.mayAttack(this))
      this.tell(s, this.tier > 1 || this.sly ? 0.95 : 1.25);
  }
  on_wind(s, dt, h) {
    if (this.p < 0.62) this.turn(this.aim(h), 7, dt);
    this.extra.reach = 0;
    if (this.p < 1) return;
    if (this.round++ % 2 && !this.sly) {
      this.sly = true;
      this.mode = '';
      this.go('laugh', 0.95);
      this.L.emit('feint', { x: this.x, y: this.y + 1.2, z: this.z, foe: this });
      s.emit({ type: 'laugh', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z });
      return;
    }
    this.sly = false;
    {
      this.go('strike', 1.22);
      this.struck = false;
      this.L.emit('glove', { x: this.x, y: this.y + 0.9, z: this.z, yaw: this.yaw });
    }
  }
  on_strike(s, dt, h) {
    const out = (this.extra.reach = min(1, this.age / 0.13));
    if (
      !this.struck &&
      this.age < 0.42 &&
      inLane(h, this.ax, this.y, this.az, this.yaw, 0, this.r + out * (this.far - this.r), 0.5 * this.size, 1.5)
    ) {
      this.struck = true;
      if (s.blow(this, { push: 10 }) === 'caught') return;
    }
    if (this.p >= 1) {
      this.mode = 'out';
      this.go('recover', this.tier > 1 ? 1.9 : 2.4);
    }
  }
  on_recover() {
    this.extra.reach = this.p < 0.4 ? 1 : max(0, 1 - (this.p - 0.4) / 0.3);
    if (this.p >= 1) {
      this.mode = '';
      this.go('rest', 0.7);
    }
  }
  on_stun() {
    this.extra.reach = 0;
    if (this.p >= 1) this.go('rest', 0.5);
  }
  on_back(s, dt, h) {
    this.extra.reach = max(0, this.extra.reach - dt * 4);
    super.on_back(s, dt, h);
  }
  marks(m) {
    if (this.phase === 'wind' || (this.phase === 'strike' && this.age < 0.2))
      m.lane(this.ax, this.y, this.az, this.yaw, this.far, 1.1 * this.size, {
        p: this.phase === 'wind' ? this.p : 1,
        locked: this.p > 0.62 || this.phase === 'strike',
      });
  }
}
export const punchy = (k, at, o) => new Punchy(k, at, o);
