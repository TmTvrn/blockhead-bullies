// When what happens, in seconds. Clips, the cart and the reel read it here.

export const WIND = 3.4,
  STRIKE = 0.8,
  RECOVER = 5.15,
  OFF = 5.6,
  SUR = 4.8,
  HELPS = 6,
  DIE = 2.6,
  LAUGH = 1.9,
  GASP = 0.8,
  OUCH = 0.45,
  STUN = 2,
  FIDGET = 8,
  // the second trick
  INHALE = 0.8,
  TOOTS = 1,
  SLAP = 2.6;

// The stamps of the wind-up. The last click has no stamp under it: nobody asked for that one.
export const STAMPS = [0.3, 0.76, 1.17, 1.53, 1.84, 2.1, 2.32];

// Two stamps when he is up again.
export const AGAIN = [4.95, 5.3];

// The third toot: so long he takes breath.
export const GULP = 0.36;

// He helps: the clicks of his key, when the cart goes off by itself, and how long it rides.
export const CL = [1.05, 1.42, 1.9, 3.36],
  FREE = 3.5,
  RIDE = 2.8;
// Where the cart is on its ride at second s, 0..1, or -1: it is stuck. Its last bit is the beginning of the next round.
export const rideAt = (s) => (s > FREE ? (s - FREE) / RIDE : s < FREE + RIDE - HELPS ? (s + HELPS - FREE) / RIDE : -1);
