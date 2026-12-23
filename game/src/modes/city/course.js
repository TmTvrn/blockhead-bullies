// Bully City. They are building themselves a town out of everything they took.
// Six districts, four Hums in each, and no right order. The market square lies
// in the middle, running cables and hooks lead round the outside, and up the
// middle there is a stair that only comes down for somebody with friends.
import { N, E, W, courseKit } from '../../game/course/kit.js';
import { orbit, travel } from '../../game/camera/shots.js';
import { disc, rect } from '../../game/course/solids.js';
import { legs } from './tour.js';
import { DISTRICTS } from './names.js';

const { atan2 } = Math;
const COURT = { x: 0, y: 14, z: -78 };
const NEED = 14;

export function buildCity() {
  const kit = courseKit();
  const { course } = kit;
  course.start = { x: 0, y: 0, z: 9, yaw: N };
  course.marks.home = { ...course.start, bell: -1 };
  course.legs = legs;
  course.floor = -60;
  course.ring = { ...COURT, r: 11.6 };
  // Who lives where. Every street hands its people out in this order.
  const people = DISTRICTS.map((d, place) => {
    const names = [...d.hums];
    return (x, y, z, more) => kit.hum(x, y, z, { name: names.shift(), place, ...more });
  });
  [alley, copper, gardens, mill, harbor, court].forEach((build, i) => build({ ...kit, hum: people[i] }));
  skyline(kit);
  course.bells.forEach((b, i) => {
    course.marks[b.name] = { ...b.spawn, bell: i };
  });
  const zones = [
    { x: 0, y: 0, z: -7, r: 19, pitch: 0.47, dist: 14.8, kill: 13 },
    { x: -57, y: 3, z: -11, r: 16, pitch: 0.47, dist: 14.4, kill: 13 },
    { x: -50, y: 8, z: -58, r: 18, pitch: 0.48, dist: 14.8, kill: 14 },
    { x: 49, y: 8, z: -60, r: 18, pitch: 0.48, dist: 14.6, kill: 14 },
    { x: 58, y: 3, z: -11, r: 17, pitch: 0.47, dist: 14.4, kill: 13 },
    { ...COURT, r: 17, pitch: 0.46, dist: 16, kill: 12 },
  ];
  course.roam = { yaw: 0, pitch: 0.47, dist: 14.4, kill: 13, hold: 2.6, zones };
  course.rules = { kind: 'rescue', need: NEED, last: 'crane', places: DISTRICTS.map((d) => d.name) };
  // Six places at night, and the same six on the morning after.
  const works = [0.5, 0.7, 0.2, 0.9, 0.5, 0.6];
  const page = (more) => DISTRICTS.map((d, i) => ({ at: 0, title: d.name, sub: 'Bully City', works: works[i], ...more }));
  course.acts = [...page({ look: 'keep', warmth: 0.6, sky: 0.8 }), ...page({ look: 'meadow', sub: 'Good morning', warmth: 0.1, sky: 0 })];
  course.dawn = DISTRICTS.length;
  course.reveal = { shots: [travel({ time: 3.6, out: 0.8, hold: true, fov: 52, from: [-15, 13, -13], to: [-11, 15, -18], look: [1, 5, -38], lookTo: [0, 13, -66] })] };
  course.cheer = { shots: [orbit({ time: 5.2, hold: true, who: ({ hero }) => hero, r: 8.4, up: 2, lift: 1.2, from: -0.8, to: 0.35, fov: 46 })] };
  return course;
}

// ---- Alarm Alley. The market square, with a foreman on a ladder in it -------
function alley({ hang, solid, block, knoll, foe, gem, trail, ring, spring, crate, bell, sign, yarn, decor, hum, scene, hook, cable, thing, put }) {
  hang('scaffold');
  solid('stone', 0, 0, 0, disc(13.6, 30), 4, { round: true });
  bell(-6, 0, 5.4, -4, 6.4, N, 'alley');
  trail(0, 0, 5.4, 0, 0, 0.6, 3);
  foe('oi', 0, 0, -7.4, { sight: 11 });
  foe('boing', -4.4, 0, -5.4, { sight: 9 });
  foe('boing', 4.4, 0, -5.4, { sight: 9 });
  hum(-9, 0, -4.6, { held: 'box' });
  crate(9.4, 0, 2.6);
  crate(8.4, 0, 4.6);
  yarn(9.6, 0, -2);
  ring(0, 0, 0, 3, 6);
  // The site office, and the hat that is always a little too high.
  block('blue', -9.6, 1.6, -14.4, 4, 4, 5);
  block('red', 0, 3.2, -19.4, 15, 9, 6);
  scene('hat', -1.6, 3.2, -19.6, {
    foes: [foe('blockade', -1.6, 3.2, -19.6, { sight: 8 })], hums: [hum(-1.6, 3.2, -18.2, { held: 'scene' })],
  });
  crate(-6, 3.2, -21.6);
  // Up the tower next door.
  block('gold', 9.8, 5, -20.6, 3.8, 3.8, 9);
  block('red', 14.2, 6.8, -17.6, 3.6, 3.6, 12);
  block('blue', 15.4, 8.6, -22.6, 5, 5, 14);
  hum(15.4, 8.6, -23.2, { held: 'net', kind: 'painter' });
  put('shooters', { x: 14.2, y: 7.6, z: -17.6 });
  gem(9.8, 5, -20.6);
  // Fell off the back of a lorry.
  knoll(-17.6, -4.4, 2.6, 3, 3);
  spring(-17.6, -4.4, 1.4, 8.2);
  hum(-18.6, -4.4, 3.4, { kind: 'sandwich', secret: true });
  gem(-14.6, -0.4, 2.8);
  gem(-15.8, -2, 2.8);
  decor('bush', -10.4, 0, 6.6, 0.8);

  // West by cable, east by hook.
  sign('grab', 'Grab the cable', -10.4, 0, 0.6, { r: 6, count: 1 });
  cable([[-12.2, 2.8, -2.4], [-22, 4.8, -4.2], [-36, 6.4, -7.4], [-48.2, 5.9, -9]], { saws: [21] });
  foe('imp', -31, 7.4, -9.8, { sight: 12 });
  trail(-18, 2.4, -3.6, -40, 4.4, -8, 6, 0.3);
  hang('crane');
  sign('grab', 'Grab the hook', 10.6, 0, -6.4, { r: 6, count: 1 });
  hook(21.6, 7.6, -3.4);
  hook(37.4, 9, -6.4, { path: [[34.4, 9, -5.8], [41, 9, -7]], period: 2.6 });
  trail(15, 2.2, -2.6, 28.6, 3, -4.6, 4, -0.5);
  // The way up. Five steps, each on its own chains.
  thing('bridge', 0, 3.2, -23.9, {
    after: 'rescue', yaw: N, skin: 'girder',
    parts: [[5.2, 1.9, 5.4, 5], [12.2, 3.8, 5.4, 5], [19.2, 5.7, 5.4, 5], [26.2, 7.6, 5.4, 5], [33.2, 9.4, 5.4, 5]],
  });
}

// ---- Copper Line. The cable car depot ---------------------------------------
function copper({ hang, solid, knoll, foe, gem, trail, spring, crate, bell, yarn, decor, hum, scene, cable, gate, put }) {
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

// ---- Glass Gardens. Everything pretty goes in a jar --------------------------
function gardens({ hang, lawn, knoll, foe, gem, trail, spring, crate, bell, sign, yarn, decor, hum, scene, cable, gate, put, ring }) {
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

// ---- Spindle Mill. Everything that turns ------------------------------------
function mill({ hang, stone, block, knoll, foe, gem, trail, crate, bell, yarn, rail, hum, scene, gate, mover, put, cable }) {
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

// ---- Hush Harbor. Quiet, except for the cranes -------------------------------
function harbor({ hang, solid, knoll, foe, gem, trail, spring, crate, bell, yarn, hum, scene, hook, gate }) {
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

// ---- Crown Court. Nut and Bolt are waiting -----------------------------------
function court({ hang, solid, knoll, foe, gem, bell, yarn, crate, ring, hum, spring, decor, cable, hook, trail }) {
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

// What they have built so far, all round the outside.
function skyline({ decor }) {
  const tower = (x, z, w, d, h, skin, yaw = 0) => decor('tower', x, -34, z, 1, yaw, { w, d, h, skin });
  tower(-24, -34, 8, 8, 30, 'red', 0.2);
  tower(24, -36, 8, 9, 33, 'blue', -0.15);
  tower(-30, -84, 11, 10, 52, 'gold', 0.1);
  tower(30, -86, 10, 11, 50, 'red', -0.2);
  tower(-22, -112, 12, 12, 62, 'blue', 0.12);
  tower(22, -114, 12, 12, 66, 'gold', -0.1);
  tower(0, -128, 16, 14, 74, 'red');
  tower(-78, -72, 10, 10, 44, 'blue', 0.3);
  tower(-74, -98, 12, 11, 56, 'red', 0.1);
  tower(76, -76, 10, 10, 46, 'gold', -0.3);
  tower(80, -102, 12, 12, 58, 'blue', -0.1);
  tower(-92, -40, 10, 12, 36, 'gold', 0.35);
  tower(96, -44, 11, 11, 40, 'red', -0.3);
  tower(-28, 6, 6, 7, 20, 'blue', 0.1);
  tower(30, 8, 7, 6, 22, 'gold', -0.1);
  tower(-50, -118, 13, 12, 60, 'gold', 0.2);
  tower(52, -122, 13, 12, 62, 'red', -0.2);
}
