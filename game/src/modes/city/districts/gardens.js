// Glass Gardens. Everything pretty goes in a jar.
import { W } from '../../../game/course/kit.js';
import { bounce, cableAt, fetch } from '../../../pilot/words.js';

const { atan2 } = Math;

export const name = 'Glass Gardens';
export const hums = ['Lark', 'Ivy', 'Rue', 'Poe'];
export const works = 0.2;
export const zone = { x: -50, y: 8, z: -58, r: 18, pitch: 0.48, dist: 14.8, kill: 14 };

export function ground({ hang, lawn, knoll, foe, gem, trail, spring, crate, bell, sign, yarn, decor, hum, scene, cable, gate, put, ring }) {
  hang('chain');
  lawn(-48, 8, -54, 21, 21, 6.4, 3);
  bell(-41.4, 8, -47, -43.4, -46.4, W, 'gardens');
  hum(-55.4, 8, -47.8, { held: 'jar' });
  scene('trampoline', -48.6, 8, -56, {
    foes: [foe('boing', -50, 8, -56, { sight: 8 }), foe('boing', -47, 8, -56, { sight: 8 })], hums: [hum(-48.6, 8, -56, { held: 'scene', kind: 'large' })],
  });
  foe('achoo', -41.4, 8, -61.4, { sight: 12, yaw: -0.5 });
  sign('clap', 'Clap to catch it', -44.6, 8, -48.6, { r: 6.4, foe: 'achoo' });
  decor('blossom', -56.6, 8, -52.6, 1.1);
  decor('flowers', -40.6, 8, -53.6, 1);
  decor('tree', -56, 8, -61.6, 1.1);
  yarn(-54, 8, -45.6);
  // Up through the greenhouses.
  spring(-52.6, 8, -62.2, 6.2);
  lawn(-53, 12.2, -69, 7.4, 6.4, 4, 1.4);
  foe('bonk', -53.4, 12.2, -70, { sight: 5 });
  spring(-50.6, 12.2, -70.6, 6.4);
  knoll(-44.4, 16.6, -74.6, 3, 3.4);
  hum(-44, 16.6, -75.2, { held: 'jar', kind: 'dancer' });
  put('shooters', { x: -45.8, y: 17.4, z: -73.4 });
  trail(-52.6, 10, -63.6, -52.8, 13.4, -66, 3);
  ring(-50.6, 16.4, -70.6, 0.9, 4);
  // One gardener got away.
  hang('root');
  knoll(-69.4, 9, -52, 3, 3.6);
  hum(-70, 9, -52.8, { kind: 'knitter', secret: true });
  gem(-61.6, 9.4, -52.6);
  gem(-64, 9.8, -52.4);
  crate(-67.6, 9, -53.4);
  // The Skyway. Past the Court, close enough to wave.
  cable([[-39, 10.8, -57.4], [-25, 13.8, -55.6], [0, 17.2, -52], [25, 14, -55.6], [40.6, 11.1, -57.4]], { speed: 17, saws: [27, 52] });
  foe('imp', -13, 18.4, -56, { sight: 13 });
  foe('imp', 13, 18.4, -56, { sight: 13 });
  trail(-32, 10.4, -56.4, -8, 14.4, -52.8, 6);
  trail(8, 14.4, -52.8, 32, 10.4, -56.4, 6);
  gate(-41, 8, -51.4, atan2(37, 55), { x: -4, y: 0, z: 3.6 }, { arc: 11, time: 2.6 });
}

// ---- How the pilot gets through -----------------------------------------------

export const tour = [
  function* gardens(p) {
    yield* p.clear(-48.5, -56, 9);
    yield* fetch(p, 'Ivy');
    yield* fetch(p, 'Lark');
    p.mark('head cold');
    yield* p.clear(-41.4, -61.4, 5);
    p.mark('up the greenhouses');
    yield* bounce(p, -52.6, -62.2, -53.4, -68.4, true);
    yield* p.clear(-53.4, -70, 5);
    yield* bounce(p, -50.6, -70.6, -45, -74, true);
    yield* fetch(p, 'Rue');
    p.mark('one got away');
    yield* p.leap(-49, -61);
    yield* p.walk(-57, -52);
    yield* p.leap(-68.8, -52, { up: true });
    yield* fetch(p, 'Poe');
    yield* p.leap(-56.4, -52, { up: true });
    p.mark('skyway');
    yield* p.walk(-41, -57);
    yield* p.ride(cableAt(p, 2), 44, -56);
    p.mark('mill');
    yield* p.walk(43.4, -47.4);
  },
];
