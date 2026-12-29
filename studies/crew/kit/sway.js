// How he is thrown about and how fast he walks, read from where he is in each picture. Loose things lag behind by it.
import * as T from 'three';
import { mix } from '../../../game/src/core/math.js';
const { max, hypot } = Math;
const JUMP = 40, // units a second: faster than this he was put somewhere else and did not move there
  SLACK = 0.3, // units that are never a jump
  SHORTEST = 1 / 60, // a shorter picture must not make the push stronger
  SMOOTH = 0.35; // how much of the new speed counts in each picture
// Follows a point of his body.
//   const sway = new Sway(200);   const push = sway.follow(point, dt);   at most 200 units per second per second
// The answer is sway.push itself and may be changed: it is worked out anew in each picture.
export class Sway {
  constructor(most) {
    this.most = most;
    this.push = new T.Vector3();
    this.speed = new T.Vector3();
    this.was = new T.Vector3();
    this.now = new T.Vector3();
    this.known = 0; // pictures without a jump: from the first comes a speed, from the second a push
  }
  follow(point, dt) {
    const { push, speed, was, now } = this;
    push.set(0, 0, 0);
    if (this.known && point.distanceTo(was) < JUMP * dt + SLACK) {
      now.copy(point).sub(was).divideScalar(dt);
      if (this.known > 1) push.copy(now).sub(speed).divideScalar(max(dt, SHORTEST)).clampLength(0, this.most);
      speed.copy(now);
      this.known = 2;
    } else {
      speed.set(0, 0, 0);
      this.known = 1;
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
