// Too slow for this machine: one step down. A step that gained nothing is taken back, and that was the last one.
//   const watch = makeWatch({ slower, done })     slower()   takes one step and returns how to take it back, or nothing if there is none left       done   never does anything
//   watch.lap(seconds)   one picture       watch.rest()   something else is slow just now
const PICTURES = 90;
export function makeWatch({ slower, done }) {
  const laps = new Float32Array(PICTURES);
  let n = -60, // below 0 nothing is measured yet
    was = 0,
    undo = null;
  function judge() {
    laps.sort();
    const t = laps[PICTURES >> 1];
    n = -20;
    if (undo && t > was * 0.92 && t < 0.036) {
      undo();
      done = true;
      return;
    }
    undo = null;
    was = t;
    if (t < 0.0185) return;
    undo = slower();
    done = !undo;
  }
  return {
    rest() {
      n = -60;
    },
    lap(seconds) {
      if (done) return;
      if (n >= 0) laps[n] = seconds;
      if (++n === PICTURES) judge();
    },
  };
}
