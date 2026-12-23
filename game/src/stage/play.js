// Runs a mode: input in, simulation, picture and sound out.
import { StageView } from '../render/stage/stageView.js';
import { gradeArena, gradeRun } from '../modes/grade.js';
import { record } from '../modes/best.js';
import { MODES } from '../modes/index.js';
import { Director } from './director.js';
import { facing } from './moments.js';
import { Pilot } from './pilot.js';
import { Stage } from './stage.js';
import { STEP } from './tuning.js';

const { ceil, min, max } = Math;
const EDGES = ['jump', 'hand', 'clap'];

export function makePlay({ renderer, audio, hud, input, reduce = false, onExit }) {
  const director = new Director({ reduce });
  const edges = { jump: false, hand: false, clap: false };
  const quiet = { x: 0, z: 0, jump: false, jumpHeld: false, hand: false, handHeld: false, clap: false };
  let id = '';
  let mode = null;
  let view = null;
  let course = null;
  let stage = null;
  let active = false;
  let paused = false;
  let over = false;
  let gone = 0;
  // Watching: a pilot on the same buttons. Take over and the run stops counting.
  let demo = false;
  let assisted = false;
  let pilot = null;
  let lost = false;
  let lag = 0;
  let met = new Set();

  function setPaused(on) {
    if (over) return;
    paused = on;
    input.release();
    hud.pause(on, { mode: id, name: mode.name, stats: stage.stats });
    audio.music(!on);
  }

  function begin(from, keep) {
    stage = new Stage(course, { from, keep });
    view.bind(stage);
    director.stop();
    gone = 0;
    over = false;
    paused = false;
    pilot = demo ? new Pilot(stage, { from }) : null;
    lost = false;
    lag = 0;
    input.release();
    hud.pause(false);
    hud.results(null);
    audio.music(true);
  }

  // From the top, with the opening picture.
  function open(from = -1) {
    met = new Set();
    begin(from);
    if (from < 0 && mode.open && !reduce) director.play(mode.open, stage);
    const a = course.acts[stage.act];
    hud.card(from < 0 ? { title: mode.world, sub: mode.name } : { title: a.title, sub: a.sub });
  }

  function drive() {
    try {
      return pilot.read();
    } catch {
      lost = true;
      return quiet;
    }
  }

  function finish(won = true) {
    over = true;
    const s = stage.stats;
    const { rules } = stage;
    const run = { mode: id, won, assisted, ...s, par: mode.par };
    if (rules.score !== undefined) {
      Object.assign(run, { score: rules.score, round: rules.index + 1, rounds: rules.rounds.length, chain: rules.best });
      delete run.time;
      Object.assign(run, gradeArena(run));
    } else Object.assign(run, gradeRun(run));
    const kept = assisted ? null : record(id, run);
    hud.results({ ...run, time: s.time, best: kept?.was ?? null, fresh: kept?.fresh ?? {} });
  }

  function handle(e) {
    view.event(e);
    audio.cue(e, stage.hero);
    hud.event?.(e, stage);
    // Whoever sends an event may bring the picture for it along.
    if (e.moment && e.type !== 'entrance' && !reduce) director.play(e.moment, stage);
    if (e.type === 'act' && course.acts[e.power] && !course.acts[e.power].boss) {
      const a = course.acts[e.power];
      hud.card({ title: a.title, sub: a.sub });
    } else if (e.type === 'entrance' || (e.type === 'roar' && e.kind === 'bruiser')) {
      // Somebody important has arrived. One good look each.
      const kind = e.who || e.kind;
      if (met.has(kind)) return;
      met.add(kind);
      hud.card({ title: e.title || 'King Vertex', sub: e.sub || 'All fists', act: true, kind });
      if (!reduce) director.play(e.moment || facing((s) => e.foe || s.boss), stage);
    }
  }

  function act(name, value) {
    const { rules } = stage;
    if (name === 'resume') setPaused(false);
    else if (name === 'checkpoint') begin(stage.checkpoint, stage.snapshot());
    else if (name === 'restart' || name === 'again') {
      demo = assisted = false;
      open();
    } else if (name === 'title') onExit();
    else if (name === 'spar' && rules.call) rules.call(value.kind, value.tier);
  }

  function stopBuild() {
    view?.dispose();
    view = null;
  }

  return {
    get active() { return active; },
    get stage() { return stage; },
    get view() { return view; },
    get mode() { return id; },
    get demo() { return demo; },
    get director() { return director; },
    // Hands off the pilot. Pip stands exactly where he left him.
    takeover() {
      demo = false;
      pilot = null;
      director.skip(stage);
      input.release();
    },
    start(next, { from = -1, watch = false, foe } = {}) {
      demo = assisted = watch;
      if (next !== id || !view) {
        stopBuild();
        id = next;
        mode = MODES[id];
        course = mode.build();
        view = new StageView(renderer, { reduce });
        view.build(course);
        view.warm();
      }
      if (foe) course.rules.foe = foe;
      active = true;
      input.onPause = () => active && !over && setPaused(!paused);
      hud.onAction = act;
      hud.mode?.(id, mode);
      audio.scene(mode.music);
      open(from);
    },
    stop() {
      active = false;
      paused = false;
      director.stop();
      hud.pause(false);
      hud.results(null);
      hud.hint(null);
      audio.scene(null);
      audio.music(false);
    },
    pause() {
      if (active && !paused && !over) setPaused(true);
    },
    frame(dt) {
      if (!active) return;
      if (paused) {
        view.draw(stage, 0, { shot: director.on ? director.shot : null });
        return;
      }
      const now = input.read();
      for (const k of EDGES) edges[k] ||= now[k];
      let held = now;
      if (director.hold) {
        // Any button cuts a staged picture short.
        if (!pilot && (now.any || edges.jump || edges.hand || edges.clap)) director.skip(stage);
        held = quiet;
      }
      // Whole steps of 120 Hz where the display allows it, slightly shorter
      // ones where it does not, so motion never beats against the refresh.
      const n = max(1, min(11, ceil(dt / STEP - 0.02)));
      if (pilot) {
        // He learned to play at exactly 120 Hz.
        for (lag = min(0.1, lag + dt); lag >= STEP && !lost; lag -= STEP) stage.tick(held === quiet ? quiet : drive());
      } else for (let i = 0; i < n; i++) {
        const press = !i && held === now;
        stage.tick({
          x: held.x, z: held.z, jumpHeld: held.jumpHeld, handHeld: held.handHeld,
          jump: press && edges.jump, hand: press && edges.hand, clap: press && edges.clap,
        }, dt / n);
      }
      for (const k of EDGES) edges[k] = false;
      for (const e of stage.events) handle(e);
      stage.events.length = 0;
      const shot = director.tick(stage, dt);
      const a = course.acts[stage.act];
      const fight = stage.boss && !stage.boss.dead;
      audio.mix?.({ works: a.works, sky: a.sky, boss: fight ? 1 : 0 });
      audio.live?.({ act: stage.act, flow: stage.flow, freed: stage.freed, hums: stage.hums.total, round: fight ? stage.boss.round : 0, y: stage.hero.y });
      hud.update(stage.view);
      hud.hint(stage.hint && !director.hold ? { action: stage.hint.hint, text: stage.hint.text } : null);
      if (lost) begin(stage.checkpoint, stage.snapshot());
      else if (stage.status === 'dead') {
        gone += dt;
        if (stage.rules.score !== undefined) {
          if (gone > 0.7 && !over) finish(false);
        } else if (gone > 0.7) begin(stage.checkpoint, stage.snapshot());
      } else if (stage.status === 'win' && !over) finish();
      view.draw(stage, dt, { shot });
    },
  };
}
