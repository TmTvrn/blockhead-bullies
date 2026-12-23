// Crown Court. Nut and Bolt are waiting.
import { E } from '../../../game/course/kit.js';
import { disc } from '../../../game/course/solids.js';
import { fightCrane } from '../../../pilot/bosses/crane.js';
import { foes } from '../../../pilot/words.js';

export const COURT = { x: 0, y: 14, z: -78 };

export const name = 'Crown Court';
export const hums = ['Min', 'Sec', 'Tick', 'Tock'];
export const works = 0.6;
export const zone = { ...COURT, r: 17, pitch: 0.46, dist: 16, kill: 12 };

export function ground({ hang, solid, knoll, foe, gem, bell, yarn, crate, ring, hum, spring, decor, cable, hook, trail }) {
  const { x, y, z } = COURT;
  hang('chain');
  solid('stone', x, y, z, disc(15.4, 34), 6, { round: true, role: 'arena' });
  bell(-6, y, z + 12, -4.2, z + 12.4, E, 'court');
  foe('crane', x, y, z, { fall: { x: -20, z: -30 }, hums: [hum(x, y, z - 4, { held: 'net' }).id] });
  hum(11, y, z - 6.4, { held: 'box' });
  yarn(-11, y, z + 2);
  yarn(11.4, y, z + 3);
  crate(-10.4, y, z - 6.6);
  ring(x, y, z, 8.4, 8);
  decor('bush', 9.6, y, z + 9, 0.8);
  // The quick way: a line from the tower to a balcony under the Court. Whoever
  // lets go of the Skyway above it lands there as well. The last hook only
  // comes down with the stair.
  cable([[13.4, 11.4, -24.6], [12, 11.6, -34], [9.6, 12.2, -43.4]]);
  hang('root');
  knoll(9, 9.4, -47, 3.4, 3.4);
  gem(9, 9.4, -47);
  hang('crane');
  hook(7, 18, -57, { after: 'rescue' });
  trail(8.2, 13, -52, 6, 16, -61.4, 3, 0.4);
  // Two on the battlements.
  spring(-11.6, y, z - 3, 8.6);
  hang('prop');
  knoll(-18.6, y + 6.4, z - 7, 2.8, 3);
  hum(-19, y + 6.4, z - 7.6, { held: 'jar', kind: 'waiter' });
  hang('root');
  knoll(20.6, y - 4.2, z + 4, 3, 3);
  spring(20.2, y - 4.2, z + 2.8, 8.4);
  hum(21.4, y - 4.2, z + 5, { kind: 'conductor', secret: true });
  gem(16.8, y - 0.4, z + 3.6);
}

// ---- How the pilot gets through -----------------------------------------------

export const tour = [
  function* court(p) {
    p.mark('nut and bolt');
    const [boss] = foes(p, 'crane');
    yield* fightCrane(p, boss);
    yield* p.until(() => boss.dead, 12, 'the crane still stands');
    p.mark('battlements');
    yield* p.until(() => p.s.status === 'win', 20, 'nobody cheered');
  },
];
