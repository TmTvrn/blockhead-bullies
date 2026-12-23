// Bully City. They are building themselves a town out of everything they took.
// Six districts, four Hums in each, and no right order. The market square lies
// in the middle, running cables and hooks lead round the outside, and up the
// middle there is a stair that only comes down for somebody with friends. The
// pilot goes once round the outside, with a detour to everybody, and then up.
import { courseKit } from '../../game/course/kit.js';
import { orbit, travel } from '../../game/camera/shots.js';
import * as alley from './districts/alley.js';
import * as copper from './districts/copper.js';
import * as gardens from './districts/gardens.js';
import * as mill from './districts/mill.js';
import * as harbor from './districts/harbor.js';
import * as court from './districts/court.js';

export const DISTRICTS = [alley, copper, gardens, mill, harbor, court];
const NEED = 14;

export function buildCity() {
  const kit = courseKit();
  const { course } = kit;
  kit.start(0, 0, 9);
  course.floor = -60;
  course.ring = { ...court.COURT, r: 11.6 };
  // Who lives where. Every street hands its people out in this order.
  DISTRICTS.forEach(({ ground, hums }, place) => {
    const names = [...hums];
    ground({ ...kit, hum: (x, y, z, more) => kit.hum(x, y, z, { name: names.shift(), place, ...more }) });
  });
  skyline(kit);
  course.legs = DISTRICTS.flatMap(({ tour }) => tour);
  course.roam = { yaw: 0, pitch: 0.47, dist: 14.4, kill: 13, hold: 2.6, zones: DISTRICTS.map(({ zone }) => zone) };
  course.rules = { kind: 'rescue', need: NEED, last: 'crane', places: DISTRICTS.map(({ name }) => name) };
  // Six places at night, and the same six on the morning after.
  const page = (more) => DISTRICTS.map(({ name, works }) => ({ at: 0, title: name, sub: 'Bully City', works, ...more }));
  course.acts = [...page({ look: 'keep', warmth: 0.6, sky: 0.8 }), ...page({ look: 'meadow', sub: 'Good morning', warmth: 0.1, sky: 0 })];
  course.dawn = DISTRICTS.length;
  course.reveal = { shots: [travel({ time: 3.6, out: 0.8, hold: true, fov: 52, from: [-15, 13, -13], to: [-11, 15, -18], look: [1, 5, -38], lookTo: [0, 13, -66] })] };
  course.cheer = { shots: [orbit({ time: 5.2, hold: true, r: 8.4, up: 2, lift: 1.2, from: -0.8, to: 0.35, fov: 46, who: ({ hero }) => hero })] };
  return course;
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
