// How he is thrown about and how fast he walks, read from where he is in each picture. Loose things lag behind by it.
import * as T from 'three';
import { mix } from '../../../game/src/core/math.js';
const { min, max, hypot } = Math;
const JUMP = 40, // units a second: faster than this he was put somewhere else and did not move there
  SLACK = 0.3, // units that are never a jump
  LOOK = 1 / 60, // seconds: a change of speed is never measured over less
  CRUMB = 1 / 1000, // seconds: pictures shorter than this are counted together
  SMOOTH = 0.35; // how much of the new speed counts in each picture
// How much a speed changes from picture to picture, for a push on loose things.
// A picture of 1/60 s or longer is simply compared with the one before. On a fast screen the pictures are shorter.
// Divided by so little time a small jerk would become a huge push and be cut off; divided by 1/60 s it would be too weak.
// So there the mean speed of the last 1/60 s is compared with that of the 1/60 s before:
// the push is as strong, and lasts as long, as at 60 pictures a second.
//   const change = new Change();   const push = change.push(speed, dt);   dt > 0
export class Change {
  constructor() {
    this.speeds = []; // of the last pictures, the newest first
    this.times = []; // how long each of them was
    this.before = 0; // the speed before all of them; null = nobody knows, take the oldest
  }
  // Nothing is known of what was; `before` = the speed he is said to have had.
  forget(before = null) {
    this.speeds.length = this.times.length = 0;
    this.before = before;
  }
  // The mean speed over 1/60 s which ended `ago` seconds before the end of the last picture.
  mean(ago) {
    const { speeds, times } = this;
    if (!ago && times[0] >= LOOK) return speeds[0];
    let sum = 0,
      left = LOOK;
    for (let i = 0; i < times.length && left > 0; i++) {
      const h = min(left, max(0, times[i] - ago));
      ago = max(0, ago - times[i]);
      sum += speeds[i] * h;
      left -= h;
    }
    return (sum + left * (this.before ?? speeds.at(-1) ?? 0)) / LOOK;
  }
  remember(speed, dt) {
    const { speeds, times } = this;
    if (dt < LOOK && times[0] < CRUMB) {
      speeds[0] = (speeds[0] * times[0] + speed * dt) / (times[0] + dt);
      times[0] += dt;
      return;
    }
    let known = dt,
      n = 0;
    while (n < times.length && known < 2 * LOOK) known += times[n++];
    speeds.length = times.length = n;
    speeds.unshift(speed);
    times.unshift(dt);
  }
  // The change itself.
  of(speed, dt) {
    const long = dt >= LOOK,
      last = long ? this.mean(0) : 0;
    this.remember(speed, dt);
    return long ? speed - last : this.mean(0) - this.mean(LOOK);
  }
  // The change per second.
  push(speed, dt) {
    return this.of(speed, dt) / max(dt, LOOK);
  }
}
// Follows a point of his body.
//   const sway = new Sway(200);   const push = sway.follow(point, dt);   at most 200 units per second per second
// `jump`: faster than this is a jump; Infinity: he never jumps. After a jump he needs two pictures until the next push;
// with `stays` he counts as having stood still, and the next picture has a push.
// `known: 1` together with `stays` gives a push from the second picture of all.
// The answer is sway.push itself and may be changed: it is worked out anew in each picture.
export class Sway {
  constructor(most, { jump = JUMP, stays = false, known = 0 } = {}) {
    this.most = most;
    this.jump = jump;
    this.stays = stays;
    this.known = known; // pictures without a jump: from the first comes a speed, from the second a push
    this.push = new T.Vector3();
    this.speed = new T.Vector3(); // in the last picture alone, 0 after a jump
    this.was = new T.Vector3();
    this.changes = [new Change(), new Change(), new Change()];
  }
  follow(point, dt) {
    const { push, speed, was, changes } = this,
      [x, y, z] = changes,
      first = !this.known;
    push.set(0, 0, 0);
    if (!first && point.distanceTo(was) < this.jump * max(dt, LOOK) + SLACK) {
      speed.copy(point).sub(was).divideScalar(dt);
      push.set(x.of(speed.x, dt), y.of(speed.y, dt), z.of(speed.z, dt));
      if (this.known > 1) push.divideScalar(max(dt, LOOK)).clampLength(0, this.most);
      else push.set(0, 0, 0);
      this.known = 2;
    } else {
      speed.set(0, 0, 0);
      for (const c of changes) c.forget(this.stays && !first ? 0 : null);
      this.known = this.stays && !first ? 2 : 1;
    }
    was.copy(point);
    return push;
  }
  // The next picture is the first one again.
  forget() {
    this.known = 0;
  }
}
// His speed over the floor, smoothed, or null: he stands, or he was put somewhere else. `was` = where he stood, and is moved along.
export function pace(speed, root, was, dt, most = 14) {
  const go = hypot(root.x - was.x, root.z - was.z) / dt;
  was.copy(root);
  return go > 0.4 && go < most ? mix(speed ?? go, go, SMOOTH) : null;
}
