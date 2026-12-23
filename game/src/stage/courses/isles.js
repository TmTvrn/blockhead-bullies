// Crash Isles. One of the bullies' freighters came down here with three Hums
// in its hold. The wreck lies in the middle, one isle to the west is all hooks
// and saws, one to the east all claps and bangs, and the way up north only
// opens for somebody who has all three.
import { N, E, W, courseKit } from '../courseKit.js';
import { orbit, travel } from '../shots.js';
import { disc, rect } from '../solids.js';
import { legs } from './islesTour.js';

const { atan2 } = Math;
const TOP = { x: 0, y: 9, z: -87 };

export function buildIsles() {
  const kit = courseKit();
  const { course } = kit;
  course.start = { x: 0, y: 0, z: 8, yaw: N };
  course.marks.home = { ...course.start, bell: -1 };
  course.legs = legs;
  course.floor = -60;
  // Three free: the way up comes down, piece by piece.
  course.reveal = { shots: [travel({ time: 3.4, out: 0.8, hold: true, fov: 50, from: [-11, 9.4, -46], to: [-7.4, 8, -50.4], look: [1.5, 5.6, -63], lookTo: [0, 9, -78] })] };
  course.cheer = { shots: [orbit({ time: 5.2, hold: true, who: ({ hero }) => hero, r: 7.4, up: 1.7, lift: 1.1, from: -0.75, to: 0.4, fov: 44 })] };
  course.ring = { ...TOP, r: 9.6 };
  for (const build of [beach, wreck, sawtooth, boiler, peak]) build(kit);
  course.bells.forEach((b, i) => {
    course.marks[b.name] = { ...b.spawn, bell: i };
  });
  // North is up, nearly always. Each place only says how much of it he needs to see.
  const zones = [
    { x: 0, y: 0, z: -4, r: 17, pitch: 0.46, dist: 13.4 },
    { x: 0, y: 3, z: -42, r: 14, pitch: 0.47, dist: 14.4, kill: 15 },
    { x: -38, y: 3, z: -56, r: 16, pitch: 0.48, dist: 14.4, kill: 15 },
    { x: 39, y: 3, z: -43, r: 9, pitch: 0.49, dist: 14.4 },
    // From the side, or the presses stand in front of him.
    { x: 40, y: 3, z: -58, r: 9, yaw: 0.62, pitch: 0.48, dist: 14.4 },
    { x: 40, y: 3, z: -78, r: 11, pitch: 0.49, dist: 14.4 },
    { ...TOP, r: 13, pitch: 0.5, dist: 15.6 },
  ];
  course.roam = { yaw: 0, pitch: 0.47, dist: 14, kill: 11, hold: 2.6, zones };
  course.rules = { kind: 'rescue', need: 3, last: 'queen', places: ['Breaker Beach', 'The Wreck', 'Sawtooth', 'The Boiler', 'Vanity Peak'] };
  const act = { at: 0, sub: 'Crash Isles', warmth: 0.12, sky: 0 };
  course.acts = course.rules.places.map((title, i) => ({ ...act, title, works: [0, 0.3, 0.4, 0.7, 0.6][i] }));
  return course;
}

// ---- Breaker Beach. Fig is right there, and so are two who found him first --
function beach({ hang, knoll, block, foe, gem, trail, ring, spring, crate, sign, decor, hum, scene, put }) {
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

// ---- The Wreck. Everything starts here and comes back here ------------------
function wreck({ hang, knoll, solid, block, foe, trail, spring, crate, sign, bell, yarn, decor, hum, put, hook, swap, thing }) {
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
  sign('grab', 'Grab the hook', -9.6, 3, -39.4, { r: 6.4, count: 2 });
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
  sign('clap', 'Clap flips the blocks', 9.4, 3, -38.6, { r: 6.4, count: 3 });
  for (let i = 0; i < 4; i++) swap(i % 2, 15.6 + i * 4.6, 3, -42, 3.6, 4.4);
  trail(17.9, 4.2, -42, 27.1, 4.2, -42, 3);

  // North: not yet.
  thing('bridge', 0, 0, -56.6, {
    after: 'rescue', yaw: N, skin: 'girder',
    parts: [[1.4, 4.4, 5, 4.6], [7.4, 6, 5, 4.6], [13.4, 7.6, 5, 4.6]],
  });
}

// ---- Sawtooth. Bram hangs at the far end ------------------------------------
function sawtooth({ hang, lawn, knoll, stone, foe, gem, trail, ring, crate, bell, yarn, rail, decor, hum, scene, hook, cable }) {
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
  foe('rotor', -6, 11, -64.4, { sight: 0, quiet: true });
  trail(-26, 7.6, -75.8, -12, 11, -65.6, 4);
  trail(8, 11.6, -63, 26, 7, -69.4, 4);
}

// ---- The Boiler. Olive is behind the wall ------------------------------------
function boiler({ hang, stone, block, foe, gem, trail, crate, bell, yarn, sign, hum, gate, put, knoll }) {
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

// ---- Vanity Peak ------------------------------------------------------------
function peak({ hang, solid, foe, bell, yarn, crate, ring, decor }) {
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
