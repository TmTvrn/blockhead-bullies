// Puts a show on: input in, simulation, picture and sound out. There are two
// kinds, a run (run.js) and the trailer (film.js), and both offer
//   { stage, view, music, watched, over, skips, before(dt), play(dt, hold),
//     event(e), look(), after(dt) }
import { Director } from '../game/camera/director.js';
import { MODES } from '../modes/index.js';
import { StageView } from '../view/stageView.js';
import { makeEar } from './ear.js';
import { makeFilm, placesOf } from './film.js';
import { makePerson } from './hands.js';
import { makeRun } from './run.js';

const { max } = Math;

// Who is still locked up or hiding, and in which district. Only the city is
// large enough to need telling.
export function stillOut({ hums, course: { rules } }) {
  const out = hums.list.filter((h) => !h.free);
  if (!out.length) return null;
  const places = rules.places.map((name, i) => [name, out.filter((h) => h.data.place === i).length]);
  return { n: out.length, places: places.filter(([, n]) => n) };
}

// onPlay(id) asks for a mode from its first page, onHands() says that a person
// is playing now.
export function makeSession({ renderer, audio, hud, input, reduce = false, onExit, onPlay, onHands }) {
  const director = new Director({ reduce });
  const person = makePerson(input);
  const listen = makeEar();
  let places = {};
  let show = null;
  let id = '';
  let paused = false;

  // Builds what is missing and lets go of what is not needed any more. What
  // the trailer has shown is ready to be played.
  function visit(wanted) {
    for (const [of, place] of Object.entries(places)) {
      if (wanted.has(of)) continue;
      place.view.dispose();
      // Gone at once, so a build that fails cannot hand it out again.
      delete places[of];
    }
    places = Object.fromEntries([...wanted].map((of) => {
      if (places[of]) return [of, places[of]];
      const course = MODES[of].build();
      return [of, { course, view: new StageView(renderer, course, { reduce }) }];
    }));
    return places;
  }

  function pause(on) {
    if (!show || show.over || paused === on) return;
    paused = on;
    input.release();
    const left = on && id === 'city' ? stillOut(show.stage) : null;
    hud.pause(on, { name: MODES[id].name, stats: show.stage.stats, atStake: show.atStake, left });
    audio.pause(on);
  }

  function resume() {
    paused = false;
    hud.pause(false);
    audio.pause(false);
  }

  function act(name, value) {
    if (name === 'resume') pause(false);
    else if (name === 'title') onExit();
    else if (show.film) onPlay(id);
    else {
      // Picking somebody to practise with keeps the page open.
      if (name !== 'spar') resume();
      const was = show.watched;
      show.act(name, value);
      if (was && !show.watched) onHands();
    }
  }

  function perform(e) {
    show.view.event(e);
    audio.cue(e);
    hud.event(e, show.stage);
    show.event(e);
  }

  return {
    get active() { return !!show; },
    // Hands off the pilot. Out of the trailer it goes to the first page.
    takeover() {
      if (!show?.watched) return;
      if (show.film) return void onPlay(id);
      show.takeover();
      hud.trailer(null);
      audio.play('select');
      onHands();
    },
    start(next, { from = -1, watch = false, trailer = false, foe, tier } = {}) {
      const mode = MODES[next];
      const script = trailer && mode.trailer?.(max(0, from));
      show = null;
      id = next;
      if (script) show = makeFilm({ script, places: visit(placesOf(script)), heard: () => audio.clock, hud, director });
      else {
        const place = visit(new Set([id]))[id];
        if (foe) Object.assign(place.course.rules, { foe, tier });
        show = makeRun({ id, mode, place, person, hud, director, reduce, watched: watch || trailer });
      }
      input.onPause = () => pause(!paused);
      // Nobody is at the buttons until he finds another way.
      input.onLost = () => !show.watched && pause(true);
      hud.onAction = act;
      hud.mode(id, mode);
      audio.scene(show.music);
      resume();
      if (!show.film) {
        hud.trailer(null);
        show.open(from);
      }
    },
    stop() {
      show = null;
      director.stop();
      hud.trailer(null);
      hud.results(null);
      hud.hint(null);
      resume();
    },
    pause: () => pause(true),
    // Lets go of every place, so that the next session builds its own.
    dispose() {
      this.stop();
      visit(new Set());
    },
    frame(dt) {
      if (!show) return;
      if (paused) {
        show.view.draw(show.stage, 0, { shot: director.on ? director.shot : null });
        return;
      }
      const pressed = person.read();
      const { hold } = director;
      if (hold && pressed && show.skips) director.skip(show.stage);
      show.before(dt);
      const slow = dt * director.rate;
      show.play(slow, hold);
      person.done();
      const { stage, view } = show;
      for (const e of stage.events) perform(e);
      stage.events.length = 0;
      show.look();
      const shot = director.tick(stage, dt, view.camera.aspect);
      audio.live(listen(stage, view, director.hold));
      hud.update(stage.view);
      hud.hint(stage.hint && !show.watched && !director.hold ? { action: stage.hint.hint, text: stage.hint.text } : null);
      show.after(slow);
      show.view.draw(show.stage, slow, { shot });
    },
  };
}
