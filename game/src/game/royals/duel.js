// The Queen does it herself for once. Three storeys of hair, three rounds. She
// waltzes, she has herself carried, she fans up a storm, and each time it ends
// with her dizzy and the bottom box loose.
import { ease, mix } from '../../core/math.js';
import { LAUGH } from '../beats.js';
import { Boing } from '../foes/bullies.js';
import { farewell } from '../camera/royalShots.js';

const { sin, cos, hypot, abs, min, max, sqrt, PI } = Math;
const SPAN = 11;
const WALTZ = { wide: 2.8, time: 0.95 };
const RUSH = { wide: 3.4, time: 1.05 };
const GUST = { long: 10, wide: 3.2, speed: 15 };
const DIZZY = 3.4;
const RIDE = 1.3;
// Nobody has to be good at clapping. She runs out of breath as well.
const PUFFED = 3;
const PLAN = [['waltz'], ['rush'], ['shriek', 'gust', 'gust', 'gust']];
const HUFF = [0.2, 0.36, 0.56];
const LIMP = { think() {}, settle() {}, watch() {} };

export class Duel {
  constructor(q) {
    Object.assign(this, { q, lost: 0, step: 0, front: 0, waves: 0, gusts: 0, turns: 0, crew: [], first: false });
    Object.assign(q, { boss: true, big: true });
    q.extra.lost = 0;
    q.grab = {
      kind: 'knob', foe: q, x: 0, y: 0, z: 0, range: 6, cone: 1.5, bias: -2, off: true,
      pull: (p) => {
        q.extra.tug = p;
      },
      done: () => this.pluck(),
    };
  }

  // She laughs too long. She always has.
  get open() {
    const { q } = this;
    return q.phase === 'dizzy' || (q.phase === 'howl' && !this.first && !this.crew.length && q.p > LAUGH.ho[2] && q.p < 0.97);
  }

  begin(s) {
    const { q } = this;
    q.awake = true;
    q.ghost = false;
    this.first = true;
    this.hurts = this.count(s);
    s.startBoss(q);
    q.do(s, 'howl');
    q.say(s, 'entrance', { foe: q, title: q.title, sub: q.sub || 'If you want it done properly' });
  }

  count({ hero: h }) {
    return (h.hits || 0) + (h.falls || 0);
  }

  tick(s, dt) {
    const { q } = this;
    const h = s.hero;
    this.s = s;
    if (!this.mid) {
      const { ring } = s.course;
      this.mid = ring ? { x: ring.x, z: ring.z, r: ring.r - 1.4 } : { x: q.home.x, z: q.home.z, r: 8 };
      this.floor = q.home.y;
    }
    const { grab } = q;
    Object.assign(grab, { x: q.x + sin(q.yaw) * 0.7, y: q.y + 3.3 - 0.4 * this.lost, z: q.z + cos(q.yaw) * 0.7 });
    if (h.state === 'tug' && h.tugging?.target === grab) {
      q.age = min(q.age, q.phase === 'dizzy' ? 1 : LAUGH.time * 0.6);
      return;
    }
    q.extra.tug = 0;
    grab.off = !this.open;
    if (!q.awake) {
      if (q.gap(h) < q.sight && abs(h.y - q.y) < 3 && h.state === 'ground') this.begin(s);
      return;
    }
    const n = this.count(s);
    if (n > this.hurts && ['stroll', 'recover'].includes(q.phase)) {
      this.hurts = n;
      q.do(s, 'howl');
      return;
    }
    if (this.crew.length) this.carry(s, dt);
    this[q.phase]?.(s, dt, h);
  }

  howl(s) {
    const { q } = this;
    q.laugh(s);
    if (q.phase === 'howl') return;
    this.first = false;
    this.hurts = this.count(s);
    q.go('stroll', 0.8);
  }

  stroll(s, dt, h) {
    const { q } = this;
    q.turn(q.toward(h), 4, dt);
    const gap = q.gap(h);
    this.glide(q.toward(h) + (gap > 7 ? 0 : gap < 4 ? PI : PI / 2), 2.6, dt);
    if (q.p < 1 || h.state === 'dead' || h.state === 'fall') return;
    const plan = PLAN[this.lost];
    const act = plan[this.step++ % plan.length];
    if (act === 'rush' && !this.crew.length) {
      this.call(s);
      return;
    }
    this.act = q.extra.act = act;
    q.go('wind', act === 'rush' ? 1.2 : 1.1);
    s.emit({ type: 'wind', kind: 'queen', who: 'queen', x: q.x, y: q.y, z: q.z, power: 1 });
    if (act === 'shriek') q.say(s, 'shriek', { power: 2 });
    if (act === 'gust') q.say(s, 'fan', { power: 2 });
  }

  glide(way, speed, dt) {
    const { q, mid } = this;
    const x = q.x + sin(way) * speed * dt - mid.x;
    const z = q.z + cos(way) * speed * dt - mid.z;
    const k = min(1, mid.r / (hypot(x, z) || 1));
    q.x = mid.x + x * k;
    q.z = mid.z + z * k;
    q.move = 1;
  }

  // ---- Two under one lady ----------------------------------------------------

  call(s) {
    const { q } = this;
    q.say(s, 'order', { power: 2 });
    q.go('point', 1.3);
    this.crew = [-1, 1].map((side) => {
      const at = this.seat(side);
      const f = new Boing({ kind: 'boing', x: at.x, y: this.floor + 9, z: at.z, yaw: q.yaw, pay: 0, sight: 30 });
      Object.assign(f, LIMP, { ghost: true, awake: true, side });
      s.foes.push(f);
      return f;
    });
  }

  seat(side) {
    const { q } = this;
    return { x: q.x + cos(q.yaw) * side * 0.95, z: q.z - sin(q.yaw) * side * 0.95 };
  }

  carry(s, dt) {
    const { q } = this;
    if (this.crew.some((f) => f.dead || f.doomed)) {
      this.spill(s);
      return;
    }
    const up = q.phase === 'point';
    for (const f of this.crew) {
      const at = this.seat(f.side);
      const drop = up ? max(0, 1 - q.p * 2.2) ** 2 * 9 : 0;
      Object.assign(f, { x: at.x, y: this.floor + drop, z: at.z, yaw: q.yaw, vx: 0, vz: 0, floor: null, ghost: up });
      if (f.phase !== 'walk') f.go('walk', 1);
      f.move = 1;
    }
    // Out of reach up there. They are not.
    q.ghost = true;
    const to = this.floor + (up ? RIDE * ease(max(0, q.p - 0.5) * 2) : RIDE);
    q.y += (to - q.y) * min(1, dt * 12);
  }

  point() {
    if (this.q.p >= 1) this.q.go('stroll', 0.6);
  }

  spill(s) {
    const { q } = this;
    for (const f of this.crew) {
      for (const k of Object.keys(LIMP)) delete f[k];
      if (f.dead || f.doomed) continue;
      f.ghost = false;
      f.stun(s, 4);
    }
    this.crew = [];
    q.y = this.floor;
    q.ghost = false;
    q.say(s, 'gasp', { power: 2 });
    s.emit({ type: 'slam', kind: 'queen', x: q.x, y: this.floor, z: q.z, power: 1.4 });
    this.daze(s);
  }

  // ---- Her four tricks -------------------------------------------------------

  wind(s, dt, h) {
    const { q, act } = this;
    if (q.p < 0.68) q.turn(q.toward(h), 6, dt);
    if (q.p < 1) return;
    s.emit({ type: 'strike', kind: 'queen', who: 'queen', x: q.x, y: q.y + 1, z: q.z, yaw: q.yaw });
    if (act === 'waltz' || act === 'rush') {
      this.from = { x: q.x, z: q.z, yaw: q.yaw, long: this.reach() };
      this.struck = false;
      q.go(act, (act === 'waltz' ? WALTZ : RUSH).time);
    } else if (act === 'gust') {
      this.front = 1;
      this.gusts++;
      q.go('gust', (GUST.long - 1) / GUST.speed + 0.2);
      s.emit({ type: 'gust', kind: 'queen', who: 'queen', x: q.x, y: q.y + 1.4, z: q.z, yaw: q.yaw, power: GUST.long });
    } else {
      this.waves = 0;
      q.go('shriek', 2.3);
    }
  }

  // Not one step further than the floor goes.
  reach() {
    const { q, mid } = this;
    const x = q.x - mid.x;
    const z = q.z - mid.z;
    const b = x * sin(q.yaw) + z * cos(q.yaw);
    return min(SPAN, max(2, -b + sqrt(max(0, b * b - (x * x + z * z) + (mid.r + 0.6) ** 2))));
  }

  cross(s, h, wide) {
    const { q, from } = this;
    const u = ease(q.p);
    q.x = from.x + sin(from.yaw) * from.long * u;
    q.z = from.z + cos(from.yaw) * from.long * u;
    if (this.struck || hypot(h.x - q.x, h.z - q.z) > wide / 2 + 0.1 || abs(h.y - this.floor) > 2.6) return;
    this.struck = true;
    s.blow(q, { push: 11, clap: false });
  }

  waltz(s, dt, h) {
    const { q, from } = this;
    this.cross(s, h, WALTZ.wide);
    q.yaw = from.yaw + 6 * PI * ease(q.p);
    if (q.p < 1) return;
    q.yaw = from.yaw;
    // The first turn is only to show off.
    if (++this.turns % 2) q.go('recover', 0.8);
    else this.daze(s);
  }

  rush(s, dt, h) {
    this.cross(s, h, RUSH.wide);
    if (this.q.p >= 1) this.q.go('pant', 2.4);
  }

  // They need a moment. She is not made of paper.
  pant(s, dt, h) {
    const { q } = this;
    q.turn(q.toward(h), 1.2, dt);
    if (q.p >= 1) q.go('stroll', 0.6);
  }

  gust(s, dt, h) {
    const { q } = this;
    const was = this.front;
    this.front = q.extra.front = min(GUST.long, was + GUST.speed * dt);
    const dx = h.x - q.x;
    const dz = h.z - q.z;
    const along = dx * sin(q.yaw) + dz * cos(q.yaw);
    const off = abs(dx * cos(q.yaw) - dz * sin(q.yaw));
    if (along >= was - 0.3 && along < this.front + 0.1 && along < GUST.long && off < GUST.wide / 2 + 0.15 && abs(h.y - q.y) < 2.4) {
      const at = { x: mix(h.x, q.x, 0.2), y: h.y, z: mix(h.z, q.z, 0.2) };
      if (s.blow(q, { at, push: 12 }) === 'caught') return;
    }
    if (q.p < 1) return;
    if (this.gusts >= PUFFED) this.daze(s);
    else q.go('recover', 0.9);
  }

  shriek(s) {
    const { q } = this;
    if (this.waves < 3 && q.p >= 0.02 + this.waves * 0.36) {
      this.waves++;
      s.wave(q.x, q.y, q.z, 14, 7.4, q);
      q.say(s, 'ho', { power: this.waves });
    }
    if (q.p >= 1) q.go('recover', 0.8);
  }

  recover(s, dt, h) {
    const { q } = this;
    q.turn(q.toward(h), 3, dt);
    if (q.p >= 1) q.go('stroll', 0.7);
  }

  // Her own wind in her own hair.
  stun(s) {
    if (this.q.phase === 'gust') this.daze(s);
  }

  daze(s) {
    const { q } = this;
    this.gusts = 0;
    q.go('dizzy', DIZZY);
    s.emit({ type: 'stun', kind: 'queen', x: q.x, y: q.y + 4.4, z: q.z });
  }

  dizzy() {
    const { q } = this;
    if (q.p >= 1) q.go('stroll', 0.6);
  }

  // ---- Hair ------------------------------------------------------------------

  // The bottom one, like a tablecloth. The rest comes down a floor.
  pluck() {
    const { q, s } = this;
    const { x, y, z } = q.grab;
    q.grab.off = true;
    q.extra.tug = 0;
    q.extra.lost = q.extra.loose = ++this.lost;
    q.hp = 3 - this.lost;
    q.flash = 1;
    this.step = 0;
    this.hurts = this.count(s);
    s.freeze = max(s.freeze, 0.14);
    s.emit({ type: 'hairOff', kind: 'queen', who: 'queen', x, y, z, yaw: q.yaw, power: this.lost });
    s.emit({ type: 'hit', kind: 'queen', x, y, z, yaw: q.yaw + PI, power: 3 });
    q.do(s, 'aghast');
  }

  aghast(s) {
    const { q } = this;
    if (q.p < 1) return;
    q.extra.loose = 0;
    if (this.lost < 3) {
      q.do(s, 'scold');
      return;
    }
    q.ghost = true;
    this.beat = 0;
    q.go('huff', 2.4);
  }

  scold() {
    if (this.q.p >= 1) this.q.go('stroll', 0.5);
  }

  // Nose up. None of this happened. Ho, ho, eep.
  huff(s) {
    const { q } = this;
    while (this.beat < 3 && q.p >= HUFF[this.beat]) {
      const last = this.beat++ === 2;
      q.say(s, last ? 'squeak' : 'ho', { power: last ? 1 : 2 });
    }
    if (q.p < 1) return;
    this.from = { x: q.x, y: q.y, z: q.z, size: q.scale };
    s.kos++;
    s.hero.inv = 4;
    q.go('leave', 3);
    s.emit({ type: 'bossKO', kind: 'queen', x: q.x, y: q.y + 2, z: q.z, yaw: q.yaw, power: 2, groundY: q.y, moment: farewell(q) });
    s.emit({ type: 'blastOff', who: 'queen', kind: 'queen', x: q.x, y: q.y, z: q.z, power: 1 });
    // Whoever is still standing about goes home on foot.
    for (const f of s.foes) if (f.kind === 'boing' && f.side && !f.dead && !f.doomed) f.hit(s, { dmg: 9, kind: 'throw', yaw: PI, x: f.x, y: f.y + 0.6, z: f.z, push: 7 });
  }

  leave(s) {
    const { q, from } = this;
    const u = q.p;
    const v = u * u;
    q.x = from.x - 16 * v;
    q.y = from.y + 3 * u + 30 * v;
    q.z = from.z - 28 * v;
    q.scale = from.size * (1 - 0.86 * v);
    if (!this.shoe && u > 0.3) {
      this.shoe = { x: q.x, y: q.y, z: q.z, at: q.age };
      s.emit({ type: 'shoeOff', kind: 'queen', who: 'queen', x: q.x, y: q.y, z: q.z, groundY: from.y });
    }
    if (this.shoe) q.extra.shoe = this.drop();
    if (u < 1) return;
    s.emit({ type: 'twinkle', who: 'queen', x: q.x, y: q.y, z: q.z, power: 2, groundY: from.y });
    s.emit({ type: 'queenDown', kind: 'queen', x: this.mid.x, y: from.y, z: this.mid.z });
    s.pay({ x: this.mid.x, y: from.y + 1, z: this.mid.z }, 24);
    if (s.boss === q) s.boss = null;
    q.dead = true;
  }

  // The shoe stays with the ground, so in her eyes it is the shoe that leaves.
  drop() {
    const { q, shoe } = this;
    const t = q.age - shoe.at;
    const x = shoe.x - q.x;
    const z = shoe.z - q.z;
    return [
      (x * cos(q.yaw) - z * sin(q.yaw)) / q.scale + 0.28,
      (max(this.floor + 0.2, shoe.y - 6 * t * t) - q.y) / q.scale,
      (x * sin(q.yaw) + z * cos(q.yaw)) / q.scale + 0.72,
      1 / q.scale,
    ];
  }

  marks(m) {
    const { q, act } = this;
    if (q.phase !== 'wind') return;
    const look = { p: q.p, locked: q.p > 0.68 };
    if (act === 'waltz' || act === 'rush') m.lane(q.x, this.floor, q.z, q.yaw, this.reach() + 0.8, (act === 'waltz' ? WALTZ : RUSH).wide, look);
    else if (act === 'gust') m.lane(q.x, q.y, q.z, q.yaw, GUST.long, GUST.wide, look);
    else m.disc(q.x, q.y, q.z, 1.8, look);
  }
}
