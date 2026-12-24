// Alarm Alley. The market square, with a foreman on a ladder in it.
import { N } from '../../../game/course/kit.js';
import { disc } from '../../../game/course/solids.js';
import { bounce, cableAt, fetch } from '../../../pilot/words.js';

export const name = 'Alarm Alley';
export const hums = ['Kit', 'Otto', 'Nell', 'Jo'];
export const works = 0.5;
export const zone = { x: 0, y: 0, z: -7, r: 19, pitch: 0.47, dist: 14.8, kill: 13 };

export function ground({ hang, solid, block, knoll, foe, gem, trail, ring, spring, crate, bell, sign, yarn, decor, hum, scene, hook, cable, thing, put }) {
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
  sign('grab', 'Grab the cable', -10.4, 0, 0.6, { r: 6, move: 'cable' });
  cable([[-12.2, 2.8, -2.4], [-22, 4.8, -4.2], [-36, 6.4, -7.4], [-48.2, 5.9, -9]], { saws: [21] });
  foe('imp', -31, 7.4, -9.8, { sight: 12 });
  trail(-18, 2.4, -3.6, -40, 4.4, -8, 6, 0.3);
  hang('crane');
  sign('grab', 'Grab the hook', 10.6, 0, -6.4, { r: 6, move: 'hook' });
  hook(21.6, 7.6, -3.4);
  hook(37.4, 9, -6.4, { path: [[34.4, 9, -5.8], [41, 9, -7]], period: 2.6 });
  trail(15, 2.2, -2.6, 28.6, 3, -4.6, 4, -0.5);
  // The way up. Five steps, each on its own chains.
  thing('bridge', 0, 3.2, -23.9, {
    after: 'rescue', yaw: N, skin: 'girder',
    parts: [[5.2, 1.9, 5.4, 5], [12.2, 3.8, 5.4, 5], [19.2, 5.7, 5.4, 5], [26.2, 7.6, 5.4, 5], [33.2, 9.4, 5.4, 5]],
  });
}

// ---- How the pilot gets through -----------------------------------------------

export const tour = [
  function* home(p) {
    p.mark('market square');
    yield* p.wait(0.4);
    yield* p.walk(-3, 5.4);
  },
  function* alley(p) {
    yield* p.clear(0, -6, 6);
    yield* fetch(p, 'Kit');
    p.mark('site office');
    yield* p.walk(-8.4, -9.6);
    yield* p.leap(-9.6, -14.4, { early: 3.4 });
    yield* p.leap(-5, -18, { early: 4 });
    yield* p.clear(-1.6, -19.6, 6);
    yield* fetch(p, 'Otto');
    p.mark('the tower next door');
    yield* p.walk(5.6, -20.6);
    yield* p.leap(9.8, -20.6, { early: 3.6 });
    yield* p.leap(14.2, -17.6, { early: 3.8 });
    yield* p.leap(15.4, -21.8, { early: 3.6 });
    yield* fetch(p, 'Nell');
    p.mark('back down');
    yield* p.leap(8, -8);
    p.mark('off the lorry');
    yield* p.walk(-11.6, 3);
    yield* p.leap(-17.6, 3.6);
    yield* fetch(p, 'Jo');
    yield* bounce(p, -17.6, 1.4, -9, 1.4);
    p.mark('the cable west');
    yield* p.walk(-9, -2);
    yield* p.ride(cableAt(p, 0), -52, -9);
    p.mark('depot');
    yield* p.walk(-52, -5);
  },
];
