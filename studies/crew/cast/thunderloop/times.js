// When what happens, in seconds. Clips, effects and pieces read it here.
import { mix } from '../../../../game/src/core/math.js';
import { COIN, LOOP, SPIN } from './rolling.js';

export const TOTAL = {
  notice: 0.5,
  wind: 2.75,
  strike: LOOP + SPIN,
  recover: 8.2,
  fWind: 1.6,
  fetch: 2.3,
  fRec: 1.6,
  laugh: 2.1,
  panic: 1.7,
  gasp: 0.75,
  ouch: 0.5,
  stun: 2.6,
  disarmed: 7.75,
  surrender: 5.5,
  helps: 6.6,
  fidget: 9,
  die: 4.3,
};

// ---- "Loop the loop!": the pads burn, he stops dead
export const GO = 0.62;
export const STOP = 2.2;
// After it, counted from when he begins to run out like a coin: he lies flat, tries to get up, gets up, the left boot is down, the right one.
export const LIES = COIN;
export const TRY = 4.3;
export const UPS = 5.85;
export const FEET = 6.62;
export const HIT = UPS + 0.34;

// ---- disarmed while he lies there: jolt, up over the boot; the hoop comes up after him and keeps going, off his back
export const KICK = 0.14;
export const HEAVE = 0.36;
export const RATE = 1.35;
const AWAY = 0.95;
const GONE = 1.34;
// Then his clock runs so that from here on it is the clip of the standing one.
export const floorTime = (t) =>
  t < AWAY
    ? (0.24 * t) / AWAY
    : t < GONE
      ? mix(0.24, 0.66, (t - AWAY) / (GONE - AWAY))
      : mix(0.66, TOTAL.disarmed, (t - GONE) / (TOTAL.disarmed - GONE));

// ---- disarmed: the hoop goes, he has done his pirouette, the pinion pops off, he sits
export const LATE = 0.24;
export const LOOSE = 0.66;
export const SPUN = 3.6;
export const LOST = 4.75;
export const SITS = 5.1;

// ---- he helps: pushes off, slams the last board, the little one lands on his hoop, he rolls home, stands
export const PUSH = 0.48;
export const SLAM = 1.8;
export const PLOP = 2.62;
export const HOMEW = 3.42;
export const SET = 5.6;

// ---- the end. The hoop does not run true any more and throws him up, higher and sooner each time; out of the last hop he goes to pieces.
export const BURST = 0.98;
export const KNOCKS = [0.36, 0.6, 0.81];
// The third lands on its round edge, rolls on, rocks like a cradle, and tips over on its back.
export const EDGE = 0.24;
export const TIP = 0.8;
export const TIPS = 0.44;
// The block is heavy: straight down on its chin, and over against the piece of hoop beside it.
export const CHIN = 0.2;
export const LEANS = 0.52;
