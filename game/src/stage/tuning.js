// Every number that decides how Pip feels. Metres and seconds.
//
// The level is built from these, so a change here is a change to every gap:
//   single jump    2.1 m up, about 6 m across
//   plus hand-up   3.8 m up, about 10 m across
//   ledge reach    1.7 m above the boots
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
};

export const MITT = {
  speed: 27, home: 34, range: 5.2, rear: 3, close: 1.35, r: 0.42,
  recharge: 0.1, chain: 0.42, big: 1.7,
  grip: 11, knob: 6.4, grab: 4.6,
  zip: 27, zipMin: 11, flingUp: 9.4, fling: 8.4,
};

export const CLAP = { window: 0.21, miss: 0.46, hit: 0.1, charge: 1.9, stop: 0.1, reach: 1.15 };
export const SLING = { load: 0.62, least: 0.34, back: 2.5 };
export const TUG = { time: 0.62 };
export const THROW = { speed: 21, lob: 3.2 };

export const HEIGHTS = { boing: 4.7, spring: 5.2, bonk: 6.4, nudge: 1.1 };
