// Breaker Beach. Fig is right there, and so are two who found him first.
import { E, W } from '../../../game/course/kit.js';
import { free } from '../../../pilot/words.js';

export const name = 'Breaker Beach';
export const works = 0;
export const zone = { x: 0, y: 0, z: -4, r: 17, pitch: 0.46, dist: 13.4 };

export function ground({ hang, knoll, block, foe, gem, trail, ring, spring, crate, sign, decor, hum, scene, put }) {
  hang('root');
  knoll(0, 0, 0, 14, 6);
  trail(0, 0, 4.4, 0, 0, -0.6, 3);
  sign('jump', 'Jump', 4.4, 0, 4, { r: 5 });
  sign('punch', 'Throw a punch', -4.6, 0, -1.4, { r: 6 });
  scene('keepaway', 0, 0, -6.4, {
    foes: [foe('boing', -3.8, 0, -6.4, { yaw: E }), foe('boing', 3.8, 0, -6.4, { yaw: W })], hums: [hum(0, 0, -6.4, { held: 'scene', name: 'Fig', place: 0 })],
  });
  decor('blossom', -10, 0, 3, 1.1);
  decor('flowers', 9.6, 0, 5.4, 1);
  decor('rock', 6.4, 0, 9, 0.7);
  crate(-8.6, 0, 6.4);
  crate(-9.6, 0, 4.6);
  // Flotsam. Somebody asleep on it makes the first trampoline.
  block('blue', 9.6, 1.5, -4.4, 4, 4, 2.4);
  block('red', 11.4, 5.4, -8.8, 3.4, 3.4, 6);
  foe('boing', 9.6, 1.5, -4.4, { sleep: true });
  put('shooters', { x: 11.4, y: 6.2, z: -8.8 });
  gem(9.8, 5.4, -5.6);
  gem(10.4, 6.6, -6.8);
  // Three steps over to the wreck, and a spring for whoever misses one.
  knoll(-2, 1, -19, 2.4, 3.4);
  knoll(2.2, 2, -24.6, 2.2, 3.4);
  gem(-2, 1, -19);
  gem(2.2, 2, -24.6);
  knoll(5.4, -4.4, -19.4, 3, 3);
  spring(5.4, -4.4, -19.4, 8.4);
  ring(5.4, -1.4, -19.4, 1.2, 4);
}

// ---- How the pilot gets through -----------------------------------------------

export const tour = [
  function* home(p) {
    p.mark('keep-away');
    yield* p.wait(0.4);
    yield* p.clear(0, -6.4, 7);
    yield* p.until(free(p, 'Fig'), 3, 'Fig is not free');
    p.mark('stepping stones');
    yield* p.walk(-1, -10);
    yield* p.leap(-2, -19);
    yield* p.leap(2.2, -24.6);
    yield* p.leap(1, -32);
    yield* p.walk(3, -34.6);
  },
];
