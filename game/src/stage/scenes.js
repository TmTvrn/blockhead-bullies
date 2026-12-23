// Bullies at play, seen from two rooms away. A scene runs until somebody in it
// spots Pip. Then the Hum is dropped, and once the last bully is down he is free.
import { floorAt } from './solids.js';

const { hypot, max } = Math;
const under = {};
const SEEN = 8.6;
const RANGE = 27;

export class Scene {
  constructor(stage, data, foes, hums) {
    Object.assign(this, { stage, data, foes, hums, age: 0, playing: true, over: false, alarm: 0 });
    for (const h of hums) if (h.held === 'scene' || !h.held) h.state = 'acting';
  }

  // Coming back from a bell: whoever is free is not picked on twice.
  check() {
    if (this.hums.every((h) => h.free)) this.over = true;
  }

  get beaten() {
    return this.foes.every((f) => f.dead || f.doomed);
  }

  tick(dt) {
    const { stage, foes, hums } = this;
    if (!stage.near(this.data, RANGE + 6)) return;
    this.age += dt;
    if (this.playing) {
      this.play(dt);
      for (const f of foes) if (!f.awake && !f.dead && f.gap(stage.hero) < (this.data.sight ?? SEEN)) f.sense(stage);
      if (foes.some((f) => f.awake || f.dead || f.doomed)) this.stop();
    } else {
      this.alarm += dt;
      // The others look up a moment later.
      if (this.alarm > 0.2) for (const f of foes) if (!f.awake && !f.dead && !f.doomed) f.wake(stage);
      for (const h of hums) if (!h.free) this.drop(h, dt);
    }
    if (!this.beaten) return;
    this.over = true;
    for (const h of hums) if (!h.held || h.held === 'scene') stage.hums.release(h);
  }

  play() {}

  stop() {
    this.playing = false;
    for (const h of this.hums) {
      if (h.free) continue;
      h.vy = 2.4;
      h.spin = h.roll = 0;
      h.grab = 0;
      this.stage.hums.say('humStartle', h);
    }
  }

  // Down in a heap, both hands over his eyes. He peeps now and then.
  drop(h, dt) {
    const { stage } = this;
    const floor = floorAt(stage.solids, h.x, h.z, h.y + 0.5, 0.2, 0.1, under)?.y ?? this.data.y;
    h.vy -= 24 * dt;
    h.y = max(floor, h.y + h.vy * dt);
    const down = h.y <= floor;
    if (down && h.vy < -3) h.flop = 0;
    if (down) h.vy = 0;
    h.flop = (h.flop ?? 9) + dt;
    h.squash = h.flop < 0.45 ? 0.5 * Math.sin(h.flop * Math.PI / 0.45) : 0;
    const d = hypot(stage.hero.x - h.x, stage.hero.z - h.z);
    h.mood = !down ? 'toss' : (this.alarm + h.index) % 2.6 > 2 && d < 9 ? 'curious' : 'cower';
    stage.hums.turn(h, Math.atan2(stage.hero.x - h.x, stage.hero.z - h.z), 5, dt);
  }
}
