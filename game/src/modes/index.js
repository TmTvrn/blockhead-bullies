// Every way to play. They all run on the same stage, with the same Pip, the
// same hands and the same bullies. Only the place and the terms change.
import { buildCourse } from '../stage/course.js';
import { buildArcade, buildPractice } from '../stage/courses/arena.js';
import { trailer, walkthrough } from '../stage/courses/valleyReel.js';
import { opening, survey } from '../stage/moments.js';

const yard = survey({ x: 0, y: 0, z: -1 });

export const MODES = {
  valley: {
    name: 'Spring Valley', world: 'World 1', pitch: 'Take the valley back.', build: buildCourse, open: opening, music: 'valley', par: 330,
    shots: walkthrough, trailer,
  },
  arcade: { name: 'Arcade', world: 'The Yard', pitch: 'Ten rounds. One hero. No breaks.', build: buildArcade, open: yard, music: 'valley' },
  practice: { name: 'Practice', world: 'The Yard', pitch: 'Pick a bully. Learn every trick.', build: buildPractice, music: 'valley', free: true },
};

export const ORDER = Object.keys(MODES);
