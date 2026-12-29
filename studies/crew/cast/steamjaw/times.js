// When what happens, in seconds. Clips read it here: how long each clip takes, and the moments several of them need.

export const TOTAL = {
  notice: 0.7,
  wind: 2,
  strike: 0.6,
  recover: 6.5,
  laugh: 2.4,
  gasp: 0.8,
  ouch: 0.5,
  stun: 2,
  spit: 4.4,
  disarmed: 7,
  surrender: 4,
  helps: 4.8,
  fidget: 8.6,
  die: 2.4,
};

// ---- CHOMP!
export const NOTCH = [0.27, 0.55, 0.8, 1.01, 1.18, 1.31];
// Pulling at the bolt that keeps his mouth open: POP it is out, SEEN he sees it, UP he gets up for it.
export const POP = 3.62;
export const SEEN = 4.65;
export const UP = 5.0;
export const JERK = [2.84, 3.07, 3.28];
export const HEAVE = [1.3, 1.65, 2.0, 2.8];

// ---- the lobbed bolt goes OUT and comes down on him
export const OUT = 1.42;
export const HIT = 3.05;

// ---- without caps
export const BITE = [1.0, 1.5];
export const DROP = 1.66; // the jaw comes off
export const OUTT = 4.32; // so do his upper teeth
export const PULL = 4.42; // he comes up without them
// [when, how hard, how long before he lifts his head, how long he holds it]
export const PECKS = [
  [3.02, 0.5, 0.17, 0.05],
  [3.42, 0.85, 0.2, 0.07],
];

// ---- the end
export const BURST = 0.86;
