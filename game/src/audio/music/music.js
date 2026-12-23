// The band leader: decides which piece belongs to this moment, the player plays it.
import { LAUGH } from '../../game/beats.js';
import { compile } from './notation.js';
import { makePlayer } from './player.js';
import { PIECES } from './score/pieces.js';
import { STINGS } from './stings.js';

// Which piece belongs to a scene. The valley has one for each act.
const SCENES = { title: 'title', isles: 'isles', city: 'city', arcade: 'boots', practice: 'practice', results: 'dawn', trailer: 'trailer', queen: 'queen' };
const ACTS = ['meadow', 'cranes', 'works', 'haul', 'fortress', 'fortress'];
// And to whoever is being fought, wherever that is.
const FIGHTS = { king: 'king', queen: 'queen', crane: 'boots', muncher: 'boots', airship: 'boots' };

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
      if (name === 'ko' && scene === 'valley' && more.who === 'king') {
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
    // Seconds since the piece began, or null. A film keeps time with it.
    time: player.time,
    info: () => ({ scene, ...player.where() }),
  };
}
