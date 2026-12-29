// The poses of the approved pictures, for holding still beside them. Each is a function of the words of list.js and of his hands and boots at rest.
export const PICTURES = {
  sheet: ({ P, boot, hand, both, foot, rh, mood }) => {
    P.lean = P.roll = P.twist = P.hx = P.hy = P.hz = P.hdx = P.hdz = P.px = 0;
    both(hand, 1, rh[0], rh[1], rh[2], 0);
    both(boot, 1, foot[0], 0, foot[2], 0, 0.1);
    mood('grin', 1);
  },
  // From behind at a run: his left boot has just pushed off and shows its sole, fists out wide and half back.
  sceneA: ({ P, boot, hand, mood }) => {
    P.lean = 0.24;
    P.hdz = 0.1;
    P.hx = -0.12;
    P.twist = 0.16;
    P.roll = -0.06;
    P.hy = -0.2;
    P.hz = -0.06;
    P.py = 0.04;
    P.sq = 0.02;
    boot(0, 1, 0.5, 0, 0.16, 0, 0.1);
    boot(1, 1, 0.42, 0.5, -0.78, 1.2, 0);
    hand(0, 1, 1.4, 1.32, 0.15, 1, 0.3, 0.1);
    hand(1, 1, 1.42, 1.5, 0.1, 1, 0.2, -0.1);
    P.stream = 0.9;
    P.flare = 0.6;
    mood('fierce', 1);
  },
  // The flying kick with the giant fist: one long diagonal from the back boot to the knuckles.
  sceneB: ({ P, boot, hand, point, mood }) => {
    P.lean = 0.42;
    P.hdz = 0.1;
    P.sq = 0.42;
    P.hx = -0.36;
    P.twist = -0.3;
    P.hy = 0.0;
    P.hz = 0.08;
    P.py = 0.65;
    P.pz = -0.15;
    boot(0, 1, 0.5, 0.36, 1.35, -0.95, 0);
    boot(1, 1, 0.0, 1.2, -1.15, 1.45, 0);
    hand(1, 1, 0.9, 2.6, 2.4, 1, 0.2);
    point(1, 1, 1.6, 0.05);
    hand(0, 1, 1.1, 2.55, -1.0, 1, 0.2);
    point(0, 1, -0.8, 0);
    P.mg1 = 1.85;
    P.stream = 0.12;
    P.flare = 0.8;
    mood('grin', 1);
  },
  // Ready: planted, fists low, chin out at the fortress.
  sceneD: ({ P, boot, hand, mood }) => {
    P.lean = 0.05;
    P.hdz = 0.08;
    P.hx = -0.1;
    P.twist = 0.1;
    P.hy = -0.06;
    P.sq = 0.02;
    hand(0, 1, 1.12, 1.05, 0.72, 0.92, 0.15);
    hand(1, 1, 1.15, 1.24, -0.5, 0.92, 0.15);
    boot(0, 1, 0.55, 0, 0.36, 0, 0.12);
    boot(1, 1, 0.55, 0, -0.3, 0, 0.25);
    mood('grin', 1);
    P.flare = 0.4;
  },
};
