// Walking and jumping. If a jump is too long he falls, and the run fails.
import { Fingers } from './fingers.js';

const { sin, cos, hypot, atan2, min, max } = Math;

export class Legs extends Fingers {
  // Walk there. Stops for nobody.
  * walk(x, z, { near = 0.35, limit = 9, m = 1 } = {}) {
    const { s } = this;
    const end = s.time + limit;
    const goal = { x, z };
    for (let d = this.gap(goal); d > near; d = this.gap(goal)) {
      if (s.time > end) this.fail(`could not walk to ${x.toFixed(1)}, ${z.toFixed(1)}`);
      this.to(x, z, min(m, max(0.35, d * 1.4)));
      yield;
    }
  }

  // Run, jump at the edge, steer in the air. `up` adds the hand-up.
  * leap(x, z, { up = false, edge = 0.42, limit = 6, still = false, early = 0, land = true } = {}) {
    const { s, h } = this;
    const end = s.time + limit;
    const goal = { x, z };
    while (h.state === 'ground') {
      this.to(x, z, still ? 0 : 1);
      if (still || early > 0 && this.gap(goal) < early || !this.groundTo(goal, edge, 0.5, 0.6)) {
        this.jump();
        yield;
        break;
      }
      if (s.time > end) this.fail('never reached the edge');
      yield;
    }
    let used = false;
    const base = h.y;
    while (h.state !== 'ground' && s.time < end) {
      this.drift(goal, 0.9, 0.15);
      if (up && !used && h.state === 'air' && h.vy < 0.6) this.keys.jump = used = true;
      if (this.lost) this.fail(`fell short of ${x.toFixed(1)}, ${z.toFixed(1)} from ${base.toFixed(1)}`);
      if (!land && h.state === 'press') return;
      yield;
    }
    if (h.state !== 'ground') this.fail('never landed');
  }

  // In the air: over to it, slower the nearer he is.
  drift(o, pace, least) {
    const d = this.gap(o);
    if (d > 0.25 || this.h.state === 'hang') this.to(o.x, o.z, min(1, max(least, d * pace)));
    this.keys.jumpHeld = true;
  }

  // Already in the air: steer until something is underfoot.
  * glide(x, z, { up = false, limit = 5 } = {}) {
    const { h, s } = this;
    const end = s.time + limit;
    const goal = { x, z };
    let used = false;
    while (h.state !== 'ground') {
      this.drift(goal, 0.8, 0.2);
      if (up && !used && h.state === 'air' && h.vy < -1) this.keys.jump = used = true;
      if (this.lost) this.fail('fell');
      if (s.time > end) this.fail('never landed');
      yield;
    }
  }

  // Straight line at full speed, hopping any saw that comes.
  * dash(x, z, limit = 4) {
    const { s, h } = this;
    const end = s.time + limit;
    while (this.gap({ x, z }) > 0.5) {
      if (s.time > end) this.fail('stuck on the causeway');
      this.to(x, z);
      this.react();
      if (h.state === 'dead') this.fail('sawn in half');
      this.keys.jumpHeld = h.state === 'air';
      yield;
    }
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

  // ---- Blocks, rails, lifts and presses -------------------------------------------

  // Which beat the blocks are on, before he trusts one.
  * beatIs(on) {
    if (this.s.phase === on) return;
    this.keys.clap = true;
    yield* this.wait(0.6);
  }

  // Clap in mid-air so the next block is there in time.
  * flipTo(x, z, on, { up = false } = {}) {
    const { h, s } = this;
    const leap = this.leap(x, z, { up, limit: 5 });
    let clapped = false;
    while (!leap.next().done) {
      if (!clapped && h.state === 'air' && h.age > 0.16 && s.phase !== on) this.keys.clap = clapped = true;
      yield;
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

  // On to a lift and up.
  * lift(cab) {
    yield* this.until(() => !cab.ride, 9, 'the lift never came');
    yield* this.walk(cab.x, cab.z);
    yield* this.until(() => cab.ride === 1, 12, 'the lift never went');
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

  // ---- Footwork ---------------------------------------------------------------------

  // After somebody, but never over an edge for him.
  stalk(foe) {
    const { h } = this;
    if (h.state !== 'ground' || this.groundTo(foe, 0.5 + 0.14 * hypot(h.vx, h.vz))) this.to(foe.x, foe.z);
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

  // At arm's length from somebody. True once he stands well.
  settle(foe, far) {
    const d = this.gap(foe);
    if (d > far + 0.4) this.stalk(foe);
    else if (d < far - 0.6) this.retreat(foe, 0.8);
    else return true;
    return false;
  }

  // Off a line that starts at `o` and runs the way it faces, on whichever side
  // he is, unless that is over the edge.
  aside(o, ground = (x, z) => this.ground(x, z)) {
    const { h } = this;
    const c = cos(o.yaw);
    const s = sin(o.yaw);
    let k = (h.x - o.x) * c - (h.z - o.z) * s >= 0 ? 1 : -1;
    if (!ground(h.x + c * k * 1.8, h.z - s * k * 1.8)) k = -k;
    this.push(c * k, -s * k);
  }
}
