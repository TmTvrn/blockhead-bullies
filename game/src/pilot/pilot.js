// Plays a course from its first lawn to its last bell without a screen.
//
// He sees what a player sees: where he stands, where the ground ends, and the
// tell of whoever is winding up. He presses the same buttons. If a jump is too
// long or a bully unfair, he falls or bleeds, and the stage test fails. He also
// plays the demo on the title screen, and the trailer.
//
// fingers.js  the stick, the buttons, waiting      eyes.js   what is coming
// legs.js     walking and jumping                  hands.js  things to hold on to
// fists.js    fights, bosses/ the big ones         words.js  what tours ask for
import { NONE } from './fingers.js';
import { Fists } from './fists.js';

export class Pilot extends Fists {
  // `show` is the way he plays when somebody watches: the high road, a hum in
  // passing, and never the same blow twice.
  constructor(stage, { from = -1, log = null, show = false } = {}) {
    super(stage);
    this.show = show;
    this.log = log;
    this.done = false;
    this.script = this.play(from);
  }

  // One leg from every bell, so he can start wherever Pip wakes up.
  * play(from = -1) {
    for (const leg of (this.s.course.legs || []).slice(from + 1)) yield* leg(this);
  }

  // One tick of input.
  read() {
    Object.assign(this.keys, NONE);
    if (!this.done) this.done = !!this.script.next().done;
    return this.keys;
  }
}

// Runs a pilot to the end, or until he gives up.
export function fly(stage, { Script = Pilot, limit = 900, each = null, log = null, show = false } = {}) {
  const pilot = new Script(stage, { log, show });
  let i = 0;
  while (!pilot.done && stage.time < limit) {
    stage.tick(pilot.read());
    each?.(stage, i++, pilot);
    stage.events.length = 0;
  }
  return pilot;
}
