// What the bullies get up to when Pip is not there yet: with a Hum, and among
// themselves. How a gag is written is explained in gags/script.js.
import { girder, rock, sneeze } from './gags/amongBullies.js';
import { gang, hat, peg } from './gags/pestered.js';
import { ball, cushion, trampoline } from './gags/satOn.js';
import { keepaway, pinata, tea } from './gags/thrown.js';

export const GAGS = { keepaway, peg, pinata, tea, gang, trampoline, hat, ball, cushion };
export const SKITS = { girder, rock, sneeze };

// One step of a gag's clock: everybody in place, and every noise once.
export function step(gag, t, dt, foe, hum, cue, prop) {
  const now = t % gag.time;
  gag.play(now, foe, hum, prop);
  if (!cue) return;
  for (const c of gag.cues) {
    const since = now - c[0];
    if (since >= 0 && since < dt) cue(c[1], c[2]);
  }
}
