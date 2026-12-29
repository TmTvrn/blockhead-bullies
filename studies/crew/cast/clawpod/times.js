// When what happens, in seconds. Clips read it here: how long each clip takes, and the moments several of them need.

export const TOTAL = {
  notice: 0.7,
  wind: 2.3,
  strike: 0.5,
  recover: 6.94,
  laugh: 2.4,
  gasp: 0.8,
  panic: 1.8,
  ouch: 0.5,
  stun: 2,
  flick: 5.1,
  disarmed: 7.4,
  surrender: 4,
  helps: 6.8,
  fidget: 8.6,
  die: 2.5,
};

// ---- on his catch: he peeps under the hand, SIT he is up, so long after it he plops down and has sat
export const PEEP = 1.7;
export const SIT = 2.5;
export const PLOP = 0.58;
export const SAT = 0.74;
// He counts three fingers, the fourth taps him, he jumps and is home. All a little later than it says here: see recover().
export const COUNT = [3.04, 3.36, 3.7];
export const TAP = 4.5;
export const JUMP = 5.06;
export const HOMEAT = 5.48;

// ---- the ball goes out and is back
export const OUTS = 1.55;
export const BACK = 3.3;

// ---- without tools: his rotor comes down, his pin pops out, and rings on the floor
export const CRASH = 2.75;
export const POP = 4.96;
export const CLINK = 0.16;
// He tries to make a fist: [finger, when, up, hold, how far]
export const FISTS = [
  [0, 5.62, 0.26, 0.41, 1],
  [1, 5.69, 0.22, 0.28, 0.74],
  [1, 6.22, 0.26, 0.38, 0.9],
  [0, 6.28, 0.1, 0.14, 0.28],
];

// ---- the hut: the little ones jump IN, the roof DROPs, he SEEs that it is crooked, GRABs it, TUGs, lets it FREE; they RAP from below, he takes it AGAIN, LIFTs it, they jump OUT
export const KNOCK = {
  in: [0.4, 0.8],
  drop: 2.0,
  see: 2.25,
  grab: 2.85,
  tug: 3.3,
  free: 3.55,
  raps: [4.25, 4.6],
  again: 4.85,
  lift: 5.1,
  out: [5.55, 5.9],
};

// ---- the end
export const BURST = 0.86;
