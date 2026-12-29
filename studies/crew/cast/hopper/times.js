// When what happens, in seconds. Clips and effects both read it here: how long each clip takes, and the moments that more than one place needs.
const { PI } = Math;

export const TOTAL = {
  notice: 0.5,
  wind: 2.6,
  strike: 1.95,
  recover: 7.0,
  kickwind: 1.6,
  kickstrike: 0.5,
  kickrecover: 2.05,
  laugh: 2.2,
  gasp: 1.0,
  panic: 1.4,
  ouch: 0.6,
  stun: 2.6,
  disarmed: 6.8,
  surrender: 4.4,
  helps: 6.4,
  fidget: 9.55,
  die: 3.2,
};

// ---- Boing!
export const NOTCH = [0.92, 1.2, 1.46, 1.68], // the rods snap in
  RAMS = [2.05, 2.27, 2.43], // full to the brim the rods push him up, and he rams himself down again
  OFF = 0.1, // his boots leave the floor
  TOP = 0.88, // up there he hangs
  HIT = 1.6; // from the top he falls like a stone, as fast as from his small jumps
// The shadow walks about, and he runs in the air to stay over it: [when, x, z]. When it stops, he falls.
export const SHADOW = [
  [0.3, 0, 0],
  [0.56, -1.8, 1.4],
  [0.86, 1.5, 2.3],
  [1.12, 0, 2.7],
];
// Afterwards the rods are full of air. Three more jumps, none of them his idea: [start, long, how high, to x, to z, turned to].
export const JUMPS = [
    { t: 0.3, d: 0.9, H: 4.6, x: 2.1, z: 1.5, w: 2.2 },
    { t: 1.42, d: 0.76, H: 3.2, x: -2.0, z: 1.0, w: 4.3 },
    { t: 2.4, d: 0.84, H: 3.4, x: 0, z: 0, w: 3 * PI },
  ],
  HEAD = 3.24, // there he stands on his head
  CLAP = [4.88, 5.22], // the boots come down, one after the other
  HEAVE = 5.36, // he presses himself up, and down he plops
  OVER = 5.86; // and he gets up

// ---- Kick!
export const FIRE = 0.95, // the kick was drawn for a wind of this length: the boot is back at .75, then it only trembles
  PULLS = [0.8, 1.0, 1.18], // notch by notch he draws it tighter
  HISS = 1.36, // at the end of the real wind it begins to hiss
  THERE = 0.62, // so long after the shot the leg lies there; from here on count
  TUGS = [0.5, 0.82], // two pulls that only stretch the rod
  YANK = 1.24, // the one with everything he has
  CLACK = 1.48, // home it comes
  SIT = 0.36; // with one leg he kicks with the stump, and down he sits

// ---- standing about
export const LATE = 0.35,
  PUMP = [1.2, 1.5], // click, click, the rod goes in
  ROAR = 1.1; // the laugh that throws him back is over

// ---- the pins
export const BUMP = 1.17, // the stump pushes the leg that stands alone
  TOP1 = 1.4, // it topples
  TOP2 = 3.5, // and so does the other one
  FALL = 0.5, // so long a leg takes to lie down
  HOP = { t: 2.72, d: 0.62 }, // look what he can do on one leg
  PIN2 = 3.42, // the second pin
  DROP = 4.14; // down he comes

// ---- the pump
export const PUSH = [0.5, 1.25, 2.0, 3.0], // he steps on it
  GROWN = [0.36, 0.7, 1, 2], // so full is the ball then: 1 round, 2 far too big
  POP = 3.72, // the hose jumps off, the ball is gone
  LANDS = 5.3, // once round him, and flat
  PLUG = [5.85, 6.12]; // the little one puts the hose back in

// ---- the end
export const JAM = 0.93, // the body stops whirling, face to the front
  BANG = 1.2;
