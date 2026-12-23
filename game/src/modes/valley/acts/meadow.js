// Act 1. Torn Meadow.
import { E, N, W } from '../../../game/course/kit.js';
import { disc, rect } from '../../../game/course/solids.js';
import { foes, things } from '../../../pilot/words.js';

const { atan2 } = Math;

export function ground({
  start, hang, solid, lawn, knoll, put, foe, gem, trail, ring, spring, crate, bell, sign, yarn, decor, gate, way, act, thing, hum, scene,
}) {
  hang('root');
  start(0, 0, 3);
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

// ---- How the pilot gets through, from bell to bell -----------------------------

export const tour = [
  function* home(p) {
    const { s, h } = p;
    p.mark('home');
    yield* p.wait(0.4);
    yield* p.walk(0, -10);
    const [hill] = things(p, 'hill');
    yield* p.until(() => !hill.solid.on, 14, 'the hill never left');
    yield* p.leap(0, -21);
    p.mark('sleeping boing');
    yield* p.hopOn(foes(p, 'boing', (f) => f.sleep)[0], 3, -38);
    p.mark('keep-away');
    yield* p.clear(0, -45.6, 8);
    p.mark('first shooter');
    if (p.show) yield* p.rip(-8, -39);
    yield* p.walk(-7.6, -51);
    yield* p.leap(-12.9, -56.6, { up: true });
    yield* p.until(() => s.shooters[0], 1, 'no shooter');
    if (p.show) {
      p.mark('the cave');
      yield* p.leap(-2, -58.6);
      yield* p.walk(0, -64.4);
      yield* p.walk(-3, -59);
    }
    p.mark('hand-up gap');
    yield* p.leap(-5.4, -57.6, { land: false, still: p.show });
    yield* p.until(() => h.state === 'air', 3, 'the spring did nothing');
    yield* p.glide(-2, -66, { up: true });
  },
  function* cave(p) {
    p.mark('tent peg');
    yield* p.walk(1.4, -69.4);
    yield* p.leap(1.4, -75.4);
    yield* p.leap(0.6, -81);
    yield* p.clear(0, -91, 8);
    p.mark('first sling');
    yield* p.walk(0, -95.4);
    yield* p.leap(0, -100.4);
    yield* p.sling(p.s.gates[0]);
    p.mark('oi');
    yield* p.fool('oi', 24.5, -162.5);
  },
];
