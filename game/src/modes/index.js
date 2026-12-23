// Every way to play. They all run on the same stage, with the same Pip, the
// same hands and the same bullies. Only the place and the terms change.
import { buildCourse } from '../stage/course.js';
import { buildArcade, buildPractice } from '../stage/courses/arena.js';
import { buildCity } from '../stage/courses/city.js';
import { buildIsles } from '../stage/courses/isles.js';
import { trailer } from '../stage/courses/trailer.js';
import { walkthrough } from '../stage/courses/walkthrough.js';
import { opening, survey } from '../stage/moments.js';

const yard = survey({ x: 0, y: 0, z: -1 });

export const MODES = {
  valley: {
    name: 'Spring Valley', world: 'World 1', pitch: 'Take the valley back.', build: buildCourse, open: opening, music: 'valley', par: 330,
    shots: walkthrough, trailer,
  },
  isles: { name: 'Crash Isles', world: 'Side trip', pitch: 'Three crates. Three friends. Any way you like.', build: buildIsles, open: survey({ x: 0, y: 3, z: -42 }), music: 'isles' },
  arcade: { name: 'Arcade', world: 'The Yard', pitch: 'Ten rounds. One hero. No breaks.', build: buildArcade, open: yard, music: 'arcade' },
  city: { name: 'Bully City', world: 'Side trip', pitch: 'Twenty-four Hums. One long night.', build: buildCity, open: survey({ x: 0, y: 2, z: -8 }), music: 'city', keeps: true },
  practice: { name: 'Practice', world: 'The Yard', pitch: 'Pick a bully. Learn every trick.', build: buildPractice, music: 'practice', free: true },
};

export const ORDER = Object.keys(MODES);
