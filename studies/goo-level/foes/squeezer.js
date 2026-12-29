// SQUEEZER, guardian of the acid press. He rolls along his rail in front of it and sprays straight down the lane the hero is nearest to.
// Round steel shields on posts throw the spray on; a punch turns one by 45 degrees. While he takes aim the way it will go is drawn on the floor.
// Fists ring on him like on a bell: his belly is shut and his face is up there. Only his own spray, thrown back at him, knocks the wind out of him.
//   three locks of the press, one, two and three turns away              -> the rig is off, he has nothing left to spray with     'locks'
//   the ratchet lock on his belly, while he is dizzy                     -> it flies off, he is disarmed                          'friend'
//   his face, the same way, but it is high up: jump                      -> he bursts                                             'burst'
// All three do the same to the press. Four fists each time, then he stamps: three openings.
// As long as all three locks are shut the press gives him breath: his own spray only teaches him manners then, dizzy for 1.6 s, two fists. Who only
// hammers at him gets clinks, laughter and the stamp; who opens one lock first has him properly.
// Stage 2: he also stamps, a ring to jump over, if somebody stands right in front of him. Stage 3: before he sprays he jerks the shield `nudge`
// one notch back. One punch puts it right again; whoever knows him leaves it one notch too far.
// The surprise: the second time a shield looks him straight in the face he forgets to shoot. What a handsome fellow in there! (phase 'vain', wide open)
// After that he knows the trick: he jerks such a shield one notch away while he takes aim. One quick punch puts it back.
//   squeezer(k, at, { room: { x0, x1, z0, z1, y }, lanes: [x, ...], shields: [{ x, z, a }], locks: [{ x, z, open, done }], nudge: shield })
//   extra.ray { n, p: [{ x, z }...], end: 'wall'|'lock'|'boss' }  valid while extra.way > 0 (always, once he is awake), extra.aim 0..1 taking aim, extra.beam > 0
// Events: vain spray lock { n } turn { shield } stamp press { how }
import { Bully } from './kit.js';

const { sin, cos, hypot, abs, min, max, PI } = Math;
const HALF = 0.95;
const Y = 1.05;

export class Squeezer extends Bully {
  constructor(k, at, o) {
    const tired = () => !this.guard();
    super(
      k,
      {
        kind: 'squeezer',
        body: 'squeezer',
        stand: 'walker',
        big: true,
        boss: true,
        hp: 11,
        r: 1.5,
        h: 3.9,
        aimY: 1.95,
        gawk: 3.4,
        sight: 12.8,
        weight: 30,
        fixed: true,
        pay: 14,
        size: 1.6,
        stays: true,
        mounts: { lock: { at: 0, wide: 4, low: 2.4, hp: 11, open: tired } },
      },
      at,
      o,
    );
    this.stage = 0;
    this.count = 0;
    this.dazed = 0;
    this.vained = false;
    this.rung = this.pest = 0;
    Object.assign(this.extra, {
      ray: { n: 0, p: Array.from({ length: 9 }, () => ({ x: 0, z: 0 })), end: '', lock: null },
      aim: 0,
      beam: 0,
      way: 0,
      wave: false,
      stage: 0,
      act: 'pose',
      roll: 0,
    });
  }
  get patience() {
    return this.stage && this.phase !== 'vain' ? 4 : 2;
  }
  set patience(_) {}
  get numb() {
    return true;
  }
  get feeling() {
    return false;
  }
  get here() {
    const h = this.L.s.hero;
    const r = this.room;
    return h.y > r.y - 3 && h.y < r.y + 8 && h.x > r.x0 - 0.5 && h.x < r.x1 + 1 && h.z > r.z0 - 1 && h.z < r.z1 + 1;
  }
  // The way of the spray from (x, z) along (dx, dz), off every shield it meets. Exact, and without making anything new.
  trace(x, z, dx, dz) {
    const R = this.extra.ray;
    let n = 0;
    let last = null;
    R.end = 'wall';
    R.lock = null;
    const add = (a, b) => {
      R.p[n].x = a;
      R.p[n].z = b;
      n++;
    };
    add(x, z);
    while (n < 8) {
      const { t, hit, kind } = this.meets(x, z, dx, dz, last, n > 1);
      x += dx * t;
      z += dz * t;
      add(x, z);
      if (kind !== 'shield') {
        R.end = kind;
        R.lock = kind === 'lock' ? hit : null;
        break;
      }
      const a = (hit.a * PI) / 4;
      const nx = sin(a);
      const nz = cos(a);
      const d = 2 * (dx * nx + dz * nz);
      dx -= d * nx;
      dz -= d * nz;
      last = hit;
    }
    R.n = n;
    return R;
  }
  // What the spray meets first on its way: { t: how far, hit, kind }. last = the shield it comes from; it may come back to himself.
  meets(x, z, dx, dz, last, isBack) {
    const r = this.room;
    let t = min(
      dx > 1e-6 ? (r.x1 - x) / dx : dx < -1e-6 ? (r.x0 - x) / dx : 1e9,
      dz > 1e-6 ? (r.z1 - z) / dz : dz < -1e-6 ? (r.z0 - z) / dz : 1e9,
    );
    let hit = null;
    let kind = 'wall';
    for (const s of this.shields) {
      if (s === last) continue;
      const a = (s.a * PI) / 4;
      const nx = sin(a);
      const nz = cos(a);
      const d = dx * nx + dz * nz;
      if (abs(d) < 0.05) continue;
      const u = ((s.x - x) * nx + (s.z - z) * nz) / d;
      if (u < 0.05 || u >= t) continue;
      if (hypot(x + dx * u - s.x, z + dz * u - s.z) > HALF) continue;
      t = u;
      hit = s;
      kind = 'shield';
    }
    for (const l of this.locks) {
      const u = (l.x - x) * dx + (l.z - z) * dz;
      if (u > 0.3 && u < t + 0.8 && hypot(x + dx * u - l.x, z + dz * u - l.z) < 0.8) {
        t = min(t, u);
        hit = l;
        kind = 'lock';
      }
    }
    if (isBack) {
      const u = (this.x - x) * dx + (this.z - z) * dz;
      if (u > 0.3 && u < t && hypot(x + dx * u - this.x, z + dz * u - this.z) < 1.2) {
        t = u - 0.9;
        hit = this;
        kind = 'boss';
      }
    }
    return { t, hit, kind };
  }
  // Is this point in the spray?
  touches(o, wide) {
    const R = this.extra.ray;
    for (let i = 0; i < R.n - 1; i++) {
      const a = R.p[i];
      const b = R.p[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const l = dx * dx + dz * dz || 1;
      const u = max(0, min(1, ((o.x - a.x) * dx + (o.z - a.z) * dz) / l));
      if (hypot(o.x - a.x - dx * u, o.z - a.z - dz * u) < wide) return true;
    }
    return false;
  }
  tick(s, dt) {
    const x = this.extra;
    this.aimY = s.hero.y > this.y + 0.9 ? 3.3 : 1.95;
    /* fists of somebody in the air go for the face */ x.stage = this.stage;
    x.dents = max(x.dents, 1 - this.hp / this.max);
    if (this.over) x.aim = x.beam = x.way = 0;
    super.tick(s, dt);
    if (this.awake && !this.over && !this.dead) {
      x.way = min(1, x.way + dt * 2);
      if (this.phase !== 'strike' && this.phase !== 'wind') this.trace(this.x, this.home.z + 1.3, 0, 1);
    }
    if (this.phase !== 'strike') x.beam = max(0, x.beam - dt * 6);
    if (this.phase !== 'wind') x.aim = 0;
  }
  sense(s) {
    if (this.awake) return true;
    if (this.phase !== 'idle') this.go('idle', 1);
    const h = s.hero;
    if (this.here && h.state === 'ground' && h.z < this.z + this.sight && h.x > this.room.x0 + 5.2) {
      this.extra.act = '';
      this.awake = true;
      this.go('notice', 1.1);
      s.emit({ type: 'notice', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z, power: 2 });
      this.L.emit('wake', { x: this.x, y: this.y + 3, z: this.z, foe: this });
    }
    return false;
  }
  settle() {
    this.y = this.home.y;
    this.z = this.home.z;
    this.vx = this.vz = 0;
  }
  on_notice() {
    if (this.p >= 1) this.go('rest', 0.3);
  }
  roll(to, v, dt) {
    const d = to - this.x;
    const k = max(-v * dt, min(v * dt, d));
    this.x += k;
    this.extra.roll += k;
    this.move = abs(k) > 0.01 ? 1 : 0;
    return abs(d) < 0.06;
  }
  on_idle(s, dt, h) {
    this.taken = 0;
    this.turn(max(-0.35, min(0.35, this.toward(h))), 2, dt);
    if (!this.here) return;
    const near = this.gap(h) < 4.2 && (this.stage > 0 || this.pest > 5);
    let lane = this.lanes[0];
    for (const x of this.lanes) if (abs(x - h.x) < abs(lane - h.x)) lane = x;
    const there = this.roll(lane, 6.5 + this.stage, dt);
    if (!there || this.p < 1 || h.state === 'dead') return;
    this.lane = lane;
    if (near && this.count++ % 2 === 0) {
      this.tell(s, 0.95, 'stamp');
      return;
    }
    this.nudged = false;
    this.trace(this.x, this.z + 1.3, 0, 1);
    if (this.extra.ray.end === 'boss' && this.dazed && !this.vained) {
      this.vained = true;
      this.mode = '';
      this.taken = 0;
      this.go('vain', 3);
      this.L.emit('vain', { x: this.x, y: this.y + 3, z: this.z, foe: this });
      return;
    }
    if (!this.stage && this.pest > 8)
      this.shields[0].wob = 1; /* whoever only hammers sees one of them rattle: over here! */
    this.tell(s, [1.5, 1.6, 2.2][min(2, this.stage)], 'spray');
  }
  on_wind(s, dt) {
    if (this.mode === 'stamp') {
      if (this.p >= 1) this.go('strike', 0.3);
      return;
    }
    this.turn(0, 5, dt);
    if (!this.nudged && this.p > 0.12) {
      // From the third lock on he spoils the shield `nudge`; and once he has admired himself he knows that trick too and jerks whatever looks at him.
      this.nudged = true;
      const R = this.trace(this.x, this.z + 1.3, 0, 1);
      let o = this.stage >= 2 ? this.nudge : null;
      if (this.vained && R.end === 'boss')
        o = this.shields.find((q) => q.x === this.lane && hypot(q.x - R.p[1].x, q.z - R.p[1].z) < 0.6) ?? o;
      if (o) {
        o.a = (o.a + 3) % 4;
        o.spun = -1;
        this.L.emit('turn', { x: o.x, y: this.y + 1, z: o.z, shield: o, by: 'boss' });
      }
    }
    this.extra.aim = this.p;
    this.trace(this.x, this.z + 1.3, 0, 1);
    if (this.p >= 1) {
      this.go('strike', 1.15);
      this.on = 0;
      this.L.emit('spray', { x: this.x, y: this.y + Y, z: this.z + 1.3, yaw: 0, ray: this.extra.ray });
    }
  }
  on_strike(s, dt, h) {
    if (this.mode === 'stamp') {
      if (this.p >= 1) {
        s.wave(this.x, this.y, this.z, 11, 8, this);
        this.L.emit('stamp', { x: this.x, y: this.y, z: this.z, power: 2 });
        this.go('recover', 1.3);
      }
      return;
    }
    const x = this.extra;
    x.beam = min(1, this.age / 0.12);
    const R = this.trace(this.x, this.z + 1.3, 0, 1);
    if (h.y < this.y + 1.45 && h.y > this.y - 0.6 && this.touches(h, 0.6))
      s.blow({ x: this.x, z: this.z }, { push: 8, clap: false });
    if (this.age > 0.16) {
      if (R.end === 'boss') {
        this.L.emit('squish', { x: this.x, y: this.y + 1.6, z: this.z + 1, power: 1.4 });
        this.flash = 1;
        this.dazed++;
        this.taken = 0;
        this.rung = 0;
        this.go('stun', this.stage ? 3.4 : 1.6);
        s.emit({ type: 'stun', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z });
        return;
      }
      if (R.lock && R.lock === this.locks[this.stage]) {
        this.on += dt;
        R.lock.heat = min(1, this.on / 0.3);
        if (this.on > 0.3) {
          this.pop(s, R.lock);
          return;
        }
      } else {
        this.on = 0;
        if (R.lock && !R.lock.done) R.lock.knock = 1;
      }
    }
    if (this.p >= 1) this.go('recover', [1.7, 1.5, 1.4][min(2, this.stage)]);
  }
  pop(s, l) {
    l.done = true;
    l.open = true;
    this.stage++;
    this.L.emit('lock', { x: l.x, y: this.y + 1.2, z: l.z, n: this.stage, lock: l });
    s.freeze = max(s.freeze, 0.1);
    this.flash = 0.6;
    if (this.stage >= this.locks.length) {
      this.how = 'locks';
      this.disarm(s);
    } else {
      this.taken = 0;
      this.go('stun', 2.4);
    }
  }
  on_recover() {
    if (this.p >= 1) {
      this.mode = '';
      this.go('rest', 0.55);
    }
  }
  on_stun() {
    if (this.p >= 1) this.go('rest', 0.5);
  }
  on_vain(s, dt) {
    this.turn(0, 4, dt);
    if (this.p >= 1) this.go('rest', 0.3);
  }
  guard() {
    return this.phase !== 'stun' && this.phase !== 'vain';
  }
  // Who only punches gets laughed at, and then the answer.
  onClink() {
    this.pest++;
    if (++this.rung >= 5 && this.phase === 'recover') {
      this.rung = 0;
      this.go('laugh', 1.4);
      this.L.s.emit({ type: 'laugh', kind: this.kind, x: this.x, y: this.y + 3, z: this.z });
    }
  }
  on_laugh() {
    if (this.p >= 1) this.go('rest', 0.1);
  }
  hit(s, b) {
    if (!this.awake && !this.dead && !this.over) {
      this.extra.act = '';
      this.go('notice', 0.9);
      this.L.emit('wake', { x: this.x, y: this.y + 3, z: this.z, foe: this });
    }
    return super.hit(s, b);
  }
  // Four at a time, then he has had enough and stamps the floor.
  enough() {
    this.taken = 0;
    this.mode = 'stamp';
    this.go('wind', 0.8);
  }
  stun() {}
  onOver(s, how) {
    this.extra.aim = this.extra.beam = this.extra.way = 0;
    for (const l of this.locks) l.open = l.done = true;
    this.L.flags.press = 'off';
    this.L.flags.squeezer = this.how ?? how;
    this.L.emit('press', { how: this.how ?? how, x: this.x, y: this.y + 1, z: this.z });
  }
  marks(m) {
    if (this.phase === 'wind' && this.mode === 'stamp')
      m.disc(this.x, this.y, this.z, 3.6, { p: this.p, locked: this.p > 0.6 });
  }
}
export const squeezer = (k, at, o) => new Squeezer(k, at, o);
