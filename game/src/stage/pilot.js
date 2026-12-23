// Plays Spring Valley from the first lawn to the crown without a screen.
//
// He sees what a player sees: where he stands, where the ground ends, and the
// tell of whoever is winding up. He presses the same buttons. If a jump is too
// long or a bully unfair, he falls or bleeds, and the stage test fails. He also
// plays the demo on the title screen.
import { floorAt } from './solids.js';

const { sin, cos, hypot, atan2, abs, min, max } = Math;
const spot = {};
const NONE = { x: 0, z: 0, jump: false, jumpHeld: false, hand: false, handHeld: false, clap: false };

export class Pilot {
  constructor(stage, { from = -1, log = null } = {}) {
    this.s = stage;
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
  * hooks(list, x, z, { up = false } = {}) {
    const { h } = this;
    for (const hold of list) {
      yield* this.grab(hold);
      yield* this.until(() => h.state !== 'zip', 3, 'stuck on the way to a hook');
      yield* this.until(() => h.state !== 'swing', 4, 'never let go of a hook');
    }
    yield* this.glide(x, z, { up });
  }

  // Up to a cable and along it, over the saws, fist out for anybody in reach.
  // `off` jumps clear at that distance instead of riding to the end.
  * ride(line, x, z, { off = Infinity, up = false } = {}) {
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
    yield* this.glide(x, z, { up });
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
      if (f.kind === 'rotor' && phase === 'strike' && d < 2.6 && f.y < h.y + 2.4) return f;
      if (f.kind === 'walker' && phase === 'wind' && d < 4.2 && f.step < 4) {
        const at = [0.08, 0.28, 0.48, 0.68][f.step];
        const foot = f.foot(f.step);
        if ((at - p) * time < 0.12 && hypot(foot.x - h.x, foot.z - h.z) < 1.7) return f;
      }
      if (f.kind === 'bruiser') {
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
    const floor = s.course.frames[3].y;
    const end = s.time + 40;
    const dir = Math.sign(x - h.x);
    let mount = null;
    yield* this.walk(...this.act(3)(-5.4, -53));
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
      if (mount) {
        const to = mount.line ? due(mount, t) : mount;
        this.to(to.x, to.z, min(1, max(0.1, hypot(to.x - h.x, to.z - h.z) / max(0.2, reach * 0.8))));
      }
      yield;
    }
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
        const tempt = foe.boss ? 5 : foe.big ? 3.6 : 3.2;
        if (d > tempt + 0.5) this.to(foe.x, foe.z, 0.9);
        else if (d < tempt - 0.7) this.retreat(foe, 0.8);
        else this.to(foe.x, foe.z, 0.05);
      } else if (d > range) this.stalk(foe);
      else {
        this.to(foe.x, foe.z, 0.32);
        if (d < range * 0.5 && foe.kind !== 'bonk') this.retreat(foe, 0.6);
        if (s.time > next && s.focus?.kind !== 'grip') {
          next = s.time + 0.13;
          keys.hand = true;
        }
      }
      yield;
    }
  }

  // ---- The journey ------------------------------------------------------------

  // Local coordinates of an act, the way course.js writes them.
  act(n) {
    const f = this.s.course.frames[n];
    return (x, z) => [f.x + x, f.z + z];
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
    const legs = ['lawn', 'yard', 'shelf', 'works', 'presses', 'foreman', 'skyline', 'dance', 'chain', 'launch', 'climb', 'crown'];
    for (const leg of legs.slice(from + 1)) yield* this[leg]();
  }

  * lawn() {
    const { s, h } = this;
    const at = this.act(0);
    this.mark('first jump');
    yield* this.wait(0.4);
    yield* this.walk(...at(0, -3));
    yield* this.leap(...at(0, -13));
    this.mark('sleeping boing');
    yield* this.hopOn(this.s.foes.find((f) => f.kind === 'boing' && f.sleep), ...at(3, -25));
    this.mark('two boings');
    yield* this.clear(...at(0, -32), 8);
    this.mark('first shooter');
    yield* this.walk(...at(-7.4, -37));
    yield* this.leap(...at(-12.4, -44.6), { up: true });
    yield* this.until(() => s.shooters[0], 1, 'no shooter');
    this.mark('hand-up gap');
    yield* this.leap(...at(-4.8, -44.2), { land: false });
    yield* this.until(() => h.state === 'air', 3, 'the spring did nothing');
    yield* this.glide(...at(-2, -51), { up: true });
    yield* this.walk(...at(-3.4, -53.4));
  }

  * yard() {
    const { s } = this;
    const at = this.act(0);
    this.mark('first bonk');
    yield* this.walk(...at(1.4, -56));
    yield* this.leap(...at(1.4, -61.4));
    yield* this.leap(...at(0.6, -66.4));
    yield* this.clear(...at(0, -76), 8);
    this.mark('first sling');
    yield* this.walk(...at(0, -80));
    yield* this.leap(...at(0, -85.6));
    yield* this.sling(s.gates[0]);
  }

  * shelf() {
    const { s, h } = this;
    const at = this.act(1);
    this.mark('drawer');
    yield* this.walk(...at(3.8, 1));
    yield* this.walk(...at(0, -2.6));
    yield* this.grab(s.drawers[0].knob);
    yield* this.until(() => s.drawers[0].out > 0.98, 4, 'the drawer stuck');
    yield* this.leap(...at(0, -6), { still: true });
    yield* this.leap(...at(0, -9.6), { still: true });
    this.mark('shelf boings');
    yield* this.clear(...at(-3, -16.5), 5);
    yield* this.clear(...at(9.4, -16.2), 3);
    this.mark('first grip');
    yield* this.walk(...at(12.6, -14.4));
    yield* this.swing(s.grips[0], ...at(30, -14.4));
    yield* this.clear(...at(32.6, -16.4), 5);
    this.mark('two grips');
    yield* this.walk(...at(34, -14.4));
    yield* this.grab(s.grips[1]);
    yield* this.until(() => h.state === 'air', 3, 'stuck on a grip');
    yield* this.grab(s.grips[2]);
    yield* this.until(() => h.state === 'air', 3, 'stuck on a grip');
    this.mark('second shooter');
    yield* this.swing(s.grips[3], ...at(51.4, -30.4), { up: true });
    yield* this.until(() => s.shooters[1], 1, 'no shooter');
    yield* this.leap(...at(58.6, -17.2), { up: true });
    this.mark('door on the bridge');
    yield* this.walk(...at(60, -18.6));
    yield* this.clear(...at(60, -28), 4);
    yield* this.walk(...at(60, -31));
    this.mark('timber');
    yield* this.walk(...at(60, -35));
    yield* this.clear(...at(60, -43.4), 5);
    this.mark('giant bridge');
    yield* this.walk(...at(60, -47.4));
    const giant = this.foe('timber', ...at(60, -60.7), 4);
    yield* this.until(() => giant.phase === 'down', 9, 'the giant never fell');
    yield* this.leap(...at(60, -51), { still: true });
    yield* this.leap(...at(60, -64), { edge: 0.1 });
    this.mark('prop imp');
    yield* this.clear(...at(63.4, -66), 4);
    this.mark('taxi');
    yield* this.walk(...at(54, -63));
    yield* this.grab(s.foes.find((f) => f.taxi).grab);
    yield* this.until(() => h.state === 'ride', 3, 'missed the boots');
    yield* this.until(() => h.state !== 'ride', 16, 'the taxi never stopped');
    yield* this.glide(...this.act(2)(5.6, 2.4));
  }

  * works() {
    const { s, h } = this;
    const at = this.act(2);
    this.mark('first achoo');
    yield* this.walk(...at(1, 4.7));
    yield* this.walk(...at(-5, 3));
    yield* this.walk(...at(-9, 0));
    yield* this.clear(...at(-29.4, 0), 4);
    this.mark('third shooter');
    yield* this.walk(...at(-35, -1.6));
    const bomb = s.foes.find((f) => f.kind === 'bomb');
    yield* this.until(() => {
      if (bomb.dead) this.fail('the bomb went off alone');
      if (s.focus === bomb.grab) this.keys.hand = true;
      else this.to(bomb.x, bomb.z, 0.5);
      return h.carry;
    }, 6, 'no bomb');
    yield* this.until(() => {
      this.to(...at(-43, 0.6), 0.6);
      if (h.fetch <= 0 && this.gap(s.walls[0]) < 5.4) this.keys.hand = true;
      return s.walls[0].dead;
    }, 6, 'the wall held');
    yield* this.walk(...at(-44, 0.6));
    yield* this.until(() => s.shooters[2], 1, 'no shooter');
    this.mark('clap stairs');
    yield* this.walk(...at(-36, -2));
    yield* this.walk(...at(-38.4, -4.6));
    if (s.phase) {
      this.keys.clap = true;
      yield* this.wait(0.6);
    }
    yield* this.leap(...at(-38, -7.4), { still: true });
    yield* this.flipTo(...at(-34, -7.6), 1);
    yield* this.flipTo(...at(-38.2, -7.6), 0);
    yield* this.leap(...at(-37.6, -12), { still: true });
    this.mark('clap bridge');
    if (s.phase) {
      this.keys.clap = true;
      yield* this.wait(0.6);
    }
    yield* this.walk(...at(-36, -17));
    yield* this.leap(...at(-36, -22.4));
    yield* this.flipTo(...at(-36, -26.9), 1);
    yield* this.flipTo(...at(-36, -31.4), 0);
    yield* this.flipTo(...at(-36, -35.9), 1);
    yield* this.leap(...at(-36, -41));
  }

  * presses() {
    const { s } = this;
    const at = this.act(2);
    this.mark('three presses');
    yield* this.walk(...at(-38.4, -42));
    yield* this.walk(...at(-36, -43.4));
    yield* this.cross(s.rails[0], ...at(-36, -47.6));
    const press = s.foes.filter((f) => f.kind === 'thud').slice(0, 4);
    for (const t of press.slice(0, 3)) {
      yield* this.until(() => t.phase === 'slam' || t.phase === 'rise' && t.p < 0.2, 9, 'the press never fell');
      yield* this.until(() => t.phase === 'rise' && t.p > 0.6, 9, 'the press never rose');
      yield* this.walk(t.x, t.z - 2.6, { near: 0.6 });
    }
    this.mark('press lift');
    yield* this.walk(...at(-37.4, -70.2));
    const lift = press[3];
    yield* this.until(() => lift.phase === 'slam' && lift.p < 0.3, 12, 'the lift press never fell');
    yield* this.leap(lift.x, lift.z, { still: true });
    yield* this.until(() => lift.phase === 'idle', 6, 'the lift press never rose');
    yield* this.leap(...at(-37, -79.6), { still: true });
    yield* this.clear(...at(-33.6, -81), 4);
    this.mark('clap and catch');
    yield* this.walk(...at(-32, -80.6));
    if (s.phase) {
      this.keys.clap = true;
      yield* this.wait(0.6);
    }
    for (const x of [-27.6, -19.6, -11.6]) {
      yield* this.until(() => !s.shots.some((b) => b.owner === 'foe' && this.gap(b) < 11), 4, 'cubes never stopped');
      yield* this.leap(...at(x, -80.6), { edge: 0.3 });
    }
    yield* this.leap(...at(-6.6, -79.6), { edge: 0.3 });
    yield* this.clear(...at(-4.6, -80.6), 4);
  }

  * foreman() {
    const { s } = this;
    const at = this.act(2);
    this.mark('walker');
    yield* this.walk(...at(-3.6, -84));
    yield* this.walk(...at(-3.4, -92));
    yield* this.clear(...at(-3.4, -104.4), 5, 80);
    this.mark('lift');
    yield* this.walk(...at(-3.4, -111.6));
    const cab = s.movers.find((m) => m.lock);
    yield* this.until(() => cab.ride === 0, 9, 'the lift never came');
    yield* this.walk(...at(-3.4, -115.6));
    yield* this.until(() => cab.ride === 1, 9, 'the lift never went');
  }

  * skyline() {
    const { s, h } = this;
    const at = this.act(3);
    this.mark('first saw');
    yield* this.walk(...at(0, -4.6));
    yield* this.leap(...at(0, -11.4));
    yield* this.clear(...at(0, -20), 5);
    this.mark('two saws');
    yield* this.walk(...at(0, -22));
    for (let z = -26; z >= -47; z -= 1.4) {
      const lane = s.foes.find((f) => f.patrol && abs(f.x - h.x) < 1.6 && (f.phase === 'strike' || f.phase === 'wind'));
      const side = lane ? (lane.x < at(0, 0)[0] ? 2 : -2) : h.x < at(0, 0)[0] ? -2 : 2;
      yield* this.dash(...at(side, z));
    }
    yield* this.walk(...at(2, -51.6));
    yield* this.clear(...at(2.4, -55), 4);
  }

  * dance() {
    const { s } = this;
    const at = this.act(3);
    this.mark('conga line');
    yield* this.conga(...at(-36, -53));
    yield* this.clear(...at(-37.6, -56), 4);
    this.mark('moving platforms');
    yield* this.walk(...at(-37.4, -56.4));
    const [a, b] = s.movers.filter((m) => !m.lock);
    yield* this.until(() => abs(a.x - at(-37.4, 0)[0]) < 1 , 9, 'platform one never came');
    yield* this.board(a);
    yield* this.until(() => abs(a.x - b.x) < 1.6, 9, 'platforms never met');
    yield* this.board(b);
    yield* this.until(() => abs(b.x - at(-37.4, 0)[0]) < 2.4, 9, 'platform two never came');
    yield* this.leap(...at(-37.4, -73.4), { edge: 0.3 });
    yield* this.clear(...at(-35.4, -77), 4);
  }

  * chain() {
    const { s, h } = this;
    const at = this.act(3);
    this.mark('hand chain');
    yield* this.walk(...at(-39.4, -74.6));
    yield* this.walk(...at(-37.4, -78.4));
    yield* this.grab(s.grips.at(-4));
    yield* this.until(() => h.state === 'air', 3, 'stuck on a grip');
    yield* this.glide(...at(-37.4, -94.6), { stop: () => h.state === 'press' });
    yield* this.until(() => h.state === 'air', 2, 'stuck in the spring');
    yield* this.grab(s.grips.at(-3));
    yield* this.until(() => h.state === 'air', 3, 'stuck on a grip');
    yield* this.swing(s.grips.at(-2), ...at(-37.4, -118.6));
  }

  * launch() {
    const { s } = this;
    this.mark('second sling');
    yield* this.sling(s.gates[1]);
  }

  * climb() {
    const { s } = this;
    this.mark('sleepy again');
    const round = (deg, r) => {
      const { keep } = s.course;
      return [keep.x + r * sin(deg * Math.PI / 180), keep.z + r * cos(deg * Math.PI / 180)];
    };
    yield* this.clear(...round(-61.6, 75), 3);
    yield* this.hopOn(s.foes.filter((f) => f.kind === 'boing' && f.sleep).at(-1), ...round(-54, 77));
    this.mark('clap corner');
    yield* this.walk(...round(-51.4, 76.8));
    if (s.phase) {
      this.keys.clap = true;
      yield* this.wait(0.6);
    }
    yield* this.leap(...round(-47.6, 76.5), { edge: 0.3 });
    yield* this.flipTo(...round(-44, 76.5), 1);
    yield* this.flipTo(...round(-40.4, 76.5), 0);
    yield* this.leap(...round(-38.4, 76), { still: true });
    this.mark('rail pair');
    yield* this.walk(...round(-38.2, 76));
    yield* this.cross(s.rails[1], ...round(-36, 76));
    yield* this.cross(s.rails[2], ...round(-33.8, 76));
    this.mark('press up');
    const last = s.foes.filter((f) => f.kind === 'thud').at(-1);
    yield* this.walk(...round(-33.4, 75.4));
    yield* this.until(() => last.phase === 'slam' && last.p < 0.3, 12, 'the last press never fell');
    yield* this.leap(last.x, last.z, { still: true });
    yield* this.until(() => last.phase === 'idle', 6, 'the last press never rose');
    yield* this.leap(...round(-26, 74.6), { still: true });
    this.mark('double bonk');
    yield* this.clear(...round(-23.6, 74.6), 5);
    this.mark('last grip');
    yield* this.walk(...round(-22, 74.4));
    yield* this.swing(s.grips.at(-1), ...round(-9, 73));
    this.mark('door and nose');
    yield* this.clear(...round(-2, 72), 9);
    this.mark('last drawer');
    yield* this.walk(...round(1.6, 71.2));
    yield* this.grab(s.drawers[1].knob);
    yield* this.until(() => s.drawers[1].out > 0.98, 4, 'the drawer stuck');
    yield* this.leap(...round(1.8, 68.4), { still: true });
    yield* this.leap(...round(2, 64), { still: true });
  }

  * crown() {
    const { s, h } = this;
    this.mark('vertex bruiser');
    const { keep } = s.course;
    yield* this.walk(keep.x + 2.6, keep.z + 60);
    yield* this.walk(keep.x, keep.z + 54);
    const boss = s.foes.find((f) => f.boss);
    yield* this.until(() => boss.awake, 5, 'he never woke');
    yield* this.duel(boss, () => boss.phase === 'last', 240);
    this.mark('last stand');
    while (h.state === 'sling' && h.stretch < 0.97) {
      this.keys.handHeld = true;
      yield;
    }
    yield* this.until(() => s.status === 'win', 20, 'no crown');
  }
}

// Runs a pilot to the end, or until he gives up.
export function fly(stage, { Script = Pilot, limit = 900, each = null, log = null } = {}) {
  const pilot = new Script(stage, { log });
  let i = 0;
  while (!pilot.done && stage.time < limit) {
    stage.tick(pilot.read());
    each?.(stage, i++, pilot);
    stage.events.length = 0;
  }
  return pilot;
}
