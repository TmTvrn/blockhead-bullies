// Plays Spring Valley from the first lawn to the crown without a screen.
//
// He sees what a player sees: where he stands, where the ground ends, and the
// tell of whoever is winding up. He presses the same buttons. If a jump is too
// long or a bully unfair, he falls or bleeds, and the stage test fails. He also
// plays the demo on the title screen.
import { OFF, small } from '../game/hero/hands.js';
import { floorAt } from '../game/course/solids.js';

const { sin, cos, hypot, atan2, abs, min, max } = Math;
const spot = {};
const UP = new Set(['grip', 'hook', 'cable']);
// How far he stays off a boss who is busy.
const ROUND = { spin: 5.6, tantrum: 7, wind: 4.6 };
// The new hires fall for a bit of patience: how far off he waits for each.
const HIRE = { oi: 5.6, conk: 5.2, yoink: 2.8 };
const FOOLED = new Set(['stun', 'returned', 'hooded', 'down']);
const NONE = { x: 0, z: 0, jump: false, jumpHeld: false, hand: false, handHeld: false, clap: false };

export class Pilot {
  // `show` is the way he plays when somebody watches: the high road, a hum in
  // passing, and never the same blow twice.
  constructor(stage, { from = -1, log = null, show = false } = {}) {
    this.s = stage;
    this.show = show;
    this.log = log;
    this.keys = { ...NONE };
    this.beat = '';
    this.done = false;
    this.script = this.play(from);
  }

  get h() { return this.s.hero; }

  // One tick of input.
  read() {
    Object.assign(this.keys, NONE);
    if (!this.done) this.done = !!this.script.next().done;
    return this.keys;
  }

  // ---- Fingers --------------------------------------------------------------

  push(dx, dz, m = 1) {
    const l = hypot(dx, dz);
    if (l < 1e-4) return;
    const { yaw } = this.s.camera;
    const x = dx / l * m;
    const z = dz / l * m;
    // World to stick, the inverse of Stage.steer().
    this.keys.x = x * cos(yaw) - z * sin(yaw);
    this.keys.z = z * cos(yaw) + x * sin(yaw);
  }

  to(x, z, m = 1) {
    this.push(x - this.h.x, z - this.h.z, m);
  }

  gap(o) { return hypot(o.x - this.h.x, o.z - this.h.z); }

  ground(x, z, up = 0.5, drop = 1.2) {
    const f = floorAt(this.s.solids, x, z, this.h.y, 0.05, up, spot);
    return !!f && f.y > this.h.y - drop;
  }

  mark(name) {
    this.beat = name;
    this.log?.(name);
  }

  fail(why) {
    const { h } = this;
    throw new Error(`${this.beat}: ${why} at ${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)} (${h.state})`);
  }

  // ---- Moves ----------------------------------------------------------------

  * wait(time) {
    for (let t = this.s.time + time; this.s.time < t;) yield;
  }

  * until(test, limit = 8, why = 'waited too long') {
    const end = this.s.time + limit;
    while (!test()) {
      if (this.s.time > end) this.fail(why);
      yield;
    }
  }

  // Walk there. Stops for nobody.
  * walk(x, z, { near = 0.35, limit = 9, m = 1 } = {}) {
    const end = this.s.time + limit;
    while (this.gap({ x, z }) > near) {
      if (this.s.time > end) this.fail(`could not walk to ${x.toFixed(1)}, ${z.toFixed(1)}`);
      this.to(x, z, min(m, max(0.35, this.gap({ x, z }) * 1.4)));
      yield;
    }
  }

  // Run, jump at the edge, steer in the air. `up` adds the hand-up.
  * leap(x, z, { up = false, edge = 0.42, limit = 6, still = false, early = 0, land = true } = {}) {
    const { s } = this;
    const { h } = this;
    const end = s.time + limit;
    // Run-up.
    while (h.state === 'ground') {
      const d = this.gap({ x, z });
      const dx = (x - h.x) / (d || 1);
      const dz = (z - h.z) / (d || 1);
      this.to(x, z, still ? 0 : 1);
      if (still || early > 0 && d < early || !this.ground(h.x + dx * edge, h.z + dz * edge, 0.5, 0.6)) {
        this.keys.jump = true;
        this.keys.jumpHeld = true;
        yield;
        break;
      }
      if (s.time > end) this.fail('never reached the edge');
      yield;
    }
    // Air.
    let used = false;
    const base = h.y;
    while (h.state !== 'ground' && s.time < end) {
      const d = this.gap({ x, z });
      if (d > 0.25 || h.state === 'hang') this.to(x, z, min(1, max(0.15, d * 0.9)));
      this.keys.jumpHeld = true;
      if (up && !used && h.state === 'air' && h.vy < 0.6) {
        this.keys.jump = true;
        used = true;
      }
      if (h.state === 'fall' || h.state === 'dead') this.fail(`fell short of ${x.toFixed(1)}, ${z.toFixed(1)} from ${base.toFixed(1)}`);
      if (!land && h.state === 'press') return;
      yield;
    }
    if (h.state !== 'ground') this.fail('never landed');
  }

  // Aim at something to hold and press the button.
  * grab(target, limit = 5) {
    const { s, h } = this;
    const end = s.time + limit;
    while (s.focus !== target) {
      // Not with his hands full.
      if (h.carry && h.fetch <= 0) this.keys.hand = true;
      this.to(target.x, target.z);
      this.keys.jumpHeld = true;
      if (h.state === 'fall' || s.time > end) this.fail('could not get a hold');
      yield;
    }
    this.to(target.x, target.z);
    this.keys.hand = this.keys.handHeld = true;
    yield;
  }

  // Zip to a grip, get flung and steer on to the target.
  * swing(grip, x, z, { up = false } = {}) {
    const { h, s } = this;
    yield* this.grab(grip);
    yield* this.until(() => h.state !== 'zip', 3, 'stuck on a grip');
    yield* this.glide(x, z, { up, limit: 5 });
    return s;
  }

  // Hook after hook. He lets go at the best moment, tucks a hand-up in where
  // the last flight is long, and is on the next one before he comes down.
  // Given `until`, he holds on for that.
  * hooks(list, x, z, { up = false, until = null } = {}) {
    const { h } = this;
    for (const hold of list) {
      yield* this.grab(hold);
      yield* this.until(() => {
        this.keys.handHeld = !!until;
        return h.state !== 'zip';
      }, 3, 'stuck on the way to a hook');
      yield* this.until(() => {
        if (until && !until()) this.keys.handHeld = true;
        else this.to(x, z);
        return h.state !== 'swing';
      }, 6, 'never let go of a hook');
    }
    yield* this.glide(x, z, { up });
  }

  // One small bully after another over nothing: fist first, boots after.
  * steps(list, x, z) {
    const { h, s } = this;
    const end = s.time + 5 + 3 * list.length;
    for (const foe of list) {
      while (!foe.dead && !foe.doomed && h.x > foe.x - 1) {
        if (s.time > end) this.fail('stuck on the way across');
        if (h.state === 'fall') this.fail('fell between two imps');
        this.to(foe.x, foe.z);
        const d = this.gap(foe) || 1;
        if (h.state === 'ground' && !this.ground(h.x + (foe.x - h.x) / d * 0.42, h.z + (foe.z - h.z) / d * 0.42, 0.5, 0.6)) this.keys.jump = true;
        this.keys.jumpHeld = true;
        if (h.state === 'air' && h.vy < 3 && s.time > (this.tried || 0)) {
          this.tried = s.time + 0.14;
          this.keys.hand = true;
        }
        yield;
      }
    }
    yield* this.until(() => h.state === 'air' || h.state === 'ground', 2, 'stuck to an imp');
    yield* this.glide(x, z, { up: true });
  }

  // Up to a cable and along it, over the saws, fist out for anybody in reach.
  // `off` jumps clear at that distance instead of riding to the end.
  // Given `onto`, he comes off with his fist already out for the next one.
  * ride(line, x, z, { off = Infinity, up = false, onto = null } = {}) {
    const { h, s } = this;
    const end = s.time + 30;
    if (h.state === 'ground') yield* this.grab(line.hold);
    while (h.state !== 'cable' || h.line.s < min(off, line.length)) {
      if (s.time > end) this.fail('never got off the cable');
      if (h.state === 'fall' || h.state === 'dead') this.fail('lost the cable');
      this.keys.jumpHeld = h.state === 'air';
      if (h.state === 'cable') {
        const { v } = h.line;
        if (line.saws.some((w) => w.at > h.line.s && w.at - h.line.s < v * 0.24)) this.keys.jump = this.keys.jumpHeld = true;
      } else if (h.state === 'air') {
        // Over a saw: stay above the cable and let it come back up to him.
        const p = line.at(h.line.s + h.age * h.line.v + 3, {});
        this.to(p.x, p.z);
        if (h.line.s > line.length - 1 || h.age > 1.2) break;
      }
      if (h.state === 'ground') break;
      yield;
    }
    if (h.state === 'cable') this.keys.jump = this.keys.jumpHeld = true;
    yield;
    if (onto) yield* this.grab(onto.hold);
    else yield* this.glide(x, z, { up });
  }

  // Already in the air: steer until something is underfoot.
  * glide(x, z, { up = false, limit = 5, stop = null } = {}) {
    const { h, s } = this;
    const end = s.time + limit;
    let used = false;
    while (h.state !== 'ground') {
      const d = this.gap({ x, z });
      if (d > 0.25 || h.state === 'hang') this.to(x, z, min(1, max(0.2, d * 0.8)));
      this.keys.jumpHeld = true;
      if (up && !used && h.state === 'air' && h.vy < -1) {
        this.keys.jump = true;
        used = true;
      }
      if (h.state === 'fall' || h.state === 'dead') this.fail('fell');
      if (s.time > end) this.fail('never landed');
      if (stop?.()) return;
      yield;
    }
  }

  * sling(gate) {
    const { h, s } = this;
    yield* this.walk(gate.x, gate.z, { near: 0.5 });
    yield* this.until(() => s.gate === gate, 2, 'not between the posts');
    this.keys.hand = this.keys.handHeld = true;
    yield;
    while (h.stretch < 1) {
      this.keys.handHeld = true;
      if (h.state !== 'sling') this.fail('the sling let go');
      yield;
    }
    yield* this.until(() => h.state === 'ground', 8, 'the sling never landed');
  }

  // ---- Fights ---------------------------------------------------------------

  foe(kind, x, z, r = 9) {
    return this.s.foes.find((f) => f.kind === kind && !f.dead && !f.taxi && hypot(f.home.x - x, f.home.z - z) < r);
  }

  // Everyone within reach of a point, until nobody is left.
  * clear(x, z, r = 9, limit = 40) {
    const { s } = this;
    const end = s.time + limit;
    const left = () => s.foes.filter((f) => !f.dead && !f.sleep && !f.line && !f.patrol && !f.taxi && f.kind !== 'thud' && hypot(f.home.x - x, f.home.z - z) < r);
    let foe = left()[0];
    while (foe) {
      if (s.time > end) this.fail(`could not beat ${foe.kind}`);
      yield* this.duel(foe);
      foe = left()[0];
    }
    yield* this.wait(0.25);
  }

  // One of the three, or somebody next to them: his own shout, ball or net first,
  // fists for what is left. With nobody watching the fists have to do.
  * fool(kind, x, z, limit = 9) {
    const { s } = this;
    const foe = this.foe(kind, x, z, 2);
    if (!foe) return;
    const far = HIRE[kind];
    const end = s.time + (this.show && far ? limit : 0);
    const out = () => foe.dead || foe.doomed;
    while (!out() && !FOOLED.has(foe.phase) && s.time < end) {
      if (!this.answer() && !this.react()) {
        const d = this.gap(foe);
        if (d > far + 0.4) this.stalk(foe);
        else if (d < far - 0.6) this.retreat(foe, 0.8);
        else this.face(foe);
      }
      yield;
    }
    // Under his own net he does not need any help.
    while (!out() && foe.phase === 'hooded') {
      if (!this.answer() && !this.react() && this.gap(foe) < 2.4) this.retreat(foe);
      yield;
    }
    const fight = this.duel(foe, out);
    while (!fight.next().done) {
      this.answer();
      yield;
    }
    yield* this.wait(0.25);
  }

  // One small step is enough to turn round.
  face(o) {
    const { h } = this;
    const d = this.gap(o) || 1;
    if (sin(h.yaw) * (o.x - h.x) + cos(h.yaw) * (o.z - h.z) < 0.96 * d) this.to(o.x, o.z, 0.32);
  }

  // Shouts are clapped back, balls punched back, nets stepped round and pulled.
  answer() {
    const { s, h, keys } = this;
    const free = h.state === 'ground' || h.state === 'air';
    for (const f of s.foes) {
      if (!HIRE[f.kind] || f.dead || f.doomed || !free || h.carry) continue;
      const d = this.gap(f);
      const { phase, p } = f;
      if (f.kind === 'oi' && phase === 'strike') {
        const along = (h.x - f.x) * sin(f.yaw) + (h.z - f.z) * cos(f.yaw);
        if (d > 9.6 || along < f.front - 0.4 || along - f.front > 2.4 || h.clapWait > 0) continue;
        keys.clap = true;
        keys.hand = false;
        return true;
      }
      if (f.kind === 'conk' && phase === 'strike' && hypot(f.aim.x - h.x, f.aim.z - h.z) < 1.6) {
        // It comes from above: too early and the fist goes under it.
        this.face(f);
        if (p > 0.5 && s.time > (this.tried || 0)) {
          this.tried = s.time + 0.07;
          keys.hand = true;
        }
        return true;
      }
      if (f.kind !== 'yoink') continue;
      const net = f.ahead(2.7);
      if ((phase === 'wind' && p > 0.6 || phase === 'strike') && hypot(net.x - h.x, net.z - h.z) < 2) {
        const c = cos(f.yaw);
        const n = sin(f.yaw);
        let k = (h.x - f.x) * c - (h.z - f.z) * n >= 0 ? 1 : -1;
        if (!this.ground(h.x + c * k * 1.8, h.z - n * k * 1.8)) k = -k;
        this.push(c * k, -n * k);
        return true;
      }
      if (phase === 'recover' && d < 5) {
        this.to(f.grab.x, f.grab.z, 0.5);
        keys.hand = s.focus === f.grab;
        return true;
      }
    }
    return false;
  }

  // A blow is coming that a clap would stop.
  threat() {
    const { s, h } = this;
    for (const f of s.foes) {
      if (f.dead || f.ghost) continue;
      const d = this.gap(f);
      const { phase, p, time } = f;
      const left = (1 - p) * time;
      if (f.kind === 'boing' && phase === 'strike' && d < 2.2 && left < 0.24 && left > 0.02) return f;
      if (f.kind === 'bonk' && phase === 'strike' && d < 4 && p < 0.5) return f;
      if (f.kind === 'timber' && phase === 'strike' && left < 0.13 && d < f.length + 1.5) return f;
      if (f.kind === 'saw' && phase === 'strike' && d < 3.2) return f;
      if (f.kind === 'blockade' && phase === 'strike' && d < 3) return f;
      if (f.kind === 'imp' && phase === 'strike' && d < 2.6 && f.y < h.y + 2.4) return f;
      if (f.kind === 'walker' && phase === 'wind' && d < 4.2 && f.step < 4) {
        const at = [0.08, 0.28, 0.48, 0.68][f.step];
        const foot = f.foot(f.step);
        if ((at - p) * time < 0.12 && hypot(foot.x - h.x, foot.z - h.z) < 1.7) return f;
      }
      if (f.kind === 'king') {
        if (phase === 'wind' && f.mode === 'lane' && left < 0.05) return f;
        if (phase === 'leap' && left < 0.1 && hypot(f.leap.tx - h.x, f.leap.tz - h.z) < 2.9) return f;
        if (phase === 'spin' && d < 3.3) return f;
        for (const fist of f.fists) if (fist.on && fist.phase === 'dash' && this.gap(fist) < 2.9) return f;
      }
    }
    for (const b of s.shots) {
      if (b.owner === 'pip' || b.kind === 'bomb' || abs(b.y - h.y - 0.9) > 1.4) continue;
      const v = hypot(b.vx, b.vz);
      const d = this.gap(b);
      if (d < v * 0.13 + 0.9 && (h.x - b.x) * b.vx + (h.z - b.z) * b.vz > 0) return b;
    }
    return null;
  }

  // Reflexes shared by every fight: hop the rings, clap the rest.
  react() {
    const { s, h, keys } = this;
    for (const w of s.waves) {
      const d = hypot(h.x - w.x, h.z - w.z);
      if (!w.hit && d > w.r && d - w.r < 1.5 && h.state === 'ground' && abs(h.y - w.y) < 1) {
        keys.jump = keys.jumpHeld = true;
        return true;
      }
    }
    if (h.state === 'air') keys.jumpHeld = true;
    if (this.threat() && !h.carry && h.clapWait <= 0) {
      keys.clap = true;
      return true;
    }
    return false;
  }

  // After somebody, but never over an edge for him.
  stalk(foe) {
    const { h } = this;
    const d = this.gap(foe) || 1;
    const ahead = 0.5 + 0.14 * hypot(h.vx, h.vz);
    if (h.state !== 'ground' || this.ground(h.x + (foe.x - h.x) / d * ahead, h.z + (foe.z - h.z) / d * ahead)) this.to(foe.x, foe.z);
  }

  // Stay inside the ground while backing away from a point.
  retreat(o, m = 1) {
    const { h } = this;
    const a = atan2(h.x - o.x, h.z - o.z);
    for (const turn of [0, 0.7, -0.7, 1.4, -1.4]) {
      if (!this.ground(h.x + sin(a + turn) * 1.5, h.z + cos(a + turn) * 1.5)) continue;
      this.push(sin(a + turn), cos(a + turn), m);
      return;
    }
  }

  // Round and round the King, never past the ropes.
  circle(foe, r, m) {
    const { h } = this;
    const { x, z, arena } = foe.home.arena ? foe.home : { ...foe.home, arena: foe.arena || 11 };
    const d = this.gap(foe) || 1;
    const ox = (h.x - foe.x) / d;
    const oz = (h.z - foe.z) / d;
    const pull = max(-1, min(1, (r - d) * 0.7));
    const way = (turn) => ({ x: ox * pull + oz * turn, z: oz * pull - ox * turn });
    const free = (v) => hypot(h.x + v.x * 2.4 - x, h.z + v.z * 2.4 - z) < arena - 1.6;
    this.turn ||= 1;
    if (!free(way(this.turn)) && this.gap({ x, z }) > 4) {
      if (free(way(-this.turn))) this.turn *= -1;
      else {
        this.to(x, z, m);
        return;
      }
    }
    const v = way(this.turn);
    this.push(v.x, v.z, m);
  }

  // Wait for the rail saw to run away, then hop its groove.
  * cross(rail, x, z) {
    const { h } = this;
    const mid = { x: h.x, z: h.z };
    let last = Infinity;
    yield* this.until(() => {
      const d = hypot(rail.now.x - mid.x, rail.now.z - mid.z);
      const go = d > last && d > 2;
      last = d;
      return go;
    }, 6, 'the rail saw never left');
    yield* this.leap(x, z, { still: true });
  }

  // Straight line at full speed, hopping any saw that comes.
  * dash(x, z, limit = 4) {
    const { s, h, keys } = this;
    const end = s.time + limit;
    while (this.gap({ x, z }) > 0.5) {
      if (s.time > end) this.fail('stuck on the causeway');
      this.to(x, z);
      this.react();
      if (h.state === 'dead') this.fail('sawn in half');
      keys.jumpHeld = h.state === 'air';
      yield;
    }
  }

  // Step on to something that moves.
  * board(m) {
    const { s, h } = this;
    const end = s.time + 5;
    this.keys.jump = this.keys.jumpHeld = true;
    this.to(m.x, m.z);
    yield;
    while (h.state !== 'ground') {
      if (h.state === 'fall' || s.time > end) this.fail('missed the platform');
      this.to(m.x, m.z, min(1, max(0.2, this.gap(m) * 0.8)));
      this.keys.jumpHeld = true;
      yield;
    }
  }

  // Across the hopping heads. Reads the beat, picks the farthest one he can
  // reach in time and stays with that choice.
  * conga(x, z) {
    const { s, h } = this;
    const line = s.foes.filter((f) => f.line);
    const floor = line[0].line.posts[0].y;
    const end = s.time + 40;
    const dir = Math.sign(x - h.x);
    let mount = null;
    const due = (f, t) => {
      const { posts, beat, offset } = f.line;
      const k = (s.time + t) / beat + offset;
      const i = Math.floor(k);
      const u = max(0, min(1, (k - i - 0.42) / 0.58));
      const p = posts[i % posts.length];
      const q = posts[(i + 1) % posts.length];
      return { x: p.x + (q.x - p.x) * u, z: p.z + (q.z - p.z) * u, rest: u <= 0, with: (q.x - p.x) * dir };
    };
    while (abs(h.x - x) > 3.6 || h.state !== 'ground') {
      if (s.time > end) this.fail('lost in the conga line');
      if (h.state === 'fall') this.fail('fell off the conga line');
      this.keys.jumpHeld = true;
      const free = h.state === 'ground' || h.state === 'air';
      const vy = h.state === 'ground' ? 10.6 : h.vy;
      const peak = h.y + max(0, vy) ** 2 / 54;
      const t = max(0, vy) / 27 + Math.sqrt(max(0, 2 * (peak - floor) / 39)) + 0.06;
      const reach = 7 * t;
      if (!free) mount = null;
      else if (abs(x - h.x) - 3.6 < reach && h.state === 'air') mount = { x, z };
      else if (!mount || h.state === 'ground') {
        let best = null;
        let score = -Infinity;
        for (const f of line) {
          if (f.dead) continue;
          const to = due(f, t);
          const far = (to.x - h.x) * dir;
          if (far < 1.4 || hypot(to.x - h.x, to.z - h.z) > reach) continue;
          // One row travels his way and the other comes at him.
          const v = far - (to.rest ? 0 : 1.5) + (to.with > 0 ? 6 : to.with < 0 ? -6 : 0);
          if (v > score) {
            score = v;
            best = f;
          }
        }
        mount = best;
        if (mount && h.state === 'ground') this.keys.jump = true;
      }
      // Nobody there. Another go at it from up here.
      if (h.state === 'air' && h.vy < -7 && !h.spent && h.y < floor + 3.4 && abs(h.x - x) > 3.6 && !line.some((f) => this.gap(f) < 1.2)) {
        this.keys.jump = true;
        mount = null;
      }
      if (mount) {
        const to = mount.line ? due(mount, t) : mount;
        this.to(to.x, to.z, min(1, max(0.1, hypot(to.x - h.x, to.z - h.z) / max(0.2, reach * 0.8))));
      }
      yield;
    }
  }

  // Picks up whoever is not looking and throws him at the next one, or jumps
  // and goes after his own fist. True if that is what he is doing.
  swagger(foe, d) {
    const { s, h, keys } = this;
    if (h.carry || !small(foe) || foe.ghost || abs(foe.y - h.y) > 1.6) return false;
    if (h.state === 'air') {
      this.to(foe.x, foe.z);
      if (h.vy < 3 && d < 7.5 && !s.focus && !foe.doomed && s.time > (this.tried || 0)) {
        this.tried = s.time + 0.3;
        keys.hand = true;
      }
      return true;
    }
    if (h.state !== 'ground') return true;
    const other = s.foes.some((f) => f !== foe && !f.dead && !f.ghost && f.hp < 90 && abs(f.y - h.y) < 2 && this.gap(f) < 12);
    if (other && OFF.has(foe.phase) && d < 9) {
      this.stalk(foe);
      keys.hand = d < 2.4;
      return true;
    }
    if (d > 7 || d < 2.6 || !this.ground(foe.x, foe.z, 1.7, 1.7)) return false;
    this.to(foe.x, foe.z);
    keys.jump = keys.jumpHeld = true;
    return true;
  }

  * duel(foe, over = () => foe.dead, limit = 30) {
    const { s, h, keys } = this;
    const end = s.time + limit;
    let next = 0;
    while (!over()) {
      if (h.hp <= 0) this.fail(`lost to ${foe.kind}`);
      if (s.time > end) this.fail(`${foe.kind} would not go down`);
      if (this.react()) {
        yield;
        continue;
      }
      const d = this.gap(foe);
      const range = foe.kind === 'timber' ? min(4.8, foe.length + 1.4) : 4.4 + foe.r * 0.5;
      if (foe.phase === 'edge') {
        yield;
        continue;
      }
      if (this.show && this.swagger(foe, d)) {
        yield;
        continue;
      }
      if (h.carry) {
        this.to(foe.x, foe.z, 0.3);
        if (h.fetch <= 0) keys.hand = true;
      } else if (foe.kind === 'bomb') {
        if (s.focus === foe.grab) keys.hand = true;
        else this.to(foe.x, foe.z, 0.8);
      } else if (foe.kind === 'blockade' && foe.extra.door) {
        // He only counts as open from the front, knob first.
        if (s.focus === foe.grab && foe.phase !== 'wind' && foe.phase !== 'strike' && d < 5) keys.hand = true;
        else if (foe.phase === 'wind' || foe.phase === 'strike') this.push(0, 0);
        else this.to(foe.x + sin(foe.yaw) * 3.4, foe.z + cos(foe.yaw) * 3.4, 0.8);
      } else if (foe.kind === 'saw' && (foe.phase === 'wind' || foe.phase === 'strike') && !foe.patrol) {
        this.push(cos(foe.yaw), -sin(foe.yaw), 0);
      } else if (foe.open === false && !h.charged) {
        // His guard is up. Stay near enough to tempt him and clap the blow.
        const tempt = foe.big ? 3.6 : 3.2;
        if (foe.boss) this.circle(foe, ROUND[foe.phase] || 4.8, foe.phase === 'wind' ? 0.45 : 1);
        else if (d > tempt + 0.5) this.to(foe.x, foe.z, 0.9);
        else if (d < tempt - 0.7) this.retreat(foe, 0.8);
        else this.to(foe.x, foe.z, 0.05);
      } else if (d > range) this.stalk(foe);
      else {
        this.to(foe.x, foe.z, 0.32);
        if (d < range * 0.5 && foe.kind !== 'bonk') this.retreat(foe, 0.6);
        if (s.time > next && !UP.has(s.focus?.kind) && s.focus?.kind !== 'knob') {
          next = s.time + 0.13;
          keys.hand = true;
        }
      }
      yield;
    }
  }

  // ---- The journey ------------------------------------------------------------

  // Nut and Bolt's crane: out of the marked disc, over the waves, and up its own
  // hook as soon as the beak sticks.
  * crane(foe) {
    const { s, h, keys } = this;
    const end = s.time + 90;
    let next = 0;
    while (foe.boss) {
      if (h.hp <= 0) this.fail('lost to the crane');
      if (s.time > end) this.fail('the crane would not go down');
      const wave = s.waves.some((w) => {
        const d = hypot(h.x - w.x, h.z - w.z);
        return !w.hit && d > w.r && d - w.r < 1.5;
      });
      if (wave && h.state === 'ground') keys.jump = true;
      keys.jumpHeld = h.state === 'air' || wave;
      if (foe.phase === 'stuck') {
        if (h.state === 'ground') {
          this.to(foe.x, foe.z, 0.4);
          if (s.focus === foe.grab && s.time > next) {
            keys.hand = true;
            next = s.time + 0.15;
          }
        }
      } else if (foe.awake && h.state !== 'swing') {
        // Across the floor from it, and one step aside for a peck.
        const { home } = foe;
        const ox = foe.x - home.x;
        const oz = foe.z - home.z;
        const l = hypot(ox, oz) || 1;
        const side = foe.phase === 'wind' && foe.p > 0.6 ? 6 : 0;
        const x = home.x - ox / l * 3.5 + oz / l * side;
        const z = home.z - oz / l * 3.5 - ox / l * side;
        if (this.gap({ x, z }) > 0.3 && !wave) this.to(x, z);
      }
      yield;
    }
  }

  // Their airship: catch whoever it drops before he has his wits together and
  // send him back up.
  * airship(ship) {
    const { s, h, keys } = this;
    const end = s.time + 100;
    let next = 0;
    while (!ship.dead) {
      if (h.hp <= 0) this.fail('lost to the airship');
      if (s.time > end) this.fail('the airship would not come down');
      const press = s.time > next;
      const prey = s.foes.filter((f) => f.kind === 'boing' && f.phase === 'stun' && !f.dead && !f.ghost && this.gap(f) < 14)
        .sort((a, b) => this.gap(a) - this.gap(b))[0];
      if (h.carry) {
        this.to(ship.x, ship.z, 0.4);
        keys.hand = press && ship.phase === 'hang' && h.fetch <= 0;
      } else if (this.react()) {
        yield;
        continue;
      } else if (prey) {
        this.stalk(prey);
        keys.hand = press && this.gap(prey) < 2.3;
      } else if (hypot(h.x - ship.home.x, h.z - ship.home.z) > 3) this.to(ship.home.x, ship.home.z, 0.7);
      if (keys.hand) next = s.time + 0.1;
      yield;
    }
  }

  // Under a row of presses, each as it comes up.
  * under(press, by = 2.6) {
    const [first] = press;
    yield* this.until(() => first.phase === 'slam' || first.phase === 'rise' && first.p < 0.4, 9, 'the press never fell');
    yield* this.until(() => first.phase === 'rise' && first.p > 0.36, 9, 'the press never rose');
    for (const t of press) yield* this.walk(t.x, t.z - by, { near: 0.6, m: 2 });
  }

  // Up on a press and off at the top.
  * lifted(press, x, z) {
    yield* this.until(() => press.phase === 'slam' && press.p < 0.6, 12, 'the lift press never fell');
    yield* this.leap(press.x, press.z, { still: true });
    yield* this.until(() => press.phase === 'idle', 6, 'the lift press never rose');
    yield* this.leap(x, z, { still: true });
  }

  // Both hands stay with the cage, the rest of him runs on.
  * rip(x, z) {
    const { s } = this;
    // Those who are out already fly along with him.
    const hum = s.hums.list.find((o) => !o.free && hypot(o.x - x, o.z - z) < 1.5);
    if (!hum) return;
    yield* this.until(() => {
      this.to(hum.x, hum.z);
      if (s.focus === hum.hold) this.keys.hand = true;
      return s.hero.ripping || hum.free;
    }, 6, 'the cage stayed shut');
  }

  // A drawer in a cliff: pull, hop, hop.
  * drawer(d, x, z) {
    if (!d.open) yield* this.grab(d.knob);
    yield* this.until(() => d.out > 0.98, 4, 'the drawer stuck');
    yield* this.leap(d.x + sin(d.yaw) * 1.1, d.z + cos(d.yaw) * 1.1, { still: true });
    yield* this.leap(x, z, { still: true });
  }

  // On to a lift and up.
  * lift(cab) {
    yield* this.until(() => !cab.ride, 9, 'the lift never came');
    yield* this.walk(cab.x, cab.z);
    yield* this.until(() => cab.ride === 1, 12, 'the lift never went');
  }

  // Which beat the blocks are on, before he trusts one.
  * beatIs(on) {
    if (this.s.phase === on) return;
    this.keys.clap = true;
    yield* this.wait(0.6);
  }

  // Bounce off somebody's head and steer away from it.
  * hopOn(foe, x, z, { up = false } = {}) {
    const { h, s } = this;
    const end = s.time + 9;
    while (h.state !== 'press') {
      if (s.time > end) this.fail(`could not land on ${foe.kind}`);
      const d = this.gap(foe);
      this.to(foe.x, foe.z, min(1, max(0.2, d * 0.8)));
      if (h.state === 'ground' && d < 3.1) this.keys.jump = true;
      this.keys.jumpHeld = true;
      yield;
    }
    yield* this.until(() => h.state !== 'press', 1, 'stuck in a spring');
    yield* this.glide(x, z, { up });
  }

  // Clap in mid-air so the next block is there in time.
  * flipTo(x, z, on, { up = false } = {}) {
    const { h, s } = this;
    const gen = this.leap(x, z, { up, limit: 5 });
    let clapped = false;
    while (!gen.next().done) {
      if (!clapped && h.state === 'air' && h.age > 0.16 && s.phase !== on) {
        this.keys.clap = true;
        clapped = true;
      }
      yield;
    }
  }

  // One leg from every bell, so he can start wherever Pip wakes up.
  * play(from = -1) {
    for (const leg of (this.s.course.legs || []).slice(from + 1)) yield* leg(this);
  }
}

// Runs a pilot to the end, or until he gives up.
export function fly(stage, { Script = Pilot, limit = 900, each = null, log = null, show = false } = {}) {
  const pilot = new Script(stage, { log, show });
  let i = 0;
  while (!pilot.done && stage.time < limit) {
    stage.tick(pilot.read());
    each?.(stage, i++, pilot);
    stage.events.length = 0;
  }
  return pilot;
}
