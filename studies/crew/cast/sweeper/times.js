// When what happens, in seconds of the clip. The clips, the effects and the reel read it here.

export const LEN = {
  notice: 1.7,
  wind: 2.5,
  strike: 2.54,
  recover: 5.6,
  windtick: 1.2,
  striketick: 3.1,
  recovertick: 2.7,
  disarmed: 7.78,
  surrender: 4.6,
  helps: 7.4,
  fidget: 9,
  die: 3.4,
};
// He gets ready: one log snaps out, the other one, the ring slams down.
export const WIND = { one: 0.24, other: 0.54, down: 0.84 };
export const WINDTICK = { out: 0.25, down: 0.52 };
// After the sweep: he sits, the back of the ring meets the floor, the nut falls on his lid and lies there, he stands, the pin is home, the logs fold up.
export const SIT = { bump: 0.78, clank: 0.92, hit: 2.05, lies: 2.6, pin: 4.12, fold: 4.5 };
// Tick, tock: the logs fold up.
export const FOLD = 1.54;
// The nut that lies wrong: a push, another push, and off it flies.
export const PUSH = { one: 1.35, other: 2.55 },
  FLICK = 4.03;
export const BURST = 1.95;
export const HITNUT = 0.56;
export const CATCH = 0.94;
export const CLONK = 1.62;
export const TEAR = 1.88;
export const SPIN = 1.18;
// The left log is gone, so nothing stops the ring. He brakes, screws up his face for the clonk ... nothing. Oh? The empty fork goes by under his eyes. But the right log is still on its way:
// it takes the ring along, and him behind it, once round him, and pulls him off his feet. d: seconds since he braked, DRAG: until the ring stands still.
export const DRAG = 1.59;
export const TICK = 0.36;
export const HITLOG = 2.32;
export const OFF2 = 3.25; // where the second log points when it comes off, and when
// The garden: he presses three holes; the little one hops from one to the next, throws a seed ahead and lands on it; tick, tick, tick, the log pushes the shoot into the row;
// the little one joins the row; the flowers throw new seeds.
export const GARDEN = {
  press: 0.6,
  sow: [1.15, 1.57, 1.99],
  land: [1.37, 1.79, 2.21],
  ticks: [4.0, 4.25, 4.5],
  joins: 5.15,
  pop: 6.05,
};
