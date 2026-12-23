// How he leaves: through the royal box, which takes her along, and off over the
// horizon. The crown was never his size and stays behind.
import { mix } from '../../../core/math.js';
import { farewell } from '../../camera/royalShots.js';

const { sin, min, PI } = Math;
// The part of it that ends in her lap.
const NEAR = 0.17;

export class Flight {
  constructor(king) {
    const { x, z, home, scale, lady: q } = king;
    this.king = king;
    this.time = 2.5;
    this.safe = this.time + 1;
    this.from = { x, y: home.y, z };
    this.to = q ? { x: q.x, y: q.y + 1.2, z: q.z + 1.6 } : { x, y: home.y + 1.2, z: z - 8 };
    this.size = scale;
    this.moment = farewell(king);
  }

  // Sitting in what is left of her box.
  get caught() {
    return false;
  }

  tick(s) {
    const { king, to } = this;
    const { p, home, lady: q } = king;
    if (p < NEAR) {
      this.toHer(p / NEAR);
      return;
    }
    if (q && q.phase !== 'gone') {
      q.sweep(s);
      s.emit({ type: 'blastOff', who: 'king', kind: 'king', x: to.x, y: to.y, z: to.z, power: 2 });
    }
    // Past the castle, not into it. Shrinking does the last three hundred metres.
    const u = (p - NEAR) / (1 - NEAR);
    this.away(u, { x: -34, y: 33, z: -3 }, 1 - 0.9 * u ** 0.6);
    if (p < 1) return;
    s.emit({ type: 'twinkle', who: 'king', x: king.x, y: king.y, z: king.z, power: 2, groundY: home.y });
    king.dead = true;
    if (q) q.dead = true;
    if ((s.course.rules?.kind || 'journey') === 'journey') this.dropCrown(s);
  }

  toHer(p) {
    const { king, from, to } = this;
    const u = min(1, p);
    king.yaw = 0;
    king.x = mix(from.x, to.x, u);
    king.y = mix(from.y, to.y, u) + 1.4 * sin(PI * u);
    king.z = mix(from.z, to.z, u);
  }

  // Together at last. `k` is how big they still are.
  away(u, way, k) {
    const { king, to, size } = this;
    const { lady: q } = king;
    king.yaw = 0;
    king.x = to.x + way.x * u;
    king.y = to.y + way.y * u ** 0.8;
    king.z = to.z + way.z * u;
    king.scale = size * k;
    if (q) Object.assign(q, { x: king.x + 0.6 * k, y: king.y + 1.9 * k, z: king.z - 1.7 * k, yaw: king.age * 6, scale: q.size * k });
  }

  dropCrown(s) {
    const { home } = this.king;
    s.crownFalls({ x: home.x, y: home.y + 7, z: home.z - 6 });
  }
}
