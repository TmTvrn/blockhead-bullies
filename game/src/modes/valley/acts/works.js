// Act 3. The Works.
import { E, N, W } from '../../../game/course/kit.js';
import { cableAt, foes, hookAt } from '../../../pilot/words.js';

export function ground({
  hang, stone, block, swap, thing, foe: raw, gem, trail, ring, hook, cable, crate, bell, sign, yarn, way, act, put, hum, scene, plaza,
}) {
  const foe = (kind, x, y, z, more) => raw(kind, x, y, z, { tier: 2, ...more });
  hang('scaffold');
  way(41, 20, -232, { yaw: 0.2, pitch: 0.42, dist: 14, lift: 0, kill: 10 });
  act('Act 3', 'The Works', { works: 1 });
  way(34, 20, -243, { yaw: 0.3 });
  stone(31, 20, -244.6, 15.4, 14.6, 4, 1.2);
  bell(34, 20, -249, 33, -246.6, W, 'teabreak', { r: 7 });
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
  sign('clap', 'Clap flips the blocks', -15, 20, -252, { r: 7, move: 'flip', count: 3 });
  swap(0, -21.4, 21.8, -254.6, 3, 3);
  swap(1, -16.8, 23.7, -254.6, 3, 3);
  swap(0, -21.4, 25.6, -254.6, 3, 3);
  gem(-16.8, 23.7, -254.6);
  gem(-21.4, 25.6, -254.6);
  way(-19, 21.5, -253, { dist: 14.1, lift: 1 });
  stone(-19, 26.6, -261.6, 13, 11, 10, 0.8);
  bell(-14.6, 26.6, -261, -16.6, -261, W, 'stairs', { r: 6.5, below: 0.5 });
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
  foe('imp', -35, 24.2, -311, { sight: 0, tier: 1, quiet: true });
  sign('grab', 'Fist over the cable', -20, 26.6, -300.4, { r: 6, move: 'cable' });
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
  raw('imp', 36, 24.8, -366.4, { sight: 0, quiet: true });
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

// ---- How the pilot gets through, from bell to bell -----------------------------

export const tour = [
  function* teabreak(p) {
    const { s, h } = p;
    p.mark('tea break');
    yield* p.clear(27, -249, 5);
    p.mark('sneeze lane');
    yield* p.walk(22, -246);
    yield* p.clear(-9.6, -246, 4);
    p.mark('third shooter');
    yield* p.walk(-17.4, -247.6);
    const [bomb] = foes(p, 'bomb');
    yield* p.until(() => {
      if (bomb.dead) p.fail('the bomb went off alone');
      p.take(bomb, 0.5);
      return h.carry;
    }, 6, 'no bomb');
    yield* p.until(() => {
      p.to(-28, -245.4, 0.6);
      if (h.fetch <= 0 && p.gap(s.walls[0]) < 5.4) p.keys.hand = true;
      return s.walls[0].dead;
    }, 6, 'the wall held');
    yield* p.walk(-29, -245.4);
    yield* p.until(() => s.shooters[2], 1, 'no shooter');
    p.mark('clap stairs');
    yield* p.walk(-20, -248);
    yield* p.walk(-21.4, -251.6);
    yield* p.beatIs(0);
    yield* p.leap(-21, -254.4, { still: true });
    yield* p.flipTo(-17, -254.6, 1);
    yield* p.flipTo(-21.2, -254.6, 0);
    yield* p.leap(-20.6, -259, { still: true });
    p.mark('conk');
    yield* p.fool('conk', -19.4, -265.2);
  },
  function* stairs(p) {
    p.mark('clap bridge');
    yield* p.beatIs(0);
    yield* p.walk(-19, -265.4);
    yield* p.leap(-19, -270.4);
    yield* p.flipTo(-19, -274.9, 1);
    yield* p.flipTo(-19, -279.4, 0);
    yield* p.flipTo(-19, -283.9, 1);
    yield* p.leap(-19, -288);
    p.mark('chain gang');
    yield* p.clear(-19, -292, 6);
    p.mark('first cable');
    yield* p.walk(-20, -299);
    yield* p.ride(cableAt(p, 1), -48, -330);
    p.mark('three presses');
    yield* p.walk(-48, -332.8);
    yield* p.under(foes(p, 'thud').slice(0, 3));
    yield* p.walk(-47, -355);
  },
  function* presses(p) {
    if (p.show) {
      p.mark("foreman's yard");
      yield* p.walk(-52, -358.6);
      yield* p.hooks([hookAt(p, 6)], -70, -358.6);
      yield* p.clear(-77, -360, 6);
      yield* p.rip(-79, -365);
      yield* p.walk(-68, -358.6);
      yield* p.hooks([hookAt(p, 6)], -49.6, -356.6);
    }
    p.mark('press lift');
    yield* p.walk(-49.4, -356.6);
    yield* p.lifted(foes(p, 'thud')[3], -49, -365.6);
  },
  function* chase(p) {
    p.mark('the chase');
    yield* p.walk(-42, -368);
    yield* p.leap(-35, -368);
    yield* p.clear(-27, -369, 4);
    yield* p.clear(-17, -367, 4);
    yield* p.beatIs(0);
    yield* p.walk(-11, -368);
    yield* p.leap(-7.8, -368);
    yield* p.flipTo(-3.4, -368, 1);
    yield* p.leap(2, -368);
    yield* p.clear(5, -369, 4);
    p.mark('chase cable');
    yield* p.walk(8, -368);
    yield* p.ride(cableAt(p, 2), 57, -368);
    yield* p.clear(66, -368, 4);
    yield* p.walk(72, -368);
    yield* p.hooks([hookAt(p, 7)], 97, -367);
  },
];
