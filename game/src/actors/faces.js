// All cuts are authored on the same 100-unit square. An eye runs from
// the bridge of the nose to the outside corner. Mirror it for the left lid.
const cuts = {
  // Preserve the King's original eyes.
  wedge: [5.5, 6.6, 39.7, 28.6, 33.8, 2.6],
  blade: [4, 7, 43, 29, 36, 10, 17, 3],
  glare: [5, 9, 42, 22, 34, 0, 15, 2],
  peak: [6, 6, 24, 35, 39, 5],
  hook: [5, 6, 37, 34, 33, 16, 42, 20, 33, 2],
  low: [6, 13, 40, 15, 34, 1],
  high: [7, 9, 30, 39, 40, 3],
  drop: [6, 25, 40, 20, 24, 1],
  arch: [5, 9, 23, 27, 42, 12, 39, 6, 23, 14, 8, 2],
  pinch: [38, 28, 6, 11, 38, 3, 36, 10, 23, 13, 40, 21],
  dart: [6, 15, 38, 34, 30, 1],
  split: [6, 6, 21, 34, 25, 22, 36, 31, 37, 6],
  // Closed poses keep some height at distance. Crosses only appear on a KO.
  shut: [6, 14, 38, 11, 34, 5, 16, 6],
  wince: [36, 33, 6, 13, 35, -1, 41, 7, 25, 15, 41, 25],
  laugh: [4, 9, 21, 32, 43, 12, 36, 3, 22, 16, 11, 1],
  cross: [6, 25, 14, 34, 23, 24, 31, 33, 40, 25, 31, 15, 40, 6, 31, -2, 23, 7, 14, -2, 6, 6, 15, 15],
  fire: [1.2, 2.4, 6.5, 20.1, 45.7, 40.9, 39.8, 2.4, 14.7, -1.9],
};

// The bite, corner heights and spacing of the teeth belong to the actor.
// `side` picks the lid that leads an expression. It also tilts the mouth.
// `gasp` is the shape of his surprise. Whoever looks wrong with his own teeth
// stretched brings a `grin` or a `smirk`, and `muzzled` keeps the same mouth for
// everything. Everybody else registers in his own file.
const masks = {
  king: {
    eyes: ['wedge', 'wedge'],
    tense: ['blade', 'wedge'],
    teeth: [
      -36.4, -6.2, -21.3, -15, -10.6, -9.2, 0.6, -16.9, 12.1, -10.1, 21.2, -15.6, 36.8, -5.2, 26.7, -30.7, 13.6, -24, 3.2, -34.4, -8.8, -24, -20.3,
      -30.8, -25, -19,
    ],
    grin: [-41, -6, -26, -10, -17, -23, -9, -13, 9, -13, 18, -22, 26, -10, 41, -6, 30, -33, 12, -44, 0, -37, -12, -44, -30, -33],
  },
};

export function registerMask(id, mask) {
  masks[id] = mask;
}

const gasps = [
  [-16, -15, -7, -7, 7, -8, 17, -17, 11, -34, 0, -38, -13, -31],
  [-23, -23, -12, -9, 3, -12, 13, -7, 23, -20, 14, -34, -1, -31, -13, -36],
  [-10, -19, 0, -8, 11, -17, 9, -34, -2, -38, -12, -32],
  [-19, -13, -9, -8, -2, -16, 8, -10, 19, -16, 8, -34, -7, -32],
];
const guffaw = [-39, -5, -22, -9, 0, -6, 22, -9, 39, -5, 31, -30, 14, -46, -12, -46, -29, -32];
const yawn = [-13, -10, 1, -5, 14, -11, 19, -28, 9, -45, -8, -45, -18, -29];
const roar = [-37.4, -9, -23.7, -4.8, 0, -13.4, 23.7, -4.8, 37.4, -9, 26.9, -37.5, 0, -44.7, -26.9, -37.5];

// Emit one flat mesh per face. The actor caches these on first use, so
// eye closures change the lids without squashing the rest of the head.
export function drawFace(poly, id, mood, ink, gold) {
  const { eyes, tense = eyes, teeth, side = -1, gasp = 0, grin, smirk, muzzled } = masks[id];
  const fired = mood === 'rage' || mood === 'bellow';
  const knock = mood === 'ko',
    wide = mood === 'shock' || mood === 'manic';
  for (const s of [-1, 1]) {
    const index = s < 0 ? 0 : 1,
      resting = eyes[index];
    let cut = resting;
    if (fired) cut = 'fire';
    else if (knock) cut = 'cross';
    else if (mood === 'blink' || mood === 'yawn' || mood === 'sniff') cut = 'shut';
    else if (mood === 'wink' && s === side) cut = 'pinch';
    else if (mood === 'grit' || mood === 'angry') cut = tense[index];
    else if (mood === 'chuckle' || mood === 'haha') cut = 'laugh';
    else if (mood === 'sleepy') cut = s === side ? 'shut' : 'low';
    else if (mood === 'smug') cut = s === side ? 'arch' : 'low';
    else if (mood === 'dazed') cut = s === side ? (gasp === 1 ? 'shut' : 'pinch') : gasp === 2 ? 'low' : gasp === 3 ? 'peak' : 'drop';
    else if (mood === 'stun') cut = 'wince';
    else if (wide) cut = s === side ? (gasp === 1 ? 'drop' : 'peak') : gasp === 3 ? 'split' : 'high';
    const lift = wide ? (s === side ? 5 : 0) : mood === 'angry' ? 2 : 0;
    const h = mood === 'grit' ? 0.73 : mood === 'angry' ? 1.1 : wide && cut === 'drop' ? 1.34 : 1;
    poly(
      ink,
      cuts[cut].map((n, i) => (i % 2 ? (n * h + lift) * 0.01 : n * s * 0.01)),
    );
    if (fired) poly(0xff3311, [s * 0.094, 0.08, s * 0.353, 0.238, s * 0.296, 0.072, s * 0.165, 0.04], 0.004);
  }
  if (!teeth) return;
  let mouth = teeth,
    x = 1,
    y = 1,
    tilt = 0;
  if (mood === 'bellow') mouth = roar;
  else if (mood === 'shock' || knock) {
    mouth = gasps[gasp];
    if (knock) {
      x = 1.24;
      y = 0.85;
      tilt = 0.24 * side;
    }
  } else if (mood === 'chuckle' || mood === 'manic') {
    if (grin) mouth = grin;
    else y = 1.32;
    tilt = 0.061 * side;
  } else if (mood === 'haha') {
    // Wide open, tongue of gold: two teeth left hanging from the top.
    if (muzzled) y = 1.3;
    else mouth = guffaw;
    tilt = 0.05 * side;
  } else if (mood === 'yawn') {
    if (!muzzled) mouth = yawn;
  } else if (mood === 'chatter') {
    y = 1.29;
    tilt = 0.056;
  } else if (mood === 'grit' || mood === 'stun') {
    x = 0.92;
    y = 0.64;
    tilt = 0.095 * side;
  } else if (mood === 'dazed') {
    x = 0.75;
    y = 0.84;
    tilt = -0.214 * side;
  } else if (mood === 'smug' || mood === 'wink') {
    if (smirk) mouth = smirk;
    tilt = -0.102 * side;
  }
  poly(
    ink,
    mouth.map((n, i) => (i % 2 ? ((n + 20) * y - 20 + mouth[i - 1] * tilt) * 0.01 : n * x * 0.01)),
  );
  if (mood === 'haha' && !muzzled)
    for (const d of [-1, 1]) poly(gold, [d * 0.02, -0.075 + d * tilt * 0.02, d * 0.13, -0.085, d * 0.12, -0.18, d * 0.03, -0.17], 0.003);
  if (mood === 'bellow') for (const d of [-1, 1]) poly(gold, [d * 0.263, -0.064, d * 0.18, -0.103, d * 0.21, -0.237], 0.003);
}
