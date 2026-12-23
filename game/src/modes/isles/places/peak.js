// Vanity Peak.
import { E } from '../../../game/course/kit.js';
import { disc, rect } from '../../../game/course/solids.js';
import { fightQueen } from '../../../pilot/bosses/queen.js';
import { foes } from '../../../pilot/words.js';

export const TOP = { x: 0, y: 9, z: -87 };

export const name = 'Vanity Peak';
export const works = 0.6;
export const zone = { ...TOP, r: 13, pitch: 0.5, dist: 15.6 };

export function ground({ hang, solid, foe, bell, yarn, crate, ring, decor }) {
  hang('chain');
  const { x, y, z } = TOP;
  solid('stone', x, y, z, disc(11.4, 32), 6, { round: true, role: 'arena' });
  bell(-5.4, y, z + 8, -3.6, z + 8.6, E, 'peak');
  foe('queen', x, y, z - 4, { duel: true, sight: 10.5 });
  yarn(7.6, y, z + 5);
  yarn(-8, y, z - 4);
  crate(8.4, y, z - 3.4);
  ring(x, y, z, 7.4, 8);
  // The rest of the ship, out of reach.
  hang('root');
  solid('red', -15.6, y + 4.6, z - 9, rect(6, 6), 12);
  solid('blue', 15.4, y + 3, z - 10, rect(6.4, 5.6), 11);
  decor('stump', 5.4, y, z + 8.4, 0.7);
}

// ---- How the pilot gets through -----------------------------------------------

export const tour = [
  function* peak(p) {
    p.mark('queen');
    const [boss] = foes(p, 'queen');
    yield* p.walk(0, -80);
    yield* fightQueen(p, boss);
    yield* p.until(() => p.s.status === 'win', 12, 'nobody cheered');
  },
];
