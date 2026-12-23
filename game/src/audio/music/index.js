import { LAUGH } from '../../stage/beats.js';
import { compile } from './notation.js';
import { makePlayer } from './player.js';
import { PIECES } from './score/index.js';

export { CUTS, LENGTH } from './score/trailer.js';

// Which piece belongs to a scene. The valley has one for each act.
const SCENES = { title: 'title', isles: 'isles', city: 'city', arcade: 'boots', practice: 'practice', results: 'dawn', trailer: 'trailer', queen: 'queen' };
const ACTS = ['meadow', 'cranes', 'works', 'haul', 'fortress', 'fortress'];
// And to whoever is being fought, wherever that is.
const FIGHTS = { bruiser: 'king', queen: 'queen', crane: 'boots', muncher: 'boots', airship: 'boots' };

// Everybody's four notes, in half steps above the root of the key.
const NAMES = {
  king: [['bone', 7, 4], ['bone', 4, 4], ['bone', 8, 6], ['bone', 7, 4]],
  queen: [['violin', 15, 5], ['violin', 14, 2], ['violin', 11, 4], ['violin', 7, 5]],
  crew: [['tuba', -12, 3], ['tuba', -12, 3], ['tuba', -9, 3], ['tuba', -6, 5]],
};
function called(who) {
  let at = 0;
  const notes = [];
  for (const [inst, tone, steps] of NAMES[who] ?? NAMES.crew) {
    notes.push([at, inst, tone, steps, 1], [at, 'timp', tone > 6 ? tone - 24 : tone - 12, 3, 0.6]);
    at += steps;
  }
  return notes;
}

const STINGS = {
  // Pip's four notes in passing, on the vibraphone.
  checkpoint: () => [['s4', 0], ['s7', 1], ['s8', 2], ['s12', 3]].flatMap(([tone, at]) => [[at, 'vibes', tone, 6, 0.8], [at, 'harp', tone, 6, 0.6]]),
  // The Hums' tune, tiny.
  secret: () => [['s4', 0], ['s3', 2], ['s4', 3], ['s8', 5]].map(([tone, at]) => [at, 'glock', tone, 8, 0.9]),
  // Only a voice joining in: the reward itself is the sounds' business.
  free: () => [[0, 'ooh', 'c1', 24, 0.7], [0, 'ooh', 'c2', 24, 0.6]],
  // Every blow of a chain climbs the chord.
  ko: ({ n = 1 }) => [[0, 'trumpet', `c${Math.min(5, 1 + (n | 0))}`, 1.5, 0.9], [0, 'bone', `c${Math.min(4, n | 0)}`, 1.5, 0.9], [0, 'tom', null, 1, 0.8]],
  act: () => [[0, 'crash', null, 1, 0.8], [0, 'horn', 's0', 4, 0.9], [0, 'horn', 's4', 4, 0.9], [4, 'horn', 's7', 4, 1], [8, 'horn', 's8', 12, 1], [8, 'timp', -12, 4, 1]],
  entrance: ({ who }) => called(who),
};

export function makeMusic(ctx, out) {
  const player = makePlayer(ctx, out, PIECES);
  const unread = Object.values(PIECES);
  let scene = null, timer = 0;
  // Who walked in last, until when the Queen has the floor, and whether the King is gone.
  let who = null, guest = 0, over = false;

  function wanted() {
    if (scene === 'trailer' || scene === 'results') return SCENES[scene];
    if (scene === 'valley' && over) return 'dawn';
    if (ctx.currentTime < guest) return 'queen';
    const { act, round, boss } = player.live;
    const last = ACTS.length - 1;
    if (round > 0) {
      if (FIGHTS[boss]) return FIGHTS[boss];
      if (scene === 'valley') return act >= last ? 'king' : 'boots';
      if (who === 'queen') return 'queen';
    }
    return scene === 'valley' ? ACTS[Math.max(0, Math.min(last, act | 0))] : SCENES[scene];
  }
  function start() {
    // Frames stop when the tab is busy; the band must not.
    if (!timer) timer = setInterval(() => {
      player.tick();
      // Reading a score takes a frame. Read them all early, one at a time.
      if (unread.length) compile(unread.shift());
    }, 110);
  }

  return {
    play(name, more) {
      if (name !== 'valley' && !SCENES[name]) return;
      scene = name;
      who = null;
      guest = 0;
      over = false;
      // The film starts on its first note, everything else waits for the bar.
      player.play(wanted(), { from: name === 'results' ? 'quiet' : undefined, ...more, now: more?.now ?? name === 'trailer' });
      player.tick();
      start();
    },
    live(now) {
      player.set(now);
      if (!scene) return;
      if (now.round > 0 || (now.act ?? 9) < ACTS.length - 1) over = false;
      player.play(wanted());
      player.tick();
    },
    sting(name, more = {}) {
      if (!scene || scene === 'trailer') return;
      if (name === 'entrance') who = more.who ?? who;
      if (name === 'entrance' && who === 'queen' && scene === 'valley') {
        // Her tango cuts in, and stops dead for the moment after her laugh.
        guest = ctx.currentTime + 8.4;
        player.play('queen', { now: true });
        player.hush(LAUGH.hold * LAUGH.time - 0.05, (LAUGH.land - LAUGH.hold) * LAUGH.time);
        return;
      }
      if (name === 'ko' && scene === 'valley' && (more.who === 'king' || more.who === 'bruiser')) {
        over = true;
        player.set({ round: 0 });
        player.play('dawn', { now: true });
        return;
      }
      if (STINGS[name]) player.sting(STINGS[name](more), name === 'ko' ? 1 : 2);
    },
    duck: player.duck,
    stop(fade) {
      scene = null;
      player.stop(fade);
      clearInterval(timer);
      timer = 0;
    },
    key: player.key,
    info: () => ({ scene, piece: player.piece?.name ?? null, ...player.where() }),
  };
}
