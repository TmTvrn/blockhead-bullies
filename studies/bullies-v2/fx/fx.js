// The bullies' effects. Names and fields: README.md. One draw call per kind; nothing is drawn while a kind is at rest.
import * as T from 'three';
import {
  Seat,
  TAU,
  clamp01,
  cos,
  exp,
  floor,
  hash,
  max,
  min,
  paint,
  random,
  rnd,
  sin,
  smooth,
  square,
} from './pool.js';
import { makeStrokes } from './strokes.js';
import { Dash, Swish, makeGhosts, slashes } from './swish.js';
import { makeSparks } from './sparks.js';
import { makeSprites } from './sprites.js';
import { makePuffs } from './puffs.js';
import { Stars, makeSolids } from './solids.js';
import { makeFloor } from './floor.js';
import { Beam, Lamp, makeBeams, makeBulbs } from './lamps.js';
import { Rocket, makeFlames, makeRockets } from './rocket.js';
const UP = [0, 1, 0],
  none = {},
  P = new T.Vector3(),
  D = new T.Vector3(),
  X = new T.Vector3(),
  A = new T.Vector3(),
  B = new T.Vector3(),
  Q = new T.Quaternion(),
  V0 = new T.Vector3(),
  V1 = new T.Vector3(),
  aim = new T.Vector3(),
  Zed = new T.Vector3(0, 0, 1);
const gold = paint('#ffb21c'),
  orange = paint('#ff6a10'),
  white = paint('#fff4cf'),
  cream = paint('cream'),
  warm = paint('#ff8a2a'),
  haze = paint('#bdb4ab');
// A fuse that burns: a ragged little star that changes ten times a second, a hiss of sparks, now and then a crackle, and a curl of smoke.
class Fuse {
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
class Grind {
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
class Steam {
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
const LIVE = {
  swish: ['spin', Swish],
  dash: ['power', Dash],
  grind: ['power', Grind],
  fuse: ['burn', Fuse],
  lamp: ['power', Lamp],
  beam: ['power', Beam],
  steam: ['power', Steam],
  stars: ['power', Stars],
  rocket: ['power', Rocket],
};

export function makeFx(scene, { floor: ground = 0, reduce = false } = {}) {
  const root = new T.Group(),
    live = [],
    wires = [],
    flashes = Array.from({ length: 10 }, () => ({
      age: 9,
      life: 1,
      x: 0,
      y: 0,
      z: 0,
      size: 1,
      points: 9,
      turn: 0,
      inner: 0.5,
      near: 0.1,
      color: gold,
      rim: orange,
    })),
    rings = Array.from({ length: 6 }, () => ({
      age: 9,
      life: 1,
      p: new T.Vector3(),
      u: new T.Vector3(),
      v: new T.Vector3(),
      r: 1,
      wide: 0.05,
      seed: 0,
      n: 5,
    })),
    rays = Array.from({ length: 24 }, () => ({
      age: 9,
      life: 1,
      p: new T.Vector3(),
      d: new T.Vector3(),
      long: 1,
      wide: 0.03,
      seed: 0,
    })),
    shots = [];
  let nf = 0,
    nr = 0,
    ny = 0,
    ns = 0;
  root.name = 'fx';
  const fx = {
    root,
    reduce,
    time: 0,
    eye: new T.Vector3(0, 1.5, 7),
    ground: typeof ground === 'function' ? ground : () => ground,
    light: null,
  };
  fx.strokes = makeStrokes();
  fx.ghosts = makeGhosts();
  fx.sparks = makeSparks(fx);
  fx.sprites = makeSprites(120);
  fx.puffs = makePuffs(fx);
  fx.solids = makeSolids(fx);
  fx.floor = makeFloor(fx);
  fx.bulbs = makeBulbs();
  fx.beams = makeBeams();
  fx.rockets = makeRockets();
  fx.flames = makeFlames();
  const pools = [
    fx.floor.pool,
    fx.bulbs,
    fx.ghosts,
    fx.beams,
    fx.puffs.pool,
    fx.flames,
    fx.strokes.pool,
    fx.sparks.pool,
    fx.sprites.pool,
  ];
  for (const p of pools) root.add(p.mesh);
  root.add(fx.solids.root, fx.rockets);
  scene.add(root);
  // The rocket that the bench throws.
  for (let i = 0; i < 4; i++) {
    const o = new T.Object3D();
    root.add(o);
    shots.push({ o, h: new Rocket(fx, o, { r: 0.23, spin: 4 }), v: new T.Vector3(), age: 9, life: 1, blast: true });
  }
  const flash = (x, y, z, size, life, points = 9, inner = 0.5, near = 0.1, color = gold, rim = orange) => {
      const s = flashes[nf++ % flashes.length];
      s.age = 0;
      s.life = life;
      s.x = x;
      s.y = y;
      s.z = z;
      s.size = size;
      s.points = points;
      s.inner = inner;
      s.near = near;
      s.color = color;
      s.rim = rim;
      s.turn = random() * TAU;
    },
    ring = (p, axis, r, wide, life, n = 5) => {
      const s = rings[nr++ % rings.length];
      s.age = 0;
      s.life = life;
      s.p.copy(p);
      square(axis, s.u, s.v);
      s.r = r;
      s.wide = wide;
      s.seed = random() * 30;
      s.n = n;
    },
    ray = (p, d, from, long, wide, life) => {
      const s = rays[ny++ % rays.length];
      s.age = 0;
      s.life = life;
      s.p.copy(p).addScaledVector(d, from);
      s.d.copy(d);
      s.long = long;
      s.wide = wide;
      s.seed = random() * 40;
    },
    some = (n) => (fx.reduce ? Math.ceil(n * 0.5) : n);
  // Where and which way, from the caller's words. Leaves P, D, X.
  const read = (o) => {
    if (o.at) P.fromArray(o.at);
    else P.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
    D.fromArray(o.dir ?? UP);
    X.fromArray(o.axis ?? UP);
    if (o.on) {
      o.on.updateWorldMatrix(true, false);
      o.on.matrixWorld.decompose(V0, Q, V1);
      P.applyMatrix4(o.on.matrixWorld);
      D.applyQuaternion(Q);
      X.applyQuaternion(Q);
    }
    if (D.lengthSq() < 1e-9) D.set(0, 1, 0);
    D.normalize();
    X.normalize();
  };
  const slash = slashes(fx);
  const chips = (n, speed, dir, colors, size, spread = 1) => {
    for (let i = 0; i < n; i++) {
      V0.set(rnd(spread), rnd(spread), rnd(spread));
      if (dir) V0.addScaledVector(dir, 0.9);
      const v = speed * (0.45 + 0.8 * random());
      fx.solids.fly(
        'flake',
        P.x + V0.x * 0.1,
        P.y + V0.y * 0.1,
        P.z + V0.z * 0.1,
        V0.x * v,
        V0.y * v + speed * 0.35,
        V0.z * v,
        size * (0.55 + 0.9 * random()),
        colors[i % colors.length],
        1.7,
      );
    }
  };
  const DO = {
    slash(o) {
      read(o);
      if (!o.dir) D.set(0, 0, 1).applyQuaternion(o.on ? Q : Q.identity());
      slash.add(P, X, D, o);
    },
    sparks(o) {
      read(o);
      fx.sparks.add(P.x, P.y, P.z, D, o.n ?? 14, o.speed ?? 5, o.spread ?? 0.5, o.life ?? 0.6);
    },
    chips(o) {
      read(o);
      chips(some(o.n ?? 8), o.speed ?? 4, o.dir ? D : null, o.colors ?? ['red'], o.size ?? 0.07);
    },
    puff(o) {
      read(o);
      const n = some(o.n ?? 4),
        r = o.r ?? 0.28,
        v = o.speed ?? 1.2,
        kind = o.kind ?? 'dust',
        turn = random() * TAU;
      for (let i = 0; i < n; i++) {
        const a = turn + (i / n) * TAU + rnd(0.4),
          k = v * (0.6 + 0.7 * random()),
          s = o.dir
            ? fx.puffs.add(
                P.x + rnd(r * 0.3),
                P.y + rnd(r * 0.3),
                P.z + rnd(r * 0.3),
                D.x * k * 2 + rnd(v * 0.4),
                D.y * k * 2 + rnd(v * 0.4),
                D.z * k * 2 + rnd(v * 0.4),
                r * (0.6 + 0.7 * random()),
                0.55 + 0.35 * random(),
                kind,
              )
            : fx.puffs.add(
                P.x + cos(a) * r * 0.4,
                P.y + r * 0.3,
                P.z + sin(a) * r * 0.4,
                cos(a) * k * 2,
                0.35 * v,
                sin(a) * k * 2,
                r * (0.6 + 0.7 * random()),
                0.5 + 0.35 * random(),
                kind,
              );
        s.grow = 0.9;
      }
    },
    clink(o) {
      read(o);
      const r = o.r ?? 0.5;
      flash(P.x, P.y, P.z, r * 0.85, 0.2, 6, 0.3, 0.35, white, gold);
      square(D, A, B);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + rnd(0.35);
        aim.copy(D).multiplyScalar(0.55).addScaledVector(A, cos(a)).addScaledVector(B, sin(a)).normalize();
        ray(P, aim, r * 0.55, r * (0.6 + 0.5 * random()), r * 0.05, 0.22);
      }
      ring(P, D, r * 1.25, r * 0.04, 0.24, 3);
      fx.sparks.add(P.x, P.y, P.z, D, 12, 5, 0.8, 0.4, 0.011);
    },
    oil(o) {
      read(o);
      const n = o.n ?? 1,
        s = o.size ?? 0.05;
      for (let i = 0; i < n; i++)
        fx.solids.fly(
          'drop',
          P.x + rnd(s),
          P.y,
          P.z + rnd(s),
          o.dir ? D.x * 1.5 + rnd(0.5) : 0,
          o.dir ? D.y * 1.5 + rnd(0.5) : 0,
          o.dir ? D.z * 1.5 + rnd(0.5) : 0,
          s * (0.7 + 0.6 * random()),
          '#0b090b',
          3,
        );
    },
    slam(o) {
      read(o);
      const r = o.r ?? 1.6,
        y = fx.ground(P.x, P.z),
        n = some(9);
      P.y = y;
      if (o.cracks !== false) fx.floor.add('cracks', P.x, P.z, r * 1.05, 1.3, y);
      fx.floor.add('dust', P.x, P.z, r * 1.45, 0.6, y);
      if (o.star !== false) {
        fx.floor.add('star', P.x, P.z, r * 0.95, 0.24, y);
        P.y = y + r * 0.06;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + rnd(0.25);
          D.set(cos(a), 0.55 + 0.5 * random(), sin(a)).normalize();
          ray(P, D, r * 0.42, r * (0.3 + 0.35 * random()), r * 0.019, 0.24);
        }
      }
      P.y = y + 0.05;
      ring(P, D.set(0, 1, 0), r * 1.15, r * 0.032, 0.36, 5);
      const t = random() * TAU;
      for (let i = 0; i < n; i++) {
        const a = t + (i / n) * TAU + rnd(0.2),
          c = cos(a),
          d = sin(a),
          k = r * (2.4 + 1.2 * random());
        fx.puffs.add(
          P.x + c * r * 0.35,
          y + r * 0.08,
          P.z + d * r * 0.35,
          c * k,
          0.5 + 0.5 * random(),
          d * k,
          r * (0.15 + 0.09 * random()),
          0.55 + 0.3 * random(),
          'dust',
        );
      }
      for (let i = 0; i < 7; i++) {
        const a = random() * TAU,
          k = 1.5 + 2 * random();
        fx.solids.fly(
          'flake',
          P.x + cos(a) * r * 0.3,
          y + 0.05,
          P.z + sin(a) * r * 0.3,
          cos(a) * k,
          2 + 2.2 * random(),
          sin(a) * k,
          0.028 + 0.03 * random(),
          i % 2 ? '#8b8580' : '#5a5552',
          1.1,
        );
      }
    },
    blast(o) {
      read(o);
      const r = o.r ?? 2,
        colors = o.colors ?? ['red', 'red', 'yellow', 'black'],
        y = fx.ground(P.x, P.z),
        low = P.y - y < r * 0.6;
      flash(P.x, P.y, P.z, r * 0.82, 0.17, 13, 0.55, P.distanceTo(fx.eye) * 0.5);
      ring(P, X.set(0.12, 1, 0.08).normalize(), r * 1.35, r * 0.03, 0.42, 5);
      if (low) {
        fx.floor.add('soot', P.x, P.z, r * 0.9, 2.6, y);
        fx.floor.add('dust', P.x, P.z, r * 1.5, 0.75, y);
      }
      const n = some(20);
      for (let i = 0; i < n; i++) {
        const h = 1 - ((i + 0.5) / n) * (low ? 1.15 : 2),
          k = Math.sqrt(max(0, 1 - h * h)),
          a = i * 2.4,
          v = r * (2.0 + 1.9 * random()),
          s = fx.puffs.add(
            P.x + cos(a) * k * r * 0.18,
            P.y + h * r * 0.18,
            P.z + sin(a) * k * r * 0.18,
            cos(a) * k * v,
            h * v,
            sin(a) * k * v,
            r * (0.21 + 0.13 * random()),
            0.8 + 0.55 * random(),
            i % 4 === 0 ? 'black' : i % 4 === 2 ? 'smoke' : 'soot',
            1.15,
          );
        s.drag = 4.4;
        s.lift = 0.9;
        s.grow = 0.55;
      }
      if (!fx.reduce)
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + rnd(0.2);
          D.set(cos(a), 0.25 + 0.75 * random(), sin(a)).normalize();
          ray(P, D, r * 0.6, r * (0.6 + 0.6 * random()), r * 0.022, 0.26);
        }
      D.set(0, 1, 0);
      chips(some(22), r * 2.4, D, colors, 0.055 * Math.sqrt(r));
      for (let i = 0; i < some(9); i++) {
        const a = random() * TAU,
          v = r * (1.2 + 1.4 * random());
        fx.solids.fly(
          'nut',
          P.x,
          P.y,
          P.z,
          cos(a) * v,
          r * (1.4 + 1.6 * random()),
          sin(a) * v,
          0.022 + 0.022 * random(),
          i % 3 ? '#b9b4ae' : '#c79a4c',
          2,
        );
      }
      fx.sparks.add(P.x, P.y, P.z, D.set(0, 0.6, 0), 46, r * 4, 1.5, 0.75, 0.013);
    },
    rocket(o) {
      read(o);
      const s = shots[ns++ % shots.length];
      if (!o.dir) D.set(0, 0, 1);
      s.o.position.copy(P);
      s.o.quaternion.setFromUnitVectors(Zed, D);
      s.v.copy(D).multiplyScalar(o.speed ?? 8.6);
      s.h.r = o.r ?? 0.23;
      s.h.set = false;
      s.h.power = 1;
      s.age = 0;
      s.life = o.life ?? 2;
      s.blast = o.blast ?? true;
    },
  };
  Object.assign(fx, {
    emit(name, o = none) {
      if (!DO[name]) return console.warn('fx: no effect', name);
      DO[name](o);
    },
    attach(name, object, o = none) {
      const k = LIVE[name];
      if (!k) throw new Error('fx: nothing to attach called ' + name);
      const h = new k[1](fx, object, o);
      h.free = () => {
        const i = live.indexOf(h);
        if (i >= 0) live.splice(i, 1);
      };
      live.push(h);
      return h;
    },
    // Hangs up everything a bully lists in `sockets` and reads his `me.live` from then on.
    wire(me) {
      me.fx = fx;
      me.live ??= {};
      const mine = (me.sockets ?? []).map((s) => {
        const w = { me, s, key: LIVE[s.fx]?.[0], h: fx.attach(s.fx, me.joints[s.node], s.o) };
        wires.push(w);
        return w;
      });
      return {
        handles: mine.map((w) => w.h),
        free() {
          for (const w of mine) {
            w.h.free();
            const i = wires.indexOf(w);
            if (i >= 0) wires.splice(i, 1);
          }
        },
      };
    },
    size(h, fov = 24) {
      const px = (2 * Math.tan((fov * Math.PI) / 360)) / h;
      fx.strokes.px.value = fx.sparks.px.value = px;
    },
    tick(dt, camera) {
      dt = min(max(dt, 0), 0.1);
      fx.time += dt;
      if (camera) fx.eye.setFromMatrixPosition(camera.matrixWorld);
      // The brightest shadow-casting light of the scene shades the smoke.
      let sun = fx.light;
      if (!sun)
        for (let i = 0; i < scene.children.length; i++) {
          const c = scene.children[i];
          if (c.isDirectionalLight && c.castShadow) {
            sun = c;
            break;
          }
        }
      if (sun) {
        V0.setFromMatrixPosition(sun.matrixWorld).sub(V1.setFromMatrixPosition(sun.target.matrixWorld)).normalize();
        const u = fx.puffs.uniforms,
          k = min(1.25, 0.62 + 0.2 * sun.intensity),
          c = scene.background;
        u.uLight.value.copy(V0);
        u.uKey.value.copy(sun.color).multiplyScalar(k);
        if (c?.isColor) u.uSky.value.setRGB(0.22 + c.r * 0.9, 0.22 + c.g * 0.9, 0.24 + c.b * 0.9);
        fx.floor.uniforms.uLight.value.copy(V0);
        fx.floor.uniforms.uKey.value.copy(u.uKey.value);
      }
      fx.strokes.time.value = fx.beams.uniforms.uTime.value = fx.flames.uniforms.uTime.value = fx.time;
      for (let i = 0; i < pools.length; i++) pools[i].clear();
      fx.solids.start();
      fx.rockets.count = 0;
      for (let i = 0; i < wires.length; i++) {
        const w = wires[i],
          x = w.me.live[w.s.live];
        w.h[w.key] = (typeof x === 'object' && x ? x[w.s.i ?? 0] : x) ?? 0;
      }
      for (let i = 0; i < live.length; i++) live[i].tick(dt);
      for (let i = 0; i < shots.length; i++) {
        const s = shots[i];
        if (s.age >= s.life) continue;
        s.age += dt;
        s.o.position.addScaledVector(s.v, dt);
        s.h.tick(dt);
        if (s.age >= s.life && s.blast) {
          emitted.at[0] = s.o.position.x;
          emitted.at[1] = s.o.position.y;
          emitted.at[2] = s.o.position.z;
          DO.blast(emitted);
        }
      }
      slash.tick(dt);
      for (let i = 0; i < flashes.length; i++) {
        const s = flashes[i],
          t = s.age / s.life;
        s.age += dt;
        if (t >= 1) continue;
        const k = 0.55 + 0.45 * (1 - (1 - min(1, t * 2.6)) ** 2);
        fx.sprites.star(
          s.x,
          s.y,
          s.z,
          s.size * k,
          s.points,
          s.turn,
          s.inner,
          t < 0.4 ? 0 : 0.34 + 0.52 * smooth(0.4, 1, t),
          s.color,
          s.rim,
          1,
          s.near,
        );
        if (t < 0.6) fx.sprites.glow(s.x, s.y, s.z, s.size * 1.7, warm, 0.3 * (1 - t / 0.6), 0, 0);
      }
      for (let i = 0; i < rings.length; i++) {
        const s = rings[i],
          t = s.age / s.life;
        s.age += dt;
        if (t >= 1) continue;
        const k = s.r * (0.25 + 0.75 * (1 - (1 - t) ** 3));
        V0.copy(s.u).multiplyScalar(k);
        V1.copy(s.v).multiplyScalar(k);
        for (let j = 0; j < s.n; j++) {
          const h = hash(s.seed + j);
          fx.strokes.arc(
            s.p,
            V0,
            V1,
            (j / s.n) * TAU + h,
            (TAU / s.n) * (0.55 + 0.35 * h) * (1 - 0.6 * smooth(0.4, 1, t)),
            s.wide * (1.2 - t * 0.9) * (0.7 + 0.6 * h),
            cream,
            0.95 * (1 - smooth(0.75, 1, t)),
            0.9,
            0.55,
            s.seed + j,
            0,
            0.06,
            0.5,
          );
        }
      }
      for (let i = 0; i < rays.length; i++) {
        const s = rays[i],
          t = s.age / s.life;
        s.age += dt;
        if (t >= 1) continue;
        const a = s.long * smooth(0, 0.4, t),
          b = s.long * smooth(0.2, 1, t);
        fx.strokes.line(
          s.p.x + s.d.x * b,
          s.p.y + s.d.y * b,
          s.p.z + s.d.z * b,
          s.d.x * (a - b + 0.001),
          s.d.y * (a - b + 0.001),
          s.d.z * (a - b + 0.001),
          0,
          0,
          0,
          s.wide,
          cream,
          0.95,
          0.9,
          0.7,
          s.seed,
          0.45,
        );
      }
      fx.sparks.tick(dt);
      fx.puffs.tick(dt, fx.eye);
      fx.solids.tick(dt);
      fx.floor.tick(dt);
      for (let i = 0; i < pools.length; i++) pools[i].flush();
      fx.solids.flush();
      const o = fx.rockets;
      o.visible = o.count > 0;
      if (o.visible) o.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      scene.remove(root);
      root.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
    },
  });
  const emitted = { at: [0, 0, 0], r: 0.9 };
  return fx;
}
