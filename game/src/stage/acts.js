// What bullies do to Hums while nobody is looking. The beats are shared: the
// bully's body, the Hum and the sound are all timed from here.
export const ACTS = {
  toss: { time: 1.2, out: 0.25, hit: 0.85 },
  pass: { time: 1.6, out: 0.2, hit: 0.7 },
  shove: { time: 1.4, hit: 0.4 },
  poke: { time: 1, hit: 0.5 },
  tease: { time: 2 },
  bounce: { time: 1, hit: 0.5 },
  march: { time: 1 },
};

// The low part of a tease: here you are, take it... and gone again. Used by the
// body and by whatever hangs from it. DIP is how far down that is.
export const offer = (p) => {
  const u = Math.max(0, Math.min(1, (p < 0.5 ? p - 0.27 : 0.68 - p) / 0.14));
  return u * u * (3 - 2 * u);
};
export const DIP = { boing: 0.24, timber: 0, rotor: 0.75, achoo: 0.85, blockade: 1.05 };

// Who can do what, and where the Hum belongs while he does it: metres from the
// bully's feet at scale 1, z ahead of him. For a toss or a pass this is where
// it leaves and lands. For a shove or a poke it is where he touches it. For a
// tease it is the highest point. A bouncer has his feet ON it. A march is the
// hand that holds the chain.
export const HOLD = {
  boing: { toss: [0, 1.5, 0], bounce: [0, 0, 0], tease: [0, 1.95, 0] },
  bonk: { poke: [0, 0.9, 1.75], shove: [0, 0.7, 1.7], toss: [0, 3, 0.1] },
  timber: { poke: [0, 0.7, 1.35], tease: [0, 4.75, 0] },
  saw: { shove: [0, 0.8, 1.5], poke: [0.9, 0.9, 1.4], march: [0, 0.9, -0.6] },
  bomb: { bounce: [0, 0, 0], shove: [0, 0.5, 1.15], march: [0, 1.2, -0.8] },
  rotor: { tease: [0, 0.95, 0.1], pass: [0, 0.45, 0.6], poke: [0, 0.5, 0.85], bounce: [0, 0, 0] },
  achoo: { toss: [0, 1.95, 0.15], pass: [0, 1.05, 0.95], poke: [0.8, 0.9, 1.15], tease: [0.1, 2.35, 0.1] },
  blockade: { tease: [0.95, 2.95, 0.75], shove: [0, 0.8, 1.6], poke: [0.45, 0.9, 1.7], bounce: [0, 0, 0], march: [0.95, 1.3, -0.5] },
  walker: { march: [0, 1.3, -1.1], poke: [0.9, 0.7, 1.95], bounce: [0, 0, 0] },
};
