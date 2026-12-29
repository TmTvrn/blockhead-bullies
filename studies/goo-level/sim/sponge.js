// A sponge drinks, a sponge gives back. One class, three ways to stand:
//   post   stands on something. Dry: small and springy. Soaked: swells to `full`, heavy, soft. Wrung: squirts at `aim`.
//   float  lies in a pool, high while dry. Under his boots it drinks and sinks in `drink` seconds; left alone it dries and comes up again.
//   bale   like post but never swells: only a thing to bounce on and wring.
// w 0..1 how much is in it. h its height now, springy. press 0..1 how flat it is squeezed (picture and top both use it).
//   dry, full = heights in metres, spring = metres it throws him, drink = seconds until it has drunk itself full under his boots, dryIn, leak
//   tint: 'foam' | 'cream' 'pink' 'blue' 'lemon' 'old' 'dark' (view/slime/sponges.js)      unseen: true = no picture
//   catch()   somebody comes down on it: dry throws him up, soaked is wrung out under him
//   soak(n, from)  wring(blow)  aim: another sponge (or anything with soak()), or { x, y, z } | null
// Events: bounce (original's), boing { power }, soaked, squirt { from, to, n, time }, squish { power }, soak { n } a squirt arrived in it,
//   glug { w } it swallows once more and sinks (float), sunk (float under), up (float back), drench { foe, n } a squirt hit a bully: brains decide what that means
import { disc, rect, turned } from '../../../game/src/game/course/solids.js';
import { makeSolid } from './solid.js';

const { hypot, min, max, abs, exp, sin, cos, atan2, floor } = Math;
const clamp = (x) => max(0, min(1, x));
// What it is unless its part says otherwise.
const PLAIN = {
  kind: 'post',
  w: 0,
  dry: 1.1,
  full: 2.6,
  spring: 4.9,
  drink: 2,
  dryIn: 3.5,
  leak: 0,
  tint: 'foam',
  aim: null,
  give: 1,
  punch: true,
  on: true,
  partId: '',
  pool: null,
  bob: 0,
  sink: 0.55,
  hops: 0,
  hopAt: -9,
  load: 0,
  // Only some have these. They stand here so that all sponges are built alike: reading them is quicker then.
  yaw: undefined,
  path: undefined,
  leg: undefined,
  offset: undefined,
  hold: undefined,
  onWring: undefined,
  onPunch: undefined,
  target: undefined,
  life: undefined,
  splash: undefined,
  cage: undefined,
  lift: undefined,
  task: undefined,
  deg: undefined,
};

export class Sponge {
  constructor(L, [x, y, z], size, o) {
    Object.assign(this, { L, x, y, z }, PLAIN, o);
    const [a, b] = size;
    this.size = size;
    this.r = b === undefined ? a : hypot(a, b) / 2;
    const poly = b === undefined ? disc(a, 20) : turned(rect(a, b, min(a, b) * 0.22), o.yaw ?? 0);
    this.h = this.want();
    this.hv = 0;
    this.press = 0;
    this.pv = 0;
    this.wobble = { x: 0, z: 0, vx: 0, vz: 0 };
    this.age = 9;
    this.squeezed = 9;
    this.gulps = 0;
    this.under = false;
    this.caught = false;
    this.solid = makeSolid({
      id: this.id,
      skin: 'sponge',
      x,
      z,
      top: this.topNow(),
      depth: this.kind === 'float' ? this.dry + 0.4 : this.h,
      poly,
    });
    this.solid.sponge = this;
    this.solid.partId = this.partId;
    if (this.kind !== 'bale') this.solid.move = true;
    if (this.punch) this.target = this.makeTarget();
  }
  makeTarget() {
    const { x, y, z } = this;
    return {
      x,
      y,
      z,
      r: this.r * 0.8,
      h: this.h,
      aimY: undefined,
      minor: true,
      dead: false,
      kind: 'sponge',
      sponge: this,
      hit: (s, b) => this.punched(s, b),
    };
  }
  get wet() {
    return this.w > 0.45;
  }
  want() {
    return this.kind === 'post' ? this.dry + (this.full - this.dry) * this.w : this.dry;
  }
  // A float first only quivers, then goes down faster and faster.
  base() {
    return this.kind === 'float'
      ? (this.pool?.y ?? this.y) - 0.3 - (this.dry + 0.02 - 0.3 + this.sink) * this.w ** 1.6 - this.bob
      : this.y;
  }
  topNow() {
    return this.base() + this.h * (1 - 0.55 * this.press);
  }
  soak(n) {
    const was = this.w;
    this.w = clamp(this.w + n);
    if (was < 0.98 && this.w >= 0.98) this.L.emit('soaked', { x: this.x, y: this.solid.top, z: this.z, sponge: this });
  }
  // Everything that is in it leaves at once, and lands somewhere.
  wring(power = 1, yaw = 0) {
    const n = this.w;
    this.pv = max(this.pv, 9 * power);
    this.squeezed = 0;
    if (n < 0.12) return 0;
    this.w = 0;
    const from = { x: this.x, y: this.solid.top - this.h * 0.3, z: this.z };
    const to = this.aim;
    const time = 0.45;
    this.L.emit('squirt', {
      x: from.x,
      y: from.y,
      z: from.z,
      from,
      to: to ? { x: to.x, y: to.solid?.top ?? to.y ?? from.y, z: to.z } : null,
      yaw,
      n,
      time,
      sponge: this,
    });
    if (to?.soak)
      this.L.later(time, () => {
        to.soak(n * this.give, this);
        if (to.pv !== undefined) to.pv += 2.5 * n;
        this.L.emit('soak', { x: to.x, y: to.solid?.top ?? to.y, z: to.z, n: n * this.give, sponge: to });
      });
    this.drench(from, to, yaw, n, time);
    this.onWring?.(n, this.L);
    return n;
  }
  // Whoever stands where it lands, or in the way of it, gets wet. Without an aim it goes `yaw`, four metres.
  drench(from, to, yaw, n, time) {
    const L = this.L;
    const dx = to ? to.x - from.x : sin(yaw) * (this.r + 3);
    const dz = to ? to.z - from.z : cos(yaw) * (this.r + 3);
    const l2 = dx * dx + dz * dz || 1;
    for (const f of L.foes) {
      if (f.dead) continue;
      const u = clamp(((f.x - from.x) * dx + (f.z - from.z) * dz) / l2);
      const y = from.y + ((to?.y ?? from.y - 1) - from.y) * u;
      if (
        hypot(f.x - from.x - dx * u, f.z - from.z - dz * u) > (f.r ?? 0.6) + 0.55 ||
        f.y > y + 1.6 ||
        f.y + (f.h ?? 1.6) < y - 0.8
      )
        continue;
      L.later(time * u, () => {
        if (f.dead) return;
        f.drench?.(n, this);
        L.emit('drench', { x: f.x, y: f.y + 1, z: f.z, yaw: atan2(dx, dz), n, foe: f });
      });
    }
  }
  punched(s, b) {
    const k = b.big ? 2 : 1;
    this.wobble.vx += sin(b.yaw) * 5 * k;
    this.wobble.vz += cos(b.yaw) * 5 * k;
    s.freeze = max(s.freeze, 0.03);
    const n = this.wring(k, b.yaw);
    this.L.emit('squish', { x: b.x, y: b.y, z: b.z, yaw: b.yaw, power: k, n, sponge: this });
    s.emit({ type: 'hit', kind: 'sponge', x: b.x, y: b.y, z: b.z, yaw: b.yaw, power: b.dmg });
    this.onPunch?.(n, b);
    return 'hit';
  }
  // Coming down on it. As onSpring in game/systems/bodies.js, over the whole of its top.
  catch(s, h, before) {
    if (!this.on) return false;
    const top = this.solid.top;
    const d = hypot(h.x - this.x, h.z - this.z);
    if (d > this.r + 0.4 || before < top - 0.06 || h.y > top || this.solid.probe(h.x, h.z) > 0.12) return false;
    const fall = -h.vy;
    if (fall < 3.2) return false;
    if (this.wet || this.kind === 'float') {
      const n = this.kind === 'float' ? 0 : this.wring(1);
      this.pv = max(this.pv, min(9, fall * 0.55));
      this.bob += this.kind === 'float' ? min(0.16, fall * 0.012) : 0;
      this.L.emit('squish', { x: h.x, y: top, z: h.z, power: min(1.5, fall / 9), n, sponge: this });
      return false;
    }
    // Standing on it and doing nothing, he is thrown lower every time and comes to rest. A jump on purpose is always the full one.
    const idle = s.stick.m < 0.3 && !s.input.jumpHeld;
    this.hops = this.L.time - this.hopAt < 1.6 && idle ? this.hops + 1 : 0;
    this.hopAt = this.L.time;
    if (this.hops > 2) return false;
    const height = this.spring * [1, 0.45, 0.2][this.hops];
    this.pv = 7;
    this.age = 0;
    this.caught = true;
    s.hero.flatten = 1;
    this.L.pressInto({
      at: { x: h.x, z: h.z },
      high: top,
      low: top - this.h * 0.42,
      time: 0.1,
      height,
      power: height > 3 ? 2 : 1.01,
    });
    this.L.emit('boing', { x: h.x, y: top, z: h.z, power: height / 5, sponge: this });
    return true;
  }
  before(L, dt) {
    const s = this.solid;
    const py = s.top;
    const hero = L.s.hero;
    const on = hero.floor === s && hero.state === 'ground';
    this.age += dt;
    this.squeezed += dt;
    this.load += ((on ? 1 : 0) - this.load) * min(1, dt * 8);
    if (this.kind === 'float') this.swim(L, dt, on);
    else if (this.leak && !on) this.w = clamp(this.w - this.leak * dt);
    this.hv += ((this.want() - this.h) * 70 - this.hv * 9) * dt;
    this.h += this.hv * dt;
    // While it throws him it is just as flat as he is low. Then it shoots up after him, too far, and comes to rest.
    if (this.caught && hero.state === 'press') {
      this.press = clamp(1 - (hero.y - this.base()) / max(0.1, this.h)) / 0.55;
      this.press = min(0.85, this.press);
      this.pv = 0;
    } else {
      if (this.caught) {
        this.caught = false;
        this.pv = -9;
      }
      this.pv += (((on ? 0.16 : 0) - this.press) * 240 - this.pv * (on ? 15 : 9)) * dt;
      this.press = max(-0.24, min(0.85, this.press + this.pv * dt));
    }
    this.bob *= exp(-dt * 3);
    const o = this.wobble;
    o.vx += (-o.x * 150 - o.vx * 7) * dt;
    o.x += o.vx * dt;
    o.vz += (-o.z * 150 - o.vz * 7) * dt;
    o.z += o.vz * dt;
    s.top = this.topNow();
    s.vy = (s.top - py) / dt;
    s.depth = this.kind === 'float' ? this.dry + 0.4 : s.top - this.y;
    s.on = this.on;
    if (this.target) {
      const t = this.target;
      t.x = this.x;
      t.z = this.z;
      t.y = this.kind === 'float' ? s.top - this.h : this.y;
      t.h = max(0.4, s.top - t.y);
      t.dead = !this.on;
    }
  }
  // Under his boots it drinks, swallow by swallow, until it goes under.
  swim(L, dt, on) {
    const s = this.solid;
    const { hero } = L.s;
    const g = floor(this.w * 5);
    if (on && g > this.gulps && this.w < 0.98)
      L.emit('glug', { x: hero.x, y: s.top, z: hero.z, w: this.w, sponge: this, pool: this.pool });
    this.gulps = g;
    if (!this.under && this.w > 0.9) {
      this.under = true;
      L.emit('sunk', { x: this.x, y: this.pool?.y ?? this.y, z: this.z, sponge: this });
    } else if (this.under && this.w < 0.45) {
      this.under = false;
      L.emit('up', { x: this.x, y: this.pool?.y ?? this.y, z: this.z, sponge: this });
    }
    if (on) this.w = clamp(this.w + dt / this.drink);
    else if (!this.hold) this.w = clamp(this.w - dt / this.dryIn);
    if (this.path) this.drift(L, dt);
  }
  // Follows `path` [[x, z], ...] like something that drifts; loops, and dives under between last and first.
  drift(L, dt) {
    const p = this.path;
    const n = p.length;
    const t = ((((L.time + (this.offset ?? 0)) / this.leg) % n) + n) % n;
    const i = floor(t);
    const a = p[i];
    const b = p[(i + 1) % n];
    const u = t - i;
    const s = this.solid;
    const px = s.x;
    const pz = s.z;
    this.x = s.x = a[0] + (b[0] - a[0]) * u;
    this.z = s.z = a[1] + (b[1] - a[1]) * u;
    if (abs(s.x - px) > 1 || abs(s.z - pz) > 1) {
      s.vx = s.vz = 0;
      return;
    }
    s.vx = (s.x - px) / dt;
    s.vz = (s.z - pz) / dt;
  }
}
