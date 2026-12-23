// Spring Valley, from Home to the King's crown. x is east, z is south, and
// everything is written where it stands in the world.
import { N, S, E, W, courseKit } from '../courseKit.js';
import { disc, rect, turned } from '../solids.js';
import { legs } from './valleyTour.js';

const { sin, cos, atan2, PI } = Math;

export function buildValley() {
  const kit = courseKit();
  const acts = [meadow, cranes, works, haul, climb, crown];
  kit.course.fort = FORT;
  kit.course.keep = { x: KEEP.x, y: KEEP.y, z: KEEP.z, s: 1.75 };
  // A hill that is not a hill. The fortress sits on his head.
  kit.course.oom = { x: 0, y: -70, z: -790, yaw: S, s: 1, brow: 40 };
  kit.course.floor = -70;
  kit.course.legs = legs;
  for (const build of acts) build(kit);
  const { course } = kit;
  // Bells by name, and where the good pictures are.
  course.bells.forEach((b, i) => {
    course.marks[b.name] = { ...b.spawn, bell: i };
  });
  course.clear = [course.route.map((p) => [p.x, p.y, p.z])];
  return course;
}

// The Overhang. The mouth is the gate, the tongue is the hall, and the ring is
// the inside of the crown.
const KEEP = { x: 0, y: 80, z: -750 };
const FORT = {
  x: 0, y: 80, z: -709, w: 36, h: 30, d: 36,
  tongue: { x: 0, y: 80, w: 9, from: -683, to: -709.5 },
  slot: { x: 0, z: -711.6, w: 4.6, d: 4.6, from: 80, to: 110 },
  crown: { y: 110, x: 0, z: -727, w: 36, d: 36, wall: 15 },
  box: { x: 0, y: 113.4, z: -743, w: 5.4, d: 3.6 },
};

// ---- Act 1. Torn Meadow -----------------------------------------------------
function meadow({
  course, frame, hang, solid, lawn, knoll, put, foe, gem, trail, ring, spring, crate, bell, sign, yarn, decor, gate, way, act, thing, hum, scene,
}) {
  frame(0, 0, 0);
  hang('root');
  course.start = { x: 0, y: 0, z: 3, yaw: N };
  course.marks.home = { ...course.start, bell: -1 };
  act('Act 1', 'Torn Meadow');
  way(0, 0, 6, { pitch: 0.4, dist: 12.6 });
  knoll(0, 0, 0, 14, 6);
  trail(0, 0, -1, 0, 0, -7.4, 4);
  // Whoever goes looking behind the start finds somebody who has missed it all.
  hum(-10, 0, 8, { kind: 'hider', secret: true });
  gem(-3.4, 0, 4.6);
  gem(-6.6, 0, 6.4);
  decor('blossom', -9.4, 0, 1.6, 1.15);
  decor('cone', 9.8, 0, 3.4, 0.9);
  decor('flowers', 6.4, 0, -4.4, 1);
  decor('fence', 6.4, 0, 9.6, 1, -0.5);
  decor('stump', -7.4, 0, -6.4, 0.8);

  // The hill next door, with the Hums' house on it, for another minute.
  thing('hill', 0, 0, -17, { rx: 10.5, rz: 5.2, top: 4.4, house: { x: 3.4, y: 4.4, z: -17 } });
  foe('queen', -2.6, 4.4, -16.4, { sight: 17.5, sub: 'The brains of the operation', leave: { x: 0, y: 26, z: -46, time: 6 } });
  way(0, 0, -10, { pitch: 0.42 });
  sign('jump', 'Jump', 3.4, 0, -11.4, { r: 6 });
  trail(0, 0.9, -14.6, 0, 0.9, -17.6, 3, 0.7);
  lawn(0, 0, -26, 18, 15, 5, 3);
  // Asleep under a three metre ledge. Bounce, or climb. Both work.
  foe('boing', 3.4, 0, -31, { sleep: true });
  trail(3.4, 3.1, -31.2, 3.4, 4.6, -33.4, 3);
  sign('bounce', 'Bounce on the sleepy one', 6, 0, -28.6, { r: 4.6 });
  decor('bush', -7.4, 0, -22, 1);
  decor('rock', 7.6, 0, -21.4, 0.8);

  // Keep-away, two against one.
  way(0, 1.5, -33, { pitch: 0.47 });
  lawn(0, 3, -44, 22, 19, 6.4, 3);
  sign('punch', 'Throw a punch', -3.6, 3, -37.4, { r: 8 });
  scene('keepaway', 0.4, 3, -45.6, {
    r: 8, foes: [foe('boing', -3.4, 3, -45.6, { yaw: E }), foe('boing', 4.2, 3, -45.6, { yaw: W })], hums: [hum(0.4, 3, -45.6, { held: 'scene' })],
  });
  hum(-8, 3, -39, { held: 'box' });
  crate(8, 3, -40);
  crate(8, 3, -41.8);
  decor('tree', 9, 3, -49.6, 1.05);
  decor('flowers', -8.6, 3, -50, 1);

  // Nine metres, with a lawn below so nobody pays for learning. And under the
  // far lawn, somebody's cave.
  way(0, 3, -50, { dist: 12.7, kill: 10 });
  sign('handup', 'Jump again in the air', 3, 3, -51.2, { r: 7 });
  lawn(0, -0.2, -58.2, 16, 9.4, 4.4, 2);
  spring(5.4, -0.2, -57.6, 5.4);
  spring(-5.4, -0.2, -57.6, 5.4);
  trail(0, 4.4, -55, 0, 4.4, -61, 5, 1.3);
  knoll(-13, 5.2, -57, 2.3, 3);
  put('shooters', { x: -13, y: 6, z: -57 });
  trail(-8, 4.6, -55.4, -10.4, 6, -56.4, 2);
  gem(0, -0.2, -60.4);
  solid('lawn', 0, -0.2, -67.2, rect(15, 9.4), 4.4, { role: 'cave' });
  for (const x of [-6.6, 6.6]) solid('stone', x, 2, -67.2, rect(1.8, 9.4), 2.2, { role: 'cave' });
  solid('stone', 0, 2, -71.2, rect(11.4, 1.4), 2.2, { role: 'cave' });
  hum(0, -0.2, -66.2, { kind: 'painter', secret: true });
  way(0, 3, -62);
  solid('lawn', 0, 3, -67.2, rect(15, 9.4, 2), 1, { role: 'roof' });
  bell(-4.8, 3, -67.6, -2.8, -66.6, N, 'cave');
  yarn(5, 3, -66);
  decor('blossom', 5.8, 3, -70, 1);

  way(0, 3.6, -72.6);
  knoll(1.4, 4.5, -75.4, 2.1, 3);
  gem(1.4, 4.5, -75.4);

  // Somebody is being hammered into the lawn like a tent peg.
  hang('chain');
  way(0, 5, -80, { pitch: 0.51, dist: 13.2 });
  solid('lawn', 0, 5, -88.4, disc(9.6, 26), 5.6, { round: true });
  scene('peg', 0, 5, -89.4, {
    r: 8, foes: [foe('bonk', 0, 5, -91.2, { quick: 0.86, sight: 9.2 })], hums: [hum(0, 5, -89.4, { held: 'scene' })],
  });
  sign('punch', 'Let him miss first', -4.6, 5, -82, { r: 12, foe: 'bonk' });
  // Far too high, unless somebody throws you.
  ring(3, 11.6, -91, 1.1, 5);
  knoll(9.6, 11.6, -97, 2.6, 3);
  crate(10.6, 11.6, -98);
  hum(9.2, 11.6, -96.6, { held: 'box', kind: 'sandwich', secret: true });
  decor('rock', 7.4, 5, -84.6, 0.7);

  way(0, 5, -97.6, { pitch: 0.36, dist: 12.7 });
  way(0, 5, -103.6, { pitch: 0.32 });
  lawn(0, 5, -103, 9.4, 9.4, 3.6, 1.6);
  sign('sling', 'Stretch, then let go', -3.4, 5, -101, { r: 5.5 });
  gate(0, 5, -103.8, atan2(30, -53), { x: 29, y: 10, z: -157.6 }, { arc: 10, time: 2.4 });
}

// ---- Act 2. Crane Row -------------------------------------------------------
function cranes({
  hang, lawn, knoll, block, put, foe, gem, trail, ring, spring, hook, cable, crate, bell, sign, yarn, decor, way, act, thing, hum, scene, solid,
}) {
  hang('crane');
  way(18, 9, -138, { pitch: 0.24, dist: 13.4, kill: 34 });
  way(26, 10, -152, { pitch: 0.38, kill: 12 });
  act('Act 2', 'Crane Row', { works: 0.2 });
  way(30, 10, -158, { yaw: -0.2, pitch: 0.44, dist: 13.4 });
  lawn(30, 10, -158, 16, 14, 6, 3);
  bell(27, 10, -154.6, 28.4, -155.6, E, 'cranes');
  // The one with the ladder is off the way: whoever wakes up here has other plans.
  foe('oi', 24.5, 10, -162.5, { sight: 7.4 });
  sign('clap', 'Clap his shout back', 22.8, 10, -159.6, { r: 7, foe: 'oi' });
  decor('blossom', 24.6, 10, -162, 1.1);

  // One hook over a lawn, two over nothing, and from the second one up to a
  // fourth that only shows from there.
  sign('grab', 'Grab the hook', 35.6, 10, -155.6, { r: 7, count: 2 });
  way(38, 10, -160, { yaw: -0.36, dist: 14.4, kill: 12 });
  hook(47, 16.4, -160);
  lawn(47, 1, -160, 14, 10, 4, 2);
  spring(51, 1, -160, 11.4);
  spring(43, 1, -160, 11.4);
  trail(41, 12, -160, 53, 12, -160, 5, -0.4);
  way(56, 10, -160);
  lawn(62, 10, -160, 11, 11, 5.4, 2.2);
  foe('bonk', 63.4, 10, -161.6, { sight: 6.8 });
  gem(58.4, 10, -156.6);
  hook(61, 16.6, -160, { high: true });
  hook(75, 16.6, -160);
  hook(89, 17, -160);
  trail(70, 12.4, -160, 80, 12.4, -160, 4, 0.4);
  trail(84, 12.6, -160, 94, 12.6, -160, 4, 0.4);
  knoll(52, 10, -180, 3.4, 4);
  thing('skit', 52, 10, -180, { name: 'girder' });
  way(80, 11, -160, { yaw: -0.36, kill: 13 });
  way(98, 12, -160, { yaw: -0.2, kill: 10 });

  // Pinata.
  lawn(106, 12, -160, 15, 13, 6, 2.6);
  scene('pinata', 107, 12, -161.6, {
    r: 8, foes: [foe('bonk', 104.4, 12, -161.6, { yaw: E }), foe('bonk', 109.6, 12, -161.6, { yaw: W, sight: 9 })], hums: [hum(107, 13.4, -161.6, { held: 'hook' })],
  });
  bell(110.6, 12, -155.8, 108.6, -156, W, 'pinata');
  yarn(101, 12, -155.6);
  // From here a hook leads off to the left, a little too high to be on the way.
  gem(98.4, 13.6, -167.4);
  hook(95, 19.6, -173);
  gem(91.6, 17.4, -179.4);
  knoll(88.6, 15.6, -185.8, 2.8, 3);
  put('shooters', { x: 88.6, y: 16.4, z: -185.8 });

  // A girder, and somebody who thinks he owns it.
  hang('girder');
  way(106, 12, -166, { yaw: 0, pitch: 0.44, dist: 13 });
  block('girder', 106, 12, -175.9, 3.6, 19.6, 0.9);
  hang('crane');
  way(106, 12, -184);
  lawn(106, 12, -192.6, 18, 14, 6, 2.6);
  foe('blockade', 106, 12, -189.6, { post: true, sight: 9 });
  sign('grab', 'Take his door', 109.4, 12, -186.6, { r: 8, count: 4 });
  hum(111, 12, -195.4, { held: 'box' });
  crate(100, 12, -190);
  crate(100, 12, -196.4);

  // Six metres of cliff and one drawer. Pull it out and it is a step.
  way(105, 12, -194, { dist: 13.2, pitch: 0.46 });
  lawn(104, 18, -206.6, 24, 13, 10, 2.4);
  put('drawers', { x: 104, y: 13.9, z: -199.8, yaw: S });
  trail(103.2, 14.5, -198.6, 104.8, 14.5, -198.6, 2);
  way(104, 18, -204, { yaw: 0.1 });
  bell(108, 18, -203, 106, -203.6, W, 'cliff');
  foe('timber', 99, 18, -207.6, { sight: 7 });
  foe('boing', 96, 18, -209);
  decor('tree', 104, 18, -211, 1.1);
  // Somebody with a meter. He knows a quiet place.
  hang('prop');
  foe('rotor', 118.4, 21.6, -206, { taxi: { speed: 7, path: [{ x: 128, y: 25, z: -203 }, { x: 140, y: 23.6, z: -197 }] }, yaw: E });
  gem(114, 18, -205.6);
  knoll(141, 20, -196, 5, 4);
  hum(142.4, 20, -197, { held: 'jar', kind: 'waiter', secret: true });
  ring(141, 20, -196, 2.4, 6);
  cable([[139, 23.2, -193.6], [128, 21.8, -198], [113, 21, -204]]);

  // The hook that will not keep still, and what is holding its crane up.
  hang('crane');
  way(94, 18, -208, { yaw: 0.36, pitch: 0.36, dist: 14.4, kill: 14 });
  hook(85, 24.6, -209, { path: [[85, 24.6, -209], [71, 24.6, -214]], period: 2.8 });
  hang('chain');
  lawn(80, 8, -223, 11, 9, 4, 2);
  spring(76.6, 8, -221, 13);
  spring(83, 8, -220.6, 13);
  hum(81.6, 8, -225, { held: 'net', kind: 'anchor', secret: true });
  gem(80, 13.6, -219);
  trail(82, 19.4, -211, 70, 19.4, -215, 5, -0.5);

  // Nut and Bolt have a crane.
  hang('crane');
  way(66, 19, -216, { yaw: 0.2, pitch: 0.46 });
  way(52, 19.4, -218, { yaw: 0, pitch: 0.42, dist: 15.5, kill: 10, lift: 1 });
  solid('stone', 52, 19.4, -218, disc(10, 32), 6, { round: true, role: 'arena' });
  foe('crane', 52, 19.4, -218, { fall: { x: -22, z: -28 }, hums: [hum(52, 19.4, -222, { held: 'net' }).id] });
  yarn(57.6, 19.4, -224);
  thing('trial', 52, 19.4, -218, { name: 'crane', on: 'boomDown', r: 10 });
  // Its boom ends up as the way out.
  thing('bridge', 52, 19.4, -218, { after: 'crane', yaw: atan2(-22, -28), parts: [[15.6, 0.36, 2.6, 11.6]] });
}

// ---- Act 3. The Works -------------------------------------------------------
function works({
  hang, stone, block, swap, thing, foe: raw, gem, trail, ring, hook, cable, crate, bell, sign, yarn, way, act, put, hum, scene, plaza,
}) {
  const foe = (kind, x, y, z, more) => raw(kind, x, y, z, { tier: 2, ...more });
  hang('scaffold');
  way(41, 20, -232, { yaw: 0.2, pitch: 0.42, dist: 14, lift: 0, kill: 10 });
  act('Act 3', 'The Works', { works: 1 });
  way(34, 20, -243, { yaw: 0.3 });
  stone(31, 20, -244.6, 15.4, 14.6, 4, 1.2);
  bell(34, 20, -249, 33, -246.6, W, 'teabreak');
  // Tea break.
  scene('tea', 27, 20, -249, {
    r: 8, foes: [foe('achoo', 25.6, 20, -249, { yaw: 0.6, tier: 1 }), foe('boing', 28.6, 20, -249, { yaw: 0.9 })], hums: [hum(28.4, 21.6, -249, { held: 'scene' })],
  });

  // One long lane and one bad cold.
  way(24, 20, -246, { yaw: 0.1, pitch: 0.41, dist: 14.4 });
  stone(5, 20, -246, 36, 6, 3, 0);
  block('blue', 12, 22.2, -250.1, 6, 2.2, 5);
  block('red', 5, 23, -250.2, 8, 2.4, 6);
  block('gold', -3, 22, -250.1, 6, 2.2, 4.8);
  sign('clap', 'Clap to catch it', 20, 20, -249.6, { r: 9 });
  foe('achoo', -9.6, 20, -246, { yaw: E, fixed: true, sight: 26, shot: 9.6, pause: 1.1, tier: 1 });
  trail(16, 20, -246, -4, 20, -246, 6);
  way(-6, 20, -246, { yaw: 0 });
  stone(-19, 20, -249, 12, 16, 4, 0.8);
  // A cracked wall and somebody with a short fuse.
  stone(-28.4, 20, -245.4, 7, 6.8, 4, 0);
  block('blue', -32.6, 23.2, -245.4, 2, 6.8, 6);
  block('gold', -28.6, 23.2, -249.6, 8, 2, 6);
  put('walls', { x: -25.4, y: 20, z: -245.4, w: 6.4, h: 4.4, d: 0.9, yaw: E });
  foe('bomb', -19, 20, -243.6, { again: true, sight: 6.4, tier: 1 });
  put('shooters', { x: -29, y: 20.8, z: -245.4 });
  ring(-29, 20, -245.4, 1.7, 5);
  way(-18, 20, -246.4, { yaw: 0, pitch: 0.46, dist: 13.6 });

  // Clap blocks, over a floor. Clap in the air and the next one is there.
  sign('clap', 'Clap flips the blocks', -15, 20, -252, { r: 7, count: 3 });
  swap(0, -21.4, 21.8, -254.6, 3, 3);
  swap(1, -16.8, 23.7, -254.6, 3, 3);
  swap(0, -21.4, 25.6, -254.6, 3, 3);
  gem(-16.8, 23.7, -254.6);
  gem(-21.4, 25.6, -254.6);
  way(-19, 21.5, -253, { dist: 14.1, lift: 1 });
  stone(-19, 26.6, -261.6, 13, 11, 10, 0.8);
  bell(-14.6, 26.6, -261, -16.6, -261, W, 'stairs');
  yarn(-14, 26.6, -265);
  foe('conk', -19.4, 26.6, -265.2, { sight: 8, tier: 1 });
  sign('punch', 'Punch the ball', -23.6, 26.6, -260.4, { r: 8, foe: 'conk' });
  way(-19, 26.6, -260, { lift: 0, dist: 13.2 });

  // The same blocks with nothing under them. And others, that only show in the
  // other beat, going somewhere else.
  hang('girder');
  swap(1, -28.6, 26.6, -263.4, 3.4, 3.2);
  swap(0, -33.2, 26.6, -263.4, 3.4, 3.2);
  swap(1, -37.8, 26.6, -263.4, 3.4, 3.2);
  gem(-28.6, 27.2, -263.4);
  stone(-44, 26.6, -263.4, 7, 7, 3, 0.8);
  hum(-45, 26.6, -263.4, { kind: 'conductor', secret: true });
  swap(0, -19, 26.6, -270.4, 3.4, 3.2);
  swap(1, -19, 26.6, -274.9, 3.4, 3.2);
  swap(0, -19, 26.6, -279.4, 3.4, 3.2);
  swap(1, -19, 26.6, -283.9, 3.4, 3.2);
  trail(-19, 27.7, -272.7, -19, 27.7, -281.6, 3);
  way(-19, 26.6, -268, { pitch: 0.5 });
  way(-19, 26.6, -284, { pitch: 0.46, dist: 14 });

  // The chain gang is marching the wrong way. Catch up.
  hang('scaffold');
  stone(-19, 26.6, -294.4, 18, 16.4, 4, 0.8);
  scene('gang', -19, 26.6, -291, {
    r: 9, foes: [foe('saw', -19, 26.6, -293, { yaw: N, sight: 7, tier: 1 })], sight: 6,
    hums: [hum(-19, 26.6, -290.6, { held: 'scene' }), hum(-19, 26.6, -288.8, { held: 'scene' })],
  });
  crate(-12, 26.6, -290);
  way(-19, 26.6, -296, { yaw: 0.2, dist: 14.6 });

  // The first cable, and somebody is already on it.
  way(-26, 27, -302, { yaw: 0.3, pitch: 0.42, dist: 15.5, kill: 16 });
  cable([[-23, 29.6, -299], [-27, 29.2, -303], [-38, 25.6, -314], [-46, 22.8, -326]]);
  foe('rotor', -35, 24.2, -311, { sight: 0, tier: 1, quiet: true });
  sign('grab', 'Fist over the cable', -20, 26.6, -300.4, { r: 6, count: 6 });
  trail(-30, 26.6, -306, -42, 22.6, -319.6, 6);
  way(-46, 21, -324, { yaw: 0.1, kill: 10, dist: 14 });
  stone(-48, 19.6, -329.4, 9, 9, 3, 0.8);
  yarn(-51, 19.6, -330);

  // Three presses in a row, falling one after the other at the pace of a run.
  // Then one that goes your way. Seen from the side, or the last one is in the way.
  way(-48, 19.6, -333, { yaw: 0.62, pitch: 0.48, dist: 13.6 });
  stone(-48, 19.6, -343.7, 4.8, 20, 3, 0);
  for (let i = 0; i < 3; i++) raw('thud', -48, 19.6, -337.6 - i * 5.4, { cycle: 3.4, offset: -0.64 * i, lift: 3.3, rests: 0.8 });
  for (let i = 0; i < 4; i++) gem(-48, 19.6, -335 - i * 5.4);
  way(-48, 19.6, -348);
  stone(-48, 19.6, -358.2, 12, 9.6, 4, 0.8);
  bell(-44.4, 19.6, -355.4, -46.4, -355.6, W, 'presses');
  // By hook to the foreman's yard. He has put somebody away very safely.
  hook(-60, 25.6, -358.6);
  gem(-56, 21.6, -358.6);
  plaza(-76, 19.6, -358.6, 10.6, 5);
  foe('walker', -77, 19.6, -360, { sight: 9 });
  hum(-79, 19.6, -365, { held: 'box', kind: 'large', secret: true });
  way(-48, 19.6, -355, { yaw: 0, lift: 1, dist: 14.2, pitch: 0.46 });
  sign('bounce', 'Ride him up', -44.4, 19.6, -359, { r: 7, count: 99 });
  raw('thud', -49.4, 19.6, -360.2, { cycle: 4.6, lift: 4.9, rests: 1.7, climb: 1.5 });
  stone(-48, 26.2, -367.4, 16, 9, 11, 0.8);
  trail(-49.4, 25, -359.8, -49.4, 25, -359.8, 1);
  way(-48, 26.2, -365, { lift: 0, dist: 14.4 });
  bell(-52.6, 26.2, -365.4, -50.4, -366, N, 'chase');
  yarn(-53, 26.2, -369.6);

  // Something with a lot of teeth wants to come past.
  way(-42, 26.2, -368, { yaw: 0, pitch: 0.4, dist: 17.4, kill: 12 });
  raw('muncher', -57, 26.2, -368, { to: 74, wake: 9, track: [[34, 26.2], [53, 24]], hums: [hum(-60, 26.2, -368, { held: 'net' }).id] });
  stone(-24, 26.2, -368, 28, 7, 3.4, 0);
  foe('bonk', -27, 26.2, -369.4, { sight: 6 });
  foe('boing', -17, 26.2, -367, { sight: 7 });
  crate(-20, 26.2, -370.4);
  trail(-36, 26.2, -368, -12, 26.2, -368, 7);
  swap(0, -7.8, 26.2, -368, 3.7, 5);
  swap(1, -3.4, 26.2, -368, 3.7, 5);
  gem(-5.6, 27.4, -368);
  stone(8, 26.2, -368, 18.6, 7, 3.4, 0);
  foe('boing', 5, 26.2, -369, { sight: 7 });
  way(4, 26.2, -368, { dist: 17.4 });
  cable([[12, 29, -368], [18, 28.6, -368], [34, 26.8, -366.4], [51, 26.7, -368]], { speed: 17 });
  raw('rotor', 36, 24.8, -366.4, { sight: 0, quiet: true });
  trail(22, 26.2, -367.6, 46, 25, -367.6, 6);
  stone(27, 27, -381, 8, 4, 3, 0.6);
  thing('skit', 27, 27, -381, { name: 'sneeze' });
  way(34, 25, -368, { dist: 17.4 });
  stone(63, 24, -368, 22, 7, 3.4, 0);
  foe('blockade', 66, 24, -368, { yaw: W, sight: 8 });
  way(62, 24, -368, { dist: 16.4 });
  hook(82, 31.4, -368);
  trail(78, 26.6, -368, 86, 26.6, -368, 3, 0.4);
  way(82, 25, -368, { yaw: -0.1, kill: 13 });
}

// ---- Act 4. The Big Haul ----------------------------------------------------
function haul({
  hang, stone, solid, block, mover, foe: raw, gem, trail, hook, cable, crate, bell, yarn, sign, way, act, hum, scene, thing, gate, world, lawn, knoll,
}) {
  const foe = (kind, x, y, z, more) => raw(kind, x, y, z, { tier: 2, ...more });
  hang('prop');
  act('Act 4', 'The Big Haul', { works: 0.5, sky: 1, warmth: 0.35 });
  way(94, 26, -368, { yaw: 0, pitch: 0.4, dist: 14, kill: 11 });
  lawn(98, 26, -368, 14, 12, 5, 2);
  bell(102.4, 26, -365, 100.4, -365.4, N, 'haul');
  foe('yoink', 95, 26, -371, { sight: 7.4, tier: 1 });
  thing('hush', 95, 26, -371, { until: 'muncher' });
  sign('grab', 'Pull the net over him', 92.6, 26, -367, { r: 8, foe: 'yoink' });
  mover(98, 26, -376.2, 4.4, 4.4, [[98, 26, -376.2], [98, 38, -384.6]], 2.8, { wake: true, role: 'lift' });
  thing('winch', 98, 26, -376.2, { role: 'lift', index: 0 });
  way(98, 27, -375, { pitch: 0.36 });

  // He cannot stop. The edge is right there.
  way(98, 38, -386, { pitch: 0.47, dist: 14.1 });
  stone(98, 38, -394, 13, 14, 3.6, 0.8);
  foe('saw', 98, 38, -397.6, { sight: 11, quick: 0.92, tier: 1 });
  crate(93, 38, -399);
  crate(103, 38, -399);

  // Two lanes, two saws, no rails.
  way(98, 38, -401, { yaw: 0.12, dist: 15 });
  stone(98, 38, -414, 5.6, 26, 2.6, 0);
  for (const [x, a, b] of [[96.75, -403.6, -424.6], [99.25, -424.6, -403.6]]) {
    foe('saw', x, 38, a, { patrol: [world(x, 38, a), world(x, 38, b)], speed: 13, sight: 30 });
  }
  for (let i = 0; i < 5; i++) gem(i % 2 ? 99.4 : 96.6, 38, -405.6 - i * 4);
  stone(85, 39, -412, 7.6, 4.6, 3, 0.8);
  thing('skit', 85, 39, -412, { name: 'rock' });
  way(98, 38, -424);
  stone(98, 38, -432, 12, 10.4, 3.6, 0.8);
  bell(102, 38, -432, 100, -431.6, W, 'imps');
  yarn(94, 38, -435);

  // Imps over nothing. Fist first, boots after. Whoever would rather wait
  // takes the raft.
  way(96, 38, -432, { yaw: 0.1, pitch: 0.46, dist: 15.5, kill: 11 });
  sign('grab', 'Fist first, then you', 93.4, 38, -428.6, { r: 6, count: 9 });
  for (const [x, z] of [[84.6, -432], [77, -433], [69.4, -432]]) foe('rotor', x, 40, z, { sight: 0, again: true, post: true, tier: 1 });
  mover(89.4, 36.8, -435.4, 3.4, 3.4, [[89.4, 36.8, -435.4], [67, 36.8, -435.4]], 5);
  way(70, 38, -432);

  // The biggest one makes the best trampoline.
  stone(56.6, 38, -432, 13, 13, 3.6, 0.8);
  scene('trampoline', 56.6, 38, -433.6, {
    r: 8, foes: [foe('boing', 54.6, 38, -433.6, { yaw: 0.4 }), foe('boing', 58.6, 38, -433.6, { yaw: -0.4 })],
    hums: [hum(56.6, 38, -433.6, { held: 'scene', kind: 'large' })],
  });
  way(56, 38, -432, { pitch: 0.5, dist: 15.5 });
  yarn(61, 38, -428);

  // The conga line. Their heads are the only floor there is, and one beat of
  // the dance is exactly one bounce.
  way(47, 38, -432, { yaw: 0.04, pitch: 0.6, dist: 17.5, lift: 0.4, hold: 6, kill: 10 });
  const posts = [];
  for (let i = 0; i < 6; i++) posts.push([46.6 - i * 4, -433.8]);
  for (let i = 5; i >= 0; i--) posts.push([46.6 - i * 4, -430.2]);
  posts.forEach(([x, z], i) => block(['red', 'blue', 'gold'][i % 3], x, 36.4, z, 1.5, 1.5, 7));
  const line = posts.map(([x, z]) => world(x, 36.4, z));
  for (let i = 0; i < 6; i++) raw('boing', posts[i * 2][0], 36.4, posts[i * 2][1], { line: { posts: line, beat: 1.3, offset: i * 2 } });
  trail(47, 41.4, -433.6, 26, 41.4, -433.6, 6);
  // Dancer number seven is off the beat.
  block('gold', 36.6, 38.6, -438, 3, 3, 9);
  hum(36.6, 38.6, -438, { held: 'box', kind: 'dancer', secret: true });
  way(27, 38, -432);
  stone(17, 38, -432, 14, 12, 3.6, 0.8);
  way(18, 38, -432, { yaw: 0, pitch: 0.44, dist: 15, lift: 0, hold: 2.3 });
  bell(21, 38, -428.6, 19, -429, W, 'dancers');
  foe('blockade', 13.4, 38, -431, { yaw: E, rush: true, sight: 7 });
  yarn(12, 38, -428);

  // A hundred metres with one fist. Two lanes, saws on both, and a lamp where
  // the third one leaves.
  way(14, 39, -441, { yaw: 0.12, pitch: 0.4, dist: 15.5, kill: 22 });
  cable([[17.2, 41, -438], [16.4, 40.6, -442], [10, 37.4, -470], [-12, 35.8, -505], [-32, 40, -531], [-34, 40.8, -537]], { saws: [48, 82] });
  cable([[12.6, 41, -438], [11.8, 40.6, -442], [5, 37, -470], [-17, 35.4, -504], [-36, 40, -530], [-38, 40.8, -536]], { saws: [64] });
  cable([[0.6, 37, -477], [-14, 38.2, -487], [-34, 40, -494], [-51, 39.2, -496.4]]);
  foe('rotor', 0, 34.2, -488.6, { sight: 0, quiet: true, tier: 1 });
  foe('rotor', -26, 36.8, -519, { sight: 0, quiet: true, tier: 1 });
  trail(11.4, 37, -456, 8.4, 35.6, -474, 4);
  trail(-1, 34, -489, -10, 33.8, -502, 4);
  trail(-20, 35, -515, -30, 38, -528, 4);
  way(4, 37, -476, { yaw: 0.2 });
  way(-16, 36, -506);
  knoll(-55, 36.8, -497, 4.6, 4);
  hum(-57, 36.8, -498, { kind: 'knitter', secret: true });
  cable([[-53, 39.8, -500], [-48, 39.4, -516], [-40, 41, -537]]);

  // Their airship, with two in the net. It throws the ammunition itself.
  way(-37, 38, -536, { yaw: 0, pitch: 0.42, dist: 15.5, kill: 10, lift: 1 });
  solid('stone', -38, 38, -546, disc(11.5, 32), 5, { round: true, role: 'arena' });
  bell(-44, 38, -540.4, -42, -540.6, N, 'airship');
  foe('airship', -38, 38, -546, { tier: 1, sight: 7, hums: [-3, 3].map((x) => hum(-38 + x, 38, -559, { held: 'net' }).id) });
  thing('trial', -38, 38, -546, { name: 'airship', on: 'airshipDown', r: 11.5 });
  yarn(-31, 38, -543);

  // Hand over hand over nothing, and the last sling but one.
  way(-38, 38, -556, { pitch: 0.38, dist: 16, kill: 14, lift: 0 });
  hook(-38, 45, -566, { after: 'airship' });
  hook(-38, 47.4, -580);
  hook(-38, 49.8, -594);
  trail(-38, 41.6, -563, -38, 41.6, -569, 3, -0.4);
  trail(-38, 44, -577, -38, 44, -583, 3, -0.4);
  trail(-38, 46.4, -591, -38, 46.4, -597, 3, -0.4);
  hang('chain');
  way(-38, 43, -600);
  lawn(-38, 43.4, -608.4, 18, 13, 4.6, 2);
  way(-38, 43.4, -608, { pitch: 0.28 });
  bell(-42, 43.4, -607.4, -40, -606.8, N, 'lastSling');
  // Two of the new ones, well off the yarn: between the posts a fist holds on
  // to that and nothing else.
  foe('oi', -31, 43.4, -610.4, { sight: 9 });
  foe('yoink', -45, 43.4, -611, { sight: 10 });
  const land = polar(-64, 78, -21);
  gate(-38, 43.4, -611, atan2(land.x + 38, land.z + 611), { x: land.x, y: land.y, z: land.z }, { arc: 11, time: 2.6 });
}

// ---- Act 5. The Overhang ----------------------------------------------------
// The way up goes round the building, so it is written round it: an angle from
// due south, a distance from the middle and a height above the shoulders.
const polar = (deg, r, y = 0) => {
  const a = deg * PI / 180;
  return { x: KEEP.x + r * sin(a), y: KEEP.y + y, z: KEEP.z + r * cos(a), a };
};

function climb({ course, hang, put, solid, gem, way, act, hum, scene }) {
  hang('chain');
  const slab = (skin, deg, r, y, w, d, depth = 3, more = {}) => {
    const p = polar(deg, r, y);
    return solid(skin, p.x, p.y, p.z, turned(rect(w, d, skin === 'stone' ? 0.8 : skin === 'lawn' ? 1.8 : 0), p.a), depth, more);
  };
  const bend = (deg, r, y, more) => {
    const p = polar(deg, r, y);
    way(p.x, p.y, p.z, { yaw: p.a, ...more });
  };
  const add = (list, deg, r, y, more = {}) => {
    const p = polar(deg, r, y);
    return put(list, { x: p.x, y: p.y, z: p.z, yaw: p.a, ...(list === 'foes' ? { tier: 3 } : {}), ...more });
  };
  const bead = (deg, r, y) => {
    const p = polar(deg, r, y);
    gem(p.x, p.y, p.z);
  };
  const toll = (name, deg, r, y, sd, sr, turn = 0) => {
    const b = polar(deg, r, y);
    const p = polar(sd, sr, y);
    put('bells', { x: b.x, y: b.y, z: b.z, name, yaw: b.a, spawn: { x: p.x, y: p.y, z: p.z, yaw: b.a + turn } });
  };

  bend(-70, 84, -20, { pitch: 0.24, dist: 15, kill: 40, lift: 0 });
  act('Act 5', 'The Overhang', { works: 0.7, sky: 0.6, warmth: 1 });
  bend(-64, 78, -21, { pitch: 0.4, dist: 14.6, kill: 11 });
  slab('lawn', -64, 78, -21, 14, 12, 5);
  toll('overhang', -66, 81, -21, -64, 79, E);
  for (const d of [-65.6, -64, -62.4]) bead(d, 78, -21);
  add('foes', -61.6, 75, -21, { kind: 'conk' });

  // Every idea once more, at double speed. Sleepy first, as at the start.
  slab('stone', -53, 77, -16.4, 9, 8, 4);
  add('foes', -59.6, 78, -21, { kind: 'boing', sleep: true });
  bead(-57, 77.6, -15.4);
  bend(-54, 77, -16.4);
  for (const [i, d] of [-47.6, -44, -40.4].entries()) {
    const p = polar(d, 76.5, -16.4 + i * 0.6);
    solid(i % 2 ? 'swapBlue' : 'swapRed', p.x, p.y, p.z, turned(rect(3.4, 3.4), p.a), 1.1, { swap: i % 2 });
    if (i < 2) bead(d + 1.8, 76.5, -15 + i * 0.6);
  }
  bend(-44, 76.5, -15.6, { dist: 15 });
  slab('stone', -34.6, 76, -14.4, 12, 9, 4);
  bend(-35, 76, -14.4);
  toll('climb', -32, 78.6, -14.4, -33.6, 78.4, E);
  add('yarns', -31.4, 77, -14.4);
  for (const [d, offset] of [[-37, 0], [-35, 1.4]]) {
    const a = polar(d, 80);
    const b = polar(d, 72.4);
    course.rails.push({ from: { x: a.x, z: a.z }, to: { x: b.x, z: b.z }, y: KEEP.y - 14.4, period: 2.9, offset });
  }

  // A press to ride, a hook to swing on.
  add('foes', -31, 74.6, -14.4, { kind: 'thud', cycle: 4.2, lift: 4.9, rests: 1.5, climb: 1.4 });
  slab('stone', -24.4, 74.6, -7.8, 11, 8, 6);
  bend(-25, 74.6, -7.8, { dist: 15.5 });
  add('foes', -23.6, 74.6, -7.8, { kind: 'bonk', twice: true, quick: 1.15, sight: 8 });
  {
    const p = polar(-14.4, 74, -1.4);
    put('things', { kind: 'hook', x: p.x, y: p.y, z: p.z, yaw: p.a });
  }
  bead(-15.4, 74, -5.6);
  bead(-13.4, 74, -5.6);

  // The last two between Pip and the gate. One of them is being mean.
  slab('stone', -4, 72.6, -6, 19, 11, 5);
  bend(-9, 73, -6);
  {
    const at = polar(-4.4, 72.8, -6);
    scene('hat', at.x, at.y, at.z, {
      r: 7, yaw: at.a, foes: [add('foes', -4.4, 72.8, -6, { kind: 'blockade', rush: true, sight: 10 })], hums: [hum(at.x, at.y, at.z, { held: 'scene' })],
    });
  }
  add('foes', 1.6, 71, -6, { kind: 'oi', sight: 10 });
  // Behind the portrait of the Queen.
  slab('stone', 14, 71, -6, 7, 7, 4, { role: 'wardrobe' });
  add('grips', 9.4, 71.6, -2.4, { kind: 'grip', style: 'float' });
  {
    const at = polar(14.4, 70, -6);
    hum(at.x, at.y, at.z, { kind: 'wigstand', secret: true });
  }
  bend(-1, 72.6, -6, { pitch: 0.44, yaw: 0 });
  put('drawers', { x: 1.6, y: KEEP.y - 4.1, z: -683, yaw: 0 });
}

function crown({ course, hang, solid, foe, bell, yarn, way, act, mover, thing }) {
  const { tongue, slot, crown: top, box } = FORT;
  hang('chain');
  // Nobody. Only the ones he has freed, singing far below.
  way(0, 80, -684, { yaw: 0, pitch: 0.3, dist: 14.6, kill: 10, lift: 0.6 });
  solid('gold', 0, 80, (tongue.from + tongue.to) / 2, rect(tongue.w, tongue.from - tongue.to), 8, { part: 'tongue' });
  bell(3.2, 80, -686, 1.6, -686.4, N, 'tongue');
  way(0, 80, -704, { pitch: 0.2 });
  // Up through the face.
  mover(0, 80, slot.z, 4.4, 4.2, [[0, 80, slot.z], [0, 110, slot.z]], 4.5, { wake: true, part: 'lift', role: 'lift' });
  thing('winch', 0, 80, slot.z, { role: 'lift', index: 1, until: 'bruiser' });
  way(0, 80, slot.z, { pitch: 0.2, dist: 15.5 });
  way(0, 109, slot.z, { pitch: 0.24 });
  for (const side of [-1, 1]) solid('gold', side * 10.15, 110, -711.5, rect(15.7, 5), 30, { part: 'crown' });
  solid('gold', 0, 110, -729.5, rect(36, 31), 30, { part: 'crown' });
  bell(6, 110, -711, 4, -711.4, N, 'crown');
  yarn(-6, 110, -711.4);

  act('Act 5', 'King Vertex', { boss: true, warmth: 1, works: 0.7 });
  way(0, 110, -713.6, { pitch: 0.3, dist: 14.6 });
  const ring = { x: 0, y: 110.2, z: top.z };
  solid('stone', ring.x, ring.y, ring.z, disc(12.4, 32), 2, { round: true, part: 'ring' });
  foe('bruiser', ring.x, ring.y, ring.z, { arena: 11.8 });
  // The royal box. Somebody has to tell him what he is doing wrong. Nothing
  // solid goes north of it: that is the King's way out.
  solid('gold', box.x, box.y, box.z, rect(box.w, box.d), 1.2, { part: 'box' });
  foe('queen', box.x, box.y, box.z, { quiet: true });
  way(0, ring.y, ring.z, { pitch: 0.28 });
  way(0, ring.y, ring.z - 12);
  // The ropes, as far as boots are concerned.
  const wall = (x, z, w, d, yaw = 0) => solid('none', x, ring.y + 14, z, turned(rect(w, d), yaw), 15);
  for (const side of [-1, 1]) wall(side * 17.4, -711.5, 1.2, 5);
  for (let i = 0; i < 20; i++) {
    const a = 1.16 + (i + 0.5) * (2 * PI - 2.32) / 20;
    wall(ring.x + 13.4 * sin(a), ring.z + 13.4 * cos(a), 3, 1.2, a);
  }
  course.ring = { ...ring, r: 12.75, gap: 1.1 };
}
