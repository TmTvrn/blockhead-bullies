// When what happens, in seconds. Clips and effects both read it here: how long each clip takes, and the moments that more than one place needs.
export const TOTAL = {
  notice: 0.5,
  wind: 2.1,
  strike: 2,
  recover: 8.9,
  windspit: 0.75,
  strikespit: 3,
  recoverspit: 2.9,
  laugh: 2.1,
  panic: 1.6,
  gasp: 0.7,
  ouch: 0.45,
  stun: 2.3,
  disarmed: 6.5,
  surrender: 4.6,
  helps: 5.9,
  die: 3.1,
};

// ---- "Big one!" Breathe in, hold, two blows with both hands on the cheeks, and off it goes.
// A quick one, hands off and a fresh breath, then one from the knees. From the breath to the hit it takes 3.55 s, he allows no more than 3.6.
export const BLOWS = [0.62, 1.26];

// The bubble is off. He leads it like an orchestra, with one wide sweep and one puff from below.
export const PUFF = 0.42,
  DIVE = 1.05,
  HIT = 1.45,
  LEAVE = HIT + 0.2; // it is thrown back up to him

// Aftermath. It comes back for him.
export const CLAPS = [0.46, 0.76, 1.06],
  REC = {
    plip: 1.42,
    up: 1.62,
    go: 2.05,
    stop: 3.02,
    plop: 3.42,
    boot: 3.92,
    burst: 6.0,
    land: 6.42,
    hic: 7.0,
    pop: 7.52,
    rise: 7.6,
  };

// Without the ring, from the start of the strike: it pops on his nose, he feels for the ring, he tries once more.
export const NOSE = 1.05,
  FEEL = 4.7,
  AGAIN = 7.5;

// ---- "Pop pop pop": he tips the ring at you and becomes a cannon. Every shot: duck with full cheeks, kick up with flat ones. The fourth is not one.
export const SHOTS = [0.22, 0.78, 1.34],
  AIM = [0.32, -0.34, 0.0],
  FAIL = 1.95;

// The fourth, counted from the shot that is none.
export const DUD = { sag: 0.4, drop: 1.36, chin: 1.86, plop: 2.12, up: 3.36, end: 3.76 };

// ---- He loses the ring on his head: it is off, he tries without it, and a cheek slips off its seat.
export const RINGOFF = 0.62,
  PFFT = 2.55,
  SLIP = 4.45;

// So long the cheek flies, and so long it falls.
export const GO = 0.82,
  LAND = 0.285;

// Later. The ring sits a little crooked, one cheek is a bit slack. He gives a muddy little one a bath in a bubble.
export const BATH = {
  over: [1.0, 1.42], // the bubble comes off his ring, and has closed round the little one
  wash: 1.75, // the first spot of mud lets go
  spin: [1.6, 3.3], // twice head over heels
  pop: 3.45, // and all the mud is on him
  joy: 3.82, // it hops
  leap: 4.18, // up at him
  hug: 4.42, // there it is, and rubs him clean
  down: 5.0, // on its own boots again, muddy
  home: 5.6,
  long: TOTAL.helps,
};

// He bursts, and so long afterwards his tub and his head come down.
export const BANG = 1.0,
  THUD = [1.36, 1.42];
