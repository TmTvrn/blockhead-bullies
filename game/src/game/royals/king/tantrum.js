// Flat on his tummy, and the whole ring has to jump. Then a good cry.
import { POUND } from '../../beats.js';
import { inDisc } from '../../foes/base/reach.js';

const { sin, cos } = Math;

export const tantrum = {
  begin(king, s) {
    king.mode = 'tantrum';
    king.pounds = 0;
    king.go('tantrum', king.round === 3 ? 3.7 : 4.2);
    s.emit({ type: 'tantrum', who: 'king', kind: 'king', x: king.x, y: king.y, z: king.z, power: king.round });
  },
};

export const tantrumStates = {
  tantrum(king, s, dt, h) {
    if (king.pounds < POUND.count && king.p >= (king.pounds + POUND.at) / POUND.count) {
      king.pounds++;
      const x = king.x + sin(king.yaw) * 1.6;
      const z = king.z + cos(king.yaw) * 1.6;
      s.emit({ type: 'slam', kind: 'king', x, y: king.y, z, power: 2 });
      if (inDisc(h, x, king.y, z, 2.6)) s.blow(king, { push: 10, clap: false });
      s.wave(x, king.y, z, 14, 8.6, king);
    }
    if (king.p < 1) return;
    king.go('sob', 2.6);
    s.emit({ type: 'cry', who: 'king', kind: 'king', x: king.x, y: king.y + 1, z: king.z });
    s.cheer('ooh', 1.6);
  },
  sob(king) {
    if (king.p >= 1) king.go('walk', 0.4);
  },
};
