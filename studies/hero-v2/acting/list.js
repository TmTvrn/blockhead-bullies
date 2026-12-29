// A pose of the hero as a flat list of numbers, and the words to say one.
// What the acting calls a mood, and what the face calls it.
export const TELL = {
    fierce: 'determined',
    grin: 'cocky',
    happy: 'delight',
    strain: 'rage',
    shock: 'oh',
    hurt: 'hurt',
    shout: 'shout',
    wink: 'wink',
  },
  MOODS = Object.keys(TELL);

// ---- the list. Behind each name: how stiff and how damped the spring is that bridges a seam.
const KEYS = {},
  GO = {
    body: [30, 0.62],
    turn: [26, 0.6],
    coil: [24, 0.3],
    neck: [22, 0.42],
    boot: [36, 0.8],
    hand: [24, 0.52],
    wrist: [26, 0.6],
    face: [40, 1],
    whole: [34, 0.8],
  };
export const NAMES = [];
const have = (group, names) => {
  for (const n of names.split(' ')) {
    KEYS[n] = GO[group];
    NAMES.push(n);
  }
};
have('body', 'px py pz'); // the bowl, away from rest
have('turn', 'lean roll twist'); // + is forward, over to his right, round to his left
have('whole', 'join'); // 1: his hands may touch each other
have('coil', 'sq hdx hdz'); // the coil: longer, and how far the head hangs over
have('neck', 'hx hy hz'); // + is chin down, look left, ear to his right
have('whole', 'rx ry rz pivot mp'); // all of him around a point at height `pivot`; mp: hands go with that
have('face', `lid gx gy stream flare fat ${MOODS.join(' ')}`);
for (const i of [0, 1]) {
  have('boot', `fx${i} fy${i} fz${i} fp${i} ft${i} fr${i}`); // x outward; pitch + is heel up; turn + is toe out
  have('hand', `mx${i} my${i} mz${i}`);
  have('wrist', `mr${i} mf${i} ms${i} ap${i} at${i} aw${i}`); // roll about the arm, bend, splay; own pitch and turn, and how much they count
  have('hand', `mg${i} mk${i}`); // size, closed
}
export const N = NAMES.length,
  W = NAMES.map((n) => KEYS[n][0]),
  Z = NAMES.map((n) => KEYS[n][1]),
  AT = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const TURNS = new Set('rx ry rz'.split(' ').map((n) => AT[n]));
export const B = [0, 1].map((i) => ({ x: 'fx' + i, y: 'fy' + i, z: 'fz' + i, p: 'fp' + i, t: 'ft' + i, r: 'fr' + i })),
  M = [0, 1].map((i) => ({
    x: 'mx' + i,
    y: 'my' + i,
    z: 'mz' + i,
    roll: 'mr' + i,
    flex: 'mf' + i,
    splay: 'ms' + i,
    ap: 'ap' + i,
    at: 'at' + i,
    aw: 'aw' + i,
    big: 'mg' + i,
    shut: 'mk' + i,
  }));

// The words a pose is said with. They blend `P`, the list as numbers, towards something new: w = 1 says it outright.
export function makeWords() {
  const P = Object.fromEntries(NAMES.map((n) => [n, 0]));
  const to = (k, x, w = 1) => {
    P[k] += (x - P[k]) * w;
  };
  function boot(i, w, x, y, z, pitch = 0, turn = 0.12, r = 0) {
    const k = B[i];
    to(k.x, x, w);
    to(k.y, y, w);
    to(k.z, z, w);
    to(k.p, pitch, w);
    to(k.t, turn, w);
    to(k.r, r, w);
  }
  // Where a hand is and how closed. The wrist sorts itself out; roll and bend come on top.
  function hand(i, w, x, y, z, shut = 1, roll = 0, flex = 0) {
    const k = M[i];
    to(k.x, x, w);
    to(k.y, y, w);
    to(k.z, z, w);
    to(k.shut, shut, w);
    to(k.roll, roll, w);
    to(k.flex, flex, w);
    to(k.splay, 0, w);
    to(k.aw, 0, w);
  }
  // Or say outright where the knuckles point: pitch 0 is down, PI/2 ahead, PI up; turn + is inward.
  function point(i, w, pitch, turn = 0) {
    const k = M[i];
    to(k.ap, pitch, w);
    to(k.at, turn, w);
    to(k.aw, 1, w);
  }
  const mood = (id, w = 1) => {
    for (const m of MOODS) to(m, m === id ? 1 : 0, w);
  };
  const both = (fn, ...a) => {
    fn(0, ...a);
    fn(1, ...a);
  };

  return { P, to, boot, hand, point, mood, both };
}
