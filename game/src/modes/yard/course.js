// The yard: one iron deck in the sky for Arcade and Practice. A brawl floor
// with a step up on either side, a spring in two corners and a grip over the
// back, so the hands have somewhere to go when the floor gets crowded. From the
// third round on the place itself joins in.
import { rect } from '../../game/course/solids.js';
import { brawl, lesson } from './tour.js';

const { PI } = Math;
const N = PI;
export const YARD = { w: 24, d: 18 };
const BACK = -YARD.d / 2;

const blank = () => ({
  solids: [], foes: [], springs: [], grips: [], gates: [], drawers: [], bells: [], marbles: [], shooters: [], yarns: [], mallets: [],
  rails: [], crates: [], walls: [], signs: [], decor: [], route: [], acts: [], frames: [], things: [], hums: [], scenes: [],
});

function deck(course) {
  const { w, d } = YARD;
  let id = 0;
  const solid = (skin, x, y, z, sw, sd, depth, more = {}) => course.solids.push({
    id: `${skin}${id++}`, skin, x, top: y, z, poly: rect(sw, sd, more.cut || 0), depth, seed: id, held: 'crane', ...more,
  });
  solid('stone', 0, 0, 0, w, d, 1.6, { cut: 3.4 });
  for (const side of [-1, 1]) {
    solid(side < 0 ? 'red' : 'blue', side * (w / 2 + 2.6), 1.5, -3, 4.4, 5.4, 1.2);
    course.springs.push({ x: side * (w / 2 - 2.1), y: 0, z: d / 2 - 2.3, height: 4.4 });
  }
  solid('gold', 0, 3, BACK - 4.4, 6, 4, 1.1);
  course.grips.push({ x: 0, y: 5.4, z: BACK - 3.4, style: 'float' });
  course.start = { x: 0, y: 0, z: 4.6, yaw: N };
  course.roam = { yaw: 0, pitch: 0.5, dist: 16, kill: 9, hold: 3.2, zones: [{ x: 0, y: 0, z: -0.6, r: 30, lean: 0.55 }] };
  return solid;
}

// What comes and goes. A round asks for it by the name in `prop`.
function machines(course, solid) {
  course.grips[0].prop = 'grip';
  const saw = (prop, a, b, more) => course.rails.push({ prop, from: { x: a[0], z: a[1] }, to: { x: b[0], z: b[1] }, y: 0, period: 5.4, ...more });
  saw('saws', [-9.6, -4.4], [9.6, -4.4]);
  saw('saws', [9.6, 2], [-9.6, 2]);
  saw('gates', [-6.4, -6.6], [-6.4, 6.6], { period: 4.4 });
  saw('gates', [6.4, 6.6], [6.4, -6.6], { period: 4.4 });
  course.mallets.push({ prop: 'mallet', x: 0, y: 0, z: -1, arms: 2, len: 3, speed: 1.5 });
  // One ball of yarn on the step, fresh every round once it gets rough.
  course.yarns.push({ x: -YARD.w / 2 - 2.6, y: 1.5, z: -3 });
  // Two floors behind the deck. One clap and the other one is there.
  for (const side of [-1, 1]) solid(side < 0 ? 'swapRed' : 'swapBlue', side * 6.4, 0, BACK - 2.5, 5, 5, 1.1, { swap: side < 0 ? 0 : 1, prop: 'trap' });
  course.things.push({ kind: 'hook', x: -7, y: 3.6, z: -10, after: 'hook', path: [{ x: -7, y: 3.6, z: -10 }, { x: 7, y: 3.6, z: -10 }], period: 3.4 });
}

const w = (kind, x, z, more) => ({ kind, x, z, ...more });
const two = { tier: 2 };
const three = { tier: 3 };

// One idea each, and somebody who can be used against his friends. `use` is
// what the yard adds, `keep` how many may be left when the next lot drops in.
export const ROUNDS = [
  { name: 'Warm-up', sub: 'Throw one at the others', waves: [
    [w('boing', -2, -4), w('boing', 2, -4)],
    [w('boing', -5, -2), w('boing', 0, -5), w('boing', 5, -2)],
    [w('bonk', 0, -4), w('boing', -3.4, -5), w('boing', 3.4, -5)],
  ] },
  { name: 'Short Fuse', sub: 'Bombs are for sharing', waves: [
    [w('bomb', 0, -2.4), w('boing', -3, -5), w('boing', 3, -5)],
    [w('bomb', -5, -1), w('bonk', 2, -5), w('boing', 0, -6), w('boing', 4.4, -5)],
    [w('bomb', -5, -2), w('bomb', 5, -2), w('bonk', -2, -6), w('bonk', 2, -6)],
  ] },
  { name: 'Table Saws', sub: 'They cut everybody', use: ['saws'], waves: [
    [w('saw', 0, -6), w('boing', -4, -2), w('boing', 4, -2)],
    [w('bonk', -5, -1.4, two), w('boing', 0, -6, two), w('boing', 3, -6, two), w('boing', 6, -1.4)],
    [w('saw', -6, -2, two), w('saw', 6, -2), w('bonk', 0, -6, two)],
  ] },
  { name: 'Big Mouth', sub: 'Clap his shout back', waves: [
    [w('oi', 0, -6), w('boing', -3, -4), w('boing', 3, -4)],
    [w('oi', -5, -6), w('bonk', -1, -5, two), w('bonk', 3, -4, two), w('boing', -4, -2, two)],
    [w('oi', -5, -5), w('oi', 5, -5), w('saw', 0, -6, two), w('boing', 0, -3, two)],
  ] },
  { name: 'Wrecking Party', sub: 'Punch the ball', use: ['mallet'], waves: [
    [w('conk', 0, -6.4), w('boing', -5, -3, two), w('boing', 5, -3, two)],
    [w('conk', -6, -5), w('bonk', -3, -6, two), w('bomb', 3, -6), w('boing', 6, -3, two)],
    [w('conk', -6, -5), w('conk', 6, -5), w('bonk', 0, -6.4, two), w('bomb', 3, -6)],
  ] },
  { name: 'Trapdoor', sub: 'Clap and the floor goes', use: ['trap'], waves: [
    [w('achoo', -1.1, 0, { trap: true, ...two }), w('achoo', 1.1, 0, { trap: true, ...two }), w('boing', 0, -3, two)],
    [w('achoo', 0, 0, { trap: true, ...two }), w('imp', -4, -4, { y: 3, ...two }), w('imp', 4, -4, { y: 3, ...two }), w('bonk', 0, -4, two)],
    [w('achoo', -1.1, 0, { trap: true, ...two }), w('achoo', 1.1, 0, { trap: true, ...two }), w('oi', 5, -3), w('boing', -5, -3, two)],
  ] },
  { name: 'Lost Property', sub: 'Pull the net over him', use: ['hook'], waves: [
    [w('yoink', 0, -5), w('boing', -4, -4, two), w('boing', 4, -4, two)],
    [w('yoink', -5, -5), w('bonk', 5, -5, two), w('bonk', 2, -6, two), w('boing', 0, -3, two)],
    [w('yoink', -5, -5), w('yoink', 5, -5), w('saw', 0, -6, two), w('achoo', 7, -3, two)],
  ] },
  { name: 'Timber', sub: 'He falls on anybody', use: ['gates'], waves: [
    [w('timber', 0, -3, two), w('boing', -3.4, -5, three), w('boing', 3.4, -5, three)],
    [w('blockade', -3, -5, two), w('timber', 3, -4, two), w('bomb', 0, -6, three)],
    [w('timber', -3, -4, three), w('timber', 3, -4, three), w('blockade', 0, -6.4, three), w('boing', 0, -1, three)],
  ] },
  { name: 'Night Shift', sub: 'Everybody in', use: ['hook'], waves: [
    [w('thud', 0, -2.4, { stays: true }), w('conk', -6, -5), w('oi', 6, -5), w('bonk', 0, -6, three)],
    [w('yoink', 5, -5), w('achoo', -7, -5, three), w('imp', 0, -6, { y: 3, ...three }), w('bomb', 4, -2, three)],
    [w('walker', 0, -6, three), w('boing', -6, -3, three), w('boing', 6, -3, three)],
  ] },
  { name: 'His Turn', sub: 'Mind the ropes', use: ['king'], waves: [
    [w('king', 0, 0, { arena: 8.4, view: { dist: 3.5, lift: 1.7 } }), w('queen', 0, BACK - 4.4, { y: 3, quiet: true, stays: true })],
  ] },
];

export function buildArcade() {
  const course = blank();
  machines(course, deck(course));
  course.rules = { kind: 'arena', rounds: ROUNDS };
  course.legs = [brawl];
  course.acts = [{ at: 0, title: 'Arcade', sub: 'The Yard', warmth: 0, works: 0.5, sky: 0 }];
  return course;
}

export function buildPractice(foe = 'bonk') {
  const course = blank();
  deck(course);
  course.rules = { kind: 'spar', foe, at: { x: 0, y: 0, z: -4 } };
  course.legs = [lesson];
  course.acts = [{ at: 0, title: 'Practice', sub: '', warmth: 0, works: 0, sky: 0 }];
  return course;
}
