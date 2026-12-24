// Up, over, and down where Pip was. One ring for every round he has lost.
import { ease, hop, mix } from '../../../core/math.js';
import { inDisc } from '../../foes/base/reach.js';

const { sin, cos, min, max } = Math;

export const leap = {
  begin(king, s, quick) {
    king.tell(s, 0.62 / quick, 'slam');
  },
  wind(king, s, dt, h) {
    king.turn(king.toward(h), 6, dt);
    if (king.p < 1) return;
    const a = king.toward(h);
    const d = min(8, max(1.4, king.gap(h)));
    king.leap = { x: king.x, z: king.z, tx: king.x + sin(a) * d, tz: king.z + cos(a) * d };
    king.go('leap', 0.86);
    king.mode = 'leap';
    s.emit({ type: 'jump', kind: 'king', x: king.x, y: king.y, z: king.z });
  },
  mark(king, m) {
    m.disc(king.leap.tx, king.home.y, king.leap.tz, 2.5, { p: king.p, locked: king.p > 0.5, left: king.time - king.age });
  },
};

const ring = (king, s) => s.wave(king.x, king.y, king.z, 14, 8.6, king);

export const leapStates = {
  leap(king, s, dt, h) {
    const l = king.leap;
    if (king.p < 0.5) {
      // He steers while he rises, then commits.
      const k = min(1, dt * 5);
      l.tx = mix(l.tx, h.x, k);
      l.tz = mix(l.tz, h.z, k);
    }
    const u = ease(king.p);
    king.x = mix(l.x, l.tx, u);
    king.z = mix(l.z, l.tz, u);
    king.y = king.home.y + 4.6 * hop(king.p) ** 0.8;
    if (king.settle()) {
      l.tx = king.x;
      l.tz = king.z;
    }
    if (king.p < 1) return;
    king.y = king.home.y;
    s.emit({ type: 'slam', kind: 'king', x: king.x, y: king.y, z: king.z, power: 3 });
    king.rings = king.round;
    king.go('slam', 0.34 + 0.5 * (king.rings - 1));
    if (inDisc(h, king.x, king.y, king.z, 2.4) && s.blow(king, { push: 11 }) === 'caught') return;
    ring(king, s);
    king.rings--;
  },
  slam(king, s) {
    const done = king.round - king.rings;
    if (king.rings > 0 && king.age > 0.5 * done) {
      ring(king, s);
      s.emit({ type: 'wave', x: king.x, y: king.y, z: king.z, power: done });
      king.rings--;
    }
    if (king.p >= 1) king.go('recover', king.round === 1 ? 1.7 : 1.3);
  },
};
