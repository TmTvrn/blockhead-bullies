// A trailer is the same game, played by the same pilot, with the walking cut
// out. While one clip is on the screen the next ones are played in the dark, a
// few milliseconds a frame, up to the moment they want to be seen.
//
// A clip:
//   at     when it starts, in seconds of the music
//   mode   whose place it is, `from` the bell to start at, by name
//   on     'catch/bonk': the event it is about, `lead` how long before it we
//          join. `nth` counts, `after` is how many seconds must have passed.
//          `found` is when that is: see scripts/cut.mjs
//   time   or simply so many seconds after the bell
//   still  nobody plays, Pip just stands there. `rest`: he plays up to so many
//          seconds before the clip, and then has a look himself
//   setup  changes the stage before the first tick
//   shots  camera moves (see shots.js). The last one holds until the next cut
//   card   what is written over it, `cards` for later ones: [[seconds, card]]
import { Pilot } from '../../pilot/pilot.js';
import { Stage } from '../../game/stage.js';
import { STEP } from '../../game/tuning.js';

const NONE = { x: 0, z: 0, jump: false, jumpHeld: false, hand: false, handHeld: false, clap: false };
// Nobody waits longer than this for a moment, in seconds of play.
const PATIENCE = 100;
// This many clips are kept standing at their first frame.
const AHEAD = 10;
// What can be played in the dark: at the cut itself, and in every second between.
const AT_ONCE = 60;
const A_SECOND = 240;

const { ceil, round, max } = Math;
const ticks = (seconds) => round(seconds / STEP);
const place = (clip) => clip.mode || 'valley';

// One way through a place. Several clips can be cut from it, one after another.
class Run {
  constructor(course, { from = -1, still, setup }) {
    const bell = typeof from === 'string' ? course.marks[from].bell : from;
    this.stage = new Stage(course, { from: bell });
    setup?.(this.stage);
    this.pilot = still ? null : new Pilot(this.stage, { from: bell, show: true });
    this.tick = 0;
    // From this tick on he keeps his hands off the buttons.
    this.rest = Infinity;
  }

  read() {
    return this.tick++ < this.rest && this.pilot ? this.pilot.read() : NONE;
  }

  step() {
    this.stage.tick(this.read());
  }
}

const together = (a, b) => place(a) === place(b) && a.from === b.from && a.setup === b.setup && !a.still === !b.still;

export class Reel {
  // `courses` by mode. Clips in order, each with its `at` and its `length`.
  constructor(courses, clips) {
    this.courses = courses;
    this.queue = clips.map((clip) => {
      const start = clip.on ? clip.found - (clip.lead || 0) : clip.time || 0;
      const lost = !(start > -1);
      return { clip, lost, ready: lost, goal: max(0, ticks(start)), run: null, after: null, done: false };
    });
    this.queue.forEach((n, i) => this.join(n, this.queue.slice(0, i)));
    this.shown = null;
  }

  // A clip goes on where an earlier one of the same run has stopped, if there
  // is time to play the way from there. If not, it starts at the bell again.
  join(n, before) {
    const { clip, goal } = n;
    if (n.lost || clip.rest !== undefined) return;
    n.after = before.findLast((p) => {
      if (p.lost || p.next || p.clip.rest !== undefined || !together(p.clip, clip)) return false;
      const long = ceil(p.clip.length / STEP);
      if (p.goal + long > goal + 12) return false;
      // In slow motion nobody knows how far he gets.
      const at = p.goal + (p.clip.shots.some((s) => s.rate) ? 0 : long);
      return goal - at < AT_ONCE + A_SECOND * (clip.at - p.clip.at - p.clip.length);
    }) || null;
    if (n.after) n.after.next = n;
  }

  // When the next picture is due.
  get due() {
    return this.queue[0]?.clip.at ?? Infinity;
  }

  step(n) {
    const { clip, goal } = n;
    if (!n.run) {
      n.run = n.after?.run || new Run(this.courses[place(clip)], clip);
      n.after = null;
      if (clip.rest !== undefined) n.run.rest = goal - ticks(clip.rest);
    }
    if (n.run.tick < goal) {
      try {
        n.run.step();
      } catch {
        n.lost = true;
      }
      n.run.stage.events.length = 0;
    }
    n.ready = n.lost || n.run.tick >= goal;
  }

  // Works for so many milliseconds. True once the next clip can be shown.
  prepare(ms, many = AHEAD) {
    const end = performance.now() + ms;
    for (const n of this.queue.slice(0, many)) {
      // Its run is still on the screen, or has yet to get there.
      if (n.after && !n.after.done) continue;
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
    if (this.shown) this.shown.done = true;
    const n = this.queue.shift();
    if (!n) return null;
    while (!n.ready) this.step(n);
    this.shown = n;
    return n;
  }
}

// When the moment of each clip comes, in ticks after its bell, or null if it
// never does. Takes far too long to do it while somebody is watching.
export function seek(courses, clips) {
  const found = clips.map(() => null);
  let open = clips.map((clip, i) => ({ clip, i, left: clip.nth || 1 })).filter((n) => n.clip.on);
  while (open.length) {
    const { clip } = open[0];
    let mine = open.filter((n) => together(n.clip, clip));
    open = open.filter((n) => !mine.includes(n));
    const run = new Run(courses[place(clip)], clip);
    const { stage } = run;
    while (mine.length && run.tick < PATIENCE / STEP) {
      try {
        run.step();
      } catch {
        break;
      }
      for (const e of stage.events) {
        mine = mine.filter((n) => {
          const { on, after = 0 } = n.clip;
          if ((`${e.type}/${e.kind || ''}` !== on && e.type !== on) || stage.time < after || --n.left) return true;
          found[n.i] = run.tick;
          return false;
        });
      }
      stage.events.length = 0;
    }
  }
  return found;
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
