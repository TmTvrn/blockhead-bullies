// What the three machines have in common. They wait until Pip is near, start
// with a roar, run on their own logic until they are finished, and then Nut and
// Bolt fly off and whoever hung underneath is free.
import { farewell } from '../camera/royalShots.js';
import { Foe } from '../foes/foe.js';
import { eject } from '../royals/nutAndBolt.js';
import { Freight } from './freight.js';

export class Machine extends Foe {
  // `engine` is what it hums with, `sub` the line under its name, `low` and
  // `high` how far up the engine and the two of them are.
  constructor(defaults, o) {
    super({ boss: true, big: true, weight: 99, engine: 'engine', low: 0, high: 0, ...defaults }, o);
    this.freight = new Freight(o.hums);
    this.extra.load = o.hums?.length || 0;
  }

  // Too heavy to be pushed, too stupid to be stunned.
  settle() {}

  stun() {}

  get hits() {
    return this.max - this.hp;
  }

  // Each of them says where its nets hang (`net`) and when it has seen enough
  // of Pip (`sees`). The rest is one `on_...` per phase.
  think(s, dt) {
    const h = s.hero;
    if (this.extra.load) this.freight.ride(s, this);
    if (this.awake) this[`on_${this.phase}`]?.(s, dt, h);
    else if (this.sees(h)) this.start(s);
  }

  // `y` is its floor, for whoever is not standing on it yet.
  start(s, time, y = this.y) {
    const { kind, title, sub, low, high, x, z } = this;
    this.awake = true;
    this.hum = this.engine;
    this.go('roar', time);
    s.emit({ type: 'engineOn', kind, x, y: y + low, z });
    s.emit({ type: 'entrance', who: 'nut', kind, foe: this, title, sub, x, y: y + high, z });
  }

  stopEngine(s, moment) {
    this.hum = null;
    s.emit({ type: 'engineOff', kind: this.kind, x: this.x, y: this.y + this.low, z: this.z, moment });
  }

  // One more dent.
  dent(s, at, yaw) {
    this.hp--;
    this.flash = 1;
    this.extra.hits = this.hits;
    s.emit({ type: 'hit', kind: this.kind, x: at.x, y: at.y, z: at.z, yaw, power: 3 });
  }

  // Whose fault that was.
  bicker(s, { x, y, z }) {
    s.emit({ type: 'bicker', kind: this.kind, who: 'nut', x, y, z });
  }

  haywire(s, time, up = 0) {
    this.ghost = true;
    this.go('haywire', time);
    s.emit({ type: 'haywire', kind: this.kind, x: this.x, y: this.y + up, z: this.z });
  }

  // Both of them out of the `seat` and off towards `way`. The camera and the
  // big bang are at the seat, or at `at`.
  abandon(s, seat, way, { turn = 0, nets = 0, yaw = this.yaw, at = seat, groundY } = {}) {
    const { kind } = this;
    const one = eject(s, seat, turn, way);
    s.kos++;
    this.freight.open(s, nets);
    this.extra.load = 0;
    this.extra.empty = true;
    s.emit({ type: 'bossKO', kind, x: at.x, y: at.y, z: at.z, yaw, power: 2, groundY, moment: farewell(one) });
    s.emit({ type: 'blastOff', who: 'trio', kind, x: seat.x, y: seat.y, z: seat.z, power: 2 });
  }

  rig() {
    return this.phase;
  }
}
