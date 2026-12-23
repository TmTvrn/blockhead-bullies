// A trailer is the same game, played by the same pilot, with the walking cut
// out. While one clip is on the screen the next ones are played in the dark, a
// few milliseconds a frame, up to the moment they want to be seen.
//
// A clip:
//   at     when it starts, in seconds of the music
//   mode   whose place it is, `from` the bell to start at, by name
//   on     'catch/bonk': the event it is about. `nth` counts, `after` is how
//          many seconds must have passed, `lead` how long before it we join
//   time   or simply so many seconds after the bell
//   still  nobody plays, Pip just stands there. `rest`: he plays up to so many
//          seconds before the clip, and then has a look himself
//   setup  changes the stage before the first tick
//   shots  camera moves (see shots.js). The last one holds until the next cut
//   card   what is written over it, `cards` for later ones: [[seconds, card]]
import { Pilot } from './pilot.js';
import { Stage } from './stage.js';
import { STEP } from './tuning.js';

const NONE = { x: 0, z: 0, jump: false, jumpHeld: false, hand: false, handHeld: false, clap: false };
// Nobody waits longer than this for a moment, in seconds of play.
const PATIENCE = 100;
// This many clips are kept standing at their first frame.
const AHEAD = 10;

const { round, max } = Math;

export class Reel {
  // `courses` by mode. Clips in order, each with its `at`.
  constructor(courses, clips) {
    this.courses = courses;
    this.queue = clips.map((clip) => ({ clip, stage: null, pilot: null, tick: 0, goal: null, seek: false, ready: false, lost: false }));
    this.last = clips.at(-1);
  }

  // When the next picture is due.
  get due() {
    return this.queue[0]?.clip.at ?? Infinity;
  }

  open(n, seek) {
    const { clip } = n;
    const course = this.courses[clip.mode || 'valley'];
    const from = typeof clip.from === 'string' ? course.marks[clip.from].bell : clip.from ?? -1;
    n.stage = new Stage(course, { from });
    clip.setup?.(n.stage);
    n.pilot = clip.still ? null : new Pilot(n.stage, { from, show: true });
    n.tick = 0;
    n.seek = seek;
  }

  // One tick of one clip. First it looks for its moment, then it is played
  // again and stops just before it. The same buttons always do the same.
  step(n) {
    const { clip } = n;
    if (!n.stage) {
      if (clip.on && clip.found === undefined) {
        n.left = clip.nth || 1;
        this.open(n, true);
      } else {
        n.goal = max(0, round((clip.on ? clip.found - (clip.lead || 0) : clip.time || 0) / STEP));
        this.open(n, false);
      }
    }
    const { stage, pilot } = n;
    if (!n.seek && n.tick >= n.goal) {
      n.ready = true;
      return;
    }
    try {
      const idle = !pilot || (!n.seek && clip.rest !== undefined && n.tick >= n.goal - clip.rest / STEP);
      stage.tick(idle ? NONE : pilot.read());
    } catch {
      n.lost = true;
    }
    n.tick++;
    if (n.seek && !n.lost && stage.time >= (clip.after || 0)) {
      for (const e of stage.events) {
        if (`${e.type}/${e.kind || ''}` !== clip.on && e.type !== clip.on) continue;
        if (--n.left) continue;
        // Counted in ticks: the stage's own clock stops for every good hit.
        clip.found = n.tick * STEP;
        n.stage = n.pilot = null;
        return;
      }
    }
    stage.events.length = 0;
    if (stage.time > PATIENCE) n.lost = true;
    if (n.lost) n.ready = true;
  }

  // Works for so many milliseconds. True once the next clip can be shown.
  prepare(ms, many = AHEAD) {
    const end = performance.now() + ms;
    for (const n of this.queue.slice(0, many)) {
      while (!n.ready) {
        for (let i = 0; i < 12 && !n.ready; i++) this.step(n);
        if (performance.now() >= end) return this.queue[0].ready;
      }
    }
    return true;
  }

  // The next clip at its first frame, or null when the reel has run out. A clip
  // whose moment never came is left out, and the one before it stays.
  take() {
    const n = this.queue.shift();
    if (!n) return null;
    while (!n.ready) this.step(n);
    return n;
  }
}

// How long each picture stands, and room for a camera that is a little late.
export function schedule(clips, length) {
  clips.forEach((clip, i) => {
    clip.length = (clips[i + 1]?.at ?? length) - clip.at;
    const before = clip.shots.slice(0, -1).reduce((n, s) => n + s.time, 0);
    clip.shots.at(-1).time = clip.length - before + 0.6;
  });
  return clips;
}
