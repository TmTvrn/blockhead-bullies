// When what happens, in seconds: what more than one file has to know. The dance has its own times in dance.js.

// How long each clip is. (The dance itself: LOOP and what follows in dance.js.)
export const TOTAL = {
  notice: 0.7,
  wind: 2.1,
  recover: 6.4,
  waltz: 5.0,
  fidget: 8.8,
  laugh: 2.4,
  gasp: 1.1,
  panic: 1.4,
  ouch: 0.5,
  disarmed: 7.6,
  surrender: 4,
  helps: 7.6,
  die: 2.95,
};
// ---- Pirouette!  A curtsy, up on the point, four clicks backwards, and one long breath.
export const NOTCH = [0.92, 1.1, 1.26, 1.4];
export const UP = 7.45 - 0.1;
// ---- Waltz!  One, two, SWISH. Three bars, a third of a turn on every third beat, and a bow that nobody claps for.
// Small and neat, then wide, then the long run-up and a whole turn that nearly takes him off his feet.
export const BEAT = 0.34;
export const BARAT = [0, 3 * BEAT, 6 * BEAT, 10.2 * BEAT];
export const RUNUP = [2, 2, 2.75];
// ---- helps: all of the rope is on his skirt; he shakes it off; the little one jumps into the ring, is caught in it, and lies in the tangle again. He hops over what is being pulled away from under him.
export const WOUND = [0.45, 3.7],
  SHAKE = 4.15,
  LEAP = 5.5,
  CAUGHT = 5.86,
  UPSY = 5.9,
  AGAIN = 6.5;
