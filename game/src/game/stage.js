// The stage: one fixed 120 Hz step that owns Pip, his hands, every bully and
// every moving part of the course. No drawing and no sound in here. It only
// says what happened.
//
// tick() is the table of contents: each line is a system with a file of its
// own. The methods below it are what the systems, the bullies and the rules
// may ask of the stage.
import { Roam } from './camera/roam.js';
import { Camera, Rail } from './camera/rail.js';
import { Solid, floorAt, wallAt } from './course/solids.js';
import { Things } from './course/things.js';
import { makeFoe } from './foes/roster.js';
import { caughtBlow, clapping, hurt } from './hero/blows.js';
import { isFree, makePipState, setState } from './hero/body.js';
import { Flow } from './hero/flow.js';
import { tickHands } from './hero/hands.js';
import { makeMitts, tickMitts } from './hero/mitts.js';
import { tickPip } from './hero/pip.js';
import { Hums } from './hums/hums.js';
import { makeRules } from './rules/rules.js';
import { jostle, lure, overhead, ropes } from './systems/bodies.js';
import { crownFalls, tickCrown } from './systems/crown.js';
import { makeCrate, makeDrawer, makeGate, makeWall, tickFixtures } from './systems/fixtures.js';
import { danger, tickHazards } from './systems/hazards.js';
import { hintFor } from './systems/hints.js';
import { boom, clearShots, dropCargo, hoistCargo, launch, tickMissiles, tickWaves } from './systems/missiles.js';
import { pay, tickPickups } from './systems/pickups.js';
import { restore, snapshot, stats } from './systems/record.js';
import { CLAP, HEIGHTS, MITT, PIP, STEP } from './tuning.js';

const { sin, cos, atan2, hypot, max } = Math;
const AWAKE = 27;
const under = {};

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
    this.shots = [];
    this.waves = [];
    this.loose = [];
    this.targets = [];
    this.holds = [];

    this.build(course, from, keep);
    this.things = new Things(this, course.things);
    this.hums = new Hums(this, course);
    this.run = new Flow(this);
    this.rules = makeRules(this, course.rules);
    if (keep) restore(this, keep);

    this.hero = makePipState(from >= 0 ? this.bells[from].spawn : course.start);
    this.mitts = makeMitts(this.hero);
    this.camera = course.roam ? new Roam(course.roam) : new Camera(this.rail);
    this.camera.find(this.hero);
    this.camera.tick(this, STEP);
    this.act = this.actAt(this.camera.spot.s);
    this.acts = new Set([this.act]);
    this.populate();
    this.rules.begin?.();
  }

  // A course is a plain list of what stands where. These are the live copies.
  build(course, from, keep) {
    this.solids = course.solids.map((o) => new Solid(o));
    this.movers = this.solids.filter((s) => s.path);
    this.swaps = this.solids.filter((s) => s.swap !== undefined);
    for (const s of this.swaps) s.on = s.swap === 0;
    // Off the rails nobody who has been beaten comes back.
    this.beaten = course.roam ? new Set(keep?.beaten) : null;
    // Whatever has handed over its marbles does not do it again.
    this.paid = new Set(keep?.paid);
    this.foes = [];
    let owed = 0;
    course.foes.forEach((o, i) => {
      const foe = makeFoe(o);
      // Beaten or not, his marbles are part of what there is to find.
      owed += foe.pay;
      if (this.beaten?.has(i)) return;
      foe.place = foe.ticket = i;
      this.foes.push(foe);
      if (foe.solid) this.solids.push(foe.solid);
    });
    this.springs = course.springs.map((p) => ({ height: HEIGHTS.spring, age: 9, press: 0, ...p }));
    this.grips = course.grips.map((g) => ({ kind: 'grip', range: 11, age: 9, held: false, ...g }));
    this.gates = course.gates.map(makeGate);
    this.drawers = course.drawers.map((d) => makeDrawer(this, d));
    this.bells = course.bells.map((b, i) => ({ ...b, index: i, rung: i <= from, age: 9 }));
    this.gems = course.marbles.map(([x, y, z]) => ({ x, y, z, taken: false, age: 0 }));
    this.bigs = course.shooters.map((m, i) => ({ ...m, index: i, taken: false }));
    this.yarns = course.yarns.map((y) => ({ ...y, taken: false }));
    this.mallets = course.mallets.map((m) => ({ arms: 2, len: 3, speed: 1.5, angle: 0, ...m }));
    this.rails = course.rails.map((r) => ({ period: 3.2, offset: 0, at: 0, ...r }));
    this.crates = course.crates.map((c, i) => makeCrate(this, { ...c, ticket: `crate${i}` }));
    this.walls = course.walls.map((w) => makeWall(this, w));
    this.signs = course.signs;
    this.total = course.marbles.length + owed + course.crates.length * 2;
  }

  // ---- One step -----------------------------------------------------------

  tick(input, dt = STEP) {
    this.input = input;
    this.press(input);
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.time += dt;
    if (this.status === 'live') this.clock += dt;
    this.steer(input);
    this.populate();
    tickFixtures(this, dt);
    tickPip(this, dt);
    lure(this, dt);
    tickHands(this, dt);
    tickMitts(this, dt);
    hoistCargo(this.hero);
    this.tickFoes(dt);
    jostle(this, dt);
    ropes(this);
    tickMissiles(this, dt);
    tickWaves(this, dt);
    tickPickups(this, dt);
    for (const p of this.springs) p.age += dt;
    for (const g of this.grips) g.age += dt;
    tickHazards(this, dt);
    this.things.tick(dt);
    this.hums.tick(dt);
    this.run.tick(dt);
    this.rules.tick?.(dt);
    this.tickTimers(dt);
    this.hint = hintFor(this);
    this.tickProgress();
    tickCrown(this, dt);
    if (this.hero.state === 'dead' && this.status === 'live' && this.hero.age > 1.5) this.status = 'dead';
    this.bury();
    this.release(dt);
    this.camera.tick(this, dt);
  }

  // A button pressed a moment too early still counts.
  press({ jump, hand, clap }) {
    const { buffer } = this;
    if (jump) buffer.jump = PIP.buffer;
    if (hand) buffer.hand = this.fistsAway ? MITT.queue : PIP.buffer;
    if (clap) buffer.clap = 0.09;
  }

  get fistsAway() {
    return this.mitts.every((m) => m.phase === 'out' || m.phase === 'back');
  }

  release(dt) {
    const { buffer } = this;
    buffer.jump = max(0, buffer.jump - dt);
    buffer.hand = max(0, buffer.hand - dt);
    buffer.clap = max(0, buffer.clap - dt);
  }

  // Up on the stick is away from the camera.
  steer({ x, z }) {
    const { stick, camera, hero } = this;
    let m = hypot(x, z);
    if (m > 1) {
      x /= m;
      z /= m;
      m = 1;
    }
    if (this.status !== 'live') m = 0;
    const s = sin(camera.yaw);
    const c = cos(camera.yaw);
    stick.m = m;
    stick.x = m ? x * c + z * s : 0;
    stick.z = m ? z * c - x * s : 0;
    stick.across = m ? x : 0;
    if (hero.taxi && hero.state === 'ride') {
      const a = hero.taxi.course;
      stick.across = stick.x * -cos(a) + stick.z * sin(a);
    }
  }

  // Everything near enough to be hit or held.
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

  tickFoes(dt) {
    for (const f of this.foes) {
      if (f.dead || !(this.near(f, AWAKE) || f.phase === 'edge' || f.boss)) continue;
      this.speaker = f;
      f.tick(this, dt);
    }
    this.speaker = null;
  }

  tickTimers(dt) {
    let due = false;
    for (const t of this.timers) {
      t.time -= dt;
      due ||= t.time <= 0;
    }
    if (!due) return;
    const now = this.timers.filter((t) => t.time <= 0);
    this.timers = this.timers.filter((t) => t.time > 0);
    for (const t of now) t.run();
  }

  // On the rails there is no way back. Elsewhere only the first visit counts.
  tickProgress() {
    const h = this.hero;
    const act = this.actAt(this.camera.spot.s);
    if (h.state === 'fly' || (this.rail ? act <= this.act : act === this.act)) return;
    this.act = act;
    if (!this.acts.has(act)) this.emit({ type: 'act', x: h.x, y: h.y, z: h.z, power: act });
    this.acts.add(act);
  }

  bury() {
    if (!this.foes.some((f) => f.dead)) return;
    const gone = new Set();
    for (const f of this.foes) if (f.dead && f.solid) gone.add(f.solid);
    if (gone.size) this.solids = this.solids.filter((s) => !gone.has(s));
    this.foes = this.foes.filter((f) => !f.dead);
  }

  // ---- Telling ------------------------------------------------------------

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

  learn(name) {
    this.learned[name] = (this.learned[name] || 0) + 1;
  }

  later(time, run) {
    this.timers.push({ time, run });
  }

  // ---- Asking -------------------------------------------------------------

  // How fast and unbroken the run is, 0 to 1.
  get flow() {
    return this.run.value;
  }

  get freed() {
    return this.hums.freed;
  }

  get stats() {
    return stats(this);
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

  // Pip has been put somewhere else. Do not pan there.
  snapCamera() {
    this.camera.find(this.hero);
  }

  danger(h) {
    return danger(this, h);
  }

  wallAt(x, y, z) {
    return wallAt(this.solids, x, y, z);
  }

  // A mitten against the scenery.
  blocked(m) {
    const s = this.wallAt(m.x, m.y - 0.1, m.z);
    if (!s || s.id === 'crate' || s.id === 'wall' || s.skin === 'none') return false;
    this.emit({ type: 'clink', kind: 'stone', x: m.x, y: m.y, z: m.z });
    return true;
  }

  actAt(s) {
    // Off the rails, a place is wherever Pip is closest to. Once the way is
    // open, morning comes, and every place has a second page for that.
    if (!this.rail) return (this.camera.zone ?? 0) + (this.won?.rescue ? this.course.dawn || 0 : 0);
    const { acts } = this.course;
    let n = 0;
    for (let i = 0; i < acts.length; i++) if (s >= this.rail.at[acts[i].at]) n = i;
    return n;
  }

  // ---- Doing --------------------------------------------------------------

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

  // Red floors for blue ones.
  flip() {
    if (!this.swaps.some((s) => this.near(s, 26))) return;
    this.phase ^= 1;
    for (const s of this.swaps) s.on = s.swap === this.phase;
    this.flipped = this.time;
    this.learn('flip');
    const h = this.hero;
    this.emit({ type: 'swap', x: h.x, y: h.y, z: h.z, power: this.phase });
  }

  overhead(h, before) {
    return overhead(this, h, before);
  }

  launch(o) {
    launch(this, o);
  }

  clearShots() {
    clearShots(this);
  }

  drop(h) {
    dropCargo(this, h);
  }

  wave(x, y, z, limit, speed, from) {
    this.waves.push({ x, y, z, r: 0.6, limit, speed, from });
  }

  boom(x, y, z, r, own) {
    boom(this, x, y, z, r, own);
  }

  pay(from, n) {
    pay(this, from, n);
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
    crownFalls(this, boss);
  }

  // Hands empty, chest out, facing whoever is watching.
  bow() {
    const h = this.hero;
    h.carry = null;
    setState(h, 'win');
    h.vx = h.vz = 0;
    h.yaw = this.camera.yaw;
  }

  // ---- For the others -----------------------------------------------------

  // Restarting from a bell keeps what was found and what was learned.
  snapshot() {
    return snapshot(this);
  }

  // What the HUD shows.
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
