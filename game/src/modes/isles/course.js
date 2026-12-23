// Crash Isles. One of the bullies' freighters came down here with three Hums
// in its hold. The wreck lies in the middle, one isle to the west is all hooks
// and saws, one to the east all claps and bangs, and the way up north only
// opens for somebody who has all three. The pilot goes west first.
import { courseKit } from '../../game/course/kit.js';
import { orbit, travel } from '../../game/camera/shots.js';
import * as beach from './places/beach.js';
import * as wreck from './places/wreck.js';
import * as sawtooth from './places/sawtooth.js';
import * as boiler from './places/boiler.js';
import * as peak from './places/peak.js';

const PLACES = [beach, wreck, sawtooth, boiler, peak];

export function buildIsles() {
  const kit = courseKit();
  const { course } = kit;
  kit.start(0, 0, 8);
  course.floor = -60;
  course.ring = { ...peak.TOP, r: 9.6 };
  for (const { ground } of PLACES) ground(kit);
  course.legs = PLACES.flatMap(({ tour }) => tour);
  // North is up, nearly always. Each place says how much of it he needs to see.
  course.roam = { yaw: 0, pitch: 0.47, dist: 14, kill: 11, hold: 2.6, zones: PLACES.map(({ zone }) => zone) };
  course.rules = { kind: 'rescue', need: 3, last: 'queen', places: PLACES.map(({ name }) => name) };
  course.acts = PLACES.map(({ name, works }) => ({ at: 0, title: name, sub: 'Crash Isles', works, warmth: 0.12, sky: 0 }));
  // Three free: the way up comes down, piece by piece.
  course.reveal = { shots: [travel({ time: 3.4, out: 0.8, hold: true, fov: 50, from: [-11, 9.4, -46], to: [-7.4, 8, -50.4], look: [1.5, 5.6, -63], lookTo: [0, 9, -78] })] };
  course.cheer = { shots: [orbit({ time: 5.2, hold: true, r: 7.4, up: 1.7, lift: 1.1, from: -0.75, to: 0.4, fov: 44, who: ({ hero }) => hero })] };
  return course;
}
