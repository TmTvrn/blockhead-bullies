// Sawtooth. Bram hangs at the far end.
import { E, W } from '../../../game/course/kit.js';
import { cableAt, foes, free } from '../../../pilot/words.js';

export const name = 'Sawtooth';
export const works = 0.4;
export const zone = { x: -38, y: 3, z: -56, r: 16, pitch: 0.48, dist: 14.4, kill: 15 };

export function ground({ hang, lawn, knoll, stone, foe, gem, trail, ring, crate, bell, yarn, rail, decor, hum, scene, hook, cable }) {
  hang('crane');
  lawn(-38, 3, -42, 16, 14, 5.4, 2.6);
  foe('saw', -39.6, 3, -43.4, { sight: 9.4 });
  crate(-44, 3, -37.6);
  crate(-32.4, 3, -46.8);
  decor('cone', -43.8, 3, -46.6, 0.9);
  ring(-39.6, 3, -43.4, 2.6, 6);
  // Two teeth across the way, out of step.
  hang('girder');
  stone(-38, 3, -58, 5.6, 18, 2.6, 0);
  rail([-42.6, -53.6], [-33.4, -53.6], 3, { period: 3 });
  rail([-42.6, -58.6], [-33.4, -58.6], 3, { period: 3, offset: 1.5 });
  for (let i = 0; i < 4; i++) gem(-38, 3, -51.2 - i * 4.8);
  hang('chain');
  lawn(-38, 4.4, -75.4, 18, 17, 5.6, 2.6);
  bell(-32.4, 4.4, -69.6, -34.4, -69.4, W, 'sawtooth');
  yarn(-44, 4.4, -70);
  scene('pinata', -38, 4.4, -77.4, {
    foes: [foe('bonk', -41.4, 4.4, -77.4, { yaw: E, sight: 8.6 }), foe('bonk', -34.6, 4.4, -77.4, { yaw: W, sight: 8.6 })],
    hums: [hum(-38, 5.8, -77.4, { held: 'hook', name: 'Bram', place: 2 })],
  });
  decor('tree', -44.4, 4.4, -80.4, 1);
  crate(-31.4, 4.4, -80.6);
  // One more hook, going nowhere you can see from the lawn.
  hang('prop');
  hook(-53.4, 11.6, -76);
  knoll(-66.6, 7, -76, 3.4, 3.4);
  hum(-67.4, 7, -77, { kind: 'conductor', secret: true, name: 'Reed', place: 2 });
  ring(-66.6, 7, -76, 1.8, 5);
  // Home in one ride.
  cable([[-30.6, 7.2, -73], [-25.6, 7.5, -66.6], [-19, 7, -56.6], [-9.6, 5.9, -47]]);
  trail(-25, 5, -65.6, -14, 4.4, -51.4, 5);
  // The mast line. All the way across to the Boiler, over the top of everything,
  // for whoever does not want to go home first.
  cable([[-38.6, 7.2, -82.4], [-29, 9.4, -78], [-14, 13.2, -67], [2, 14, -62.4], [18, 12, -65], [33.6, 6, -74]], { saws: [44], speed: 17 });
  foe('imp', -6, 11, -64.4, { sight: 0, quiet: true });
  trail(-26, 7.6, -75.8, -12, 11, -65.6, 4);
  trail(8, 11.6, -63, 26, 7, -69.4, 4);
}

// ---- How the pilot gets through -----------------------------------------------

export const tour = [
  function* sawtooth(p) {
    p.mark('pinata');
    yield* p.clear(-38, -77.4, 6);
    yield* p.until(free(p, 'Bram'), 3, 'Bram is not free');
    p.mark('cable home');
    yield* p.walk(-33.4, -73.4);
    yield* p.ride(cableAt(p, 0), -5, -42);
    p.mark('clap bridge');
    yield* p.walk(10, -42);
    yield* p.beatIs(0);
    yield* p.leap(15.6, -42);
    yield* p.flipTo(20.2, -42, 1);
    yield* p.flipTo(24.8, -42, 0);
    yield* p.flipTo(29.4, -42, 1);
    yield* p.leap(34.4, -41);
    p.mark('head cold');
    yield* p.clear(41, -45, 9);
    p.mark('two presses');
    yield* p.walk(40, -48);
    yield* p.under(foes(p, 'thud'));
    yield* p.walk(42.6, -69.4);
  },
];
