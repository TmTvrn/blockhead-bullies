// The Boiler. Olive is behind the wall.
import { W } from '../../../game/course/kit.js';
import { breach, free } from '../../../pilot/words.js';

const { atan2 } = Math;

export const name = 'The Boiler';
export const works = 0.7;
// From the side, or the presses stand in front of him.
export const zone = { x: 38, y: 3, z: -58, r: 17, yaw: 0.45, pitch: 0.49, dist: 14.4 };

export function ground({ hang, stone, block, foe, gem, trail, crate, bell, yarn, sign, hum, gate, put, knoll }) {
  hang('scaffold');
  stone(40, 3, -42, 16.6, 14, 4, 0.8);
  foe('achoo', 45.4, 3, -45.6, { yaw: -0.9, sight: 13 });
  foe('boing', 38, 3, -44.4, { sight: 8 });
  sign('clap', 'Clap to catch it', 34.4, 3, -37, { r: 8, foe: 'achoo' });
  block('blue', 41.4, 4.5, -38.4, 3, 2.4, 1.6);
  crate(46.6, 3, -37.2);
  // Under the presses. They keep time.
  hang('girder');
  stone(40, 3, -58, 4.8, 18.4, 3, 0);
  foe('thud', 40, 3, -53.4, { cycle: 3.4, lift: 3.3, rests: 0.8 });
  foe('thud', 40, 3, -59.4, { cycle: 3.4, offset: -0.71, lift: 3.3, rests: 0.8 });
  for (let i = 0; i < 3; i++) gem(40, 3, -50.6 - i * 5.8);
  hang('scaffold');
  stone(40, 3, -75.6, 18, 17, 4, 0.8);
  bell(46, 3, -69.8, 44, -69.6, W, 'boiler');
  yarn(33.6, 3, -69.8);
  foe('bomb', 35.6, 3, -77, { again: true, sight: 7 });
  foe('bomb', 44.4, 3, -77, { again: true, sight: 7 });
  foe('blockade', 40, 3, -79, { sight: 8.4 });
  // The vault.
  stone(40, 3, -88, 7, 8, 4, 0);
  block('blue', 35.5, 6.6, -88, 2, 8, 6.8);
  block('red', 44.5, 6.6, -88, 2, 8, 6.8);
  block('gold', 40, 6.6, -92.8, 11, 1.8, 6.8);
  put('walls', { x: 40, y: 3, z: -84.2, w: 7, h: 4.4, d: 0.9, yaw: 0 });
  hum(40, 3, -88, { held: 'box', name: 'Olive', place: 3 });
  crate(42, 3, -90);
  // On the roof of it, somebody who came for the view.
  hum(44.5, 6.6, -88.4, { kind: 'dancer', secret: true, name: 'Pim', place: 3 });
  knoll(51.6, 4.8, -84, 2.2, 3);
  gem(51.6, 4.8, -84);
  // And back in one shot.
  sign('sling', 'Stretch, then let go', 35.4, 3, -72.4, { r: 4.6 });
  gate(33.4, 3, -74.6, atan2(-31.4, 31), { x: 2, y: 3, z: -43.6 }, { arc: 10, time: 2.2 });
  trail(27, 10, -68.4, 9, 10, -50.6, 4, 2);
}

// ---- How the pilot gets through -----------------------------------------------

export const tour = [
  function* boiler(p) {
    const { s } = p;
    p.mark('doorman');
    yield* p.clear(40, -79, 3);
    p.mark('the vault');
    yield* breach(p, s.walls[0], 40, -80.4, { near: 5.2 });
    yield* p.walk(40, -85.4);
    yield* p.until(() => {
      p.to(40, -88, 0.3);
      p.keys.hand = s.time % 0.4 < 0.01;
      return free(p, 'Olive')();
    }, 6, 'Olive is not free');
    p.mark('sling home');
    yield* p.walk(40, -80);
    yield* p.sling(s.gates[0]);
    p.mark('up');
    yield* p.until(() => s.won.rescue, 4, 'the way never opened');
    yield* p.wait(1.4);
    yield* p.walk(0, -52.6);
    yield* p.leap(0, -58);
    yield* p.leap(0, -64);
    yield* p.leap(0, -70);
    yield* p.leap(0, -78);
  },
];
