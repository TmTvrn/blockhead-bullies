// Hush Harbor. Quiet, except for the cranes.
import { E } from '../../../game/course/kit.js';
import { rect } from '../../../game/course/solids.js';
import { bounce, cableAt, fetch, hookAt } from '../../../pilot/words.js';

const { atan2 } = Math;

export const name = 'Hush Harbor';
export const hums = ['Finn', 'Pearl', 'Echo', 'Skiff'];
export const works = 0.5;
export const zone = { x: 58, y: 3, z: -11, r: 17, pitch: 0.47, dist: 14.4, kill: 13 };

export function ground({ hang, solid, knoll, foe, gem, trail, spring, crate, bell, yarn, hum, scene, hook, gate }) {
  hang('crane');
  solid('grate', 58, 3, -10, rect(20, 16, 0), 2.4);
  bell(51.4, 3, -4.4, 53.4, -4, E, 'harbor');
  hum(65.6, 3, -4.6, { held: 'net' });
  scene('tea', 59, 3, -10.6, {
    r: 8, foes: [foe('achoo', 59, 3, -10.6, { sight: 9 }), foe('boing', 61, 3, -10.6, { sight: 9 })], hums: [hum(60, 3, -10.6, { held: 'scene' })],
  });
  foe('yoink', 52.6, 3, -13, { sight: 7 });
  crate(66, 3, -16);
  crate(64.4, 3, -16.4);
  yarn(50, 3, -9);
  // The crow's nest.
  hook(76, 10, -14);
  hang('prop');
  knoll(89, 7, -16, 3, 3.4);
  hum(89.6, 7, -16.8, { held: 'net', kind: 'dancer' });
  trail(70, 5.4, -13, 83.6, 6.6, -15.2, 4, -0.4);
  // Nobody looks under a harbour.
  hang('root');
  knoll(50.6, -3, 0.8, 3, 3);
  spring(50.8, -3, -0.7, 8.8);
  hum(49.6, -3, 2, { kind: 'hider', secret: true });
  gem(50.8, 1, -0.8);
  gate(50.6, 3, -6.4, atan2(-44.6, 8.2), { x: 6, y: 0, z: 1.8 }, { arc: 8, time: 2 });
}

// ---- How the pilot gets through -----------------------------------------------

export const tour = [
  function* harbor(p) {
    yield* p.clear(57, -11, 8);
    yield* fetch(p, 'Pearl');
    yield* fetch(p, 'Finn');
    p.mark('nobody looks under a harbour');
    yield* p.walk(50.6, -3);
    yield* p.leap(50, 1.4);
    yield* fetch(p, 'Skiff');
    yield* bounce(p, 50.8, -0.7, 52, -6);
    p.mark('crow’s nest');
    yield* p.walk(64, -12.6);
    yield* p.hooks([hookAt(p, 2)], 88, -15.6, { up: true });
    yield* fetch(p, 'Echo');
    p.mark('sling home');
    yield* p.hooks([hookAt(p, 2)], 63, -11, { up: true });
    yield* p.sling(p.s.gates[3]);
    p.mark('up the middle');
    yield* p.until(() => p.s.won.rescue, 4, 'the way never opened');
    yield* p.wait(1.6);
    yield* p.walk(-8.4, -9.6);
    yield* p.leap(-9.6, -14.4, { early: 3.4 });
    yield* p.leap(-4, -19, { early: 4 });
    yield* p.walk(5.6, -20.6);
    yield* p.leap(9.8, -20.6, { early: 3.6 });
    yield* p.leap(14.2, -17.6, { early: 3.8 });
    yield* p.leap(15, -21.8, { early: 3.6 });
    yield* p.ride(cableAt(p, 4), 9, -47.4);
    yield* p.hooks([hookAt(p, 3)], 3, -67, { up: true });
    yield* p.walk(-4, -66);
  },
];
