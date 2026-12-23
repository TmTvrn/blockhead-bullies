// What every camera behind Pip has in common: it looks at a spot that glides
// after him, keeps the horizon while he hops, and takes in whoever he fights.
import { mix, wrapAngle } from '../../core/math.js';

const { sin, cos, hypot, exp, min, max } = Math;
const UP = new Set(['air', 'press', 'hurt', 'fall']);

export class Follow {
  constructor({ yaw = 0, pitch = 0.6, dist = 13 } = {}) {
    Object.assign(this, { yaw, pitch, dist, x: 0, y: 0, z: 0, lead: { x: 0, z: 0 }, floor: 0 });
    // Where along the way he is, for whoever asks.
    this.spot = { i: 0, u: 0, s: 0 };
    // The next tick is a cut.
    this.fresh = true;
    // Where it would like to be.
    this.goal = { x: 0, y: 0, z: 0, dist: 0, lean: 0 };
  }

  // Hold the horizon while he hops. Follow once he lands somewhere new.
  horizon(h, hold) {
    this.floor = UP.has(h.state) ? max(h.y - hold, min(h.y + 0.9, this.floor)) : h.y;
  }

  // Both of them, always. For the last sling it leans towards Pip, who backs
  // away down the screen.
  both(h, boss) {
    const { goal } = this;
    const share = boss.phase === 'last' ? 0.36 : 0.4;
    goal.x = mix(h.x, boss.x, share);
    goal.z = mix(h.z, boss.z, share);
    goal.dist += min(5, hypot(h.x - boss.x, h.z - boss.z) * 0.24) + (boss.view?.dist || 0);
  }

  // `ahead` is how far it looks where he is going, in seconds, and `quick`
  // whether it has to hurry.
  glide(h, dt, { yaw, pitch }, ahead = 0.26, quick) {
    const { goal, lead } = this;
    const soft = (rate) => (this.fresh ? 1 : 1 - exp(-rate * dt));
    const run = hypot(h.vx, h.vz) > 1;
    const slow = soft(2.4);
    lead.x += ((run ? h.vx * ahead : 0) - lead.x) * slow;
    lead.z += ((run ? h.vz * ahead : 0) - lead.z) * slow;
    const lean = 1 - goal.lean;
    const k = soft(quick ? 12 : 8.5);
    this.x += (goal.x + lead.x * lean - this.x) * k;
    this.z += (goal.z + lead.z * lean - this.z) * k;
    this.y += (goal.y - this.y) * soft(UP.has(h.state) ? 7 : 5);
    const turn = soft(1.9);
    this.yaw += wrapAngle(yaw - this.yaw) * turn;
    this.pitch += (pitch - this.pitch) * turn;
    this.dist += (goal.dist - this.dist) * soft(2.2);
    this.fresh = false;
  }

  // Eye position for the renderer.
  eye(out) {
    const c = cos(this.pitch) * this.dist;
    out.x = this.x + sin(this.yaw) * c;
    out.y = this.y + sin(this.pitch) * this.dist;
    out.z = this.z + cos(this.yaw) * c;
    return out;
  }
}
