// The natives. They wait in cages, get picked on in scenes, and once somebody
// frees them they fly along for a while and then home. In the last ring every
// one of them is back.
import { company } from './company.js';
import { seatAll, sit } from './guests.js';
import { makeHum } from './hum.js';
import { Scene } from './scenes.js';
import { wait } from './waiting.js';

const { hypot } = Math;
const NEAR = 30;

// Old Oom's breath. In, a moment of nothing, out, and a long rest.
export const SNORE = { every: 7.2, in: 1.9, out: 2.25, end: 4.5 };

export class Hums {
  constructor(stage, course) {
    this.stage = stage;
    this.party = 0;
    this.itch = 0;
    this.crew = [];
    this.list = (course.hums || []).map((data, index) => makeHum(this, data, index));
    // By id, or by its place in the course, which is what courseKit writes.
    const cast = (who, all, at) => (who || []).map((id) => all.find((o) => (typeof id === 'number' ? o[at] : o.data.id) === id)).filter(Boolean);
    this.scenes = (course.scenes || []).map((data) => new Scene(stage, data, cast(data.foes, stage.foes, 'place'), cast(data.hums, this.list, 'index')));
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
    // Every one would be a nuisance. The first, and then now and again.
    if (this.freed % 4 === 1) this.itch = 2.2;
  }

  tick(dt) {
    const { stage } = this;
    const { hero } = stage;
    for (const s of this.scenes) if (!s.over) s.tick(dt);
    if (stage.course.oom && !stage.finale) this.snore(dt);
    if (!this.party && stage.boss?.kind === 'king' && stage.course.ring) this.gatherRound(stage.course.ring);
    for (const h of this.list) {
      h.age += dt;
      h.sob += dt;
      h.grab += dt;
      if (h.state === 'gone' || h.state === 'acting') continue;
      if (h.state === 'seat') sit(h, stage.time, dt);
      else if (h.free) company[h.state](this, h, dt);
      else if (hypot(h.x - hero.x, h.z - hero.z) < NEAR) wait(this, h, dt);
    }
  }

  // The hill under it all. He feels it when small ones come home.
  snore(dt) {
    if (this.stage.time % SNORE.every < dt) this.sayOom('oomBreath', 1);
    if (this.itch > 0 && (this.itch -= dt) <= 0) this.sayOom('oomStir', this.freed / this.total);
  }

  sayOom(type, power) {
    const { oom } = this.stage.course;
    this.stage.emit({ type, kind: 'oom', x: oom.x, y: oom.y + 60, z: oom.z, power });
  }

  gatherRound(ring) {
    this.party = 1;
    seatAll(this, ring);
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
    else if (e.type === 'hit' && e.kind === 'king') this.crowd('glee', 0.7);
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
