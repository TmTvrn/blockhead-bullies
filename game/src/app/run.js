// A show: one mode played from its first bell to its last card, by a person or
// by the pilot. Take over from him and the run stops counting.
import { facing } from '../game/camera/moments.js';
import { Stage } from '../game/stage.js';
import { forget, keep, recall, record } from '../modes/best.js';
import { gradeArena, gradeRun } from '../modes/grade.js';
import { Pilot } from '../pilot/pilot.js';
import { makePilotHands } from './hands.js';

// What is worth writing down at once.
const KEEP = new Set(['humFree', 'bell', 'gateOpen']);
// Seconds between going down and standing at the bell again.
const DOWN = 0.7;

export function makeRun({ id, mode, place: { course, view }, person, hud, director, reduce, watched = false }) {
  let stage = null;
  let hands = person;
  let assisted = watched;
  let over = false;
  let down = 0;
  // Whoever has had his entrance.
  let met = new Set();
  // The camera crew of a watched run. Every clip waits for its moment.
  let crew = [];

  // A long night is kept from one visit to the next.
  const kept = () => mode.keeps && !assisted;
  const chapter = ({ title, sub }) => hud.card({ title, sub });

  function begin(from, past) {
    stage = new Stage(course, { from, keep: past });
    view.bind(stage);
    director.stop();
    hands = watched ? makePilotHands(new Pilot(stage, { from, show: true })) : person;
    down = 0;
    over = false;
    person.release();
    hud.results(null);
  }

  const again = () => begin(stage.checkpoint, stage.snapshot());

  // From the top with the opening picture, or from any bell.
  function open(from = -1) {
    const top = from < 0;
    met = new Set();
    crew = [];
    const past = top && kept() ? recall(id, course) : null;
    if (past) {
      begin(past.at, past.stage);
      hud.card({ title: mode.name, sub: `${stage.freed} of ${stage.hums.total} are home` });
      return;
    }
    begin(from);
    if (watched && !reduce && mode.shots) crew = mode.shots();
    if (top && mode.open && !reduce) director.play(mode.open, stage);
    if (top) hud.card({ title: mode.world, sub: mode.name });
    else chapter(course.acts[stage.act]);
  }

  // Some of the crew wait for an event, the others look around once a frame.
  function film(e) {
    if (!crew.length || director.on) return;
    const i = crew.findIndex(({ on, ready }) => (e ? on === e.type || on === `${e.type}/${e.kind}` : !on) && (!ready || ready(stage)));
    if (i >= 0) director.play(crew.splice(i, 1)[0], stage);
  }

  // Somebody important has arrived. One good look each.
  function meet(e) {
    const kind = e.who || e.kind;
    if (met.has(kind)) return;
    met.add(kind);
    hud.card({ title: e.title || 'King Vertex', sub: e.sub || 'All fists', act: true, kind });
    if (!reduce) director.play(e.moment || facing((s) => e.foe || s.boss), stage);
  }

  function finish(won = true) {
    over = true;
    const { rules, stats } = stage;
    const card = { mode: id, won, assisted, ...stats, par: mode.par };
    // Whoever is still missing is worth going back for.
    if (course.roam) card.more = stats.freed < stats.hums;
    if (rules.score !== undefined) {
      Object.assign(card, { score: rules.score, round: rules.index + 1, rounds: rules.rounds.length, chain: rules.best });
      // Nobody beats an arena against the clock.
      delete card.time;
      Object.assign(card, gradeArena(card));
    } else Object.assign(card, gradeRun(card));
    const book = assisted ? null : record(id, card);
    if (kept()) keep(id, course, stage);
    hud.results({ ...card, time: stats.time, best: book?.was ?? null, fresh: book?.fresh ?? {} });
  }

  return {
    view,
    music: mode.music,
    open,
    get stage() { return stage; },
    get over() { return over; },
    get watched() { return watched; },
    // Any button cuts a staged picture short, unless somebody else is playing.
    get skips() { return !watched; },
    before() {},
    play: (dt, hold) => hands.play(stage, dt, hold),
    event(e) {
      if (KEEP.has(e.type) && kept()) keep(id, course, stage);
      // Whoever sends an event may bring the picture for it along.
      if (e.moment && e.type !== 'entrance' && !reduce) director.play(e.moment, stage);
      film(e);
      const act = e.type === 'act' && course.acts[e.power];
      if (act && !act.boss) chapter(act);
      else if (e.type === 'entrance' || (e.type === 'roar' && e.kind === 'king')) meet(e);
    },
    look: () => film(),
    after(dt) {
      if (over) return;
      if (hands.lost) again();
      else if (stage.status === 'win') finish();
      else if (stage.status === 'dead') {
        down += dt;
        if (down <= DOWN) return;
        if (stage.rules.score === undefined) again();
        else finish(false);
      }
    },
    // Pip stands exactly where the pilot left him.
    takeover() {
      watched = false;
      hands = person;
      crew = [];
      director.stop();
      person.release();
    },
    act(name, value) {
      if (name === 'checkpoint' || name === 'on') again();
      else if (name === 'restart' || name === 'again') {
        watched = assisted = false;
        forget(id);
        open();
      } else if (name === 'spar') stage.rules.call?.(value.kind, value.tier);
    },
  };
}
