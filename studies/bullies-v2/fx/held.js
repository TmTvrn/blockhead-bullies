// Effects that burn as long as they are held: a fuse, a grinding edge, a pipe that steams. fx.attach() of fx.js makes them, one number says how strong.
import * as T from 'three';
import { Seat, TAU, clamp01, exp, floor, hash, max, min, paint, random, rnd, square } from './pool.js';
const UP = [0, 1, 0],
  D = new T.Vector3(),
  A = new T.Vector3(),
  B = new T.Vector3(),
  V0 = new T.Vector3(),
  gold = paint('#ffb21c'),
  orange = paint('#ff6a10'),
  warm = paint('#ff8a2a'),
  haze = paint('#bdb4ab');
// A fuse that burns: a ragged little star that changes ten times a second, a hiss of sparks, now and then a crackle, and a curl of smoke.
export class Fuse {
  constructor(fx, object, o) {
    Object.assign(this, { fx, burn: 0, r: 0.3, ...o });
    this.seat = new Seat(object, { ...o, dir: UP });
    this.k = 0;
    this.wait = 0;
    this.pop = 0.3;
    this.smoke = 0;
    this.was = new T.Vector3();
    this.lag = new T.Vector3();
    this.set = false;
    this.seed = random() * 40;
    this.flash = 0;
  }
  tick(dt) {
    const { fx, seat } = this,
      b = clamp01(this.burn);
    this.k += (b - this.k) * min(1, dt * 14);
    this.smoke += ((b > 0.02 ? 1 : 0) - this.smoke) * min(1, dt * (b > 0.02 ? 3 : 1));
    seat.read();
    const p = seat.p,
      r = this.r * seat.k;
    if (!this.set) {
      this.was.copy(p);
      this.set = true;
    }
    if (dt > 1e-4) {
      V0.subVectors(p, this.was).divideScalar(dt);
      this.lag.lerp(V0, min(1, dt * 5));
      this.was.copy(p);
    }
    if (this.smoke > 0.02) {
      const h = r * 5.2,
        l = this.lag;
      fx.strokes.curl(
        p.x,
        p.y + r * 0.35,
        p.z,
        -l.x * 0.12,
        h * 0.9,
        -l.z * 0.12,
        -l.x * 0.16,
        h * 0.25,
        -l.z * 0.16,
        r * 0.26,
        r * 0.85,
        haze,
        0.42 * this.smoke,
        this.seed,
      );
    }
    if (this.k < 0.02) return;
    const calm = fx.reduce,
      on = floor(fx.time * (calm ? 4 : 14)) + this.seed,
      j = hash(on),
      k = (0.55 + 0.45 * this.k) * (0.82 + 0.36 * j) + this.flash * 0.5;
    this.flash *= exp(-dt * 14);
    fx.sprites.glow(p.x, p.y, p.z, r * 2.7 * k, warm, 0.42 * min(1, this.k * 2), 0, 0.02);
    fx.sprites.star(p.x, p.y, p.z, r * 1.05 * k, 9, j * TAU, 0.44, 0, gold, orange, 1, r * 0.4);
    this.wait -= dt * (14 + 44 * this.k);
    let n = 0;
    while (this.wait < 0 && n < 8) {
      this.wait += 1;
      n++;
    }
    if (n) {
      D.set(rnd(0.8), 0.75, rnd(0.8)).normalize();
      fx.sparks.add(p.x, p.y, p.z, D, n, 2.6 + 1.6 * this.k, 0.9, 0.34, 0.009, 7);
    }
    if ((this.pop -= dt * (1 + 2 * this.k)) < 0) {
      this.pop = 0.25 + 0.7 * random();
      this.flash = 1;
      square(D.set(rnd(), 0.4 + random(), rnd()).normalize(), A, B);
      fx.sparks.add(p.x, p.y, p.z, D, 9, 4.6, 0.35, 0.42, 0.011, 7);
    }
  }
}
// Sparks from metal on stone, in a jet
export class Grind {
  constructor(fx, object, o) {
    Object.assign(this, { fx, power: 0, speed: 7.5, ...o });
    this.seat = new Seat(object, { dir: [0, 0.35, -1], ...o });
    this.wait = 0;
    this.k = 0;
  }
  tick(dt) {
    this.k += (clamp01(this.power) - this.k) * min(1, dt * 20);
    if (this.k < 0.02) return;
    const { fx, seat } = this,
      p = seat.read().p,
      k = this.k;
    this.wait -= dt * (30 + 330 * k);
    let n = 0;
    while (this.wait < 0 && n < 22) {
      this.wait += 1;
      n++;
    }
    if (this.wait < 0) this.wait = 0;
    // The fan leaves in one narrow jet with a loose skirt.
    if (n) {
      fx.sparks.add(p.x, p.y, p.z, seat.d, Math.ceil(n * 0.7), this.speed * (0.7 + 0.5 * k), 0.2, 0.6, 0.009);
      D.copy(seat.d);
      D.y += 0.45;
      D.normalize();
      fx.sparks.add(p.x, p.y, p.z, D, Math.ceil(n * 0.3), this.speed * 0.6, 0.5, 0.4, 0.008);
    }
    fx.sprites.star(
      p.x,
      p.y,
      p.z,
      0.13 * (0.7 + 0.6 * hash(floor(fx.time * 24))) * (0.4 + 0.6 * k),
      7,
      hash(floor(fx.time * 24) + 5) * TAU,
      0.4,
      0,
      gold,
      orange,
      1,
      0.05,
    );
    fx.sprites.glow(p.x, p.y, p.z, 0.42 * k, warm, 0.35 * k, 0, 0.05);
  }
}
// Steam or smoke from a pipe
export class Steam {
  constructor(fx, object, o) {
    Object.assign(this, { fx, power: 0, r: 0.15, tone: 'steam', ...o });
    this.seat = new Seat(object, { dir: UP, ...o });
    this.wait = 0;
  }
  tick(dt) {
    const k = clamp01(this.power);
    if (k < 0.03) return;
    const { fx, seat } = this;
    this.wait -= dt * (4 + 14 * k) * (fx.reduce ? 0.5 : 1);
    if (this.wait > 0) return;
    this.wait = max(this.wait + 1, 0.3);
    const p = seat.read().p,
      d = seat.d,
      r = this.r * seat.k,
      v = 1.2 + 1.6 * k,
      s = fx.puffs.add(
        p.x,
        p.y,
        p.z,
        d.x * v + rnd(0.25),
        d.y * v + rnd(0.25),
        d.z * v + rnd(0.25),
        r * (0.7 + 0.5 * random()),
        0.5 + 0.4 * random(),
        this.tone,
      );
    s.grow = 1.7;
    s.a *= 0.75;
  }
}
