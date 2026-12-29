// When what happens, in seconds. Clips and reel read it here.

export const D = {
  notice: 0.85,
  wind: 2.5,
  strike: 0.6,
  recover: 7.5,
  throw: 5.4,
  fidget: 9,
  laugh: 2.6,
  gasp: 0.8,
  ouch: 0.55,
  stun: 2,
  fume: 3,
  disarmed: 7.8,
  surrender: 4,
  helps: 6.4,
  die: 2.6,
};
// In the strike: the slab hits the floor. Counted from then on he is `planted`, on into the recovery.
export const HIT = 0.26;
// In the recovery: the slab comes off the floor, he begins to ring, he kicks it quiet.
export const UP = 1.35,
  BELL = 1.85,
  KICK = 4.6;
// Disarmed: the second wedge goes, and so long the slab falls flat.
export const OFF = 3.1,
  DROP = 0.07;
// Helps: his pats, and the knock that everybody feels.
export const PATS = [0.75, 1.95, 2.95, 3.25],
  KNOCK = 4.4;
