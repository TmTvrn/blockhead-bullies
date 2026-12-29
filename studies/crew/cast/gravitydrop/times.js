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
  helps: 5.8,
  fidget: 8.6,
  die: 3.1,
};

// ---- Heavy or not?
export const GO = 0.09, // so long after the strike began he lets go; from here on count
  HIT = 0.19; // the tray is down

// ---- Helps: the little one takes a fruit out of the heavy tray, gives it to the light one, they are level; it hangs on the rim, and puts the fruit back.
export const TAKE = 0.98,
  GIVE = 2.0,
  LEVEL = 2.75,
  BACK = 4.05,
  PUT = 5.35;
