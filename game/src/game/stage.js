// The stage: one fixed 120 Hz step that owns Pip, his hands, every bully and
// every moving part of the course. No drawing and no sound in here. It only
// says what happened.
import { clamp01, ease, mix } from '../core/math.js';
import { CLAP, HEIGHTS, PIP, STEP } from './tuning.js';
import { Solid, floorAt, rect } from './course/solids.js';
import { caughtBlow, clapping, hurt } from './hero/blows.js';
import { bounce, isFree, makePipState, press, setState } from './hero/body.js';
import { tickPip } from './hero/pip.js';
import { launch, makeMitts, sendHome, tickMitts } from './hero/mitts.js';
import { pickUp } from './hero/carry.js';
import { tickHands } from './hero/hands.js';
import { Camera, Rail } from './camera/rail.js';
import { seek } from './foes/walker.js';
import { Flow } from './hero/flow.js';
import { Hums } from './hums/hums.js';
import { Roam } from './camera/roam.js';
import { makeFoe } from './foes/roster.js';
import { makeRules } from './rules/rules.js';
import { Things } from './course/things.js';

const { sin, cos, atan2, hypot, abs, min, max, floor, PI } = Math;
const AWAKE = 27;
// Pip's win pose expects the crown this many seconds in.
const CROWN = 1.4;
const pad = {};
const under = {};

export { makeFoe };

export class Stage {
  constructor(course, { from = -1, keep = null } = {}) {
    this.course = course;
    this.rail = course.roam ? null : course.rail || (course.rail = new Rail(course.route));
    this.time = 0;
    this.freeze = 0;
    this.status = 'live';
    this.events = [];
    this.timers = [];
    this.buffer = { jump: 0, hand: 0, clap: 0 };
    this.stick = { x: 0, z: 0, m: 0, across: 0 };
    this.input = { x: 0, z: 0, jumpHeld: false, handHeld: false };
    this.phase = 0;
    this.kos = 0;
    this.marbles = 0;
    this.streak = 0;
    this.streakAge = 9;
    this.checkpoint = from;
    this.learned = {};
    this.shooters = [false, false, false];
    this.act = -1;
    this.boss = null;
    this.crown = null;
    this.hint = null;
    this.clock = 0;
    this.speaker = null;
    this.uids = 0;

    this.solids = course.solids.map((o) => new Solid(o));
    this.movers = this.solids.filter((s) => s.path);
    this.swaps = this.solids.filter((s) => s.swap !== undefined);
    for (const s of this.swaps) s.on = s.swap === 0;
    // Off the rails nobody who has been beaten comes back.
    this.beaten = course.roam ? new Set(keep?.beaten) : null;
    this.foes = [];
    course.foes.forEach((o, i) => {
      if (this.beaten?.has(i)) return;
      const foe = makeFoe(o);
      foe.place = i;
      this.foes.push(foe);
      if (foe.solid) this.solids.push(foe.solid);
    });
    this.shots = [];
    this.waves = [];
    this.loose = [];
    this.springs = course.springs.map((p) => ({ height: HEIGHTS.spring, age: 9, press: 0, ...p }));
    this.grips = course.grips.map((g) => ({ kind: 'grip', range: 11, age: 9, held: false, ...g }));
    this.gates = course.gates.map((g) => this.makeGate(g));
    this.drawers = course.drawers.map((d) => this.makeDrawer(d));
    this.bells = course.bells.map((b, i) => ({ ...b, index: i, rung: i <= from, age: 9 }));
    this.gems = course.marbles.map(([x, y, z]) => ({ x, y, z, taken: false, age: 0 }));
    this.bigs = course.shooters.map((m, i) => ({ ...m, index: i, taken: false }));
    this.yarns = course.yarns.map((y) => ({ ...y, taken: false }));
    this.mallets = course.mallets.map((m) => ({ arms: 2, len: 3, speed: 1.5, angle: 0, ...m }));
    this.rails = course.rails.map((r) => ({ period: 3.2, offset: 0, at: 0, ...r }));
    this.crates = course.crates.map((c) => this.makeCrate(c));
    this.walls = course.walls.map((w) => this.makeWall(w));
    this.signs = course.signs;
    this.total = course.marbles.length + this.foes.reduce((n, f) => n + f.pay, 0) + course.crates.length * 2;
    this.targets = [];
    this.holds = [];
    this.things = new Things(this, course.things);
    this.hums = new Hums(this, course);
    this.run = new Flow(this);
    this.rules = makeRules(this, course.rules);

    if (keep) this.restore(keep);
    const spawn = from >= 0 ? this.bells[from].spawn : course.start;
    this.hero = makePipState(spawn);
    this.mitts = makeMitts(this.hero);
    this.camera = course.roam ? new Roam(course.roam) : new Camera(this.rail);
    this.camera.find(this.hero);
    this.camera.tick(this, STEP);
    this.act = this.actAt(this.camera.spot.s);
    this.acts = new Set([this.act]);
    this.populate();
    this.rules.begin?.();
  }

  // Restarting from a bell keeps what was found and what was learned.
  snapshot() {
    return {
      gems: this.gems.map((g) => g.taken), bigs: this.bigs.map((g) => g.taken), marbles: this.marbles,
      shooters: this.shooters, learned: this.learned, kos: this.kos, clock: this.clock,
      falls: this.hero.falls || 0, catches: this.hero.catches || 0, hits: this.hero.hits || 0,
      things: this.things.save(), hums: this.hums.save(), rules: this.rules.save?.(),
      ...(this.beaten ? { beaten: [...this.beaten], bells: this.bells.map((b) => b.rung) } : {}),
    };
  }

  restore(k) {
    this.gems.forEach((g, i) => { g.taken = k.gems[i]; });
    this.bigs.forEach((g, i) => { g.taken = k.bigs[i]; });
    this.marbles = k.marbles;
    this.shooters = k.shooters;
    this.learned = k.learned;
    this.kos = k.kos;
    this.clock = k.clock;
    this.past = k;
    if (k.things) this.things.load(k.things);
    if (k.hums) this.hums.load(k.hums);
    if (k.bells) this.bells.forEach((b, i) => { b.rung = k.bells[i]; });
    this.rules.load?.(k.rules);
  }

  get stats() {
    const p = this.past || { falls: 0, catches: 0, hits: 0 };
    const h = this.hero;
    return {
      time: this.clock, marbles: this.marbles, total: this.total, shooters: this.shooters, kos: this.kos,
      freed: this.hums.freed, hums: this.hums.total,
      catches: p.catches + (h.catches || 0), falls: p.falls + (h.falls || 0), hits: p.hits + (h.hits || 0),
    };
  }

  makeGate(g) {
    const dx = sin(g.yaw);
    const dz = cos(g.yaw);
    return {
      arc: 9, time: 2, ...g, dx, dz,
      posts: [-1, 1].map((side) => ({ x: g.x + dz * side * 1.6, y: g.y + 1.25, z: g.z - dx * side * 1.6 })),
    };
  }

  // A cliff drawer. Pull the knob and it is a step.
  makeDrawer(d) {
    const o = { w: 3, h: 1.2, d: 2.4, out: 0, open: false, ...d };
    const dx = sin(o.yaw);
    const dz = cos(o.yaw);
    const poly = abs(dx) > 0.5 ? rect(o.d, o.w) : rect(o.w, o.d);
    o.solid = new Solid({ id: 'drawer', skin: 'none', drawer: true, poly, x: o.x - dx * o.d / 2, z: o.z - dz * o.d / 2, top: o.y + o.h / 2, depth: o.h });
    this.solids.push(o.solid);
    o.slide = (out, dt = STEP) => {
      const was = o.solid;
      const nx = o.x + dx * (out * (o.d - 0.12) - o.d / 2);
      const nz = o.z + dz * (out * (o.d - 0.12) - o.d / 2);
      was.vx = (nx - was.x) / dt;
      was.vz = (nz - was.z) / dt;
      was.x = nx;
      was.z = nz;
      o.out = out;
      Object.assign(o.knob, { x: o.x + dx * (out * o.d + 0.24), y: o.y, z: o.z + dz * (out * o.d + 0.24) });
    };
    o.knob = {
      kind: 'knob', range: 6.6, cone: 1.25, front: { x: -dx, z: -dz },
      pull: (p) => { o.want = 0.16 * p; },
      done: () => {
        o.open = true;
        o.age = 0;
        o.knob.off = true;
        this.emit({ type: 'drawer', x: o.knob.x, y: o.y, z: o.knob.z, yaw: o.yaw });
      },
    };
    o.want = 0;
    o.slide(0);
    return o;
  }

  makeCrate(c) {
    const crate = { kind: 'crate', r: 0.75, h: 1.4, aimY: 0.7, minor: true, dead: false, shake: 0, ...c };
    crate.solid = new Solid({ id: 'crate', skin: 'none', poly: rect(1.4, 1.4), x: c.x, z: c.z, top: c.y + 1.4, depth: 1.4, slick: false });
    this.solids.push(crate.solid);
    crate.hit = (s, b) => {
      crate.dead = true;
      crate.solid.on = false;
      s.emit({ type: 'crate', x: crate.x, y: crate.y + 0.7, z: crate.z, yaw: b.yaw });
      s.pay(crate, 2);
      return 'hit';
    };
    return crate;
  }

  makeWall(w) {
    const wall = { kind: 'wall', w: 4, h: 3, d: 0.9, yaw: 0, r: 1.3, aimY: 1.2, minor: true, dead: false, ...w };
    const side = abs(sin(wall.yaw)) > 0.5;
    wall.solid = new Solid({
      id: 'wall', skin: 'none', slick: true, poly: side ? rect(wall.d, wall.w) : rect(wall.w, wall.d), x: w.x, z: w.z, top: w.y + wall.h, depth: wall.h,
    });
    this.solids.push(wall.solid);
    wall.hit = (s, b) => {
      if (b.kind !== 'boom') {
        s.emit({ type: 'clink', kind: 'wall', x: b.x, y: b.y, z: b.z });
        return 'clink';
      }
      wall.dead = true;
      wall.solid.on = false;
      s.emit({ type: 'wallBreak', x: wall.x, y: wall.y + 1.4, z: wall.z, yaw: b.yaw });
      return 'hit';
    };
    return wall;
  }

  // ---- What the parts call ------------------------------------------------

  emit(e) {
    if (e.groundY === undefined) {
      const f = floorAt(this.solids, e.x, e.z, e.y + 0.3, 0.1, 0, under);
      e.groundY = f && f.y > e.y - 8 ? f.y : e.y - 1;
      if (f) e.skin ??= f.solid.skin;
    }
    // Two of a kind are still two people. The sounds keep them apart.
    const who = e.foe || this.speaker;
    if (who?.kind) e.id ??= who.uid ??= ++this.uids;
    if (e.type === 'ko' && this.beaten && e.foe?.place !== undefined && !e.foe.data.again) this.beaten.add(e.foe.place);
    this.events.push(e);
    this.run.event(e);
    this.hums.event(e);
    this.things.event(e);
    this.rules.event?.(e);
  }

  // How fast and unbroken the run is, 0 to 1.
  get flow() {
    return this.run.value;
  }

  get freed() {
    return this.hums.freed;
  }

  learn(name) {
    this.learned[name] = (this.learned[name] || 0) + 1;
  }

  later(time, run) {
    this.timers.push({ time, run });
  }

  near(o, d) {
    return hypot(this.hero.x - o.x, this.hero.z - o.z) < d;
  }

  // Never more than two at once. It is a brawl, not a mugging.
  mayAttack(foe) {
    if (this.status !== 'live' || !isFree(this.hero)) return false;
    let busy = 0;
    for (const f of this.foes) {
      if (f !== foe && !f.dead && !f.cycle && !f.line && !f.patrol && !f.fixed && (f.phase === 'wind' || f.phase === 'strike') && this.near(f, 11)) busy++;
    }
    return busy < 2;
  }

  killY() {
    const w = this.camera.want;
    return w.y - w.kill;
  }

  snapCamera() {
    this.camera.find(this.hero);
  }

  danger(h) {
    return this.mallets.some((m) => !m.dead && hypot(h.x - m.x, h.z - m.z) < m.len + 1.4 && abs(h.y - m.y) < 2)
      || this.rails.some((r) => !r.dead && abs(r.now?.x - h.x) < 3.4 && abs(r.now?.z - h.z) < 3.4)
      || this.foes.some((f) => !f.dead && f.kind === 'thud' && f.beneath(h, 0.9));
  }

  wallAt(x, y, z) {
    for (const s of this.solids) {
      if (!s.on || abs(x - s.x) > s.reach || abs(z - s.z) > s.reach) continue;
      if (s.top > y + 0.15 && s.top - s.depth < y && s.probe(x, z) < 0) return s;
    }
    return null;
  }

  blocked(m) {
    const s = this.wallAt(m.x, m.y - 0.1, m.z);
    if (!s || s.id === 'crate' || s.id === 'wall' || s.skin === 'none') return false;
    this.emit({ type: 'clink', kind: 'stone', x: m.x, y: m.y, z: m.z });
    return true;
  }

  // One flying mitten against everything it could hit.
  strike(m, r) {
    for (const t of this.targets) {
      if (t.dead || t.ghost || m.struck.includes(t)) continue;
      const dx = t.x - m.x;
      const dz = t.z - m.z;
      const far = t.r + r;
      if (dx * dx + dz * dz > far * far || m.y < t.y - r * 0.6 || m.y > t.y + t.h + r * 0.6) continue;
      m.struck.push(t);
      const out = t.hit(this, { dmg: m.dmg, big: m.big > 0, kind: 'punch', yaw: atan2(m.dx, m.dz), x: m.x, y: m.y, z: m.z });
      if (out) return out;
    }
    return null;
  }

  // Somebody's attack has reached Pip. Either his palms are there or they
  // are not.
  blow(from, o = {}) {
    const h = this.hero;
    if (h.hp <= 0 || this.status !== 'live') return 'miss';
    if (o.clap !== false && clapping(h)) {
      caughtBlow(this, o.at || from, o.silent);
      if (!o.silent) from.stun?.(this);
      return 'caught';
    }
    if (!hurt(this, o.at || from, o)) return 'miss';
    if (this.boss) this.cheer('cheer');
    return 'hurt';
  }

  flip() {
    if (!this.swaps.some((s) => this.near(s, 26))) return;
    this.phase ^= 1;
    for (const s of this.swaps) s.on = s.swap === this.phase;
    this.flipped = this.time;
    const h = this.hero;
    this.emit({ type: 'swap', x: h.x, y: h.y, z: h.z, power: this.phase });
  }

  launch(o) {
    this.shots.push({ age: 0, r: o.kind === 'fist' ? 0.75 : 0.5, life: 3.4, spin: 0, id: (this.shotId = (this.shotId || 0) + 1), ...o });
  }

  clearShots() {
    for (const s of this.shots) if (s.owner === 'foe') this.shatter(s);
    this.shots = this.shots.filter((s) => !s.dead);
    this.waves.length = 0;
  }

  // Whatever Pip was carrying hits the floor.
  drop(h) {
    const c = h.carry;
    h.carry = null;
    if (!c) return;
    if (c.kind === 'fist') this.boss?.fistReturn(c.foe);
    else if (c.kind === 'bomb') {
      if (!c.foe.dead) {
        this.launch({ kind: 'bomb', foe: c.foe, owner: 'foe', x: h.x, y: h.y + 1.6, z: h.z, vx: 0, vy: 3, vz: 0 });
      }
    } else this.emit({ type: 'crate', kind: c.kind, x: h.x, y: h.y + 1.8, z: h.z });
  }

  wave(x, y, z, limit, speed, from) {
    this.waves.push({ x, y, z, r: 0.6, limit, speed, from });
  }

  boom(x, y, z, r, own = false) {
    const h = this.hero;
    this.emit({ type: 'boom', x, y, z, power: r });
    this.freeze = max(this.freeze, 0.05);
    if (!own && hypot(h.x - x, h.z - z) < r + 0.2 && abs(h.y - y) < r) this.blow({ x, z }, { push: 10, clap: false });
    for (const t of this.targets) {
      if (t.dead || t.ghost || hypot(t.x - x, t.z - z) > r + t.r || abs(t.y + t.h / 2 - y) > r + 1.4) continue;
      t.hit(this, { dmg: 4, big: true, kind: 'boom', yaw: atan2(t.x - x, t.z - z), x, y, z });
    }
  }

  // A bully goes down and the marbles he took come back.
  pay(from, n) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + from.x;
      this.loose.push({ x: from.x, y: from.y + 0.9, z: from.z, vx: 3.1 * sin(a), vy: 7.5 + (i % 3), vz: 3.1 * cos(a), age: -0.03 * i });
    }
  }

  revive(foe) {
    if (this.foes.some((f) => f.data === foe.data && !f.dead)) return;
    const next = makeFoe(foe.data);
    next.born = this.time;
    next.pay = 0;
    if (next.solid) this.solids.push(next.solid);
    this.foes.push(next);
    this.emit({ type: 'revive', kind: next.kind, x: next.x, y: next.y, z: next.z });
  }

  startBoss(foe) {
    this.boss = foe;
  }

  // The bench behind the ropes has opinions, all of them wrong.
  cheer(kind, time = 1.8) {
    const again = this.bench?.kind === kind && this.bench.until > this.time;
    this.bench = { kind, until: this.time + time };
    if (!again && this.boss) this.emit({ type: 'crowd', kind, x: this.boss.home.x, y: this.boss.home.y + 2, z: this.boss.home.z - 14 });
  }

  // idle before the fight, a wave while it lasts, and nobody left after it.
  get mood() {
    const { boss, bench } = this;
    if (!boss) return 'idle';
    if (boss.finished) return 'gone';
    return bench && bench.until > this.time ? bench.kind : 'cheer';
  }

  crownFalls(boss) {
    this.crown = { x: boss.x, y: boss.y + 4.4, z: boss.z, age: 0, from: { x: boss.x, y: boss.y + 4.4, z: boss.z }, time: 3.1 };
  }

  // Pip is coming down on something springy, or on somebody's head.
  overhead(h, before) {
    for (const p of this.springs) {
      const top = p.y + 0.55;
      if (before < top - 0.06 || h.y > top || hypot(h.x - p.x, h.z - p.z) > 1.25) continue;
      p.age = 0;
      press(this, h, { at: p, high: top, low: p.y + 0.18, time: 0.085, height: p.height, power: 2 });
      return true;
    }
    for (const f of this.foes) {
      if (f.dead || f.ghost || f.rider || !this.near(f, 3.2)) continue;
      const own = f.pad?.(pad);
      if (!own) {
        pad.x = f.x;
        pad.z = f.z;
        pad.r = f.r + (f.line ? 0.72 : f.minor ? 0.52 : 0.12);
        pad.top = f.top();
      }
      if (before < pad.top - 0.14 || h.y > pad.top || hypot(h.x - pad.x, h.z - pad.z) > pad.r) continue;
      const act = f.stomp(this);
      if (!act) continue;
      if (act.press) press(this, h, { at: own ? { x: pad.x, z: pad.z } : f, high: pad.top, low: f.y + act.low, time: act.press, height: act.height, power: act.power });
      else bounce(this, h, act.height, act.power, f);
      return true;
    }
    return false;
  }

  // Coming down near somebody who is only there to be landed on, the air
  // leans a little that way. The hopping line is kinder still: however they
  // meet, he goes up.
  lure(dt) {
    const h = this.hero;
    const low = h.state === 'ground' || (h.state === 'air' && h.vy <= 0);
    if (!low) return;
    for (const f of this.foes) {
      if (f.dead || !(f.line || f.sleep)) continue;
      const d = hypot(f.x - h.x, f.z - h.z);
      const up = h.y - f.top();
      if (f.line && d < 0.95 && up < 0 && h.y + PIP.h > f.y + 0.1) {
        const act = f.stomp(this);
        bounce(this, h, act.height, act.power, f);
        return;
      }
      if (h.state !== 'air' || h.vy > -1) continue;
      if (d > 1.9 || d < 0.05 || up < -0.1 || up > 3.4) continue;
      const k = min(d, 2.4 * dt) / d;
      h.x += (f.x - h.x) * k;
      h.z += (f.z - h.z) * k;
      return;
    }
  }

  // ---- One step -----------------------------------------------------------

  tick(input, dt = STEP) {
    const { buffer } = this;
    this.input = input;
    if (input.jump) buffer.jump = PIP.buffer;
    if (input.hand) buffer.hand = PIP.buffer;
    if (input.clap) buffer.clap = 0.09;
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.time += dt;
    if (this.status === 'live') this.clock += dt;
    this.steer(input);
    this.populate();
    this.moveCourse(dt);
    tickPip(this, dt);
    this.lure(dt);
    tickHands(this, dt);
    tickMitts(this, dt);
    if (this.hero.carry) this.hoistCargo();
    for (const f of this.foes) {
      if (f.dead || !(this.near(f, AWAKE) || f.phase === 'edge' || f.boss)) continue;
      this.speaker = f;
      f.tick(this, dt);
    }
    this.speaker = null;
    this.jostle(dt);
    this.ropes();
    this.moveShots(dt);
    this.moveWaves(dt);
    this.collect(dt);
    this.hazards(dt);
    this.things.tick(dt);
    this.hums.tick(dt);
    this.run.tick(dt);
    this.rules.tick?.(dt);
    this.stageHands(dt);
    if (this.foes.some((f) => f.dead)) {
      for (const f of this.foes) {
        if (f.dead && f.solid) this.solids = this.solids.filter((s) => s !== f.solid);
      }
      this.foes = this.foes.filter((f) => !f.dead);
    }
    buffer.jump = max(0, buffer.jump - dt);
    buffer.hand = max(0, buffer.hand - dt);
    buffer.clap = max(0, buffer.clap - dt);
    this.camera.tick(this, dt);
  }

  steer({ x, z }) {
    const { stick, camera } = this;
    let m = hypot(x, z);
    if (m > 1) {
      x /= m;
      z /= m;
      m = 1;
    }
    if (this.status !== 'live') m = 0;
    const s = sin(camera.yaw);
    const c = cos(camera.yaw);
    const wx = x * c + z * s;
    const wz = z * c - x * s;
    stick.m = m;
    stick.x = m ? wx : 0;
    stick.z = m ? wz : 0;
    stick.across = m ? x : 0;
    if (this.hero.taxi && this.hero.state === 'ride') {
      const a = this.hero.taxi.course;
      stick.across = stick.x * -cos(a) + stick.z * sin(a);
    }
  }

  populate() {
    const { targets, holds } = this;
    targets.length = 0;
    holds.length = 0;
    for (const f of this.foes) {
      if (f.dead || !this.near(f, 20)) continue;
      if (!f.sleep || f.awake) targets.push(f);
      if (f.grab) holds.push(f.grab);
    }
    for (const c of this.crates) if (!c.dead && this.near(c, 12)) targets.push(c);
    for (const w of this.walls) if (!w.dead && this.near(w, 18)) targets.push(w);
    for (const g of this.grips) if (this.near(g, 12)) holds.push(g);
    for (const d of this.drawers) if (!d.open && this.near(d, 9)) holds.push(d.knob);
    this.things.gather(targets, holds);
    this.hums.gather(targets, holds);
  }

  moveCourse(dt) {
    for (const s of this.movers) this.move(s, dt);
    for (const d of this.drawers) {
      if (!d.open) {
        if (d.out !== d.want) d.slide(mix(d.out, d.want, min(1, dt * 20)), dt);
        if (this.hero.state !== 'tug') d.want = 0;
      } else if (d.age < 0.6) {
        d.age += dt;
        const u = min(1, d.age / 0.5);
        d.slide(mix(0.16, 1, 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2), dt);
        if (d.age >= 0.6) d.slide(1, dt);
      } else d.solid.vx = d.solid.vz = 0;
    }
  }

  move(s, dt) {
    const { path } = s;
    const px = s.x;
    const py = s.top;
    const pz = s.z;
    let i;
    let u;
    if (s.wake) {
      // A lift that waits for its passenger. A locked one hangs out of reach
      // until its owner is beaten.
      const on = this.hero.floor === s;
      const locked = s.lock && this.foes.some((f) => f.kind === s.lock && !f.dead);
      s.ride = s.ride ?? (locked ? 1 : 0);
      s.idle = on ? 0 : (s.idle ?? 9) + dt;
      const dir = locked ? 1 : on ? 1 : s.idle > 2.2 ? -1 : 0;
      s.ride = clamp01(s.ride + dir * dt / s.period);
      i = 0;
      u = ease(s.ride);
    } else {
      const n = path.length - 1;
      const t = (this.time + (s.offset || 0)) / s.period;
      const leg = s.loop ? path.length : 2 * n;
      const k = ((t % leg) + leg) % leg;
      i = floor(k);
      u = ease(clamp01((k - i - 0.12) / 0.76));
      if (!s.loop && i >= n) {
        i = 2 * n - i - 1;
        u = 1 - u;
      }
    }
    const a = path[i];
    const b = path[(i + 1) % path.length];
    s.x = mix(a.x, b.x, u);
    s.top = mix(a.top, b.top, u);
    s.z = mix(a.z, b.z, u);
    s.vx = (s.x - px) / dt;
    s.vy = (s.top - py) / dt;
    s.vz = (s.z - pz) / dt;
  }

  hoistCargo() {
    const h = this.hero;
    const c = h.carry;
    const u = 1 - (h.fetch || 0) / 0.16;
    const y = h.y + (c.kind === 'bomb' ? 1.72 : c.kind === 'fist' ? 2.3 : c.kind === 'rocket' ? 2.02 : 2.14);
    c.x = mix(h.from.x, h.x, u);
    c.y = mix(h.from.y, y, u) + 0.5 * sin(PI * u);
    c.z = mix(h.from.z, h.z, u);
    c.yaw = h.yaw;
    if (c.foe) Object.assign(c.foe, { x: c.x, y: c.y, z: c.z, yaw: h.yaw });
  }

  // Bodies do not overlap. Nobody is hurt by a shoulder.
  // The ropes have closed. Nobody leaves until somebody is flat.
  ropes() {
    const h = this.hero;
    const b = this.boss;
    if (!b?.arena || b.dead || h.state === 'sling' || h.state === 'dead') return;
    const dx = h.x - b.home.x;
    const dz = h.z - b.home.z;
    const d = hypot(dx, dz);
    const rim = b.arena + 0.5;
    if (d <= rim || d > rim + 4) return;
    const nx = dx / d;
    const nz = dz / d;
    const out = h.vx * nx + h.vz * nz;
    h.x = b.home.x + nx * rim;
    h.z = b.home.z + nz * rim;
    if (out <= 0) return;
    h.vx -= nx * out;
    h.vz -= nz * out;
    if (out > 6.5) this.emit({ type: 'rope', x: h.x, y: h.y + 0.9, z: h.z, power: out });
  }

  jostle(dt) {
    const h = this.hero;
    if (!isFree(h) && h.state !== 'hurt') return;
    for (const f of this.foes) {
      // A tower lying down has left the spot where he stood.
      if (f.dead || f.ghost || f.taxi || f.line || f.kind === 'imp' || (f.kind === 'timber' && f.phase === 'down')) continue;
      const dx = h.x - f.x;
      const dz = h.z - f.z;
      const d = hypot(dx, dz);
      const r = f.r * 0.82 + PIP.r;
      if (d >= r || h.y > f.top() - 0.25 || h.y + PIP.h < f.y) continue;
      const nx = d > 0.01 ? dx / d : 0;
      const nz = d > 0.01 ? dz / d : 1;
      const push = min(r - d, 10 * dt);
      h.x += nx * push;
      h.z += nz * push;
    }
    for (let i = 0; i < this.foes.length; i++) {
      const a = this.foes[i];
      if (a.dead || a.ghost || a.fixed || a.sleep || a.line || a.taxi || !a.awake || a.kind === 'imp') continue;
      for (let j = i + 1; j < this.foes.length; j++) {
        const b = this.foes[j];
        if (b.dead || b.ghost || b.fixed || b.sleep || b.line || b.taxi || b.kind === 'imp') continue;
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        const d = hypot(dx, dz) || 0.01;
        const r = (a.r + b.r) * 0.85;
        if (d >= r || abs(a.y - b.y) > 2) continue;
        const push = (r - d) * 0.25;
        a.x += dx / d * push;
        a.z += dz / d * push;
        b.x -= dx / d * push;
        b.z -= dz / d * push;
      }
    }
  }

  shatter(s) {
    if (s.dead) return;
    s.dead = true;
    if (s.kind === 'cube') this.emit({ type: 'crate', kind: 'cube', x: s.x, y: s.y, z: s.z, yaw: atan2(s.vx, s.vz) });
    else if (s.kind === 'rocket') this.emit({ type: 'boom', kind: 'rocket', x: s.x, y: s.y, z: s.z, power: 1 });
    else if (s.kind === 'fist') this.boss?.fistReturn(s.foe);
    else if (s.kind === 'bomb') {
      s.foe.dead = true;
      this.kos++;
      this.boom(s.x, s.y, s.z, s.foe.blast, s.owner === 'pip');
      if (s.foe.again) this.later(3.4, () => this.revive(s.foe));
    }
  }

  moveShots(dt) {
    const h = this.hero;
    for (const s of this.shots) {
      s.age += dt;
      s.spin += dt * 9;
      const mine = s.owner === 'pip';
      if (s.seek && !mine) {
        if (s.age > 0.12) seek(s, h, dt);
        s.yaw = atan2(s.vx, s.vz);
      }
      if (mine && s.target && !s.target.dead) {
        const t = s.target;
        const dx = t.x - s.x;
        const dy = t.y + (t.aimY ?? t.h * 0.55) - s.y;
        const dz = t.z - s.z;
        const l = hypot(dx, dy, dz) || 1;
        const v = hypot(s.vx, s.vy, s.vz);
        const k = min(1, dt * 11);
        s.vx = mix(s.vx, dx / l * v, k);
        s.vy = mix(s.vy, dy / l * v, k);
        s.vz = mix(s.vz, dz / l * v, k);
      } else if (s.kind === 'bomb') s.vy -= 26 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.foe) Object.assign(s.foe, { x: s.x, y: s.kind === 'bomb' ? s.y - 0.6 : s.y, z: s.z });
      if (mine) {
        for (const t of this.targets) {
          if (t.dead || t.ghost || t === s.foe || hypot(t.x - s.x, t.z - s.z) > t.r + s.r || s.y < t.y - 0.5 || s.y > t.y + t.h + 0.5) continue;
          if (s.kind !== 'bomb') {
            const out = t.hit(this, { dmg: s.kind === 'fist' ? 5 : 3, kind: 'throw', yaw: atan2(s.vx, s.vz), x: s.x, y: s.y, z: s.z, push: 7 });
            if (!out) continue;
            if (out === 'hit' && t.boss && !t.dead && t.phase !== 'rip' && t.phase !== 'roar') t.stun(this, 2.2);
          }
          this.shatter(s);
          break;
        }
      } else if (s.kind !== 'bomb' && this.status === 'live') {
        const dx = h.x - s.x;
        const dz = h.z - s.z;
        const r = s.r + PIP.r + (clapping(h) ? CLAP.reach * 0.35 : -0.06);
        if (dx * dx + dz * dz < r * r && h.y < s.y + 0.42 && h.y + PIP.h > s.y - 0.4) {
          if (clapping(h)) {
            caughtBlow(this, s, true);
            s.dead = true;
            pickUp(this, { kind: s.kind, wide: s.kind === 'cube' ? 0.46 : 0.4 }, s);
          } else if (h.carry && h.carry.kind !== 'bomb') {
            // Cargo makes a decent shield, once.
            this.drop(h);
            sendHome(this);
            h.inv = max(h.inv, 0.35);
            this.shatter(s);
          } else if (this.blow(s.from || s, { push: 8, at: s, silent: true, dmg: s.dmg }) === 'hurt') this.shatter(s);
        }
      }
      if (s.dead) continue;
      const wall = this.wallAt(s.x, s.y - 0.1, s.z);
      const down = s.kind === 'bomb' ? floorAt(this.solids, s.x, s.z, s.y, 0.2, 0.2, under) : null;
      if ((wall && s.age > 0.06) || (down && s.vy < 0 && s.y < down.y + 0.55) || s.age > s.life) this.shatter(s);
      else if (s.y < this.killY() - 2) s.dead = true;
    }
    if (this.shots.some((s) => s.dead)) this.shots = this.shots.filter((s) => !s.dead);
  }

  moveWaves(dt) {
    const h = this.hero;
    for (const w of this.waves) {
      w.r += w.speed * dt;
      const d = hypot(h.x - w.x, h.z - w.z);
      if (!w.hit && abs(d - w.r) < 0.4 && h.y < w.y + 0.42 && h.y > w.y - 0.9) {
        w.hit = true;
        this.blow({ x: w.x, z: w.z }, { push: 7.5, clap: false });
      }
    }
    if (this.waves.some((w) => w.r > w.limit)) this.waves = this.waves.filter((w) => w.r <= w.limit);
  }

  gain(x, y, z) {
    const h = this.hero;
    this.marbles++;
    this.streak = this.streakAge < 1.2 ? this.streak + 1 : 1;
    this.streakAge = 0;
    this.emit({ type: 'marble', x, y, z, power: this.streak, groundY: y - 1 });
    // Every twenty-fifth marble mends a bead.
    if (this.marbles % 25 === 0 && h.hp < h.max && h.hp > 0) {
      h.hp++;
      this.emit({ type: 'yarn', x: h.x, y: h.y + 1, z: h.z });
    }
  }

  collect(dt) {
    const h = this.hero;
    this.streakAge += dt;
    if (h.hp <= 0 || h.state === 'fall') return;
    const cy = h.y + 0.72;
    for (const g of this.gems) {
      if (g.taken) continue;
      const dx = g.x - h.x;
      const dz = g.z - h.z;
      if (dx * dx + dz * dz > 1.44 || abs(g.y - cy) > 1.3) continue;
      g.taken = true;
      this.gain(g.x, g.y, g.z);
    }
    for (const g of this.loose) {
      g.age += dt;
      if (g.age < 0) continue;
      if (g.age < 0.42) {
        g.vy -= 24 * dt;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.z += g.vz * dt;
      } else {
        const k = min(1, dt * (4 + (g.age - 0.42) * 26));
        g.x += (h.x - g.x) * k;
        g.y += (cy - g.y) * k;
        g.z += (h.z - g.z) * k;
        if (hypot(h.x - g.x, cy - g.y, h.z - g.z) < 0.55) {
          g.done = true;
          this.gain(g.x, g.y, g.z);
        }
      }
    }
    if (this.loose.some((g) => g.done)) this.loose = this.loose.filter((g) => !g.done);
    for (const g of this.bigs) {
      if (g.taken || hypot(g.x - h.x, g.z - h.z) > 1.35 || abs(g.y - cy) > 1.6) continue;
      g.taken = true;
      this.shooters[g.index] = true;
      this.freeze = 0.12;
      this.emit({ type: 'bigMarble', x: g.x, y: g.y, z: g.z, power: g.index });
    }
    for (const y of this.yarns) {
      if (y.taken || h.hp >= h.max || hypot(y.x - h.x, y.z - h.z) > 1.2 || abs(y.y - h.y) > 1.6) continue;
      y.taken = true;
      h.hp++;
      this.emit({ type: 'yarn', x: y.x, y: y.y + 0.5, z: y.z });
    }
    for (const b of this.bells) {
      b.age += dt;
      const d = hypot(b.x - h.x, b.z - h.z);
      // Along a line a bell rings once. Where he can come and go it rings
      // whenever he has been to another one in between.
      if (b.rung && (this.rail || this.checkpoint === b.index) || d > 5.2 || abs(b.y - h.y) > 3 || h.state === 'fly') continue;
      b.rung = true;
      b.age = 0;
      // Nobody has to walk up to it. A mitten pops over and taps it in passing.
      const m = isFree(h) && this.mitts.find((o) => o.phase === 'dock');
      if (m) launch(this, m, { x: b.x, y: b.y + 1.7, z: b.z }, { range: max(1, d - 0.3) });
      this.checkpoint = this.rail ? max(this.checkpoint, b.index) : b.index;
      h.hp = h.max;
      this.emit({ type: 'checkpoint', x: b.x, y: b.y, z: b.z, power: b.index });
    }
  }

  hazards(dt) {
    const h = this.hero;
    const live = h.state !== 'dead' && h.state !== 'fall' && this.status === 'live';
    for (const p of this.springs) p.age += dt;
    for (const g of this.grips) g.age += dt;
    for (const m of this.mallets) {
      if (m.dead) continue;
      m.angle += m.speed * dt;
      if (!live || h.y > m.y + 1.28 || h.y < m.y - 1.2) continue;
      const dx = h.x - m.x;
      const dz = h.z - m.z;
      if (hypot(dx, dz) > m.len + 0.9) continue;
      for (let i = 0; i < m.arms; i++) {
        const a = m.angle + i * 2 * PI / m.arms;
        const along = dx * sin(a) + dz * cos(a);
        const off = abs(dx * cos(a) - dz * sin(a));
        if (along < 0.2 || off > (along > m.len - 0.6 ? 0.92 : 0.5)) continue;
        const t = a - PI / 2 * Math.sign(m.speed);
        this.blow({ x: h.x + sin(t), z: h.z + cos(t) }, { push: 9.5, clap: false });
        break;
      }
    }
    for (const r of this.rails) {
      if (r.dead) continue;
      const t = (this.time + r.offset) / r.period;
      const u = 0.5 - 0.5 * cos(t * 2 * PI);
      const l = hypot(r.to.x - r.from.x, r.to.z - r.from.z);
      r.at = (u - 0.5) * l;
      r.now = r.now || {};
      r.now.x = mix(r.from.x, r.to.x, u);
      r.now.z = mix(r.from.z, r.to.z, u);
      if (live && hypot(h.x - r.now.x, h.z - r.now.z) < 1.02 && h.y < r.y + 0.85 && h.y > r.y - 0.9) {
        this.blow(r.now, { push: 8.5, clap: false });
      }
    }
  }

  // Everything that watches the clock or Pip's progress.
  stageHands(dt) {
    const h = this.hero;
    for (const t of this.timers) t.time -= dt;
    if (this.timers.some((t) => t.time <= 0)) {
      const due = this.timers.filter((t) => t.time <= 0);
      this.timers = this.timers.filter((t) => t.time > 0);
      for (const t of due) t.run();
    }
    this.hint = null;
    if (this.status === 'live') {
      for (const s of this.signs) {
        if (!this.near(s, s.r ?? 4.5) || abs(s.y - h.y) > 3.5) continue;
        // Most signs go quiet once the move is learned, some once the bully
        // they warn about has gone.
        if (s.foe ? !this.foes.some((f) => f.kind === s.foe && !f.dead && this.near(f, 15)) : (this.learned[s.hint] || 0) >= (s.count ?? 1)) continue;
        this.hint = s;
        break;
      }
    }
    // The first sling and the last one talk him through it. Once the yarn is
    // tight the key picture goes, so nothing on screen still says hold.
    if (h.state === 'sling' && (h.gate.duel || !this.learned.sling)) {
      this.hint = h.stretch > 0.92 ? { hint: 'release', text: 'Let go!' } : { hint: 'sling', text: 'Stretch the yarn' };
    }
    const act = this.actAt(this.camera.spot.s);
    // On the rails there is no way back. Elsewhere only the first visit counts.
    if (h.state !== 'fly' && (this.rail ? act > this.act : act !== this.act)) {
      this.act = act;
      if (!this.acts.has(act)) this.emit({ type: 'act', x: h.x, y: h.y, z: h.z, power: act });
      this.acts.add(act);
    }
    if (this.crown) this.dropCrown(dt);
    if (h.state === 'dead' && this.status === 'live' && h.age > 1.5) this.status = 'dead';
  }

  actAt(s) {
    const { acts } = this.course;
    let n = 0;
    // Off the rails, a place is wherever Pip is closest to. Once the way is
    // open, morning comes, and every place has a second page for that.
    if (!this.rail) return (this.camera.zone ?? 0) + (this.won?.rescue ? this.course.dawn || 0 : 0);
    for (let i = 0; i < acts.length; i++) if (s >= this.rail.at[acts[i].at]) n = i;
    return n;
  }

  // Hands empty, chest out, facing whoever is watching.
  bow() {
    const h = this.hero;
    h.carry = null;
    setState(h, 'win');
    h.vx = h.vz = 0;
    h.yaw = this.camera.yaw;
  }

  // Up it goes, over and over, and there is only one bare head up here.
  dropCrown(dt) {
    const c = this.crown;
    const h = this.hero;
    c.age += dt;
    if (this.status === 'live') {
      this.status = 'won';
      sendHome(this);
      h.inv = 0;
    }
    // He looks up, then holds still, and his win pose catches the rest.
    if (h.state !== 'win') {
      c.age = min(c.age, c.time - CROWN);
      if (h.state === 'ground' && c.age >= c.time - CROWN) {
        setState(h, 'win');
        h.vx = h.vz = 0;
      }
    }
    if (h.state === 'win') h.yaw += (this.camera.yaw - h.yaw) * min(1, dt * 6);
    if (h.crowned) return;
    const u = min(1, c.age / c.time);
    c.x = mix(c.from.x, h.x, ease(u));
    c.z = mix(c.from.z, h.z, ease(u));
    c.y = mix(c.from.y, h.y + 1.62, u * u) + 5.5 * sin(PI * u);
    if (u >= 1) {
      h.crowned = true;
      h.age = max(h.age, 0);
      this.emit({ type: 'crown', x: h.x, y: h.y + 1.7, z: h.z });
      this.emit({ type: 'win', x: h.x, y: h.y, z: h.z });
      this.later(4.6, () => {
        this.status = 'win';
      });
    }
  }

  // For the HUD.
  get view() {
    const h = this.hero;
    const b = this.boss && !this.boss.dead ? this.boss : null;
    return {
      hp: h.hp, max: h.max, marbles: this.marbles, total: this.total, shooters: this.shooters,
      charged: h.charged / CLAP.charge, carrying: !!h.carry, checkpoint: this.checkpoint, time: this.clock,
      flow: this.run.value, combo: this.run.combo, freed: this.hums.freed, hums: this.hums.total,
      mode: this.rules.view?.() || null,
      boss: b ? { kind: b.kind, name: b.title, hp: b.hp, max: b.max, phase: b.round, open: !!b.open } : null,
    };
  }
}
