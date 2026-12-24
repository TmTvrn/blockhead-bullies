// Act 4. The Big Haul.
import { E, N, W } from '../../../game/course/kit.js';
import { disc } from '../../../game/course/solids.js';
import { fightAirship } from '../../../pilot/bosses/airship.js';
import { conga } from '../../../pilot/conga.js';
import { cableAt, foes, hookAt, liftAt } from '../../../pilot/words.js';
import { polar } from '../keep.js';

const { abs, atan2 } = Math;

export function ground({
  hang, stone, solid, block, mover, foe: raw, gem, trail, hook, cable, crate, bell, yarn, sign, way, act, hum, scene, thing, gate, lawn, knoll,
}) {
  const foe = (kind, x, y, z, more) => raw(kind, x, y, z, { tier: 2, ...more });
  hang('prop');
  act('Act 4', 'The Big Haul', { works: 0.5, sky: 1, warmth: 0.35 });
  way(94, 26, -368, { yaw: 0, pitch: 0.4, dist: 14, kill: 11 });
  lawn(98, 26, -368, 14, 12, 5, 2);
  bell(102.4, 26, -365, 100.4, -365.4, N, 'haul', { r: 7 });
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
    foe('saw', x, 38, a, { patrol: [{ x, y: 38, z: a }, { x, y: 38, z: b }], speed: 13, sight: 30 });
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
  sign('grab', 'Fist first, then you', 93.4, 38, -428.6, { r: 6, move: 'follow', count: 3 });
  for (const [x, z] of [[84.6, -432], [77, -433], [69.4, -432]]) foe('imp', x, 40, z, { sight: 0, again: true, post: true, tier: 1 });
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
  const line = posts.map(([x, z]) => ({ x, y: 36.4, z }));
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
  foe('imp', 0, 34.2, -488.6, { sight: 0, quiet: true, tier: 1 });
  foe('imp', -26, 36.8, -519, { sight: 0, quiet: true, tier: 1 });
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
  bell(-44, 38, -540.4, -42, -540.6, N, 'airship', { r: 8.5 });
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

// ---- How the pilot gets through, from bell to bell -----------------------------

export const tour = [
  function* haul(p) {
    const { s, h } = p;
    p.mark('yoink');
    yield* p.until(() => p.foe('yoink', 95, -371, 2)?.sight, 9, 'nobody looks up');
    yield* p.fool('yoink', 95, -371);
    p.mark('all aboard');
    yield* p.walk(98, -372.4);
    yield* p.lift(liftAt(p, 0));
    p.mark('first saw');
    yield* p.walk(98, -388.4);
    yield* p.clear(98, -397.6, 5);
    p.mark('two saws');
    yield* p.walk(98, -400);
    for (let z = -403; z >= -426; z -= 1.4) {
      const lane = s.foes.find((f) => f.patrol && abs(f.x - h.x) < 1.6 && (f.phase === 'strike' || f.phase === 'wind'));
      const side = lane ? (lane.x < 98 ? 100 : 96) : h.x < 98 ? 96 : 100;
      yield* p.dash(side, z);
    }
    yield* p.walk(99, -431);
  },
  function* imps(p) {
    p.mark('imps over nothing');
    yield* p.walk(94, -432);
    yield* p.steps(foes(p, 'imp', (f) => f.post), 58, -430);
    p.mark('trampoline');
    yield* p.clear(56.6, -433.6, 5);
    p.mark('conga line');
    yield* p.walk(50.6, -432);
    yield* conga(p, 19, -432);
  },
  function* dancers(p) {
    p.mark('long cable');
    yield* p.clear(13.4, -431, 5);
    if (p.show) {
      yield* p.walk(12, -434.6);
      yield* p.ride(cableAt(p, 4), -1, -478, { off: 34, onto: cableAt(p, 5) });
      yield* p.ride(cableAt(p, 5), -55, -497);
      yield* p.walk(-55, -499);
      yield* p.ride(cableAt(p, 6), -38, -541);
      return;
    }
    yield* p.walk(16, -434.6);
    yield* p.ride(cableAt(p, 3), -36, -543);
  },
  function* airship(p) {
    p.mark('airship');
    yield* p.walk(-38, -545);
    yield* fightAirship(p, foes(p, 'airship')[0]);
    yield* p.until(() => p.s.won.airship, 6, 'nobody opened the way');
    p.mark('three hooks');
    yield* p.walk(-38, -555.6);
    yield* p.hooks([8, 9, 10].map((i) => hookAt(p, i)), -38, -607, { up: true });
  },
  function* lastSling(p) {
    p.mark('oi and yoink');
    yield* p.fool('oi', -31, -610.4);
    yield* p.fool('yoink', -45, -611);
    p.mark('second sling');
    yield* p.sling(p.s.gates[1]);
  },
];
