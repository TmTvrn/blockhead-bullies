// The gray training room, in metres: data, collision and three dummies. No drawing.
//
//   place.start          { x, y, z, yaw }
//   place.rim            how far out he can go
//   place.blocks         [{ name, x, z, w, d, top, cut }]    solid from the floor up to `top`, corners cut by `cut`
//   place.hook           { x, y, z, top, lean: {x, z}, held }    the crane hook. (x, y, z) is where hands hold, the chain
//                        goes up to `top`. lean = how it tips, in radians, towards +x and +z
//   place.gate           { x, y, z, yaw, dx, dz, posts: [{x,y,z} x2], to }   two sling posts, their y = where the hands hold
//   place.dummies        [post, light, heavy]
//     all    name, x, y, z (its foot), yaw, r, h, vx, vy, vz, flash 1..0 (just hit), wobble { x, z } (radians, world axes)
//     light  pose: stand squash held thrown tumble down hop, poseT, roll (radians, over the way it flies, `out`)
//     heavy  dents [{ yaw, y, depth 0..1 }]    yaw round the body from its own front, y above its foot, the newest last
//   place.hits           the last 12 blows, the newest last: { x, y, z, yaw, power, who, age }
//   place.floorAt(x, z, y)  place.wallAt(x, y, z)
import { rect, Solid, floorAt, pushOut, wallAt } from '../../game/src/game/course/solids.js';
import { rouse } from '../../game/src/game/foes/base/limp.js';
import { Target } from '../../game/src/game/foes/base/target.js';
import { HAUL, HEIGHTS } from '../../game/src/game/tuning.js';
import { wrapAngle } from '../../game/src/core/math.js';

const { sin, cos, atan2, hypot, max, min } = Math;
const under = {};

// He starts in the middle, facing +z. Nothing stands closer than 5 m.
const RIM = 24,
  BLOCKS = [
    { name: 'step', x: 6.6, z: -8.6, w: 2.4, d: 2.4, top: 0.75, cut: 0.2 },
    { name: 'low', x: 5.8, z: -11.4, w: 3, d: 3, top: 1.5, cut: 0.2 },
    { name: 'ledge', x: 1.6, z: -12, w: 5, d: 4, top: 3, cut: 0.2 },
  ],
  HOOK = { x: -6.5, y: 6.4, z: -6 },
  GATE = { x: 9.6, y: 0, z: -1.5, arc: 5, time: 1.45, to: { x: 1.6, y: 3, z: -12 } };

// Taking a punch, hit stop and hit events are the original's (Target). What a dummy does with it is here.
class Dummy extends Target {
  constructor(o) {
    super({ hp: Infinity, pay: 0, awake: true, numb: true }, o);
    this.wobble = { x: 0, z: 0, vx: 0, vz: 0 };
    this.poseT = 0;
  }

  mourn() {}

  flinch(s, b) {
    const k = min(4, 1 + b.dmg * 0.8) * this.give;
    this.wobble.vx += sin(b.yaw) * k;
    this.wobble.vz += cos(b.yaw) * k;
  }

  tick(s, dt) {
    const w = this.wobble;
    this.flash = max(0, this.flash - dt * 6);
    this.poseT += dt;
    this.age += dt;
    for (const [a, v] of [
      ['x', 'vx'],
      ['z', 'vz'],
    ]) {
      w[v] += (-this.stiff * w[a] - this.damp * w[v]) * dt;
      w[a] = max(-0.9, min(0.9, w[a] + w[v] * dt));
    }
    this.think?.(s, dt);
  }
}

// Bolted down on a spring.
class Post extends Dummy {
  constructor(o) {
    super({ name: 'post', kind: 'post', r: 0.5, h: 1.75, fixed: true, give: 2.4, stiff: 90, damp: 3.4, ...o });
  }

  stomp() {
    this.wobble.vx += 1.5;
    return { height: 1.15, power: 0 };
  }
}

// Too heavy to throw. It slides a little, and it keeps every dent.
class Heavy extends Dummy {
  constructor(o) {
    super({ name: 'heavy', kind: 'heavy', r: 0.85, h: 2.1, weight: 2.4, give: 0.8, stiff: 160, damp: 9, ...o });
    this.dents = [];
  }

  flinch(s, b) {
    super.flinch(s, b);
    this.dents.push({
      yaw: wrapAngle(atan2(b.x - this.x, b.z - this.z) - this.yaw),
      y: max(0.2, min(this.h - 0.15, b.y - this.y)),
      depth: min(1, 0.25 + b.dmg * 0.18),
    });
    if (this.dents.length > 16) this.dents.shift();
  }

  think(s, dt) {
    this.settle(s, dt);
    fence(this);
  }
}

// Small enough to be followed, caught, carried and thrown. It bounces, picks itself up and hops back when nobody wants it.
class Light extends Dummy {
  constructor(o) {
    super({ name: 'light', kind: 'light', r: 0.5, h: 1.1, give: 1.6, stiff: 120, damp: 6, ...o, hp: 1 });
    this.roll = this.out = 0;
    this.stand();
  }

  get light() {
    return true;
  }

  get pose() {
    return { notice: 'stand', stun: 'down' }[this.phase] ?? this.phase;
  }

  // The original picks up whoever is too busy to notice. This one always is.
  go(phase, time) {
    super.go(phase, time);
    this.poseT = 0;
  }

  stand() {
    this.go('notice');
    this.roll = 0;
  }

  stomp(s) {
    this.go('squash', 0.3);
    s.freeze = max(s.freeze, 0.02);
    return { height: HEIGHTS.boing, power: 1, press: 0.13, low: 0.52 };
  }

  // It never comes apart. Off it goes, as far as a beaten bully would, and further.
  die(s, b) {
    const flown = s.hurled?.find((o) => o.foe === this && !o.gone),
      force = b?.big ? 2 : 1;
    rouse(this);
    this.ghost = false;
    this.hp = 1;
    this.floor = null;
    this.out = b?.yaw ?? this.yaw;
    if (flown) {
      // Thrown: straight on, or back off whatever it hit.
      const on = flown.age >= HAUL.time ? 0.7 : -0.22;
      flown.gone = true;
      this.vx = flown.vx * on;
      this.vz = flown.vz * on;
      this.vy = on > 0 ? flown.vy : 5.2;
    } else {
      const v = force > 1 ? 16.5 : 12.5;
      this.vx = sin(this.out) * v;
      this.vz = cos(this.out) * v;
      this.vy = 5.2;
      s.emit({
        type: 'knock',
        kind: 'light',
        x: this.x,
        y: this.y + this.h / 2,
        z: this.z,
        yaw: this.out,
        power: force,
      });
    }
    this.go('tumble');
  }

  think(s, dt) {
    if (this.phase === 'tumble') this.tumble(s, dt);
    else if (this.phase === 'hop') this.hop(dt);
    else {
      this.settle(s, dt);
      if (this.phase === 'squash' && this.age > 0.3) this.stand();
      if (this.phase === 'stun' && this.age > 0.8) this.stand();
      const { home } = this;
      if (
        this.phase === 'notice' &&
        this.age > 2.5 &&
        this.gap(home) > 3 &&
        this.gap(s.hero) > 3.4 &&
        hypot(s.hero.x - home.x, s.hero.z - home.z) > 2
      ) {
        this.jump = { x: this.x, y: this.y, z: this.z };
        this.yaw = this.toward(home);
        this.vx = this.vy = this.vz = 0;
        this.floor = null;
        this.go('hop');
      }
    }
    fence(this);
  }

  tumble(s, dt) {
    this.vy -= 24 * dt;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    const before = this.y,
      v = hypot(this.vx, this.vz);
    this.y += this.vy * dt;
    this.roll += (v / this.r) * 0.6 * dt;
    const wasX = this.vx,
      wasZ = this.vz;
    if (pushOut(s.solids, this, this.r * 0.7, this.h, 0.2, null)) {
      this.vx -= (wasX - this.vx) * 0.5;
      this.vz -= (wasZ - this.vz) * 0.5;
    }
    const f =
      this.vy <= 0 && floorAt(s.solids, this.x, this.z, this.y, this.r * 0.4, max(0.05, before - this.y + 0.03), under);
    if (!f) return;
    this.y = f.y;
    this.vx *= 0.62;
    this.vz *= 0.62;
    if (this.vy < -4) {
      s.emit({ type: 'thud', kind: 'light', x: this.x, y: this.y, z: this.z, power: -this.vy });
      this.vy *= -0.42;
      return;
    }
    this.vy = 0;
    this.floor = f.solid;
    this.go('stun', 0.8);
  }

  hop(dt) {
    const { jump: j, home } = this,
      far = hypot(home.x - j.x, home.z - j.z),
      time = 0.55 + far * 0.045,
      u = min(1, this.age / time),
      was = this.y;
    this.x = j.x + (home.x - j.x) * u;
    this.z = j.z + (home.z - j.z) * u;
    this.y = max(0, j.y + (home.y - j.y) * u + 4 * (1 + far * 0.14) * u * (1 - u));
    this.vy = (this.y - was) / dt;
    if (u < 1) return;
    this.vy = 0;
    this.yaw = home.yaw;
    this.wobble.vx = 3;
    this.stand();
  }
}

// The far end of the gray gives what comes flying back.
export function fence(d) {
  const l = hypot(d.x, d.z),
    far = RIM + 1;
  if (l <= far || d.ghost) return;
  const nx = d.x / l,
    nz = d.z / l,
    out = d.vx * nx + d.vz * nz;
  d.x = nx * far;
  d.z = nz * far;
  if (out <= 0) return;
  d.vx -= nx * out * 1.4;
  d.vz -= nz * out * 1.4;
}

export function makePlace() {
  const solids = [
    new Solid({ id: 'floor', skin: 'stone', x: 0, z: 0, top: 0, depth: 6, poly: rect(120, 120) }),
    ...BLOCKS.map(
      (b) =>
        new Solid({
          id: b.name,
          skin: 'stone',
          x: b.x,
          z: b.z,
          top: b.top,
          depth: b.top + 1,
          poly: rect(b.w, b.d, b.cut),
        }),
    ),
  ];
  const yaw = atan2(GATE.to.x - GATE.x, GATE.to.z - GATE.z),
    dx = sin(yaw),
    dz = cos(yaw);
  const hook = {
    ...HOOK,
    top: 12,
    lean: { x: 0, z: 0, vx: 0, vz: 0 },
    hold: { kind: 'hook', range: 12, held: false, ...HOOK, vx: 0, vz: 0 },
    get held() {
      return this.hold.held;
    },
    tug(x, z) {
      this.lean.vx += x * 0.12;
      this.lean.vz += z * 0.12;
    },
  };
  const place = {
    rim: RIM,
    start: { x: 0, y: 0, z: 0, yaw: 0 },
    blocks: BLOCKS,
    solids,
    hook,
    hits: [],
    dummies: [],
    // As makeGate in the game: two posts, 3.2 m apart, and where a full pull lands.
    gate: {
      ...GATE,
      yaw,
      dx,
      dz,
      posts: [-1, 1].map((d) => ({ x: GATE.x + dz * d * 1.6, y: 1.25, z: GATE.z - dx * d * 1.6 })),
    },
    floorAt: (x, z, y = 50) => floorAt(solids, x, z, y, 0, 0.05, {})?.y ?? 0,
    wallAt: (x, y, z) => wallAt(solids, x, y, z),
    mark(e) {
      place.hits.push({ x: e.x, y: e.y, z: e.z, yaw: e.yaw, power: e.power, who: e.kind, age: 0 });
      if (place.hits.length > 12) place.hits.shift();
    },
    reset() {
      place.hits.length = 0;
      place.dummies.splice(
        0,
        3,
        new Post({ x: -5.6, z: 2.2, yaw: 1.9 }),
        new Light({ x: 0.6, z: -5.6, yaw: 0 }),
        new Heavy({ x: 6, z: 2.6, yaw: -1.9 }),
      );
      Object.assign(hook.lean, { x: 0, z: 0, vx: 0, vz: 0 });
      hook.hold.held = false;
    },
    // The chain follows whoever hangs from it, and settles afterwards.
    tick(dt, swing) {
      const l = hook.lean,
        tip = swing ? 0.3 * swing.a : 0;
      for (const [a, v, way] of [
        ['x', 'vx', swing?.dx ?? 0],
        ['z', 'vz', swing?.dz ?? 0],
      ]) {
        l[v] += ((tip * way - l[a]) * (swing ? 160 : 26) - l[v] * (swing ? 16 : 1.5)) * dt;
        l[a] = max(-0.6, min(0.6, l[a] + l[v] * dt));
      }
      for (const h of place.hits) h.age += dt;
    },
  };
  place.reset();
  return place;
}
