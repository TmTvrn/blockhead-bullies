// Bullies at play, seen from two rooms away. A scene runs until somebody in it
// spots Pip. Then the Hum is dropped, and once the last bully is down he is free.
import { floorAt } from '../course/solids.js';
import { GAGS, SKITS, step } from './gags.js';
import { turn } from './hum.js';

const { sin, cos, atan2, hypot, max, min, PI } = Math;
const under = {};
const SEEN = 8.6;
const RANGE = 33;
// Courses may name the act instead of the gag.
const ALIAS = { pass: 'keepaway', poke: 'peg', shove: 'pinata', toss: 'tea', march: 'gang', bounce: 'trampoline', tease: 'hat', tentpeg: 'peg', teabreak: 'tea', chaingang: 'gang', toohigh: 'hat' };
// While he plays a part he has no mind of his own.
const nothing = () => {};
const MUTE = { think: nothing, watch: nothing, emote: nothing, perform: nothing, marks: nothing };
// Noises that already have a name of their own on the stage.
const HUM = { toss: 'humToss', squeak: 'humHit', giggle: 'humCheer', pop: 'humHit' };
const BULLY = new Set(['laugh', 'gasp', 'fume', 'panic', 'ouch']);

export class Scene {
  constructor(stage, data, foes, hums) {
    Object.assign(this, { stage, data, foes, hums, age: 0, playing: true, over: false, alarm: 0 });
    for (const h of hums) {
      h.held = 'scene';
      h.state = 'acting';
      h.target.dead = h.hold.off = true;
    }
    const name = ALIAS[data.kind] || data.kind;
    this.gag = GAGS[name] || SKITS[name];
    if (!this.gag) throw new Error(`Unknown scene ${data.kind}`);
    this.age = data.start ?? 0;
    this.sin = sin(data.yaw || 0);
    this.cos = cos(data.yaw || 0);
    this.props = {};
    const crew = this.parts(this.gag.foes, foes);
    this.cast = (i, o) => this.pose(crew[i], o);
    this.hum = (i, o) => hums[i] && !hums[i].free && this.lead(hums[i], o);
    this.cue = (kind, i) => this.sound(kind, i);
    this.prop = (kind, o) => {
      const p = this.props[kind] ||= { kind };
      this.put(p, o);
      p.spin = o.spin;
    };
    this.play(0);
  }

  // Everybody gets the part that was written for his kind, if there is one.
  parts(kinds, foes) {
    const free = [...foes];
    const take = (i) => free.splice(max(0, i), 1)[0];
    const crew = kinds.map((kind) => {
      const i = free.findIndex((f) => f.kind === kind);
      return i < 0 ? null : take(i);
    });
    return crew.map((f) => f || take(0));
  }

  // From the scene's own frame into the world.
  put(a, { x, y, z, yaw }) {
    const { data } = this;
    a.x = data.x + x * this.cos + z * this.sin;
    a.y = data.y + y;
    a.z = data.z + z * this.cos - x * this.sin;
    a.yaw = (data.yaw || 0) + yaw;
  }

  pose(f, o) {
    if (!f || f.awake || f.dead || f.doomed) return;
    if (f.think !== nothing) Object.assign(f, MUTE);
    this.put(f, o);
    f.vx = f.vy = f.vz = 0;
    f.driven = true;
    f.phase = o.phase;
    f.p = min(0.999, o.p);
    f.mode = o.mode;
    f.move = o.move;
    if (o.act) f.extra.act = o.act;
  }

  lead(h, o) {
    this.put(h, o);
    h.mood = o.act;
    h.squash = o.squash;
    h.spin = o.spin;
    h.roll = o.roll;
  }

  sound(kind, i) {
    const { stage, foes, hums } = this;
    const f = foes[min(i, foes.length - 1)];
    if (HUM[kind] && hums[0]) stage.hums.say(HUM[kind], hums[0]);
    if (BULLY.has(kind)) stage.emit({ type: kind, kind: f.kind, x: f.x, y: f.y + f.h, z: f.z, yaw: f.yaw });
    else stage.emit({ type: 'gag', kind, who: f.kind, note: hums[0]?.note, x: f.x, y: f.y + 0.6, z: f.z, yaw: f.yaw });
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
    if (!stage.near(this.data, RANGE)) return;
    if (this.playing) {
      this.age += dt;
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
    for (const h of hums) {
      h.hat = !!this.props.hat;
      stage.hums.release(h);
    }
  }

  play(dt) {
    step(this.gag, this.age, dt, this.cast, this.hum, dt && this.cue, this.prop);
  }

  stop() {
    this.playing = false;
    const { data } = this;
    for (const f of this.foes) {
      if (f.think === nothing) for (const k in MUTE) delete f[k];
      f.driven = false;
      if (f.dead || f.doomed || f.ghost) continue;
      // Whoever was over the edge just then climbs back at home.
      if (f.y < data.y - 0.4) Object.assign(f, { x: f.home.x, y: f.home.y, z: f.home.z });
      if (!f.awake) f.go('idle', 1);
    }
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
    h.squash = h.flop < 0.45 ? 0.5 * sin(h.flop * PI / 0.45) : 0;
    const d = hypot(stage.hero.x - h.x, stage.hero.z - h.z);
    h.mood = !down ? 'toss' : (this.alarm + h.index) % 2.6 > 2 && d < 9 ? 'curious' : 'cower';
    turn(h, atan2(stage.hero.x - h.x, stage.hero.z - h.z), 5, dt);
  }
}
