// Keeps the valley smooth on slow machines by drawing fewer pixels. It steps
// down one notch at a time. A notch that buys nothing is handed back at once,
// because then the pixels were never the problem: phones in low power mode show
// thirty frames a second whatever is on the screen.
const STEPS = [1, 0.8, 0.64, 0.52];

export function makePace(apply, { slow = 1 / 44, span = 1.2 } = {}) {
  let level = 0,
    time = 0,
    frames = 0,
    bad = 0,
    before = 0,
    done = false;
  const set = (next) => {
    level = next;
    apply(STEPS[level]);
  };
  return {
    get scale() {
      return STEPS[level];
    },
    // Feed it the real time between two frames, in seconds.
    sample(dt) {
      if (done) return;
      // A hidden tab or a single hitch says nothing about the usual speed.
      if (!(dt > 0) || dt > 0.25) {
        time = frames = 0;
        return;
      }
      time += dt;
      frames++;
      if (time < span) return;
      const mean = time / frames;
      time = frames = 0;
      if (before) {
        const helped = mean < before * 0.92;
        before = 0;
        if (!helped) {
          set(level - 1);
          done = true;
          return;
        }
      }
      bad = mean > slow ? bad + 1 : 0;
      if (bad < 2) return;
      bad = 0;
      if (level === STEPS.length - 1) {
        done = true;
        return;
      }
      before = mean;
      set(level + 1);
    },
    // A new screen starts a new count.
    rest() {
      time = frames = bad = before = 0;
    },
  };
}
