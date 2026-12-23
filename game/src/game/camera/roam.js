// A camera for places without a line through them: it keeps one bearing,
// follows Pip, and leans towards whatever the place says matters.
import { mix, wrapAngle } from '../../core/math.js';

const { sin, cos, hypot, exp, min, max } = Math;
const FEEL = { yaw: 0, pitch: 0.5, dist: 13, kill: 10, lift: 0, hold: 2.3, lean: 0 };

export class Roam {
  // zones: [{ x, y, z, r, ...feel }]. The nearest one sets the feel.
  constructor({ zones = [], ...feel } = {}) {
    this.feel = { ...FEEL, ...feel };
    this.zones = zones;
    this.zone = 0;
    this.spot = { i: 0, u: 0, s: 0 };
    this.want = { ...this.feel, y: 0 };
    this.fresh = true;
    Object.assign(this, { yaw: this.feel.yaw, pitch: this.feel.pitch, dist: this.feel.dist, x: 0, y: 0, z: 0, lead: { x: 0, z: 0 }, floor: 0 });
  }

  find(h) {
    this.fresh = true;
    this.floor = h.y;
    this.pick(h, 0);
  }

  // Leaving a zone takes a clear step into the next one, so the view never
  // dithers on a border.
  pick(h, stay = 3) {
    let best = -1;
    let near = Infinity;
    this.zones.forEach((z, i) => {
      const d = hypot(h.x - z.x, h.z - z.z, (h.y - (z.y ?? h.y)) * 1.5) - (z.r || 0) - (i === this.zone ? stay : 0);
      if (d < near) {
        near = d;
        best = i;
      }
    });
    if (best >= 0) this.zone = best;
  }

  tick(s, dt) {
    const h = s.hero;
    if (this.zones.length) this.pick(h);
    const zone = this.zones[this.zone];
    const want = Object.assign(this.want, this.feel, zone);
    const rest = h.state !== 'air' && h.state !== 'press' && h.state !== 'hurt' && h.state !== 'fall';
    if (rest) this.floor = h.y;
    else this.floor = max(h.y - want.hold, min(h.y + 0.9, this.floor));
    want.y = zone?.y ?? this.floor;
    const v = hypot(h.vx, h.vz);
    let tx = h.x;
    let tz = h.z;
    let { dist } = want;
    let tall = 0;
    const { boss } = s;
    if (boss && !boss.dead && boss.awake) {
      const share = boss.phase === 'last' ? 0.36 : 0.4;
      tx = mix(h.x, boss.x, share);
      tz = mix(h.z, boss.z, share);
      dist += min(5, hypot(h.x - boss.x, h.z - boss.z) * 0.24) + (boss.view?.dist || 0);
      tall = boss.view?.lift || 0;
    } else if (zone && want.lean) {
      tx = mix(h.x, zone.x, want.lean);
      tz = mix(h.z, zone.z, want.lean);
    }
    if (h.state === 'fly') dist += 4.5;
    if (h.state === 'sling') dist += h.stretch * 2.2;
    const ty = h.state === 'fall' ? this.y : this.floor + 1 + want.lift + tall;
    const soft = (rate) => (this.fresh ? 1 : 1 - exp(-rate * dt));
    this.lead.x += ((v > 1 ? h.vx * 0.26 : 0) - this.lead.x) * soft(2.4);
    this.lead.z += ((v > 1 ? h.vz * 0.26 : 0) - this.lead.z) * soft(2.4);
    const k = soft(h.state === 'zip' || h.state === 'fly' ? 12 : 8.5);
    this.x += (tx + this.lead.x * (1 - want.lean) - this.x) * k;
    this.z += (tz + this.lead.z * (1 - want.lean) - this.z) * k;
    this.y += (ty - this.y) * soft(rest ? 5 : 7);
    this.yaw += wrapAngle(want.yaw - this.yaw) * soft(1.9);
    this.pitch += (want.pitch - this.pitch) * soft(1.9);
    this.dist += (dist - this.dist) * soft(2.2);
    this.fresh = false;
  }

  eye(out) {
    const c = cos(this.pitch) * this.dist;
    out.x = this.x + sin(this.yaw) * c;
    out.y = this.y + sin(this.pitch) * this.dist;
    out.z = this.z + cos(this.yaw) * c;
    return out;
  }
}
