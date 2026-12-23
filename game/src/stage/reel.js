// A trailer is the same stage, played by the same pilot, with the walking cut
// out. While one clip is on the screen the next is played in the dark, a few
// milliseconds a frame, up to the moment it wants to be seen.
//
// A clip: { name, from: the bell to start at, ready(stage), time, shots, card }.
import { Pilot } from './pilot.js';
import { Stage } from './stage.js';

// Nobody waits longer than this for a moment, in seconds of play.
const PATIENCE = 45;

export class Reel {
  constructor(course, clips) {
    this.course = course;
    this.clips = clips;
    this.index = -1;
    this.next = null;
    this.queue();
  }

  queue() {
    const clip = this.clips[++this.index];
    if (!clip) {
      this.next = null;
      return;
    }
    const { keep = null } = clip;
    // A clip says which bell by name. Rooms move, names stay.
    const from = typeof clip.from === 'string' ? this.course.marks[clip.from].bell : clip.from ?? -1;
    const stage = new Stage(this.course, { from, keep });
    this.next = { clip, stage, pilot: new Pilot(stage, { from, show: true }), ready: !clip.ready, lost: false };
  }

  step(n) {
    const { clip, stage, pilot } = n;
    try {
      stage.tick(pilot.read());
    } catch {
      n.lost = true;
    }
    stage.events.length = 0;
    if (stage.time > PATIENCE || stage.status !== 'live') n.lost = true;
    n.ready = n.lost || clip.ready(stage);
  }

  // True once the next clip stands at its first frame.
  prepare(ms) {
    const n = this.next;
    if (!n) return true;
    const end = performance.now() + ms;
    while (!n.ready && performance.now() < end) for (let i = 0; i < 12 && !n.ready; i++) this.step(n);
    return n.ready;
  }

  // The next clip, or null when the reel has run out. A clip whose moment
  // never came is left out.
  take() {
    for (;;) {
      const n = this.next;
      if (!n) return null;
      while (!this.prepare(50));
      this.queue();
      if (!n.lost) return n;
    }
  }
}
