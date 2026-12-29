// When what happens, in seconds.
/** How long each clip takes. */
export const TOTAL = {
  notice: 0.6,
  wind: 2.3,
  strike: 1.0,
  recover: 10.4,
  flick: 4.6,
  laugh: 2.4,
  gasp: 0.8,
  panic: 1.3,
  ouch: 0.5,
  stun: 2,
  disarmed: 6.7,
  surrender: 4,
  helps: 7.2,
  fidget: 8.4,
  die: 2.6,
};
// After the shot. The gold one hops on his head with the kick and comes down again in its cup (LAND); the tube falls on its mouth (TOUCH); he calls the herd home (CALL),
// ducks under the tube, throws it over (HEAVE) and stands again (STOOD); he sees that one is missing (SEE), looks under both treads, shakes the tube, bows,
// and it rolls off his own head (ROLL) onto his foot (BONK) and into his hand (CATCH); he puts it back (PUT).
export const LAND = 0.42,
  TOUCH = 0.5,
  CALL = 2.3,
  UPAT = 4.42,
  HEAVE = UPAT + 0.16,
  STOOD = HEAVE + 0.24,
  LATER = UPAT + 0.35 - 4.72, // the rest was drawn with another UPAT
  SEE = 5.45 + LATER,
  LOOK1 = 5.72 + LATER,
  LOOK2 = 6.38 + LATER,
  SHAKE = 7.04 + LATER,
  BOW = 7.5 + LATER,
  ROLL = 7.98 + LATER,
  BONK = 8.3 + LATER,
  CATCH = 8.66 + LATER,
  PUT = 9.2 + LATER + 0.1;
// The slide: every STEP seconds he lifts the next one. Seconds in the round of one: when it leaves his hand, when it is at the end of the slide, when it stands on the floor; when the careful one is pushed off, and how long all of it takes.
export const STEP = TOTAL.helps / 4,
  UP = 0.95,
  DOWN = 2.5,
  LANDED = 2.95,
  BUMP = STEP + 2.36;
