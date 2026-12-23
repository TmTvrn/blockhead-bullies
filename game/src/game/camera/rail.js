// A camera on rails. The course carries a line from the first lawn to the last
// arena, and every point on it says how the view should feel there. Pip is
// free. The camera only follows how far along he is.
import { mix, wrapAngle } from '../../core/math.js';
import { SWING } from '../tuning.js';

const { sin, cos, hypot, exp, min, max } = Math;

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
    for (const k of ['pitch', 'dist', 'kill', 'lift', 'hold']) out[k] = mix(a[k], b[k], u);
    return out;
  }
}

export class Camera {
  constructor(rail) {
    this.rail = rail;
    this.spot = { i: 0, u: 0, s: 0 };
    this.want = {};
    this.fresh = true;
    Object.assign(this, { yaw: 0, pitch: 0.6, dist: 13, x: 0, y: 0, z: 0, lead: { x: 0, z: 0 }, floor: 0 });
  }

  // Looks for Pip anywhere on the line. Used after a respawn or a restart.
  find(h) {
    this.rail.project(h.x, h.y, h.z, 0, this.spot, Infinity);
    this.fresh = true;
  }

  tick(s, dt) {
    const h = s.hero;
    this.rail.project(h.x, h.y, h.z, this.spot.i, this.spot, h.state === 'fly' ? 4 : 2);
    const want = this.rail.sample(this.spot.i, this.spot.u, this.want);
    const { boss } = s;
    const duel = boss && !boss.dead && boss.awake;
    const v = hypot(h.vx, h.vz);
    const ahead = h.state === 'fly' ? 0.12 : h.state === 'cable' ? 0.42 : h.state === 'swing' ? 0.12 : 0.26;
    const lx = v > 1 ? h.vx * ahead : 0;
    const lz = v > 1 ? h.vz * ahead : 0;
    // Hold the horizon while he hops. Follow once he lands somewhere new.
    const rest = h.state !== 'air' && h.state !== 'press' && h.state !== 'hurt' && h.state !== 'fall';
    if (rest) this.floor = h.y;
    else this.floor = max(h.y - want.hold, min(h.y + 0.9, this.floor));
    // The pendulum moves, the horizon does not.
    if (h.state === 'swing') this.floor = h.swing.hook.y - SWING.yarn;
    let tx = h.x;
    let tz = h.z;
    let ty = this.floor + 1 + want.lift;
    let { dist } = want;
    if (duel) {
      // Both of them, always. Never lower the lens for a hop.
      // For the last sling it leans towards Pip, who backs away down the screen.
      const share = boss.phase === 'last' ? 0.36 : 0.4;
      tx = mix(h.x, boss.x, share);
      tz = mix(h.z, boss.z, share);
      ty = boss.home.y + 1.5 + want.lift + (boss.view?.lift || 0);
      dist += min(5, hypot(h.x - boss.x, h.z - boss.z) * 0.24) + (boss.view?.dist || 0);
    }
    if (h.state === 'fall') ty = this.y;
    if (h.state === 'fly') dist += 4.5;
    if (h.state === 'cable') dist += 2.4;
    // A little air when he is really moving.
    dist += 1.1 * s.flow;
    if (h.state === 'sling') dist += h.stretch * (h.gate.duel ? -2.5 : 2.2);
    const soft = (rate) => (this.fresh ? 1 : 1 - exp(-rate * dt));
    this.lead.x += (lx - this.lead.x) * soft(2.4);
    this.lead.z += (lz - this.lead.z) * soft(2.4);
    const k = soft(h.state === 'zip' || h.state === 'fly' || h.state === 'cable' ? 12 : 8.5);
    this.x += (tx + this.lead.x - this.x) * k;
    this.z += (tz + this.lead.z - this.z) * k;
    this.y += (ty - this.y) * soft(rest ? 5 : 7);
    this.yaw += wrapAngle(want.yaw - this.yaw) * soft(1.9);
    this.pitch += (want.pitch - this.pitch) * soft(1.9);
    this.dist += (dist - this.dist) * soft(2.2);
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
