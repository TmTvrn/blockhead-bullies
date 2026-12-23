// Nut and Bolt. They drive what they build and they build it badly. Between
// jobs they stand around, and at the end of every job they fly.
import { mix } from '../../core/math.js';
import { Foe } from '../foes/foe.js';

const { sin, cos } = Math;
const SIZE = { nut: { r: 0.8, h: 2 }, bolt: { r: 0.5, h: 2.7 } };

export class Helper extends Foe {
  constructor(o) {
    super({ title: o.kind === 'nut' ? 'Nut' : 'Bolt', ...SIZE[o.kind], sight: 12, pay: 0, ghost: true, fixed: true }, o);
  }

  get numb() {
    return true;
  }

  settle() {}

  // `off` is where he ends up, seen from where he starts.
  launch(off, time) {
    this.off = off;
    this.from = { x: this.x, y: this.y, z: this.z, scale: this.scale };
    this.boss = true;
    this.go('gone', time);
  }

  think(s) {
    if (this.phase !== 'gone') {
      if (this.p >= 1) this.go(this.phase === 'bicker' ? 'idle' : 'bicker', this.phase === 'bicker' ? 3.5 : 2.6);
      return;
    }
    const { p, off, from } = this;
    this.x = from.x + off.x * p;
    this.y = from.y + off.y * p ** 0.8;
    this.z = from.z + off.z * p;
    this.scale = from.scale * (1 - 0.86 * p ** 0.8);
    this.yaw = this.age * (this.kind === 'nut' ? 5 : -7);
    if (p < 1) return;
    this.dead = true;
    if (this.last) s.emit({ type: 'twinkle', who: 'trio', x: this.x, y: this.y, z: this.z, power: 1 });
  }

  rig() {
    return this.phase === 'gone' ? 'panic' : this.phase;
  }
}

// Both of them out of one seat. Hands back the first, for the camera.
export function eject(s, at, yaw, off, time = 2.4) {
  const pair = ['nut', 'bolt'].map((kind, i) => {
    const side = i ? 0.9 : -0.9;
    const one = new Helper({ kind, x: at.x + cos(yaw) * side, y: at.y, z: at.z - sin(yaw) * side, yaw });
    one.last = i === 1;
    one.launch({ x: off.x + mix(-1.4, 1.4, i), y: off.y + i * 1.5, z: off.z }, time);
    s.foes.push(one);
    return one;
  });
  return pair[0];
}
