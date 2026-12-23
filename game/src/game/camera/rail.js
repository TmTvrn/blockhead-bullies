// A camera on rails. The course carries a line from the first lawn to the last
// arena, and every point on it says how the view should feel there. Pip is
// free. The camera only follows how far along he is.
import { mix, wrapAngle } from '../../core/math.js';
import { SWING } from '../tuning.js';
import { Follow } from './follow.js';

const { hypot, min, max } = Math;
// How far ahead of him it looks, in seconds, where that is not the usual.
const LOOK = { fly: 0.12, cable: 0.42, swing: 0.12 };

export class Rail {
  constructor(points) {
    this.points = points;
    this.at = [0];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      this.at.push(this.at[i - 1] + hypot(b.x - a.x, b.y - a.y, b.z - a.z));
    }
    this.length = this.at[points.length - 1];
  }

  // Closest place on the line, searching near `hint` so that a path which
  // crosses over itself is never confused with its lower half.
  project(x, y, z, hint = 0, out = {}, span = 2) {
    const { points, at } = this;
    let best = Infinity;
    const lo = max(0, hint - span);
    const hi = min(points.length - 2, hint + span);
    for (let i = lo; i <= hi; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const l = dx * dx + dy * dy + dz * dz || 1;
      const u = max(0, min(1, ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / l));
      const d = hypot(x - a.x - dx * u, (y - a.y - dy * u) * 1.4, z - a.z - dz * u);
      if (d < best - 1e-6) {
        best = d;
        out.i = i;
        out.u = u;
        out.s = at[i] + (at[i + 1] - at[i]) * u;
        out.d = d;
      }
    }
    return out;
  }

  sample(i, u, out = {}) {
    const a = this.points[i];
    const b = this.points[i + 1];
    out.yaw = a.yaw + wrapAngle(b.yaw - a.yaw) * u;
    out.y = mix(a.y, b.y, u);
    out.pitch = mix(a.pitch, b.pitch, u);
    out.dist = mix(a.dist, b.dist, u);
    out.kill = mix(a.kill, b.kill, u);
    out.lift = mix(a.lift, b.lift, u);
    out.hold = mix(a.hold, b.hold, u);
    return out;
  }
}

export class Camera extends Follow {
  constructor(rail) {
    super();
    this.rail = rail;
    this.want = {};
  }

  // Looks for Pip anywhere on the line. Used after a respawn or a restart.
  find(h) {
    this.rail.project(h.x, h.y, h.z, 0, this.spot, Infinity);
    this.fresh = true;
  }

  tick(s, dt) {
    const { hero: h, boss } = s;
    const { goal, spot } = this;
    const { state } = h;
    this.rail.project(h.x, h.y, h.z, spot.i, spot, state === 'fly' ? 4 : 2);
    const want = this.rail.sample(spot.i, spot.u, this.want);
    this.horizon(h, want.hold);
    // The pendulum moves, the horizon does not.
    if (state === 'swing') this.floor = h.swing.hook.y - SWING.yarn;
    goal.x = h.x;
    goal.y = state === 'fall' ? this.y : this.floor + 1 + want.lift;
    goal.z = h.z;
    goal.dist = want.dist;
    if (boss && !boss.dead && boss.awake) {
      this.both(h, boss);
      // Never lower the lens for a hop.
      if (state !== 'fall') goal.y = boss.home.y + 1.5 + want.lift + (boss.view?.lift || 0);
    }
    if (state === 'fly') goal.dist += 4.5;
    if (state === 'cable') goal.dist += 2.4;
    // A little air when he is really moving.
    goal.dist += 1.1 * s.flow;
    if (state === 'sling') goal.dist += h.stretch * (h.gate.duel ? -2.5 : 2.2);
    this.glide(h, dt, want, LOOK[state], state === 'zip' || state === 'fly' || state === 'cable');
  }
}
