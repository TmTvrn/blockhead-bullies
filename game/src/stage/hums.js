// The natives. They wait in cages, get picked on in scenes, and once somebody
// frees them they fly along for a while and then home. In the last ring every
// one of them is back.
import { ease, mix, wrapAngle } from '../core/math.js';
import { Scene } from './scenes.js';

const { sin, cos, atan2, hypot, abs, min, max, sign, PI, floor } = Math;
const NEAR = 30;
const SEEN = 7.5;
const HEAR = 16;
const FOUND = 2.3;
// Out of the cage, a cheer, some company, and home.
const POP = 0.62;
const CHEER = 1.5;
const STAY = 13;
const HOME = 3.4;
const CREW = 3;
const SLOTS = [[-1.55, 1.75, 0.1], [1.6, 2.05, -0.25], [-0.5, 2.75, -1.1]];
// What he sings. His breed decides, see render/rigs/hum.js for the bodies.
const NOTES = [69, 78, 73, 71, 74];
// What the ones without a cage are up to when nobody is looking.
const ALONE = { hide: 'cower', deck: 'asleep', wig: 'sad', sandwich: 'whimper', anchor: 'strain', scarf: 'smug', conduct: 'hum', bully: 'smug', paint: 'hum' };

export class Hums {
  constructor(stage, course) {
    this.stage = stage;
    this.party = 0;
    this.crew = [];
    this.list = (course.hums || []).map((data, index) => this.make(data, index));
    const named = (ids, all) => (ids || []).map((id) => all.find((o) => (o.data?.id ?? o.id) === id)).filter(Boolean);
    this.scenes = (course.scenes || []).map((data) => new Scene(stage, data, named(data.foes, stage.foes), named(data.hums, this.list)));
  }

  make(data, index) {
    const large = data.kind === 'large';
    const size = large ? 1.9 : 1;
    const hum = {
      ...data, data, index, large, free: false, state: data.held ? 'held' : 'idle', age: index * 0.7, act: '', p: 0, yaw: data.yaw || 0,
      mood: '', squash: 0, spin: 0, roll: 0, scale: 1, lookX: 0, lookY: 0, vx: 0, vy: 0, vz: 0, note: large ? 57 : NOTES[index % 5],
      sob: 9, wait: 1 + (index * 0.83) % 2.4, grab: 9, seen: false, hp: large ? 3 : 1, home: { x: data.x, y: data.y, z: data.z, yaw: data.yaw || 0 },
    };
    const open = !data.held || data.held === 'scene';
    hum.target = {
      kind: 'cage', x: data.x, y: data.y, z: data.z, r: 0.75 * size, h: 1.4 * size, aimY: 0.7 * size, minor: true, dead: open,
      hit: (s, b) => {
        hum.hp -= b.dmg || 1;
        hum.grab = 0;
        if (hum.hp > 0) this.say('cageHit', hum);
        else this.release(hum, b);
        return 'hit';
      },
    };
    hum.hold = {
      kind: 'cage', x: data.x, y: data.y + 0.75 * size, z: data.z, range: 4.6 * (large ? 1.25 : 1), w: 0.8 * size, off: open,
      rip: (s) => this.release(hum, { yaw: atan2(hum.x - s.hero.x, hum.z - s.hero.z) }),
    };
    return hum;
  }

  get total() {
    return this.list.length;
  }

  get freed() {
    let n = 0;
    for (const h of this.list) if (h.free) n++;
    return n;
  }

  say(type, h, more) {
    this.stage.emit({ type, kind: h.kind, x: h.x, y: h.y + 0.8, z: h.z, note: h.note, hum: h.index, ...more });
  }

  release(hum, b) {
    if (hum.free) return;
    const { stage } = this;
    const caged = hum.held && hum.held !== 'scene';
    hum.free = hum.target.dead = hum.hold.off = true;
    hum.state = 'pop';
    hum.age = 0;
    hum.from = { x: hum.x, y: hum.y, z: hum.z, yaw: b?.yaw ?? hum.yaw, spin: hum.spin };
    if (caged) stage.emit({ type: 'cageBreak', kind: hum.held, x: hum.x, y: hum.y, z: hum.z, yaw: b?.yaw ?? 0, power: hum.large ? 2 : 1 });
    this.say('humFree', hum, { power: this.freed });
  }

  tick(dt) {
    const { stage } = this;
    const { hero } = stage;
    for (const s of this.scenes) if (!s.over) s.tick(dt);
    const party = stage.boss?.kind === 'bruiser' && stage.course.ring;
    if (party && !this.party) this.gatherRound(stage.course.ring);
    for (const h of this.list) {
      h.age += dt;
      h.sob += dt;
      h.grab += dt;
      if (h.state === 'gone' || h.state === 'acting') continue;
      if (h.state === 'seat') this.sit(h, dt);
      else if (h.free) this.roam(h, dt);
      else if (hypot(h.x - hero.x, h.z - hero.z) < NEAR) this.wait(h, dt);
    }
  }

  // ---- Waiting ----------------------------------------------------------------

  wait(h, dt) {
    const { stage } = this;
    const { hero } = stage;
    const d = hypot(hero.x - h.x, hero.y - h.y, hero.z - h.z);
    const trouble = stage.foes.some((f) => f.awake && !f.dead && !f.doomed && !f.numb && hypot(f.x - h.x, f.z - h.z) < 8);
    const close = d < SEEN && !trouble;
    if (close && !h.seen && !h.joke) this.say('humCurious', h);
    h.seen = close;
    const { joke } = h;
    h.squash = h.sob < 1 ? 0.13 * abs(sin(h.sob * 3 * PI)) * (1 - h.sob) : 0;
    h.y = h.home.y;
    if (h.grab < 0.35) h.mood = 'startled';
    else if (joke) h.mood = close && joke !== 'hide' ? 'curious' : ALONE[joke] || 'hum';
    else if (!h.held) h.mood = trouble ? 'cower' : close ? 'curious' : 'hum';
    else if (trouble) h.mood = 'cower';
    else if (close) {
      // Somebody is coming, and he is not made of boxes.
      h.mood = d < 4 ? 'joy' : 'curious';
      if (d < 4) h.y += 0.16 * abs(sin(h.age * 9));
    } else h.mood = h.secret ? 'hum' : 'whimper';
    if (close || (h.held && d < 12)) this.turn(h, atan2(hero.x - h.x, hero.z - h.z), 5, dt);
    else this.turn(h, h.home.yaw, 3, dt);
    if (joke === 'conduct') h.p = (stage.time / 1.2) % 1;
    h.wait -= dt;
    if (h.wait <= 0 && d < HEAR + 6) {
      // A hidden one hums. That is how he is found.
      if (h.secret || !h.held) {
        this.say(joke === 'hide' ? 'humCheer' : 'hum', h, { power: max(0, 1 - d / HEAR) });
        h.wait = 2.6;
      } else if (h.mood === 'whimper') {
        this.say('whimper', h);
        h.sob = 0;
        h.wait = 3.1 + (h.index % 3) * 0.4;
      } else h.wait = 0.8;
    }
    if (!h.held && d < FOUND && !trouble && hero.hp > 0) this.release(h);
  }

  // ---- Free -------------------------------------------------------------------

  roam(h, dt) {
    const { hero } = this.stage;
    const { age, from } = h;
    if (h.state === 'pop') {
      const u = min(1, age / POP);
      const up = 1 - (1 - u) ** 2;
      h.y = from.y + 2.3 * up;
      h.x = from.x + sin(from.yaw) * 0.9 * u;
      h.z = from.z + cos(from.yaw) * 0.9 * u;
      h.spin = -2 * PI * ease(u);
      h.squash = -0.34 * sin(PI * u);
      h.mood = u < 0.4 ? 'startled' : 'joy';
      if (age < POP) return;
      h.spin = 0;
      h.state = 'cheer';
      h.age = 0;
      h.at = { x: h.x, y: h.y, z: h.z };
      this.say('humCheer', h);
    } else if (h.state === 'cheer') {
      // Two bounces on nothing at all, then round once.
      const u = age / CHEER;
      const hop = abs(sin(min(1, u / 0.62) * 2 * PI));
      h.y = h.at.y - 0.5 * ease(u * 3) + 0.62 * hop;
      h.squash = -0.2 * hop + 0.16 * (1 - hop) * (u < 0.62 ? 1 : 0);
      h.mood = 'joy';
      if (u < 0.62) this.turn(h, atan2(hero.x - h.x, hero.z - h.z), 14, dt);
      else h.yaw += 2 * PI * dt / (CHEER * 0.38);
      if (u < 1) return;
      h.squash = 0;
      h.age = 0;
      h.vx = h.vy = h.vz = 0;
      if (h.large) this.leave(h);
      else {
        h.state = 'follow';
        this.crew.push(h);
        if (this.crew.length > CREW) this.leave(this.crew[0]);
      }
    } else if (h.state === 'follow') this.follow(h, dt);
    else this.fly(h, dt);
  }

  follow(h, dt) {
    const { hero } = this.stage;
    const slot = this.crew.indexOf(h);
    const [dx, dy, dz] = SLOTS[max(0, slot) % CREW];
    const lift = 0.14 * sin(h.age * 3.1 + h.index * 2);
    // On a spring, so he swings wide in the bends and is late for every stop.
    const k = 34;
    const c = 8.5;
    h.vx += (k * (hero.x + dx - h.x) - c * h.vx) * dt;
    h.vy += (k * (hero.y + dy + lift - h.y) - c * h.vy) * dt;
    h.vz += (k * (hero.z + dz - h.z) - c * h.vz) * dt;
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    h.z += h.vz * dt;
    const v = hypot(h.vx, h.vz);
    this.turn(h, v > 1.6 ? atan2(h.vx, h.vz) : atan2(hero.x - h.x, hero.z - h.z), 9, dt);
    h.spin = min(0.5, v * 0.045);
    h.mood = h.glee > 0 ? 'joy' : this.stage.boss || h.scare > 0 ? 'startled' : v > 5 ? 'joy' : 'hum';
    h.glee = max(0, (h.glee || 0) - dt);
    h.scare = max(0, (h.scare || 0) - dt);
    if (h.age > STAY || hypot(hero.x - h.x, hero.y - h.y, hero.z - h.z) > 24) this.leave(h);
  }

  leave(h) {
    this.crew = this.crew.filter((o) => o !== h);
    h.state = 'home';
    h.age = 0;
    h.at = { x: h.x, y: h.y, z: h.z, yaw: h.yaw };
    this.say('humCheer', h);
  }

  // A wave, a loop, and off over the hills.
  fly(h, dt) {
    const u = h.age / HOME;
    const { at } = h;
    h.mood = 'joy';
    if (u < 0.24) {
      this.turn(h, 0, 8, dt);
      h.y = at.y + 0.5 * ease(u / 0.24);
      h.roll = 0.3 * sin(u * 60);
      h.spin *= 0.9;
      return;
    }
    const w = (u - 0.24) / 0.76;
    const side = h.index % 2 ? 1 : -1;
    const loop = min(1, w / 0.5);
    const off = max(0, w - 0.42) / 0.58;
    h.roll = 0;
    h.yaw = PI;
    h.spin = 2 * PI * ease(loop) * -1 + 0.6 * ease(off * 3);
    h.x = at.x + side * (1.2 * sin(loop * PI) + 16 * off * off);
    h.y = at.y + 0.5 + 1.5 * (1 - cos(loop * 2 * PI)) + 17 * off ** 1.7;
    h.z = at.z - 1.6 * sin(loop * 2 * PI) - 42 * off * off;
    h.scale = 1 - 0.75 * ease((off - 0.6) / 0.4);
    if (u >= 1) h.state = 'gone';
  }

  turn(h, yaw, rate, dt) {
    const d = wrapAngle(yaw - h.yaw);
    h.yaw += sign(d) * min(abs(d), abs(d) * rate * dt + 0.2 * dt);
  }

  // ---- The last ring ------------------------------------------------------------

  // Everybody Pip freed comes down on the ropes, opposite the camera.
  gatherRound(ring) {
    this.party = 1;
    this.crew.length = 0;
    const guests = this.list.filter((h) => h.free);
    guests.forEach((h, i) => {
      const row = floor(i / 11);
      const count = min(11, guests.length - row * 11);
      const u = count > 1 ? (i % 11) / (count - 1) : 0.5;
      const a = PI + mix(-1.75, 1.75, u) + row * 0.12;
      const r = ring.r + 0.15 + row * 1.5;
      h.state = 'seat';
      h.age = -0.5 - 0.13 * ((i * 7) % guests.length);
      h.seat = { x: ring.x + r * sin(a), y: ring.y + 0.95 + row * 0.9, z: ring.z + r * cos(a), yaw: a + PI };
      h.spin = h.roll = h.squash = 0;
      h.scale = 1;
      h.glee = 0;
      h.scare = 0;
    });
  }

  sit(h, dt) {
    const { seat, age } = h;
    const u = ease(age / 1.3);
    h.glee = max(0, h.glee - dt);
    h.scare = max(0, h.scare - dt);
    h.x = seat.x;
    h.z = seat.z;
    h.yaw = seat.yaw + (1 - u) * 7;
    const land = age - 1.3;
    const hop = h.glee > 0 ? abs(sin(h.glee * 11 + h.index)) : 0;
    h.y = seat.y + (1 - u) * 16 + 0.45 * hop;
    h.squash = land > 0 && land < 0.4 ? 0.4 * sin(land * PI / 0.4) : -0.16 * hop;
    h.mood = h.glee > 0 || u < 1 ? 'joy' : h.scare > 0 ? 'cower' : (floor(this.stage.time * 0.5 + h.index * 0.37) % 4 ? 'curious' : 'whimper');
  }

  crowd(feel, time) {
    let first = null;
    for (const h of this.list) {
      if (h.state !== 'seat' && h.state !== 'follow') continue;
      h[feel] = time + 0.05 * (h.index % 7);
      first ||= h;
    }
    if (first && feel === 'glee') this.say('humCheer', first);
  }

  // ---- The stage talks ------------------------------------------------------------

  gather(targets, holds) {
    const { hero } = this.stage;
    for (const h of this.list) {
      if (h.target.dead || hypot(h.x - hero.x, h.z - hero.z) > 14) continue;
      targets.push(h.target);
      if (!h.hold.off) holds.push(h.hold);
    }
  }

  event(e) {
    if (e.type === 'cageGrab') {
      for (const h of this.list) if (!h.free && hypot(h.x - e.x, h.z - e.z) < 0.5) h.grab = 0;
    } else if (e.type === 'ko' || e.type === 'counter') this.crowd('glee', 0.9);
    else if (e.type === 'bossKO' || e.type === 'win') this.crowd('glee', 9);
    else if (e.type === 'hit' && e.kind === 'bruiser') this.crowd('glee', 0.7);
    else if (e.type === 'hurt') this.crowd('scare', 1.2);
  }

  save() {
    return this.list.map((h) => h.free);
  }

  load(saved) {
    this.list.forEach((h, i) => {
      if (!saved[i]) return;
      h.free = h.target.dead = h.hold.off = true;
      h.state = 'gone';
    });
    for (const s of this.scenes) s.check();
  }
}
