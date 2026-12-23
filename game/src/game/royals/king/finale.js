// The end of the fortress, seen from the four who are leaving it. Only where
// there is a hill to wake up. Everything runs on FINALE, so the hill, the hat
// and the sound can keep the same time without asking.
import { FINALE as F } from '../../beats.js';
import { goodbye, smile } from '../../camera/royalShots.js';
import { Helper } from '../nutAndBolt.js';
import { Flight } from './flight.js';

const { min } = Math;
// Up and to the west. Nothing of the building is that way.
const WAY = { x: -46, y: 72, z: 22 };
const SHRINK = 0.9;
const SEATS = { nut: { x: 2.4, z: 0.8 }, bolt: { x: 1.4, z: -0.8 } };

const BEATS = [
  [F.bump, (s, { king, crew }, q) => {
    q.do(s, 'scold');
    // They heard that. They would like to know who pays for it.
    for (const [kind, at] of Object.entries(SEATS)) {
      const one = new Helper({ kind, x: q.x + at.x, y: q.y, z: q.z + at.z, yaw: -0.3 });
      one.boss = true;
      one.go('bicker', F.sneeze);
      crew.push(one);
      s.foes.push(one);
    }
    s.emit({ type: 'bump', who: 'king', x: king.x, y: king.y, z: king.z, power: 2 });
  }],
  [F.chains, (s, flight, q) => {
    q.do(s, 'aghast');
    s.emit({ type: 'chainsOff', x: q.x, y: q.y, z: q.z, power: 2 });
  }],
  [F.stir, (s, { king }) => s.emit({ type: 'oomStir', finale: true, x: king.x, y: king.y, z: king.z, power: 2 })],
  [F.sneeze, (s, { king, crew }, q) => {
    s.emit({ type: 'oomWake', finale: true, x: q.x, y: q.y, z: q.z, power: 3 });
    s.emit({ type: 'blastOff', who: 'all', kind: 'king', x: king.x, y: king.y, z: king.z, power: 3 });
    q.sweep(s);
    for (const one of crew) one.launch({ x: WAY.x - one.x + king.x, y: WAY.y, z: WAY.z }, F.twinkle - F.sneeze);
  }],
  ...F.ho.map((at, i) => [at, (s, flight, q) => s.emit({ type: 'ho', who: 'queen', kind: 'queen', x: q.x, y: q.y, z: q.z, power: 3 - i, far: true })]),
  [F.squeak, (s, flight, q) => s.emit({ type: 'squeak', who: 'queen', kind: 'queen', x: q.x, y: q.y, z: q.z, power: 1 })],
];

export class Finale extends Flight {
  constructor(king, s) {
    super(king);
    const { lady: q } = king;
    this.time = F.twinkle;
    this.safe = F.crown;
    this.oom = s.course.oom;
    // Waist deep through the floor of the box, so she can be seen shouting at him.
    this.to = { x: q.x - 1.5, y: q.y - 1.5, z: q.z + 1.2 };
    this.beat = 0;
    this.crew = [];
    this.moment = goodbye(king, this.oom);
    s.finale = { from: s.time };
  }

  get caught() {
    const { age } = this.king;
    return age > F.bump && age < F.sneeze;
  }

  tick(s) {
    const { king, crew } = this;
    const { age, home, lady: q } = king;
    while (this.beat < BEATS.length && age >= BEATS[this.beat][0]) BEATS[this.beat++][1](s, this, q);
    if (age < F.sneeze) {
      this.toHer(age / F.bump);
      return;
    }
    const u = min(1, (age - F.sneeze) / (F.twinkle - F.sneeze));
    this.away(u, WAY, 1 - SHRINK * u ** 1.3);
    if (u < 1) return;
    s.emit({ type: 'twinkle', who: 'all', x: king.x, y: king.y, z: king.z, power: 3, groundY: home.y });
    king.dead = q.dead = true;
    for (const one of crew) one.dead = true;
    s.later(F.smile - F.twinkle, () => s.emit({ type: 'oomSmile', x: home.x, y: home.y, z: home.z, moment: smile(this.oom) }));
    this.dropCrown(s);
  }
}
