// The trailer, cut to its music. Every clip starts on one of the cuts in
// audio/music/score/trailer.js. What happens in it is the real game: the pilot
// plays, and a clip joins him just before something worth seeing. Where a word
// is on the screen, the blow it stands for falls on the next beat.
import { CUTS, LENGTH } from '../../audio/music/index.js';
import { ease, mix } from '../../core/math.js';
import { dolly, framed, lead, slow, trail, travel } from '../shots.js';

const title = (text, sub) => ({ kind: 'title', text, sub });
const word = (text) => ({ kind: 'word', text, seconds: 0.36 });
const name = (who, text, sub) => ({ kind: 'name', who, title: text, sub });

const head = ({ hero: h }) => [h.x, h.y + 1.05, h.z];
const foe = (kind, up = 1) => {
  let o = null;
  return ({ stage }) => {
    o ||= stage.foes.find((f) => f.kind === kind);
    return [o.x, o.y + up, o.z];
  };
};
const scene = (kind, up = 1) => ({ stage }) => {
  const s = stage.course.scenes.find((o) => o.kind === kind);
  return [s.x, s.y + up, s.z];
};
// A camera next to somebody, or at a place, that looks at somebody else.
const look = ({ who, from = who, off, to = off, put = [0, 0], fov = 46, ...more }) => {
  let e = null;
  let still = null;
  return {
    hold: false, fov, ...more,
    eye: (c, u) => {
      still ||= typeof from === 'function' ? [...from(c)] : from;
      e = still.map((v, i) => v + mix(off[i], to[i], ease(u)));
      return e;
    },
    at: (c) => framed(e, typeof who === 'function' ? who(c) : who, put, fov, c.aspect),
  };
};
// The King further on in his fight: which round, and how much is left of him.
const round = (n, left = (4 - n) / 3) => (stage) => {
  const k = stage.foes.find((f) => f.kind === 'bruiser');
  k.round = n;
  k.hp = Math.max(1, k.max * left);
};
const last = round(3, 0);

const clips = () => [
  // ---- Somebody is missing ---------------------------------------------------
  { from: 'home', still: true, time: 0.2, shots: [travel({ from: [30, 24, -412], to: [16, 21, -442], look: [0, 4, -730], fov: 50 })] },
  { from: 'home', on: 'hillLift', lead: 1, shots: [travel({ from: [2.8, 1, -5.2], to: [2.3, 0.7, -5.8], look: [0.6, 4.2, -18], lookTo: [0.3, 8.6, -20], fov: 62 })] },
  { from: 'home', on: 'hillLift', lead: -0.6, rest: 0.3, cards: [[0.5, title('They took his hill')]], shots: [travel({ from: [-1.7, 1.3, -5.4], to: [-1.6, 1.15, -5.9], look: [0.6, 4.6, -24], lookTo: [0.6, 9, -26], fov: 56 })] },
  { from: 'home', on: 'hillLift', lead: -3.4, rest: 3.2, card: title('He liked that hill'), shots: [dolly({ who: head, off: [0.5, 0.15, -2.6], to: [0.35, 0.1, -1.9], put: [0.1, 0.3], fov: 40 })] },
  // ---- Boots -----------------------------------------------------------------
  { from: 'stairs', still: true, time: 0.9, card: title('Every valley has bullies'), shots: [look({ who: scene('gang', 1.5), off: [5.4, -0.2, 4.8], put: [0.1, 0.3] })] },
  { from: 'cave', still: true, time: 1.1, keep: true, shots: [look({ who: scene('peg', 1.6), off: [3.2, -0.5, 4.4], put: [0.1, 0.25] })] },
  { from: 'pinata', still: true, time: 1.2, shots: [look({ who: scene('pinata', 1.8), off: [0.8, -0.6, 7.6], put: [0, 0.05], fov: 48 })] },
  { from: 'imps', still: true, time: 1.8, shots: [look({ who: scene('trampoline', 2.7), off: [2.6, -1.9, 6.6], put: [0, 0.05], fov: 56 })] },
  // ---- Pip -------------------------------------------------------------------
  { from: 'home', on: 'zip', after: 9, lead: 0.32, card: title('This one has Pip'), shots: [look({ who: head, from: [-3.6, 3.3, -50], off: [0, 0, 0], put: [0.26, 0.3], fov: 50, rate: slow(0.6, { to: 0.25, hold: 0.45 }) })] },
  { from: 'cliff', time: 0.16, card: word('Punch'), shots: [dolly({ off: [-0.6, 0.35, 5.2], to: [-2.4, 0.9, 4.8], put: [0.34, -0.05], fov: 48 })] },
  { from: 'dancers', on: 'doorOff', lead: 0.5, card: word('Grab'), shots: [dolly({ off: [-2.6, 0.7, 5.6], put: [0.42, -0.1], fov: 48 })] },
  { from: 'cranes', on: 'fling/hook', lead: 0.72, card: word('Swing'), shots: [dolly({ off: [5, -1.6, 7.6], to: [-1, -1, 7.8], put: [-0.12, 0], fov: 56 })] },
  { from: 'cave', on: 'stun/bonk', lead: 0.5, card: word('Clap'), shots: [dolly({ off: [4.4, 0.35, -2.4], to: [4.1, 0.3, -1.4], put: [-0.26, -0.12], fov: 48, rate: slow(0.5, { to: 0.18, hold: 0.4 }) })] },
  { from: 'teabreak', on: 'wallBreak', lead: 0.714, card: word('Throw'), shots: [dolly({ off: [-3.6, 0.5, 4.2], put: [0.32, -0.12], fov: 50 })] },
  { from: 'teabreak', on: 'wallBreak', shots: [look({ who: [-24.6, 21.3, -246], off: [-5.6, -0.2, 6.6], put: [0.05, 0], fov: 50, rate: slow(0.08, { to: 0.3, hold: 0.4 }) })] },
  { from: 'cave', on: 'slingGo', lead: 0.95, card: word('Sling'), shots: [dolly({ off: [-2.6, 0.5, -3.6], to: [-2.2, 0.3, -3], fov: 58, chase: 24, time: 1.02 }), trail({ back: 6, up: 1.2, side: 0.6 })] },
  { from: 'cave', on: 'slingGo', lead: -0.95, shots: [dolly({ off: [10, 2.4, 6], to: [4, 5, 11], put: [-0.15, 0.05], fov: 58 })] },
  { from: 'imps', on: 'zip', lead: 0.12, shots: [dolly({ off: [1.4, 1, 8.4], to: [-1.6, 0.4, 7.8], put: [0.14, 0], fov: 50 })] },
  { from: 'cranes', on: 'double', nth: 2, lead: 0.12, shots: [dolly({ off: [2.6, 0.2, 3.4], put: [-0.1, -0.12], fov: 50 })] },
  // ---- The song of the Hums ----------------------------------------------------
  { from: 'home', on: 'cageRip', lead: 0.5, card: title('Set them free'), shots: [dolly({ off: [-0.6, 1.2, 6], to: [-1.6, 0.9, 5], put: [0.22, 0.3], fov: 48 })] },
  { from: 'home', on: 'humFree/painter', lead: 0.9, card: title('Even the hidden ones'), shots: [travel({ from: [1.4, 1.7, -57.6], to: [1.2, 1.5, -58.8], look: [0.2, 0.2, -66], fov: 52 })] },
  { from: 'dancers', on: 'cable', lead: -0.3, shots: [dolly({ off: [3.4, 0.9, 6.4], to: [-1.6, 0.5, 6.8], put: [0.12, 0.3], fov: 56 })] },
  { from: 'cliff', on: 'zip', nth: 3, lead: -0.5, shots: [dolly({ off: [-2.4, 0.4, 6.2], to: [1.8, 0.8, 6.6], put: [-0.05, -0.16], fov: 48 })] },
  { from: 'imps', time: 6.4, shots: [dolly({ off: [2, 1.6, 8.6], to: [-2.4, 1, 8.4], put: [0.05, 0.1], fov: 50 })] },
  { from: 'dancers', on: 'humFree/knitter', lead: 0.8, shots: [dolly({ off: [2.6, 1, 5.4], put: [0, -0.05], fov: 48 })] },
  { from: 'imps', on: 'humFree/large', lead: 0.5, shots: [look({ who: scene('trampoline', 1.8), off: [4.4, 0, 7.4], put: [0, -0.05], fov: 54 })] },
  { from: 'cliff', on: 'humCheer/waiter', lead: 0.2, shots: [lead({ dist: 4.6, side: 1.6, up: 0.4, lift: 0.6, fov: 54 })] },
  { from: 'climb', on: 'humFree/wigstand', lead: 0.35, shots: [dolly({ off: [1.8, 0.9, 4.6], put: [-0.05, 0], fov: 46 })] },
  // ---- Bigger things -----------------------------------------------------------
  { from: 'chase', time: 4.95, shots: [lead({ dist: 4.6, side: 1, up: 0.1, lift: 0.9, fov: 62 })] },
  { from: 'chase', on: 'hit/boing', lead: 0.4, shots: [dolly({ off: [3, 0.7, 8.4], put: [0.24, -0.16], fov: 56 })] },
  { from: 'chase', time: 8.75, shots: [dolly({ off: [-1, 3.6, 17], to: [1, 3.2, 17], put: [0.16, -0.3], fov: 44 })] },
  { from: 'cliff', on: 'stuck/crane', lead: 0.46, shots: [dolly({ off: [-3, 0.4, 6.4], put: [0.2, -0.5], fov: 58 })] },
  { from: 'cliff', on: 'hit/crane', lead: 0.32, shots: [look({ who: foe('crane', 4), off: [7.4, 0.6, 5.6], put: [-0.05, 0.1], fov: 54, rate: slow(0.34, { to: 0.25, hold: 0.3 }) })] },
  { from: 'airship', on: 'hit/airship', lead: 0.55, shots: [look({ from: head, who: foe('airship', 0.4), off: [-4.1, 0, 1.7], to: [-3.4, -0.2, 1.4], put: [-0.12, 0.25], fov: 56 })] },
  { mode: 'isles', from: 'wreck', on: 'fling/hook', lead: 0.55, card: title('Crash Isles'), shots: [dolly({ off: [-1, 0.6, 8.6], put: [0.22, 0.3], fov: 54 })] },
  { mode: 'isles', from: 'sawtooth', on: 'hit/bonk', lead: 0.5, shots: [dolly({ off: [0.6, 1, 5.6], put: [0, -0.2], fov: 50 })] },
  { mode: 'city', from: 'gardens', on: 'bowl/boing', lead: 0.7, card: title('Bully City'), shots: [dolly({ off: [3.6, 1.4, 7.4], to: [2, 1, 6.6], put: [0.2, 0.26], fov: 54 })] },
  { mode: 'city', from: 'mill', on: 'hit/conk', lead: 0.45, shots: [dolly({ off: [-4.2, 0.7, 3.4], put: [-0.1, -0.12], fov: 52 })] },
  { mode: 'arcade', from: -1, on: 'bowl/bonk', lead: 0.42, card: title('Arcade'), shots: [dolly({ off: [-1.6, 0.9, 6], put: [0, 0.28], fov: 54 })] },
  { mode: 'arcade', from: -1, on: 'throw/bully', lead: 0.3, shots: [dolly({ off: [2.6, 0.8, 5.4], put: [0.2, -0.1], fov: 52 })] },
  { from: 'presses', on: 'catch', lead: 0.38, shots: [dolly({ off: [2.6, 0.5, 4.2], put: [0.3, 0.05], fov: 54, rate: slow(0.4, { to: 0.25, hold: 0.3 }) })] },
  // ---- Ho. Ho. Ho. ---------------------------------------------------------------
  { from: 'tongue', still: true, time: 0.4, shots: [travel({ from: [0, 84, -664], to: [0, 84, -665], look: [0, 93, -700], fov: 60 })] },
  { from: 'home', on: 'ho/queen', lead: 1.525, card: name('queen', 'Queen Trapezia', 'The brains'), shots: [look({ who: foe('queen', 2.3), off: [1.8, -0.9, 6.2] })] },
  { from: 'home', on: 'ho/queen', shots: [look({ who: foe('queen', 2.3), off: [1.8, -0.9, 6.2], to: [1.5, -0.8, 5.4], fov: 42 })] },
  { from: 'home', on: 'ho/queen', nth: 3, lead: 0.15, shots: [look({ who: foe('queen', 2.7), off: [-1.1, -1.4, 3.7], put: [0, 0.1], fov: 52 })] },
  // ---- The King ------------------------------------------------------------------
  { from: 'crown', on: 'roar/bruiser', lead: 1.05, card: name('bruiser', 'King Vertex', 'All fists'), cards: [[0.92, null]], shots: [look({ who: foe('bruiser', 2.2), off: [1.6, -1.5, 7], to: [1.3, -1.4, 6.2], fov: 50 })] },
  { from: 'crown', on: 'stun/bruiser', lead: 0.5, shots: [dolly({ off: [5.6, 0.8, 3.6], to: [4.4, 0.6, 4.8], put: [0, -0.2], fov: 52, rate: slow(0.52, { to: 0.2, hold: 0.45 }) })] },
  { from: 'tongue', on: 'liftGo', lead: -0.2, shots: [dolly({ off: [3.4, 7, 13], to: [2, 3, 13], put: [0, -0.3], fov: 56 })] },
  { from: 'crown', on: 'tantrum/bruiser', setup: round(2), lead: -0.35, shots: [look({ who: foe('bruiser', 1.4), off: [5, 0, 8.6], to: [4, 0.2, 9], put: [-0.1, 0.1], fov: 54 })] },
  { from: 'crown', on: 'spin', setup: round(2), lead: -0.1, shots: [dolly({ off: [-2, 0.8, 6.4], to: [2.4, 0.8, 6], put: [0, -0.15], fov: 58 })] },
  { from: 'crown', on: 'strike/fist', setup: round(2, 0.36), lead: 0.4, shots: [dolly({ off: [1.6, 1, 6.2], put: [0, -0.15], fov: 56 })] },
  { from: 'crown', on: 'topple', setup: round(2), lead: 0.4, shots: [look({ who: foe('bruiser', 1.6), off: [4.6, 0, 6.6], to: [3.6, 0, 6.2], fov: 52 })] },
  { from: 'cliff', on: 'bossKO/crane', lead: 0.3, shots: [look({ who: foe('crane', 3), off: [6, -2, 10], put: [0, 0.05], fov: 58 })] },
  { from: 'airship', on: 'bossKO/airship', lead: 0.3, shots: [look({ who: foe('airship', 0.5), off: [3, -4, 9], put: [0, 0.1], fov: 60 })] },
  // ---- Everything at once ----------------------------------------------------------
  { from: 'haul', on: 'stun/saw', lead: 0.2, shots: [dolly({ off: [3.4, 0.6, 3.8], put: [0, -0.1], fov: 52 })] },
  { from: 'chase', on: 'bossKO/muncher', lead: 0.2, shots: [look({ who: foe('muncher', 2), off: [7, 1, 9], fov: 58 })] },
  { from: 'chase', on: 'doorOff', lead: 0.2, shots: [dolly({ off: [-2.6, 0.8, 5.2], put: [-0.16, -0.05], fov: 54 })] },
  { from: 'airship', on: 'fling/hook', nth: 2, lead: 0.35, shots: [dolly({ off: [5.4, 0.4, 4.4], fov: 58 })] },
  { mode: 'isles', from: 'boiler', on: 'wallBreak', lead: 0.1, shots: [dolly({ off: [2.8, 1.2, 5.4], put: [0, -0.25], fov: 54 })] },
  { mode: 'city', from: 'court', on: 'hit/crane', lead: 0.3, shots: [look({ who: foe('crane', 4), off: [6, 0, 7], put: [0, 0.05], fov: 58 })] },
  { from: 'climb', on: 'hit/bonk', lead: 0.3, shots: [dolly({ off: [-1, 0.7, 5.2], put: [-0.14, -0.1], fov: 52 })] },
  { from: 'crown', on: 'bossKO/bruiser', setup: last, lead: 0.789, shots: [dolly({ off: [2.2, 0.3, 2.6], put: [0, 0.05], fov: 54, chase: 24 })] },
  { from: 'crown', on: 'bossKO/bruiser', setup: last, lead: 0.394, shots: [dolly({ off: [-2.6, 0.5, -3.4], fov: 58, chase: 24 })] },
  { from: 'crown', on: 'bossKO/bruiser', setup: last, lead: 0.03, shots: [dolly({ off: [7.2, -0.25, -0.9], to: [5.9, -0.55, -0.5], put: [-0.3, -0.15], fov: 58, chase: 5, rate: 0.16 })] },
  // ---- And a wink --------------------------------------------------------------------
  { from: 'crown', on: 'crown', setup: last, lead: -0.6, shots: [dolly({ who: head, off: [0.7, 0, 3.4], to: [0.5, 0, 2.7], put: [0, 0.05], fov: 42 })] },
  { from: 'crown', on: 'crown', setup: last, lead: -1.8, card: { kind: 'end' }, shots: [dolly({ who: head, off: [0.7, 0, 3.4], fov: 42 })] },
];

// `from` joins in the middle, for whoever is cutting it.
export function trailer(from = 0) {
  const all = clips().map((clip, i) => ({ ...clip, at: CUTS[i].at }));
  const first = Math.max(0, all.findLastIndex((c) => c.at <= from));
  return { clips: all.slice(first), length: LENGTH, from: all[first].at };
}
