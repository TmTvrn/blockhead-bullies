// The Muncher. It eats roads. It is always just behind, it waits for nobody
// except somebody who has tripped, and it has never once looked where it goes.
import { mix } from '../../core/math.js';
import { Foe } from '../foes/foe.js';
import { Freight } from './freight.js';
import { farewell, stare } from '../camera/royalShots.js';
import { eject } from '../royals/helpers.js';

const { sin, abs, min, max, PI } = Math;
const TOP = 11.5;
const CREEP = 0.9;
const WIDE = 4.4;
// It never comes nearer than this to somebody who keeps moving.
const POLITE = 4.2;
const LAST = 9;

export class Muncher extends Foe {
  // `x` is its front teeth. `track` is [[x, height], ...] where the road
  // changes level, `to` where the road ends, `wake` how far Pip has to be.
  constructor(o) {
    super({
      kind: 'muncher', title: 'The Muncher', boss: true, big: true, hp: 1, r: 1, h: 5, weight: 99, pay: 24, ghost: true, yaw: PI / 2,
      to: 80, lead: 9, wake: 12, extra: { chew: 0, load: 0 },
    }, o);
    this.track ||= [[this.home.x, this.home.y]];
    this.freight = new Freight(o.hums);
    this.extra.load = o.hums?.length || 0;
    this.speed = 0;
    this.eaten = this.home.x;
    this.y = this.home.y - 14;
  }

  settle() {}

  stun() {}

  hit() {
    return null;
  }

  road(x) {
    const { track } = this;
    for (let i = track.length - 1; i > 0; i--) {
      const [a, low] = track[i - 1];
      const [b, high] = track[i];
      if (x >= b) return high;
      if (x > a) return mix(low, high, (x - a) / (b - a));
    }
    return track[0][1];
  }

  think(s, dt) {
    const h = s.hero;
    if (this.extra.load) this.freight.ride(s, 0, (i) => ({ x: this.x - 6.4 - 2 * i, y: this.y + 3.1, z: this.z + 3.3 }));
    if (!this.awake) {
      if (h.x < this.home.x + this.wake || h.x > this.to || abs(h.z - this.z) > 8 || abs(h.y - this.home.y) > 3) return;
      this.awake = true;
      this.hum = 'engine';
      this.go('roar', 2);
      s.emit({ type: 'engineOn', kind: 'muncher', x: this.x, y: this.home.y + 2, z: this.z });
      s.emit({ type: 'entrance', who: 'nut', kind: 'muncher', foe: this, title: 'The Muncher', sub: 'Nut and Bolt, road works', x: this.x, y: this.home.y + 3, z: this.z });
      return;
    }
    this[`on_${this.phase}`]?.(s, dt, h);
    this.extra.speed = this.speed;
  }

  // Up over the edge, front teeth first.
  on_roar(s) {
    const u = min(1, this.p / 0.45);
    this.y = this.home.y - 14 * (1 - u) ** 2;
    if (u >= 1 && !this.up) {
      this.up = true;
      s.emit({ type: 'slam', kind: 'muncher', x: this.x, y: this.home.y, z: this.z, power: 3 });
    }
    if (this.p >= 1) this.go('walk', 1);
  }

  on_walk(s, dt, h) {
    const down = h.state === 'dead' || h.state === 'fall' || h.hp <= 0;
    const gap = h.x - this.x;
    // Back on his feet behind it, or right in its mouth: that is no contest.
    if (!down && gap < -1.5) {
      this.x = max(this.home.x, h.x - this.lead);
      this.eaten = min(this.eaten, this.x);
      this.speed = 0;
    }
    // He has left the road for good, so it may have the rest of it.
    const gone = h.x > this.to + 1.5;
    const want = down ? 0 : gone ? TOP : max(CREEP, min(TOP, (gap - POLITE) * (gap > this.lead ? 3 : 2)));
    this.speed += (want - this.speed) * min(1, dt * 3);
    this.x = min(this.x + this.speed * dt, gone ? this.to : this.to - LAST);
    this.y = this.road(this.x);
    this.munch(s);
    // It keeps the look on its face for when he has time to see it.
    if (this.x >= this.to && h.state === 'ground') {
      this.speed = 0;
      this.hum = null;
      this.go('edge', 1.7);
      s.emit({ type: 'engineOff', kind: 'muncher', x: this.x, y: this.y + 2, z: this.z, moment: stare(this) });
      return;
    }
    if (down || h.x - this.x > 0.5 || h.x - this.x < -1.5 || abs(h.z - this.z) > WIDE || h.y > this.y + 4.4 || h.y < this.y - 1.5) return;
    if (s.blow(this, { at: { x: this.x - 2, y: h.y, z: h.z }, push: 15, clap: false }) !== 'hurt') return;
    // Spat out forwards. Nobody has to run back for his mistakes.
    this.speed = 0;
    this.go('spit', 1.5);
  }

  on_spit(s, dt, h) {
    if (this.p >= 1 || h.x - this.x > this.lead) this.go('walk', 1);
  }

  // Whatever is on the road is road.
  munch(s) {
    for (const f of s.foes) {
      if (f === this || f.dead || f.doomed || f.ghost || f.numb || f.x > this.x + 0.4 || f.x < this.x - 3 || abs(f.z - this.z) > WIDE || abs(f.y - this.y) > 3) continue;
      f.hit(s, { dmg: 9, big: true, kind: 'throw', friend: true, yaw: PI, x: f.x, y: f.y + 0.7, z: f.z, push: 9 });
    }
    if (this.x < this.eaten + 2.6) return;
    this.eaten = this.x;
    s.emit({ type: 'munch', kind: 'muncher', x: this.x, y: this.y, z: this.z, yaw: PI / 2, power: 1 });
  }

  // No more road. It looks down. It looks at us.
  on_edge(s) {
    if (this.p < 1) return;
    this.from = { x: this.x, y: this.y };
    const one = eject(s, { x: this.x - 4, y: this.y + 5, z: this.z }, 0, { x: -10, y: 30, z: -36 });
    this.freight.open(s, 0);
    this.extra.load = 0;
    this.extra.empty = true;
    s.kos++;
    s.emit({ type: 'bossKO', kind: 'muncher', x: this.x - 4, y: this.y + 3, z: this.z, yaw: PI / 2, power: 2, groundY: this.y, moment: farewell(one) });
    s.emit({ type: 'blastOff', who: 'trio', kind: 'muncher', x: this.x - 4, y: this.y + 5, z: this.z, power: 2 });
    s.emit({ type: 'muncherDown', kind: 'muncher', x: this.x, y: this.y, z: this.z });
    this.go('topple', 2.2);
  }

  on_topple() {
    const { from, p } = this;
    this.x = from.x + 5 * min(1, p * 2.5);
    this.y = from.y - 60 * max(0, p - 0.12) ** 2;
    this.extra.tip = min(1, p * 2) * 0.5 + 0.06 * sin(p * 20) * (1 - p);
    if (p >= 1) this.dead = true;
  }

  rig() {
    return this.phase;
  }
}
