// Two under one lady. Out of reach up there. They are not.
import { ease } from '../../../core/math.js';
import { discharge, dismiss, enlist, up } from '../boings.js';

const { sin, cos, min, max } = Math;
const RIDE = 1.3;
const DROP = 9;

export class Litter {
  constructor(duel) {
    this.duel = duel;
    this.crew = [];
    // Everybody she ever sent for.
    this.all = [];
  }

  call(s) {
    const { q, floor } = this.duel;
    q.say(s, 'order', { power: 2 });
    q.go('point', 1.3);
    this.crew = [-1, 1].map((side) => {
      const at = this.seat(side);
      const one = enlist(s, at.x, floor + DROP, at.z, q.yaw);
      one.side = side;
      return one;
    });
    this.all.push(...this.crew);
  }

  seat(side) {
    const { q } = this.duel;
    return { x: q.x + cos(q.yaw) * side * 0.95, z: q.z - sin(q.yaw) * side * 0.95 };
  }

  tick(s, dt) {
    const { crew } = this;
    if (!crew.length) return;
    if (!crew.every(up)) {
      this.spill(s);
      return;
    }
    const { q, floor } = this.duel;
    const comes = q.phase === 'point';
    const high = comes ? max(0, 1 - q.p * 2.2) ** 2 * DROP : 0;
    for (const f of crew) {
      const { x, z } = this.seat(f.side);
      Object.assign(f, { x, y: floor + high, z, yaw: q.yaw, vx: 0, vz: 0, floor: null, ghost: comes });
      if (f.phase !== 'walk') f.go('walk', 1);
      f.move = 1;
    }
    q.ghost = true;
    const to = floor + (comes ? RIDE * ease(max(0, q.p - 0.5) * 2) : RIDE);
    q.y += (to - q.y) * min(1, dt * 12);
  }

  spill(s) {
    const { duel, crew } = this;
    const { q, floor } = duel;
    this.crew = [];
    for (const one of crew) discharge(s, one, 4);
    q.y = floor;
    q.ghost = false;
    q.say(s, 'gasp', { power: 2 });
    s.emit({ type: 'slam', kind: 'queen', x: q.x, y: floor, z: q.z, power: 1.4 });
    duel.daze(s);
  }

  // Whoever is still standing about goes home on foot.
  dismiss(s) {
    dismiss(s, this.all);
  }
}
