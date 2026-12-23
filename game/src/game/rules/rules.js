// What a place asks of Pip. A journey only wants him at the far end, the others
// have a file each. All of them are { begin?, tick?, event?, save?, load?, view? }.
import { Arena } from './arena.js';
import { Rescue } from './rescue.js';
import { Spar } from './spar.js';

// Journey: the course and its boss decide everything.
class Journey {
  view() {
    return null;
  }
}

export const RULES = { journey: Journey, arena: Arena, spar: Spar, rescue: Rescue };

export const makeRules = (stage, data) => new RULES[data?.kind || 'journey'](stage, data || {});
