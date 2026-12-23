// What every bully shares: a body, a temper, feelings and a way to go down.
import { clamp01, wrapAngle } from '../../core/math.js';
import { ACTS } from '../hums/teasing.js';
import { floorAt, pushOut } from '../course/solids.js';

const { sin, cos, atan2, hypot, abs, min, max, sign, PI, round } = Math;
const under = {};
const FREE = new Set(['idle', 'rest', 'walk']);
const FEEL = { laugh: 1.7, gasp: 0.55, panic: 1.15, fume: 0.95, ouch: 0.34 };
// Nobody has his guard up while he is busy with himself.
const SOFT = new Set(['recover', 'stun', 'down', 'bare', 'edge', 'act', 'laugh', 'gasp', 'panic', 'fume']);
// How long a beaten bully is in the air before he comes apart.
const FLY = 0.34;
// Nobody is ever hit sooner than this after the first sign of it.
const WARN = 0.6;

export class Foe {
  constructor(defaults, o) {
    Object.assign(this, {
      kind: '', x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, hp: 1, r: 0.6, h: 1.8, aimY: undefined,
      sight: 10, scale: 1, pay: 1, quick: 1, weight: 1,
      phase: 'idle', age: 0, time: 1, p: 0, move: 0, flash: 0, mode: '',
      dead: false, doomed: false, awake: false, ghost: false, floor: null, bully: true, extra: {},
    }, defaults, o);
    this.extra = { ...defaults.extra, ...o.extra };
    this.tier = o.tier ?? this.extra.tier ?? 1;
    this.extra.tier = this.tier;
    this.max = this.hp;
    this.home = { x: this.x, y: this.y, z: this.z, yaw: this.yaw };
    // Most do not live to see their second attack, so half of them open with the
    // new trick, and in the last act all of them do.
    this.turns = this.tier > 2 || (this.tier > 1 && round(abs(this.x) + abs(this.z)) % 2) ? 1 : 0;
    this.mood = null;
    if (o.act) this.play(o.act);
  }

  go(phase, time = 1) {
    this.phase = phase;
    this.time = time;
    this.age = 0;
    this.p = 0;
  }

  tick(s, dt) {
    this.flash = max(0, this.flash - dt * 7);
    this.move = 0;
    if (this.doomed) {
      this.fly(s, dt);
      return;
    }
    if (!this.driven) {
      this.age += dt;
      this.p = min(1, this.age / this.time);
    }
    this.extra.calm = !this.awake;
    // On a string: somebody else writes the lines.
    if (this.driven) return;
    this.always?.(s, dt);
    if (!this.numb) this.watch(s, dt);
    if (this.phase === 'act') this.perform(s);
    else if (this.phase in FEEL) this.emote(s, dt);
    else this.think(s, dt);
    if (!this.dead) this.settle(s, dt);
  }

  think() {}

  // Small enough for Pip to follow through the air, catch and throw.
  get light() {
    return false;
  }

  // ---- Feelings -------------------------------------------------------------

  // Machines, dancers and sleepers have a job to do.
  get numb() {
    return this.boss || this.line || this.sleep || this.patrol || this.taxi || this.kind === 'thud';
  }

  // Pip's bad luck is funny, a friend's is not. What he saw waits until he has
  // finished what he was doing.
  watch(s, dt) {
    const h = s.hero;
    const hurts = (h.hits || 0) + (h.falls || 0);
    const freed = s.freed || 0;
    if (this.hurts !== undefined && this.gap(h) < 15) {
      if (hurts > this.hurts) this.stir('laugh', 2.8);
      else if (freed > this.freed && this.awake) this.stir('fume', 1);
    }
    this.hurts = hurts;
    this.freed = freed;
    if (!this.mood) return;
    this.mood.left -= dt;
    if (this.mood.left <= 0) this.mood = null;
    else if (this.floor || this.flies) {
      const { feel } = this.mood;
      if (FREE.has(this.phase) || (feel === 'laugh' && this.phase === 'recover' && this.p > 0.25 && !this.stuck)) this.show(s, feel);
    }
  }

  stir(feel, left) {
    if (this.mood?.feel !== 'laugh') this.mood = { feel, left };
  }

  show(s, feel) {
    this.mood = null;
    this.go(feel, FEEL[feel]);
    s.emit({ type: feel, kind: this.kind, x: this.x, y: this.y + this.h, z: this.z, yaw: this.yaw });
  }

  emote(s, dt) {
    if (this.phase !== 'ouch' && !this.fixed) this.turn(this.toward(s.hero), 6, dt);
    if (this.p >= 1) this.go(this.awake ? 'rest' : 'idle', 0.2);
  }

  // A friend went down close by. The last one left takes it badly.
  mourn(s, gone) {
    if (this.numb || this.dead || this.doomed || !this.awake || this.gap(gone) > 12) return;
    const alone = !s.foes.some((f) => f !== this && f !== gone && !f.numb && !f.dead && !f.doomed && f.gap(this) < 13);
    this.stir(alone ? 'panic' : 'gasp', 0.8);
  }

  // ---- Acts -----------------------------------------------------------------

  // One loop of a vignette. With `p` somebody else keeps the time.
  play(act, p) {
    if (this.phase !== 'act') this.go('act');
    this.time = ACTS[act].time;
    this.extra.act = act;
    this.driven = p !== undefined;
    if (this.driven) this.p = p;
  }

  // The same for anything he can do. The scene moves him, he only acts.
  pose(o) {
    this.driven = true;
    this.x = o.x;
    this.y = o.y;
    this.z = o.z;
    this.yaw = o.yaw;
    this.move = o.move || 0;
    this.mode = o.mode || '';
    this.phase = o.act ? 'act' : o.phase || 'idle';
    this.extra.act = o.act;
    this.p = o.p || 0;
  }

  perform(s) {
    if (this.age >= this.time) {
      this.age -= this.time;
      this.p = this.age / this.time;
    }
    this.sense(s);
  }

  // ---- Body -----------------------------------------------------------------

  // Knockback, floor and walls. Flyers and fixed machines replace this.
  settle(s, dt) {
    const slow = max(0, 1 - dt * (this.floor ? 8 : 1));
    this.vx *= slow;
    this.vz *= slow;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    if (this.floor) {
      this.x += this.floor.vx * dt;
      this.z += this.floor.vz * dt;
    }
    const f = floorAt(s.solids, this.x, this.z, this.y, this.r * 0.4, this.floor ? 0.4 : max(0.06, -this.vy * dt + 0.02), under, this.solid);
    if (f && this.vy <= 0 && this.y - f.y < (this.floor ? 0.4 : 0.06)) {
      this.y = f.y;
      this.vy = 0;
      this.floor = f.solid;
    } else {
      this.floor = null;
      this.vy = max(-26, this.vy - 34 * dt);
      this.y += this.vy * dt;
      if (this.y < s.killY() - 1 || this.y < this.home.y - 14) this.lost(s);
    }
    if (!this.solid) pushOut(s.solids, this, this.r * 0.7, this.h, 0.42, null);
  }

  // Walk without stepping off the edge. Returns false when there is no floor.
  walk(s, yaw, speed, dt) {
    const x = this.x + sin(yaw) * speed * dt;
    const z = this.z + cos(yaw) * speed * dt;
    const ax = this.x + sin(yaw) * (this.r + 0.25);
    const az = this.z + cos(yaw) * (this.r + 0.25);
    this.move = 1;
    if (!floorAt(s.solids, ax, az, this.y, 0, 0.4, under, this.solid) || under.y < this.y - 0.5) return false;
    this.x = x;
    this.z = z;
    return true;
  }

  gap(h) {
    return hypot(h.x - this.x, h.z - this.z);
  }

  toward(h) {
    return atan2(h.x - this.x, h.z - this.z);
  }

  turn(yaw, rate, dt) {
    const d = wrapAngle(yaw - this.yaw);
    this.yaw += sign(d) * min(abs(d), rate * dt);
    return abs(d);
  }

  // One look, one hop of surprise, and he is in the game. Somebody coming at
  // him at full speed gets a bigger hop.
  sense(s, up = 3.4) {
    if (this.awake) return true;
    const h = s.hero;
    if (h.state === 'fly' || h.hp <= 0 || this.gap(h) > this.sight || abs(h.y - this.y) > up) return false;
    this.wake(s);
    return false;
  }

  wake(s) {
    const h = s.hero;
    this.awake = true;
    this.driven = false;
    this.extra.rush = hypot(h.vx || 0, h.vz || 0) > 6;
    this.vy = this.extra.rush ? 4.4 : 3.4;
    this.floor = null;
    this.go('notice', 0.42);
    s.emit({ type: 'notice', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z, power: this.extra.rush ? 2 : 1 });
  }

  // ---- Attacks --------------------------------------------------------------

  // Whoever else is in the middle of an attack close enough to matter.
  rival(s) {
    return s.foes.find((f) => f !== this && !f.dead && !f.doomed && !f.numb && (f.phase === 'wind' || f.phase === 'strike') && this.gap(f) < 11);
  }

  // From the second tier on his two attacks take turns. Beside a friend who is
  // already attacking he picks the one with a different answer.
  second(s, first = 'side', other = 'side') {
    if (this.tier < 2) return false;
    const asks = this.rival(s)?.asks;
    if (asks && first !== other) return asks === first;
    return this.turns++ % 2 === 1;
  }

  // Two blows never land on the same beat.
  tell(s, time, mode = '') {
    const rival = this.rival(s);
    const clash = rival && !this.fixed && !this.boss && abs(rival.due - max(WARN, time) - this.lag) < 0.28;
    this.mode = mode;
    const fair = max(WARN, time);
    this.go('wind', clash ? fair + 0.34 : fair);
    s.emit({ type: 'wind', kind: this.kind, x: this.x, y: this.y, z: this.z });
  }

  // From the start of a strike to the moment it can hurt.
  get lag() {
    return 0.15;
  }

  // Seconds until his next blow lands, for anybody who has to answer it.
  get due() {
    if (this.phase === 'wind') return this.time - this.age + this.lag;
    if (this.phase === 'strike') return max(0, this.lag - this.age);
    return Infinity;
  }

  // What the current blow wants from Pip: 'side' (step out of it) or 'jump'.
  get asks() {
    return 'side';
  }

  // He never looks who else is standing there.
  clobber(s, inside, dmg = 2) {
    for (const f of s.foes) {
      if (f === this || f.dead || f.ghost || f.boss || f.big || f.numb || this.struckBy?.includes(f) || !inside(f)) continue;
      this.struckBy?.push(f);
      f.hit(s, { dmg, kind: 'throw', friend: true, yaw: this.toward(f), x: f.x, y: f.y + f.h * 0.5, z: f.z, push: 7 });
    }
  }

  // ---- Being hit ------------------------------------------------------------

  // He missed, he is laughing, or he never saw it coming.
  get soft() {
    return !this.big && !this.boss && (SOFT.has(this.phase) || !this.awake);
  }

  hit(s, b) {
    if (this.dead || this.ghost) return null;
    if (this.guard?.(s, b)) {
      s.emit({ type: 'clink', kind: this.kind, x: b.x, y: b.y, z: b.z });
      return 'clink';
    }
    // Read him right and one punch is enough.
    const counter = this.soft && b.kind === 'punch' && !b.big && b.dmg > 0;
    const dmg = b.dmg + (counter ? 2 : 0);
    this.awake = true;
    this.driven = false;
    this.hp -= dmg;
    this.flash = 1;
    this.extra.from = wrapAngle(b.yaw - this.yaw);
    s.freeze = max(s.freeze, b.big || counter ? 0.09 : b.dmg > 1 ? 0.06 : 0.035);
    s.emit({ type: 'hit', kind: this.kind, x: b.x, y: b.y, z: b.z, yaw: b.yaw, power: dmg });
    if (counter) s.emit({ type: 'counter', kind: this.kind, x: b.x, y: b.y, z: b.z, yaw: b.yaw, power: this.hp <= 0 ? 2 : 1 });
    const k = (b.push ?? (b.big ? 9 : 4.6)) / this.weight;
    this.vx = sin(b.yaw) * k;
    this.vz = cos(b.yaw) * k;
    if (this.hp <= 0) this.die(s, b);
    else this.flinch?.(s, b);
    return 'hit';
  }

  // A solid punch knocks the plan out of his head.
  flinch(s) {
    if (this.boss || this.big || this.numb) return;
    if (!FREE.has(this.phase) && !(this.phase in FEEL) && !['act', 'wind', 'notice'].includes(this.phase)) return;
    this.mood = null;
    this.go('ouch', FEEL.ouch);
    s.emit({ type: 'ouch', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z });
  }

  die(s, b) {
    if (this.dead || this.doomed) return;
    this.doomed = this.ghost = true;
    this.driven = false;
    this.out = b?.yaw ?? this.yaw + PI;
    this.force = b?.big ? 2 : 1;
    this.extra.from = wrapAngle(this.out - this.yaw);
    this.go('die', this.big ? 1 : FLY);
    if (!this.minor) for (const f of s.foes) if (f !== this) f.mourn?.(s, this);
    if (this.boss || b?.fell) {
      this.burst(s);
      return;
    }
    const light = max(1, this.weight * 0.6);
    const v = this.big ? 0 : (this.force > 1 ? 16.5 : 12.5) / light;
    this.vx = sin(this.out) * v;
    this.vz = cos(this.out) * v;
    this.vy = this.big ? 0 : 5.2 / light;
    this.floor = null;
    s.emit({ type: 'knock', kind: this.kind, x: this.x, y: this.y + this.h * 0.5, z: this.z, yaw: this.out, power: this.force });
  }

  // Off he goes. Anybody standing in the way is a skittle.
  fly(s, dt) {
    this.age += dt;
    this.p = min(1, this.age / this.time);
    const l = hypot(this.vx, this.vz);
    const x = this.x + this.vx * dt;
    const z = this.z + this.vz * dt;
    const wall = l > 1 && s.wallAt(x + this.vx / l * 0.4, this.y + 0.7, z + this.vz / l * 0.4);
    if (!wall) {
      this.x = x;
      this.z = z;
    }
    if (!this.big) {
      this.vy -= 24 * dt;
      this.y += this.vy * dt;
    }
    if (l > 5) {
      for (const f of s.foes) {
        if (f === this || f.dead || f.ghost || f.boss || f.big || f.numb || this.gap(f) > this.r + f.r + 0.1 || abs(f.y - this.y) > 2.2) continue;
        s.emit({ type: 'bowl', kind: this.kind, x: f.x, y: f.y + f.h * 0.5, z: f.z, yaw: this.out });
        f.hit(s, { dmg: 2, kind: 'throw', friend: true, yaw: this.out, x: f.x, y: f.y + f.h * 0.5, z: f.z, push: 8 });
        this.vx *= 0.35;
        this.vz *= 0.35;
      }
    }
    if (this.p >= 1 || wall) this.burst(s);
  }

  // And that was him.
  burst(s) {
    if (this.dead) return;
    this.dead = true;
    s.kos++;
    s.emit({
      type: this.boss ? 'bossKO' : 'ko', kind: this.kind, foe: this, x: this.x, y: this.y, z: this.z, yaw: this.out, power: this.force,
    });
    s.pay(this, this.pay);
  }

  // Off the edge. It still counts.
  lost(s) {
    this.die(s, { yaw: this.yaw, dmg: 9, fell: true });
  }

  // Caught between two palms.
  stun(s, time = 1.7) {
    this.go('stun', time);
    this.vx = this.vz = 0;
    s.emit({ type: 'stun', kind: this.kind, x: this.x, y: this.y + this.h, z: this.z });
  }

  // Pip came down on his head. Rude, harmless, and a little boost.
  stomp() {
    return { height: 1.15, power: 0 };
  }

  top() {
    return this.y + this.h;
  }

  marks() {}

  // What the model needs to know.
  rig() {
    const { phase } = this;
    return phase === 'rest' || phase === 'walk' ? 'idle' : phase;
  }
}

// Is Pip standing where this lands?
export function inDisc(h, x, y, z, r) {
  return hypot(h.x - x, h.z - z) < r + 0.24 && h.y < y + 0.9 && h.y > y - 1.6;
}

export function inLane(h, x, y, z, yaw, from, to, half, tall = 1.1) {
  const dx = h.x - x;
  const dz = h.z - z;
  const along = dx * sin(yaw) + dz * cos(yaw);
  const off = abs(dx * cos(yaw) - dz * sin(yaw));
  return along > from - 0.2 && along < to + 0.2 && off < half + 0.24 && h.y < y + tall && h.y > y - 1.6;
}

export const rise = (p, a, b) => clamp01((p - a) / (b - a));
