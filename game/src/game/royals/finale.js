// The end of the fortress, seen from the four who are leaving it. Only where
// there is a hill to wake up. Everything runs on FINALE, so the hill, the hat
// and the sound can keep the same time without asking.
import { mix } from '../../core/math.js';
import { FINALE as F } from '../beats.js';
import { goodbye, smile } from '../camera/royalShots.js';
import { Helper } from './helpers.js';

const { sin, min, PI } = Math;
// Up and to the west. Nothing of the building is that way.
const WAY = { x: -46, y: 72, z: 22 };
const SHRINK = 0.9;

export function startFinale(s, king) {
  const q = king.lady;
  king.exit = { beat: 0, crew: [] };
  // Waist deep through the floor of the box, so she can be seen shouting at him.
  Object.assign(king.fled, { tx: q.x - 1.5, ty: q.y - 1.5, tz: q.z + 1.2 });
  s.finale = { from: s.time };
  s.hero.inv = F.crown;
  king.go('blast', F.twinkle);
  return goodbye(king, s.course.oom);
}

const BEATS = [
  [F.bump, (s, king, q) => {
    q.do(s, 'scold');
    // They heard that. They would like to know who pays for it.
    for (const kind of ['nut', 'bolt']) {
      const one = new Helper({ kind, x: q.x + (kind === 'nut' ? 2.4 : 1.4), y: q.y, z: q.z + (kind === 'nut' ? 0.8 : -0.8), yaw: -0.3 });
      one.boss = true;
      one.go('bicker', F.sneeze);
      king.exit.crew.push(one);
      s.foes.push(one);
    }
    s.emit({ type: 'bump', who: 'king', x: king.x, y: king.y, z: king.z, power: 2 });
  }],
  [F.chains, (s, king, q) => {
    q.do(s, 'aghast');
    s.emit({ type: 'chainsOff', x: q.x, y: q.y, z: q.z, power: 2 });
  }],
  [F.stir, (s, king) => s.emit({ type: 'oomStir', finale: true, x: king.x, y: king.y, z: king.z, power: 2 })],
  [F.sneeze, (s, king, q) => {
    s.emit({ type: 'oomWake', finale: true, x: q.x, y: q.y, z: q.z, power: 3 });
    s.emit({ type: 'blastOff', who: 'all', kind: 'king', x: king.x, y: king.y, z: king.z, power: 3 });
    q.sweep(s);
    for (const one of king.exit.crew) one.launch({ x: WAY.x - one.x + king.x, y: WAY.y, z: WAY.z }, F.twinkle - F.sneeze);
  }],
  ...F.ho.map((at, i) => [at, (s, king, q) => s.emit({ type: 'ho', who: 'queen', kind: 'queen', x: q.x, y: q.y, z: q.z, power: 3 - i, far: true })]),
  [F.squeak, (s, king, q) => s.emit({ type: 'squeak', who: 'queen', kind: 'queen', x: q.x, y: q.y, z: q.z, power: 1 })],
];

export function tickFinale(s, king) {
  const { x, y, z, tx, ty, tz, size } = king.fled;
  const { age, home, exit, lady: q } = king;
  king.yaw = 0;
  while (exit.beat < BEATS.length && age >= BEATS[exit.beat][0]) BEATS[exit.beat++][1](s, king, q);
  if (age < F.sneeze) {
    const u = min(1, age / F.bump);
    king.x = mix(x, tx, u);
    king.y = mix(y, ty, u) + 1.4 * sin(PI * u);
    king.z = mix(z, tz, u);
    return;
  }
  const u = min(1, (age - F.sneeze) / (F.twinkle - F.sneeze));
  const k = 1 - SHRINK * u ** 1.3;
  king.x = tx + WAY.x * u;
  king.y = ty + WAY.y * u ** 0.8;
  king.z = tz + WAY.z * u;
  king.scale = size * k;
  Object.assign(q, { x: king.x + 0.6 * k, y: king.y + 1.9 * k, z: king.z - 1.7 * k, yaw: age * 6, scale: q.size * k });
  if (u < 1) return;
  s.emit({ type: 'twinkle', who: 'all', x: king.x, y: king.y, z: king.z, power: 3, groundY: home.y });
  king.dead = q.dead = true;
  for (const one of exit.crew) one.dead = true;
  s.later(F.smile - F.twinkle, () => s.emit({ type: 'oomSmile', x: home.x, y: home.y, z: home.z, moment: smile(s.course.oom) }));
  s.crownFalls({ x: home.x, y: home.y + 7, z: home.z - 6 });
}
