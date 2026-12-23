// Points the camera when a moment deserves it. A moment is a list of shots:
//   { time, eye(c, u), at(c, u), fov, in, out, move, hold, rate, cue(stage) }
// eye and at return [x, y, z] and are asked every frame, so a shot can follow
// whoever it is about. `in` and `out` ease from and to the camera on its rail,
// `move` travels from the shot before instead of cutting. While a shot holds,
// the buttons rest, and any press skips to the end. `rate` slows the world
// down, never the shot: a number, or what it is so many seconds into it.
import { clamp01, ease, mix } from '../../core/math.js';

const KEYS = ['x', 'y', 'z', 'tx', 'ty', 'tz', 'fov'];

export class Director {
  constructor({ reduce = false } = {}) {
    this.shot = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, fov: 46, k: 0 };
    this.from = { ...this.shot };
    // What a shot is told every frame.
    this.now = { stage: null, hero: null, boss: null, dt: 0, aspect: 1, reduce };
    this.moment = null;
  }

  play(moment, stage, done) {
    if (!moment) return;
    this.moment = moment;
    this.done = done;
    this.i = -1;
    this.next(stage);
  }

  next(stage) {
    Object.assign(this.from, this.shot);
    this.i++;
    this.age = 0;
    const s = this.moment.shots[this.i];
    if (!s) return this.stop();
    s.cue?.(stage);
    return undefined;
  }

  stop() {
    const { done } = this;
    this.moment = this.done = null;
    this.shot.k = 0;
    done?.();
  }

  // Straight to the way out of the last shot.
  skip(stage) {
    const { moment } = this;
    if (!moment || moment.firm) return;
    const last = moment.shots.length - 1;
    for (; this.i < last;) this.next(stage);
    const s = moment.shots[last];
    this.age = Math.max(this.age, s.time - (s.out || 0));
  }

  get hold() {
    const s = this.moment?.shots[this.i];
    return !!s && s.hold !== false && this.age < s.time - (s.out || 0);
  }

  get on() {
    return !!this.moment;
  }

  get rate() {
    const s = this.moment?.shots[this.i];
    if (s?.rate === undefined) return 1;
    return typeof s.rate === 'function' ? s.rate(this.age) : s.rate;
  }

  tick(stage, dt, aspect = 16 / 9) {
    if (!this.moment) return null;
    this.age += dt;
    let s = this.moment.shots[this.i];
    while (s && this.age >= s.time) {
      const over = this.age - s.time;
      this.next(stage);
      if (!this.moment) return null;
      this.age = over;
      s = this.moment.shots[this.i];
    }
    const { shot, from } = this;
    const c = this.now;
    c.stage = stage;
    c.hero = stage.hero;
    c.boss = stage.boss;
    c.dt = dt;
    c.aspect = aspect;
    const u = clamp01(this.age / s.time);
    const [x, y, z] = s.eye(c, u);
    const [tx, ty, tz] = s.at(c, u);
    shot.x = x;
    shot.y = y;
    shot.z = z;
    shot.tx = tx;
    shot.ty = ty;
    shot.tz = tz;
    shot.fov = typeof s.fov === 'function' ? s.fov(c, u) : s.fov ?? 46;
    if (s.move && this.i > 0) {
      const k = ease(this.age / s.move);
      for (const key of KEYS) shot[key] = mix(from[key], shot[key], k);
    }
    shot.k = 1;
    if (s.in && this.i === 0) shot.k = ease(this.age / s.in);
    if (s.out && this.i === this.moment.shots.length - 1) shot.k *= ease((s.time - this.age) / s.out);
    return shot;
  }
}
