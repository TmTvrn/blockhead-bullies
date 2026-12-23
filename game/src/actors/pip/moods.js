// Stills for prints and portraits. Each one bends the pose keys of the rig after
// the usual acting has run. `wind` blows the blade straight back.
import { both } from './pose.js';

export const MOODS = {
  // Fists up, chin down, brow in a V.
  ready: {
    act(P, { boot1, mitt1, fingers }) {
      P.hx = 0.06;
      P.hy = 0.16;
      P.hz = -0.05;
      P.lean = 0.1;
      P.twist = -0.22;
      P.slope = -0.8;
      P.lid = 0.1;
      P.brow = 0.6;
      P.bel = 0.62;
      P.baz = 1.35;
      P.bhook = 0.5;
      P.front = 1;
      P.long = 0.22;
      P.bess = 1.1;
      mitt1(0, 1, 0.8, 0.86, 0.36, -1.15, 0.1, 0.25);
      mitt1(1, 1, 0.64, 0.5, 0.34, 0.1, 0.4, 0.4);
      both(fingers, 1, 'fist');
      boot1(0, 1, 0.22, 0, 0.16, 0, 0.2);
      boot1(1, 1, 0.2, 0, -0.16, 0, 0.5);
    },
  },
  // The bandana is down, and there he is.
  grin: {
    act(P, { mitt1, fingers, mood }) {
      P.mask = 1;
      P.brow = -0.8;
      mood('happy');
      P.hx = -0.1;
      P.hz = 0.12;
      P.hy = 0.1;
      P.bel = 0.8;
      P.baz = 1.2;
      P.bhook = 0.5;
      P.lean = -0.06;
      P.front = 1;
      P.long = 0.22;
      P.bess = 1.1;
      mitt1(1, 1, 0.52, 0.66, 0.52, -0.05, 0.45, 1.47);
      fingers(1, 1, 'up');
      mitt1(0, 1, 0.6, 0.5, 0.16, 0.4, 0.6, 0.5);
      fingers(0, 1, 'fist');
    },
  },
  hurt: {
    act(P, { boot1, mitt1, fingers, mood }) {
      mood('strain');
      P.roll = 0.38;
      P.px = 0.06;
      P.hz = 0.3;
      P.hx = -0.12;
      P.hy = -0.25;
      P.sq = -0.07;
      P.brow = -0.4;
      P.bel = 0.9;
      P.baz = 1.5;
      P.bhook = 0.9;
      P.lean = -0.1;
      mitt1(0, 1, 0.9, 1.05, 0.05, -0.8, -0.5, 0.6);
      mitt1(1, 1, 0.72, 0.46, 0.28, 0.2, -0.2, 0.2);
      both(fingers, 1, 'flat');
      boot1(0, 1, 0.24, 0.12, 0.05, -0.35, 0.5);
      boot1(1, 1, 0.1, 0, 0, 0, 0.2);
    },
  },
  kind: {
    act(P, { mitt1, fingers }) {
      P.slope = 1.15;
      P.lid = -0.08;
      P.pupil = 0.35;
      P.brow = -1;
      P.hz = 0.14;
      P.hx = 0.06;
      P.bel = 0.8;
      P.baz = 1.2;
      P.bhook = 0.8;
      P.front = 1;
      P.long = 0.22;
      P.bess = 1.1;
      mitt1(0, 1, 0.66, 0.6, 0.4, 0.1, 0.4, 0.9);
      fingers(0, 1, 'open');
      mitt1(1, 1, 0.7, 0.5, 0.14, 0.7, 0.2, 0.3);
    },
  },
  // At full tilt, everything behind him.
  flow: {
    wind: 60,
    act(P, { boot1, mitt1, fingers }) {
      P.lean = 0.42;
      P.hx = -0.24;
      P.hy = 0.2;
      P.slope = -0.85;
      P.lid = 0.1;
      P.brow = 0.7;
      P.bel = 0.3;
      P.baz = 1.25;
      P.bhook = 0.1;
      P.front = 1;
      P.long = 0.22;
      P.bess = 1.1;
      P.twist = 0.25;
      mitt1(0, 1, 0.72, 0.72, -0.35, 0.5, -0.1, 0.4);
      mitt1(1, 1, 0.8, 0.6, 0.5, -0.5, 0.15, 0.3);
      both(fingers, 1, 'fist');
      boot1(0, 1, 0.14, 0.02, 0.34, -0.4, 0.1);
      boot1(1, 1, 0.14, 0.24, -0.42, 0.9, 0.1);
    },
  },
  // One bead left. He has not noticed that he is beaten.
  low: {
    act(P, { boot1, mitt1, fingers }) {
      P.lean = 0.2;
      P.sq = -0.06;
      P.roll = -0.1;
      P.hx = 0.06;
      P.hz = -0.14;
      P.slope = -0.7;
      P.lid = 0.12;
      P.smirk = 1;
      P.brow = 0.45;
      P.front = 1;
      P.bel = -0.75;
      P.baz = 1.2;
      P.bhook = -0.3;
      P.blimp = 0.5;
      mitt1(0, 1, 0.78, 0.74, 0.36, -0.85, 0.2, 0.4);
      fingers(0, 1, 'fist');
      mitt1(1, 1, 0.64, 0.3, 0.1, 1.1, 0.1, 0.2);
      fingers(1, 0.5, 'fist');
      boot1(0, 1, 0.24, 0, 0.12, 0, 0.4);
      boot1(1, 1, 0.22, 0, -0.1, 0, 0.4);
    },
  },
  win: {
    act(P, { boot1, mitt1, fingers, mood }) {
      P.mask = 1;
      P.brow = -0.6;
      mood('happy');
      P.lean = -0.12;
      P.hx = -0.2;
      P.hz = -0.1;
      P.roll = -0.06;
      P.bel = 0.85;
      P.baz = -1.2;
      P.bhook = 0.5;
      P.sq = 0.05;
      P.front = 1;
      P.long = 0.22;
      P.bess = 1.1;
      mitt1(0, 1, 0.62, 1.78, 0.16, -1.45, 0.1, 0.15);
      fingers(0, 1, 'fist');
      mitt1(1, 1, 0.56, 0.52, 0.12, 0.4, 0.7, 0.5);
      fingers(1, 1, 'fist');
      boot1(0, 1, 0.24, 0, 0.06, 0, 0.35);
      boot1(1, 1, 0.24, 0, -0.05, 0, 0.45);
    },
  },
  // Straight at the lens, right fist first.
  lunge: {
    wind: 14,
    act(P, { boot1, mitt1, fingers }) {
      P.lean = 0.52;
      P.py = -0.12;
      P.twist = 0.5;
      P.roll = -0.12;
      P.hx = -0.3;
      P.hy = -0.42;
      P.hz = 0.12;
      P.slope = -1;
      P.lid = 0.1;
      P.brow = 0.75;
      P.bel = 0.55;
      P.baz = -1.4;
      P.bhook = 0.5;
      P.front = 1;
      P.long = 0.45;
      P.bess = 1.3;
      mitt1(0, 1, 0.6, 0.6, 1.5, -0.1, 0.06, 0.12);
      fingers(0, 1, 'fist');
      P.ms0 = 1.2;
      mitt1(1, 1, 0.95, 0.85, -0.2, -0.35, 0.25, 0.3);
      fingers(1, 1, 'fist');
      boot1(0, 1, 0.2, 0, 0.36, -0.2, 0.15);
      boot1(1, 1, 0.2, 0.05, -0.5, 0.7, 0.4);
    },
  },
};
