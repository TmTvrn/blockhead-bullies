// Loose sponges to carry (hands), soak (under a running tap, or in his hands under it) and throw.
//   { x, y, z, w 0..1 wet, mine: he had it in his hands   mode: 'loose' 'held' 'flown' 'throat' 'eaten' 'air', yaw, squash, hold }
import { floorAt } from '../../../../game/src/game/course/solids.js';
import { pickUp } from '../../../../game/src/game/hero/carry.js';
import { PIT } from './places.js';

const { hypot, min, max, abs } = Math;
// How far from the middle one can lie, and how long one is in the air when it is spat out.
const EDGE = PIT.floor - 0.7;
const SPAT = 0.95;
const under = {};

class Block {
  constructor(L, i, x, z, w) {
    this.L = L;
    this.i = i;
    this.x = this.hx = x;
    this.y = PIT.y;
    this.z = this.hz = z;
    this.w = w;
    this.mode = 'loose';
    this.yaw = i;
    this.vx = this.vy = this.vz = 0;
    this.squash = this.gone = this.pulled = this.t = 0;
    this.from = { x: 0, y: 0, z: 0 };
    this.to = { x: 0, z: 0 };
    this.hold = {
      kind: 'block',
      range: 2.5,
      cone: 1.35,
      x,
      y: PIT.y + 0.5,
      z,
      off: false,
      take: (s) => this.lift(s),
    };
  }

  lift(s) {
    this.mode = 'held';
    this.mine = true;
    this.hold.off = true;
    pickUp(s, { kind: 'block', foe: this, wide: 0.5 }, this);
    this.L.emit('haul', { kind: 'block', x: this.x, y: this.y, z: this.z });
  }

  // The ground shakes and reaches it in so many seconds.
  shake(time) {
    this.L.later(time, () => {
      if (this.mode === 'loose' || (this.mode === 'held' && this.L.s.hero.state !== 'air')) this.wring();
    });
  }

  spit(from, to) {
    this.mode = 'air';
    this.t = 0;
    Object.assign(this.from, from);
    Object.assign(this.to, to);
  }

  wring() {
    this.squash = 1;
    if (this.w < 0.15) return;
    const { x, z, w: n } = this;
    const y = this.y + 0.5;
    this.w = 0;
    this.L.emit('squirt', { x, y, z, from: { x, y, z }, to: null, yaw: this.yaw, n, time: 0.45 });
  }

  ground() {
    return floorAt(this.L.solids, this.x, this.z, this.y + 0.3, 0.1, 0.2, under)?.y ?? PIT.y;
  }

  tick(dt, boss) {
    const { hold } = this;
    this.squash = max(0, this.squash - dt * 2.5);
    this.pulled = max(0, this.pulled - dt);
    // Before somebody who has given up fists stay fists.
    hold.off = this.mode !== 'loose' || (boss.over && hypot(this.x - boss.x, this.z - boss.z) < 5);
    if (this.mode === 'held' && this.L.s.hero.carry?.foe !== this) this.leaveHands();
    if (this.mode === 'flown') this.fly(dt);
    else if (this.mode === 'loose') this.lie(dt);
    else if (this.mode === 'air') this.arc(dt);
    else if (this.mode === 'eaten') this.comeBack(dt, boss);
    hold.x = this.x;
    hold.y = this.y + 0.5;
    hold.z = this.z;
  }

  shot() {
    return this.L.s.shots.find((o) => o.foe === this);
  }

  leaveHands() {
    if (this.shot()) {
      this.mode = 'flown';
      return;
    }
    this.mode = 'loose';
    this.vy = 2;
    this.vx = this.vz = 0;
  }

  // Thrown: the shot carries it. Without a target it falls and tumbles on.
  fly(dt) {
    const f = this.shot();
    if (!f || f.dead) {
      const h = this.L.s.hero;
      this.mode = 'loose';
      this.vx = (h.x - this.x) * 0.2;
      this.vz = (h.z - this.z) * 0.2;
      this.vy = 3;
      return;
    }
    if (!f.target) {
      f.vy -= 24 * dt;
      const y = this.ground();
      if (f.y < y + 0.5) {
        f.dead = true;
        this.y = y;
        this.vx = f.vx * 0.25;
        this.vz = f.vz * 0.25;
        this.vy = 2.5;
        this.mode = 'loose';
      }
    }
    this.yaw += dt * 9;
  }

  // Loose: it falls, hops once and slides, but never out over the edge.
  lie(dt) {
    this.vy -= 30 * dt;
    this.y += this.vy * dt;
    const slower = max(0, 1 - dt * 4);
    const y = this.ground();
    this.vx *= slower;
    this.vz *= slower;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    if (this.y <= y) {
      if (this.vy < -5) {
        this.squash = min(1, -this.vy / 12);
        this.L.emit('squish', { x: this.x, y, z: this.z, power: 0.5 });
      }
      this.y = y;
      const hop = -this.vy * 0.25;
      this.vy = hop > 1.4 ? hop : 0;
    }
    const d = hypot(this.x - PIT.x, this.z - PIT.z);
    if (d > EDGE) {
      this.x = PIT.x + ((this.x - PIT.x) / d) * EDGE;
      this.z = PIT.z + ((this.z - PIT.z) / d) * EDGE;
    }
  }

  // Spat out, in a high arc: whoever is in its way gets a knock.
  arc(dt) {
    const { from, to } = this;
    const { s } = this.L;
    const h = s.hero;
    this.t += dt;
    const u = min(1, this.t / SPAT);
    this.x = from.x + (to.x - from.x) * u;
    this.z = from.z + (to.z - from.z) * u;
    this.y = from.y + (PIT.y - from.y) * u + 4 * 3.2 * u * (1 - u);
    this.yaw += dt * 7;
    if (hypot(h.x - this.x, h.z - this.z) < 0.9 && abs(h.y + 0.6 - this.y) < 0.9 && u > 0.3)
      s.blow(this, { push: 6, clap: false });
    if (u < 1) return;
    this.mode = 'loose';
    this.vy = 3;
    this.squash = 1;
  }

  // What he has eaten comes back dry, from above: the pit is full of lost sponges.
  comeBack(dt, boss) {
    this.gone += dt;
    if (boss.beaten || this.gone <= 3.2) return;
    this.mode = 'loose';
    this.x = this.hx;
    this.y = PIT.y + 9;
    this.z = this.hz;
    this.w = this.vx = this.vy = this.vz = 0;
  }
}

export function looseBlocks(k) {
  return [
    [41.6, -100.2, 1],
    [45.4, -96.2, 0],
    [53.2, -96.6, 0],
    [51.6, -91.2, 0],
  ].map(([x, z, w], i) => new Block(k.L, i, x, z, w));
}

// Which block is under the tap, and how high the water meets it.
function look({ under: spot }, blocks) {
  spot.b = null;
  spot.solid.top = PIT.y;
  for (const b of blocks)
    if ((b.mode === 'loose' || b.mode === 'held') && hypot(b.x - spot.x, b.z - spot.z) < 0.95) {
      spot.b = b;
      spot.solid.top = b.y + (b.mode === 'held' ? 0.5 : 0.95);
    }
}

export function tickBlocks(k, { blocks, taps, valves, soft, boss }) {
  const pad = soft.target;
  k.thing({
    view: 'blocks',
    at: { x: PIT.x, y: PIT.y, z: PIT.z },
    range: 40,
    list: blocks,
    taps,
    before(_, dt) {
      // With a sponge overhead he aims at the one who is hungry, at nothing else.
      const full = !!k.L.s.hero.carry;
      for (const [valve, target] of valves) valve.target = full ? null : target;
      soft.target = full ? null : pad;
      for (const t of taps) look(t, blocks);
      for (const b of blocks) b.tick(dt, boss);
    },
    marks(m) {
      for (const b of blocks)
        if (b.mode === 'air') m.disc(b.to.x, PIT.y, b.to.z, 1, { p: min(1, b.t / SPAT), locked: true });
    },
  });
  for (const b of blocks) k.thing({ at: b, range: 40, hold: b.hold });
}
