// Whatever two gloves can hold on to: grips, hooks, cables, slings, cages,
// drawers and imps.
import { Legs } from './legs.js';

const { sin, cos, hypot, min } = Math;

export class Hands extends Legs {
  // When a hand last shot out for somebody in the air. See `lunge`.
  tried = 0;

  // Aim at something to hold and press the button.
  * grab(target, limit = 5) {
    const { s, h, keys } = this;
    const end = s.time + limit;
    while (s.focus !== target) {
      // Not with his hands full.
      if (h.carry && h.fetch <= 0) keys.hand = true;
      this.to(target.x, target.z);
      keys.jumpHeld = true;
      if (h.state === 'fall' || s.time > end) this.fail('could not get a hold');
      yield;
    }
    this.to(target.x, target.z);
    keys.hand = keys.handHeld = true;
    yield;
  }

  // A fist in passing. He does not hammer the button.
  lunge(gap) {
    const { s } = this;
    if (s.time <= this.tried) return;
    this.tried = s.time + gap;
    this.keys.hand = true;
  }

  // Zip to a grip, get flung and steer on to the target.
  * swing(grip, x, z, { up = false } = {}) {
    yield* this.grab(grip);
    yield* this.until(() => this.h.state !== 'zip', 3, 'stuck on a grip');
    yield* this.glide(x, z, { up });
  }

  // Hook after hook. He lets go at the best moment, tucks a hand-up in where
  // the last flight is long, and is on the next one before he comes down.
  // Given `until`, he holds on for that.
  * hooks(list, x, z, { up = false, until = null } = {}) {
    const { h, keys } = this;
    for (const hold of list) {
      yield* this.grab(hold);
      yield* this.until(() => {
        keys.handHeld = !!until;
        return h.state !== 'zip';
      }, 3, 'stuck on the way to a hook');
      yield* this.until(() => {
        if (until && !until()) keys.handHeld = true;
        else this.to(x, z);
        return h.state !== 'swing';
      }, 6, 'never let go of a hook');
    }
    yield* this.glide(x, z, { up });
  }

  // Up to a cable and along it, over the saws, fist out for anybody in reach.
  // `off` jumps clear at that distance instead of riding to the end.
  // Given `onto`, he comes off with his fist already out for the next one.
  * ride(line, x, z, { off = Infinity, up = false, onto = null } = {}) {
    const { h, s, keys } = this;
    const end = s.time + 30;
    if (h.state === 'ground') yield* this.grab(line.hold);
    while (h.state !== 'cable' || h.line.s < min(off, line.length)) {
      if (s.time > end) this.fail('never got off the cable');
      if (this.lost) this.fail('lost the cable');
      keys.jumpHeld = h.state === 'air';
      if (h.state === 'cable') {
        const { v } = h.line;
        if (line.saws.some((w) => w.at > h.line.s && w.at - h.line.s < v * 0.24)) this.jump();
      } else if (h.state === 'air') {
        // Over a saw: stay above the cable and let it come back up to him.
        const p = line.at(h.line.s + h.age * h.line.v + 3);
        this.to(p.x, p.z);
        if (h.line.s > line.length - 1 || h.age > 1.2) break;
      }
      if (h.state === 'ground') break;
      yield;
    }
    if (h.state === 'cable') this.jump();
    yield;
    if (onto) yield* this.grab(onto.hold);
    else yield* this.glide(x, z, { up });
  }

  * sling(gate) {
    const { h, s, keys } = this;
    yield* this.walk(gate.x, gate.z, { near: 0.5 });
    yield* this.until(() => s.gate === gate, 2, 'not between the posts');
    keys.hand = keys.handHeld = true;
    yield;
    while (h.stretch < 1) {
      keys.handHeld = true;
      if (h.state !== 'sling') this.fail('the sling let go');
      yield;
    }
    yield* this.until(() => h.state === 'ground', 8, 'the sling never landed');
  }

  // Both hands stay with the cage, the rest of him runs on.
  * rip(x, z) {
    const { s, h } = this;
    // Those who are out already fly along with him.
    const hum = s.hums.list.find((o) => !o.free && hypot(o.x - x, o.z - z) < 1.5);
    if (!hum) return;
    yield* this.until(() => {
      this.to(hum.x, hum.z);
      if (s.focus === hum.hold) this.keys.hand = true;
      return h.ripping || hum.free;
    }, 6, 'the cage stayed shut');
  }

  // A drawer in a cliff: pull, hop, hop.
  * drawer(d, x, z) {
    if (!d.open) yield* this.grab(d.knob);
    yield* this.until(() => d.out > 0.98, 4, 'the drawer stuck');
    yield* this.leap(d.x + sin(d.yaw) * 1.1, d.z + cos(d.yaw) * 1.1, { still: true });
    yield* this.leap(x, z, { still: true });
  }

  // One small bully after another over nothing: fist first, boots after.
  * steps(list, x, z) {
    const { h, s, keys } = this;
    const end = s.time + 5 + 3 * list.length;
    for (const foe of list) {
      while (!foe.dead && !foe.doomed && h.x > foe.x - 1) {
        if (s.time > end) this.fail('stuck on the way across');
        if (h.state === 'fall') this.fail('fell between two imps');
        this.to(foe.x, foe.z);
        if (h.state === 'ground' && !this.groundTo(foe, 0.42, 0.5, 0.6)) keys.jump = true;
        keys.jumpHeld = true;
        if (h.state === 'air' && h.vy < 3) this.lunge(0.14);
        yield;
      }
    }
    yield* this.until(() => h.state === 'air' || h.state === 'ground', 2, 'stuck to an imp');
    yield* this.glide(x, z, { up: true });
  }
}
