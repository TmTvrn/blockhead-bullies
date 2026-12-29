// When what happens, in seconds: how long each clip takes, and the moments that more than one file needs.
export const TOTAL = {
  notice: 0.6,
  wind: 2.3,
  strike: 0.55,
  recover: 6.55,
  swing: 4.6,
  laugh: 2.4,
  gasp: 0.8,
  panic: 1.3,
  ouch: 0.5,
  stun: 2,
  fume: 3,
  disarmed: 7.45,
  surrender: 5,
  helps: 6.4,
  fidget: 8.6,
  die: 3.1,
};

// ---- Heavy or not?
export const GO = 0.09, // so long after the strike began he lets go; from here on count
  HIT = 0.19; // the tray is down

// ---- Helps: the odd fruit flies up, lands on his head, both trays are level; each takes its own, eats, puts up a new one from behind its back; the one on his head rolls down into the left tray.
export const TOSS = 2.36,
  LAND = 3.0,
  TAKE = 3.36,
  EAT = [3.58, 4.5],
  NEW = 4.66,
  ROLL = [5.2, 5.8];
