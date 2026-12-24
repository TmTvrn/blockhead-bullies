// Act 2. Crane Row.
import { E, S, W } from '../../../game/course/kit.js';
import { disc } from '../../../game/course/solids.js';
import { fightCrane } from '../../../pilot/bosses/crane.js';
import { cableAt, foes, hookAt } from '../../../pilot/words.js';

const { atan2 } = Math;

export function ground({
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
  sign('grab', 'Grab the hook', 35.6, 10, -155.6, { r: 7, move: 'hook', count: 2 });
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
  bell(110.6, 12, -155.8, 108.6, -156, W, 'pinata', { r: 8 });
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
  sign('grab', 'Take his door', 109.4, 12, -186.6, { r: 8, move: 'door', foe: 'blockade' });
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
  foe('imp', 118.4, 21.6, -206, { taxi: { speed: 7, path: [{ x: 128, y: 25, z: -203 }, { x: 140, y: 23.6, z: -197 }] }, yaw: E });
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

// ---- How the pilot gets through, from bell to bell -----------------------------

export const tour = [
  function* cranes(p) {
    p.mark('hook row');
    yield* p.walk(34, -160);
    yield* p.hooks([hookAt(p, 0)], 61, -160);
    yield* p.clear(63.4, -161.6, 4);
    p.mark('two hooks');
    yield* p.walk(65, -160);
    yield* p.hooks([hookAt(p, 2), hookAt(p, 3)], 101, -159);
  },
  function* pinata(p) {
    p.mark('pinata');
    yield* p.clear(107, -161, 6);
    p.mark('second shooter');
    yield* p.walk(99.6, -164.8);
    yield* p.hooks([hookAt(p, 4)], 88.6, -185.8, { up: true });
    yield* p.until(() => p.s.shooters[1], 1, 'no shooter');
    yield* p.leap(100, -188, { up: true });
    p.mark('door on the girder');
    yield* p.walk(106, -186.4);
    yield* p.clear(106, -189.6, 4);
    p.mark('drawer');
    if (p.show) yield* p.rip(111, -195.4);
    yield* p.walk(104, -196.4);
    yield* p.drawer(p.s.drawers[0], 104, -202.4);
  },
  function* cliff(p) {
    const { s, h } = p;
    p.mark('cliff');
    yield* p.clear(98, -208, 6);
    if (p.show) {
      p.mark('taxi');
      const [taxi] = foes(p, 'imp', (f) => f.taxi);
      yield* p.walk(114.6, -205.8);
      yield* p.grab(taxi.grab);
      yield* p.until(() => h.state === 'ground', 14, 'the taxi never got there');
      yield* p.rip(142.4, -197);
      yield* p.wait(0.4);
      yield* p.ride(cableAt(p, 0), 110, -205);
    }
    p.mark('trolley');
    yield* p.walk(94, -208);
    const t = hookAt(p, 5);
    yield* p.until(() => t.x > 82 && t.vx >= 0, 8, 'the trolley never came');
    yield* p.hooks([t], 56, -217, { until: () => t.x < 73 });
    p.mark('the crane');
    yield* fightCrane(p, foes(p, 'crane')[0]);
    p.mark('boom');
    yield* p.until(() => s.won.crane, 6, 'no way out');
    yield* p.walk(47.4, -224);
    yield* p.walk(40.4, -232.6);
    yield* p.leap(35, -241);
  },
];
