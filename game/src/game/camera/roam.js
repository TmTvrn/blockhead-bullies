// A camera for places without a line through them: it keeps one bearing,
// follows Pip, and leans towards whatever the place says matters.
import { mix } from '../../core/math.js';
import { Follow } from './follow.js';

const { hypot } = Math;
const FEEL = { yaw: 0, pitch: 0.5, dist: 13, kill: 10, lift: 0, hold: 2.3, lean: 0 };

export class Roam extends Follow {
  // zones: [{ x, y, z, r, ...feel }]. The nearest one sets the feel.
  constructor({ zones = [], ...feel } = {}) {
    super({ ...FEEL, ...feel });
    this.feel = { ...FEEL, ...feel };
    this.zones = zones;
    this.zone = 0;
    this.want = { ...this.feel, y: 0 };
  }

  find(h) {
    this.fresh = true;
    this.floor = h.y;
    this.pick(h, 0);
  }

  // Leaving a zone takes a clear step into the next one, so the view never
  // dithers on a border.
  pick(h, stay = 3) {
    const { zones, zone } = this;
    let near = Infinity;
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      const d = hypot(h.x - z.x, h.z - z.z, (h.y - (z.y ?? h.y)) * 1.5) - (z.r || 0) - (i === zone ? stay : 0);
      if (d >= near) continue;
      near = d;
      this.zone = i;
    }
  }

  tick(s, dt) {
    const { hero: h, boss } = s;
    const { goal } = this;
    const { state } = h;
    this.pick(h);
    const zone = this.zones[this.zone];
    const want = Object.assign(this.want, this.feel, zone);
    this.horizon(h, want.hold);
    want.y = zone?.y ?? this.floor;
    goal.x = h.x;
    goal.y = state === 'fall' ? this.y : this.floor + 1 + want.lift;
    goal.z = h.z;
    goal.dist = want.dist;
    goal.lean = want.lean;
    if (boss && !boss.dead && boss.awake) {
      this.both(h, boss);
      if (state !== 'fall') goal.y += boss.view?.lift || 0;
    } else if (zone && want.lean) {
      goal.x = mix(h.x, zone.x, want.lean);
      goal.z = mix(h.z, zone.z, want.lean);
    }
    if (state === 'fly') goal.dist += 4.5;
    if (state === 'sling') goal.dist += h.stretch * 2.2;
    this.glide(h, dt, want, undefined, state === 'zip' || state === 'fly');
  }
}
