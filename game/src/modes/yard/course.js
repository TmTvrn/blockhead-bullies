// The yard: one iron deck in the sky for Arcade and Practice. A brawl floor
// with a step up on either side, a spring in two corners and a grip over the
// back, so the hands have somewhere to go when the floor gets crowded. From the
// third round on the place itself joins in.
import { courseKit } from '../../game/course/kit.js';
import { rect } from '../../game/course/solids.js';
import { ROUNDS } from './rounds.js';
import { brawl, lesson } from './tour.js';

const WIDE = 24;
const DEEP = 18;
const BACK = -DEEP / 2;
const SIDES = [-1, 1];

function deck({ course, start, hang, solid, block, spring, grip }) {
  hang('crane');
  start(0, 0, 4.6);
  solid('stone', 0, 0, 0, rect(WIDE, DEEP, 3.4), 1.6);
  for (const side of SIDES) {
    block(side < 0 ? 'red' : 'blue', side * (WIDE / 2 + 2.6), 1.5, -3, 4.4, 5.4, 1.2);
    spring(side * (WIDE / 2 - 2.1), 0, DEEP / 2 - 2.3, 4.4);
  }
  block('gold', 0, 3, BACK - 4.4, 6, 4, 1.1);
  grip(0, 5.4, BACK - 3.4);
  // It is part of no act, so nobody puts a winch or a sign up on it.
  for (const s of course.solids) s.act = undefined;
  course.roam = { yaw: 0, pitch: 0.5, dist: 16, kill: 9, hold: 3.2, zones: [{ x: 0, y: 0, z: -0.6, r: 30, lean: 0.55 }] };
}

// What comes and goes. A round asks for it by the name in `prop`.
function machines({ course, put, rail, yarn, swap, hook }) {
  course.grips[0].prop = 'grip';
  const saws = { prop: 'saws', period: 5.4 };
  const gates = { prop: 'gates', period: 4.4 };
  rail([-9.6, -4.4], [9.6, -4.4], 0, saws);
  rail([9.6, 2], [-9.6, 2], 0, saws);
  rail([-6.4, -6.6], [-6.4, 6.6], 0, gates);
  rail([6.4, 6.6], [6.4, -6.6], 0, gates);
  put('mallets', { prop: 'mallet', x: 0, y: 0, z: -1, arms: 2, len: 3, speed: 1.5 });
  // One ball of yarn on the step, fresh every round once it gets rough.
  yarn(-WIDE / 2 - 2.6, 1.5, -3);
  // Two floors behind the deck. One clap and the other one is there.
  for (const side of SIDES) swap(side < 0 ? 0 : 1, side * 6.4, 0, BACK - 2.5, 5, 5, { prop: 'trap' });
  hook(-7, 3.6, -10, { after: 'hook', path: [[-7, 3.6, -10], [7, 3.6, -10]], period: 3.4 });
}

export function buildArcade() {
  const kit = courseKit();
  const { course } = kit;
  deck(kit);
  machines(kit);
  course.rules = { kind: 'arena', rounds: ROUNDS };
  course.legs = [brawl];
  course.acts = [{ at: 0, title: 'Arcade', sub: 'The Yard', warmth: 0, works: 0.5, sky: 0 }];
  return course;
}

export function buildPractice(foe = 'bonk') {
  const kit = courseKit();
  const { course } = kit;
  deck(kit);
  course.rules = { kind: 'spar', foe, at: { x: 0, y: 0, z: -4 } };
  course.legs = [lesson];
  course.acts = [{ at: 0, title: 'Practice', sub: '', warmth: 0, works: 0, sky: 0 }];
  return course;
}
