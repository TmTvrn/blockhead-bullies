// Every number that decides how Pip feels. Metres and seconds.
//
// The level is built from these, so a change here is a change to every gap:
//   single jump    2.1 m up, about 6 m across
//   plus hand-up   3.8 m up, about 10 m across
//   ledge reach    1.7 m above the boots
//   hook to ground 13 m past the hook, 17 m with a hand-up
// Steps come in multiples of 1.5 m. One is a hop, two need a ledge grab or a
// hand-up, three need a spring, a drawer or a lift.
export const STEP = 1 / 120;

export const PIP = {
  r: 0.42, foot: 0.3, h: 1.45, step: 0.38,
  run: 7.4, accel: 64, brake: 58, airAccel: 36, airBrake: 14,
  up: 27, down: 39, hang: 0.52, fallMax: 23,
  jump: 10.6, cut: 0.48, coyote: 0.1, buffer: 0.14,
  handup: 9.5, handupWait: 0.07,
  reachLow: 0.5, reachHigh: 1.72, hangDrop: 1.42, hoist: 0.27, mantle: 0.17,
  hp: 6, mercy: 1.5, hurt: 0.36,
  // Faster than his legs can go, he slides back to running speed this hard.
  glide: 9,
};

export const MITT = {
  speed: 27, home: 34, range: 5.2, rear: 3, close: 1.35, r: 0.42,
  recharge: 0.1, chain: 0.42, big: 1.7,
  // A press with both fists away waits this long for one: as long as a double
  // punch takes to go out and come home.
  queue: 0.34,
  grip: 11, knob: 6.4, grab: 4.6,
  zip: 27, zipMin: 11, flingUp: 9.4, fling: 8.4,
};

export const CLAP = { window: 0.21, miss: 0.46, hit: 0.1, charge: 1.9, stop: 0.1, reach: 1.15 };
export const SLING = { load: 0.62, least: 0.34, back: 2.5 };
export const TUG = { time: 0.62 };
export const THROW = { speed: 21, lob: 3.2 };

export const HEIGHTS = { boing: 4.7, spring: 5.2, bonk: 6.4, nudge: 1.1 };

// A crane hook. `yarn` is how long the arms get, `let` the angle where a tapped
// button lets go by itself, `soar` how much lighter he is until he lands.
export const SWING = { yarn: 3.3, enter: 12.5, out: 15, lift: 1.2, let: 0.68, most: 1.05, pull: 26, soar: 0.74, turn: 1.7 };

// A running cable. `drop` is from the fist down to the boots.
export const CABLE = { speed: 16, from: 9, pull: 30, drop: 2.02, wide: 1.2, tall: 0.8, kick: 1.35, off: 0.24, end: 9.4 };

// A fist lands on somebody small in mid-air and Pip comes after it.
export const FOLLOW = { range: 8.5, up: 10.4, on: 9.4 };
export const HAUL = { reach: 2.7, speed: 23, time: 0.85, most: 5 };
export const RIP = { grip: 0.13, time: 0.3 };

// What momentum buys. Speed only, never height, so no step ever changes. No
// gap may need any of it.
export const FLOW = {
  up: [0.34, 0.67, 0.98], slack: 0.1, grace: 2.2, glory: 4, fade: 0.13, idle: 0.38, hurt: 0.35,
  run: 0.05, jog: 0.3, ride: 0.06,
  legs: 0.2, fists: 0.22, reach: 1,
};
