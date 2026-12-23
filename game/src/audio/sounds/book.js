// The book of sounds. A subject has one file in book/, with two lists:
//   TAKES  how a sound is made. name: [level, seconds, takes, build(k, take number), the note it is tuned to]
//          where `k` is a Take. A LOOP has no number of takes and no note.
//   CUES   when it is heard. What the game or the front says: (a, e, kind, power)
//          where `a` is the booth (hit, say, gang, stinger, duck...) and `e` is the event.
// A new sound is an entry in one of these files and nothing else.
import * as around from './book/around.js';
import * as crew from './book/crew.js';
import * as finds from './book/finds.js';
import * as front from './book/front.js';
import * as hands from './book/hands.js';
import * as hires from './book/hires.js';
import * as hits from './book/hits.js';
import * as hums from './book/hums.js';
import * as machines from './book/machines.js';
import * as manners from './book/manners.js';
import * as oom from './book/oom.js';
import * as pip from './book/pip.js';
import * as royals from './book/royals.js';
import * as tunes from './book/tunes.js';

const SUBJECTS = [hits, hands, pip, finds, hums, oom, manners, crew, hires, royals, machines, around, front, tunes];

export const { LOOPS } = around;
export const { STINGERS } = tunes;
export const TAKES = Object.assign({}, ...SUBJECTS.map((s) => s.TAKES));
export const CUES = Object.assign({}, ...SUBJECTS.map((s) => s.CUES));
