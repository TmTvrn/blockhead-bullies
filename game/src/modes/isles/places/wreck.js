// The Wreck. Everything starts here and comes back here.
import { N } from '../../../game/course/kit.js';
import { disc } from '../../../game/course/solids.js';
import { hookAt } from '../../../pilot/words.js';

export const name = 'The Wreck';
export const works = 0.3;
export const zone = { x: 0, y: 3, z: -42, r: 14, pitch: 0.47, dist: 14.4, kill: 15 };

export function ground({ hang, knoll, solid, block, foe, trail, spring, crate, sign, bell, yarn, decor, hum, put, hook, swap, thing }) {
  hang('chain');
  solid('lawn', 0, 3, -42, disc(12.6, 28), 5.6, { round: true });
  bell(5.2, 3, -34.8, 3.2, -34.4, N, 'wreck');
  foe('bonk', 0, 3, -44.6, { sight: 8.4 });
  sign('punch', 'Let him miss first', -4, 3, -33.4, { r: 11, foe: 'bonk' });
  decor('stump', -9.6, 3, -37.4, 0.8);
  decor('bush', -4.4, 3, -51.6, 0.9);
  // The bow of the thing, stuck in the lawn. Three steps to the crow's nest.
  block('blue', 5.8, 4.6, -47.6, 4.6, 4, 3);
  block('red', 9, 6.2, -50.4, 3.8, 3.8, 4.6);
  block('gold', 5.6, 7.8, -52.6, 3.2, 3.2, 6.2);
  put('shooters', { x: 5.6, y: 8.6, z: -52.6 });
  crate(3.6, 3, -50.4);
  yarn(-6.6, 3, -47.4);

  // West: a hook, and a lawn underneath for whoever lets go too early.
  hang('crane');
  sign('grab', 'Grab the hook', -9.6, 3, -39.4, { r: 6.4, move: 'hook', count: 2 });
  hook(-21.6, 9.4, -42);
  trail(-14.6, 5, -42, -28.6, 5.4, -42, 5, -0.5);
  hang('root');
  knoll(-21.6, -6, -42, 5, 3.6);
  spring(-24.2, -6, -42.4, 12.6);
  spring(-19, -6, -42.4, 12.6);
  // Somebody fell off the wreck and nobody has noticed.
  hum(-21.6, -6, -44.6, { held: 'net', kind: 'anchor', secret: true, name: 'Moss', place: 2 });

  // East: the clap. Nothing under it, but the blocks are wide.
  hang('girder');
  sign('clap', 'Clap flips the blocks', 9.4, 3, -38.6, { r: 6.4, move: 'flip', count: 3 });
  for (let i = 0; i < 4; i++) swap(i % 2, 15.6 + i * 4.6, 3, -42, 3.6, 4.4);
  trail(17.9, 4.2, -42, 27.1, 4.2, -42, 3);

  // North: not yet.
  thing('bridge', 0, 0, -56.6, {
    after: 'rescue', yaw: N, skin: 'girder',
    parts: [[1.4, 4.4, 5, 4.6], [7.4, 6, 5, 4.6], [13.4, 7.6, 5, 4.6]],
  });
}

// ---- How the pilot gets through -----------------------------------------------

export const tour = [
  function* wreck(p) {
    p.mark('first bonk');
    yield* p.clear(0, -44.6, 6);
    p.mark('hook west');
    yield* p.walk(-9.4, -42);
    yield* p.hooks([hookAt(p, 0)], -36, -42);
    yield* p.clear(-39.6, -43.4, 6);
    p.mark('teeth');
    yield* p.walk(-38, -49.4);
    yield* p.cross(p.s.rails[0], -38, -55.8);
    yield* p.cross(p.s.rails[1], -38, -61);
    yield* p.walk(-38, -65.4);
    yield* p.leap(-36, -69.4, { early: 5 });
  },
];
