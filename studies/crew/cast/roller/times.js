// When what happens, in seconds.
/** How long each clip takes. */
export const TOTAL = {
  notice: 0.7,
  wind: 3.1,
  strike: 0.8,
  recover: 9.63,
  dry: 4.7,
  laugh: 2.6,
  gasp: 0.8,
  ouch: 0.5,
  stun: 2.2,
  disarmed: 6.7,
  surrender: 4.4,
  helps: 12.3,
  fidget: 9,
  die: 2.5,
};
// After the strike, all on one time line: back off, admire, one flaw. Fix it. Oh no.
export const HALT = 0.45,
  HOMEWARD = 1.4,
  FLAW = 2.5, // he sees it
  OFF = 3.0, // and sets off
  THERE = 3.85,
  SPIN = 4.4, // his wheels spin
  SLIDE = 4.74, // his tail breaks away
  SEAT = 6.2, // he sits on his tray
  UP = 8.2;
// The look along his strip takes SLOW seconds instead of .96: he lies there and is open.
const LOOK = 1.5,
  SLOW = 1.44;
export const slowLook = (u) => (u < LOOK ? u : u < LOOK + SLOW ? LOOK + ((u - LOOK) * 0.96) / SLOW : u - SLOW + 0.96);
// Helps, the end: one after the other the bumps come up again, the last one under the little one.
export const POPS = [11.36, 11.46, 11.56, 11.7];
