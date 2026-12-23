// A show: the trailer. Clips from more than one place, cut to the music.
import { Reel, schedule } from '../modes/trailer/reel.js';
import { makePilotHands } from './hands.js';

const { abs } = Math;
// Milliseconds of play in the dark, before the first picture and in every frame.
const FIRST = 1200;
const EACH = 4;
export const placesOf = (script) => new Set(script.clips.map((c) => c.mode || 'valley'));

export function makeFilm({ script: { clips, length, from = 0 }, places, heard, hud, director }) {
  const courses = Object.fromEntries(Object.entries(places).map(([id, p]) => [id, p.course]));
  const reel = new Reel(courses, schedule(clips, length));
  let clock = from;
  let cards = [];
  let over = false;
  let stage;
  let view;
  let hands;

  // The next clip, on the beat of a cut.
  function cut() {
    const { lost, clip, run } = reel.take();
    if (lost) return;
    ({ stage } = run);
    ({ view } = places[clip.mode || 'valley']);
    hands = makePilotHands(run);
    view.bind(stage);
    director.play({ shots: clip.shots, firm: true }, stage);
    cards = (clip.cards || []).map(([at, card]) => ({ at: clip.at + at, card }));
    // What is written may stay over the next picture.
    if (!clip.keep) hud.trailer(clip.card || null);
  }

  reel.prepare(FIRST);
  cut();

  return {
    music: 'trailer',
    watched: true,
    film: true,
    skips: false,
    get stage() { return stage; },
    get view() { return view; },
    get over() { return over; },
    // Picture follows sound. Without sound it keeps its own time.
    before(dt) {
      if (over) return;
      clock += dt;
      const sound = heard();
      if (sound !== null && sound !== undefined) clock = abs(sound - clock) > 0.2 ? sound : clock + (sound - clock) * 0.12;
      while (clock >= reel.due) cut();
      while (cards.length && clock >= cards[0].at) hud.trailer(cards.shift().card);
      over = clock >= length;
    },
    play: (dt, hold) => hands.play(stage, dt, hold),
    // It brings its own cards and angles, and moves on by itself.
    event() {},
    look() {},
    after() {
      if (!over) reel.prepare(EACH);
    },
  };
}
