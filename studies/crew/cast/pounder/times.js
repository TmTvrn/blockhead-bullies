// When what happens, in seconds. Clips, cues and reel read it here.

export const D = {
  notice: 0.5,
  wind: 3.3,
  strike: 0.5,
  recover: 7.1,
  noticeshot: 0.4,
  windshot: 1.9,
  strikeshot: 0.42,
  recovershot: 3.2,
  fidget: 10,
  laugh: 3,
  gasp: 0.8,
  panic: 1.8,
  ouch: 0.55,
  stun: 2.6,
  disarmed: 6.4,
  surrender: 4,
  helps: 5.4,
  die: 2.8,
};
// In the recovery: when the rod clicks, when the fist comes out, when it comes down beside him, when it has pulled him over.
export const CLICK = [3.26, 3.64, 4.02],
  POP = 4.63,
  THUMP = 5.24,
  OVER = 6.3;
// Disarmed: the latch opens, the glove goes. Knocked out: he bursts.
export const LATCH = 0.13,
  GLOVE = 4.01,
  BURST = 0.6;
// Helps: one finger on three pegs; the little one jumps onto the thumb, up it goes, down, it jumps back and lands; the pegs jump out again.
export const TICKS = [1.0, 1.75, 2.4],
  HOPON = [2.95, 3.22],
  LIFT = [3.3, 3.6],
  LOWER = [4.0, 4.25],
  HOPOFF = [4.3, 4.6];
