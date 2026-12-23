// Spindle Mill. Everything that turns.
import { E } from '../../../game/course/kit.js';
import { breach, cableAt, fetch } from '../../../pilot/words.js';

const { atan2 } = Math;

export const name = 'Spindle Mill';
export const hums = ['Zip', 'Patch', 'Gus', 'Wren'];
export const works = 0.9;
export const zone = { x: 49, y: 8, z: -60, r: 18, pitch: 0.48, dist: 14.6, kill: 14 };

export function ground({ hang, stone, block, knoll, foe, gem, trail, crate, bell, yarn, rail, hum, scene, gate, mover, put, cable }) {
  hang('scaffold');
  stone(49, 8, -54, 22, 18, 4.4, 1);
  bell(41.6, 8, -47.4, 43.4, -46.8, E, 'mill');
  hum(57.4, 8, -47.8, { held: 'net' });
  scene('gang', 50, 8, -53, {
    r: 8, foes: [foe('saw', 50, 8, -53, { sight: 8 })],
    hums: [hum(47.4, 8, -53, { held: 'scene' }), hum(46.2, 8, -53, { held: 'scene' })],
  });
  foe('conk', 56, 8, -57.4, { sight: 9 });
  crate(39.6, 8, -60.6);
  yarn(39.8, 8, -52);
  // Out between the teeth.
  hang('girder');
  stone(54, 8, -73, 4.8, 20.4, 3, 0);
  rail([49.6, -68], [58.4, -68], 8, { period: 2.8 });
  rail([49.6, -73.4], [58.4, -73.4], 8, { period: 2.8, offset: 1.4 });
  rail([49.6, -78.8], [58.4, -78.8], 8, { period: 2.8 });
  trail(54, 8, -65.6, 54, 8, -81.4, 5);
  hang('prop');
  knoll(54, 8.8, -87.4, 3.6, 3.4);
  put('shooters', { x: 55.6, y: 9.6, z: -88.6 });
  crate(52, 8.8, -88.6);
  // The strongroom, and the key to it, which is round and ticking.
  hang('scaffold');
  stone(42, 8, -67.4, 8, 9, 4.4, 0);
  block('blue', 37.4, 11.6, -67.4, 1.6, 9, 8);
  block('gold', 46.6, 11.6, -67.4, 1.6, 9, 8);
  block('red', 42, 11.6, -72.6, 10.8, 1.6, 8);
  put('walls', { x: 42, y: 8, z: -63.6, w: 7.8, h: 4.2, d: 0.9, yaw: 0 });
  foe('bomb', 44.4, 8, -58.4, { again: true, sight: 6.4 });
  hum(42, 8, -68, { held: 'box', kind: 'anchor', secret: true });
  // Down to the harbour on two lifts that never meet.
  mover(56, 7.4, -41, 4.4, 4.4, [[56, 7.4, -41], [56, 5.6, -31]], 2.8);
  stone(56, 4.4, -24.6, 6, 6, 3, 0.6);
  gem(56, 7.4, -39);
  gem(56, 5.8, -31);
  // Or with the freight, which does not wait for anybody.
  cable([[57.6, 10.8, -46.6], [61.6, 10, -40], [64.4, 8, -30], [62.6, 5.9, -19]], { saws: [13] });
  foe('imp', 63.4, 7.2, -27.4, { sight: 0, quiet: true });
  trail(62.6, 8.4, -36.6, 64, 5.4, -25, 4);
  gate(40.6, 8, -56.4, atan2(-36.6, 60), { x: 4, y: 0, z: 3.6 }, { arc: 11, time: 2.6 });
}

// ---- How the pilot gets through -----------------------------------------------

export const tour = [
  function* mill(p) {
    yield* p.clear(50, -53, 7);
    yield* fetch(p, 'Patch');
    yield* fetch(p, 'Gus');
    yield* fetch(p, 'Zip');
    p.mark('wrecking ball');
    yield* p.clear(56, -57.4, 5);
    p.mark('strongroom');
    yield* breach(p, p.s.walls[0], 42, -58.6);
    yield* p.walk(42, -62);
    yield* fetch(p, 'Wren');
    yield* p.walk(42, -60);
    p.mark('with the freight');
    yield* p.walk(55.4, -49);
    yield* p.ride(cableAt(p, 3), 60, -15);
    p.mark('harbor');
    yield* p.walk(53.4, -5);
  },
];
