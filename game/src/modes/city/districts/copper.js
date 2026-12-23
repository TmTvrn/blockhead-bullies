// Copper Line. The cable car depot.
import { W } from '../../../game/course/kit.js';
import { rect } from '../../../game/course/solids.js';
import { bounce, cableAt, fetch } from '../../../pilot/words.js';

const { atan2 } = Math;

export const name = 'Copper Line';
export const hums = ['Dot', 'Cleo', 'Nico', 'Rye'];
export const works = 0.7;
export const zone = { x: -57, y: 3, z: -11, r: 16, pitch: 0.47, dist: 14.4, kill: 13 };

export function ground({ hang, solid, knoll, foe, gem, trail, spring, crate, bell, yarn, decor, hum, scene, cable, gate, put }) {
  hang('girder');
  solid('stone', -57, 3, -9, rect(18, 15, 1.6), 3.6);
  bell(-50.4, 3, -5, -52, -4, W, 'copper');
  hum(-64, 3, -4.4, { held: 'net' });
  scene('peg', -57.6, 3, -10.4, {
    foes: [foe('bonk', -57.6, 3, -12.4, { sight: 8.4 })], hums: [hum(-57.6, 3, -10.4, { held: 'scene' })],
  });
  foe('saw', -62.6, 3, -8, { sight: 7 });
  crate(-64.4, 3, -14.4);
  yarn(-50, 3, -13.6);
  decor('stump', -63.6, 3, -3.4, 0.6);
  // North, over the rooftops. Halfway up somebody lives next to the line.
  cable([[-61.4, 5.8, -14.6], [-65.6, 7.8, -25], [-63, 10.4, -38], [-55, 11.4, -46.4]]);
  trail(-64, 4.4, -20, -63.6, 8, -36, 5);
  hang('prop');
  knoll(-75.4, 6.8, -28, 2.8, 3);
  hum(-76, 6.8, -28.6, { held: 'jar', kind: 'waiter' });
  gem(-70.4, 7.6, -27.4);
  gem(-73, 7.8, -27.8);
  // On foot it takes longer.
  hang('chain');
  knoll(-50.4, 4.6, -20.4, 2.7, 3.2);
  knoll(-53.6, 6.2, -27.6, 2.7, 3.2);
  knoll(-49.4, 7.4, -35, 2.8, 3.2);
  foe('boing', -49.4, 7.4, -35, { sight: 6 });
  gem(-50.4, 4.6, -20.4);
  gem(-53.6, 6.2, -27.6);
  // Under the depot, where the noise is not so bad.
  knoll(-47.4, -2.8, -3.4, 2.9, 3);
  spring(-47.2, -2.8, -4.4, 8.6);
  hum(-46.8, -2.8, -2.4, { kind: 'conductor', secret: true });
  gem(-47.3, 1.4, -4.6);
  gate(-51, 3, -8.6, atan2(46, 10.4), { x: -5, y: 0, z: 1.8 }, { arc: 8, time: 2 });
  put('shooters', { x: -75.4, y: 7.6, z: -26.4 });
}

// ---- How the pilot gets through -----------------------------------------------

export const tour = [
  function* copper(p) {
    yield* p.clear(-57.6, -10, 9);
    yield* fetch(p, 'Cleo');
    yield* fetch(p, 'Dot');
    p.mark('under the depot');
    yield* p.walk(-50, -3.4);
    yield* p.leap(-47, -2.6);
    yield* fetch(p, 'Rye');
    yield* bounce(p, -47.2, -4.4, -53, -5);
    p.mark('the line north');
    yield* p.walk(-60, -14);
    yield* p.ride(cableAt(p, 1), -75, -28, { off: 14, up: true });
    yield* fetch(p, 'Nico');
    p.mark('back on the line');
    yield* p.walk(-73.6, -27.6);
    yield* p.ride(cableAt(p, 1), -52, -50);
    p.mark('gardens');
    yield* p.walk(-43.4, -47.4);
  },
];
