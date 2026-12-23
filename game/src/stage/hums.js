// The natives. For now a Hum only waits in a box until somebody breaks it.
const { hypot } = Math;

export class Hums {
  constructor(stage, course) {
    this.stage = stage;
    this.scenes = (course.scenes || []).map((data) => ({ data, over: false }));
    this.list = (course.hums || []).map((data, index) => {
      const hum = { ...data, data, index, free: false, state: data.held ? 'held' : 'idle', age: 0, act: '', p: 0 };
      hum.target = {
        kind: 'cage', x: data.x, y: data.y, z: data.z, r: 0.6, h: 1.3, aimY: 0.7, minor: true, dead: !data.held,
        hit: (s, b) => {
          hum.target.dead = true;
          this.release(hum, b);
          return 'hit';
        },
      };
      return hum;
    });
  }

  get total() {
    return this.list.length;
  }

  get freed() {
    return this.list.reduce((n, h) => n + (h.free ? 1 : 0), 0);
  }

  release(hum, b) {
    if (hum.free) return;
    hum.free = true;
    hum.state = 'free';
    hum.age = 0;
    this.stage.emit({ type: 'cageBreak', kind: hum.held, x: hum.x, y: hum.y, z: hum.z, yaw: b?.yaw ?? 0 });
    this.stage.emit({ type: 'humFree', kind: hum.kind, x: hum.x, y: hum.y + 1, z: hum.z, power: this.freed });
  }

  tick(dt) {
    for (const h of this.list) h.age += dt;
  }

  gather(targets) {
    const { hero } = this.stage;
    for (const h of this.list) if (!h.target.dead && hypot(h.x - hero.x, h.z - hero.z) < 14) targets.push(h.target);
  }

  event() {}

  save() {
    return this.list.map((h) => h.free);
  }

  load(saved) {
    this.list.forEach((h, i) => {
      if (!saved[i]) return;
      h.free = h.target.dead = true;
      h.state = 'free';
    });
  }
}
