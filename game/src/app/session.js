// Runs a mode: input in, simulation, picture and sound out.
import { StageView } from '../view/stageView.js';
import { gradeArena, gradeRun } from '../modes/grade.js';
import { forget, keep, record, recall } from '../modes/best.js';
import { MODES } from '../modes/index.js';
import { Director } from '../game/camera/director.js';
import { facing } from '../game/camera/moments.js';
import { Pilot } from '../pilot/pilot.js';
import { Reel, schedule } from '../modes/trailer/reel.js';
import { Stage } from '../game/stage.js';
import { STEP } from '../game/tuning.js';

const { ceil, min, max } = Math;
const EDGES = ['jump', 'hand', 'clap'];
// What is worth writing down at once.
const KEEP = new Set(['humFree', 'bell', 'gateOpen']);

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
  // The trailer: a list of clips cut to the music, from more than one place.
  let reel = null;
  let film = null;
  let clock = 0;
  let cards = [];
  let ended = false;
  // A full run has a camera crew that waits for its moments.
  let cues = [];
  let lost = false;
  let lag = 0;
  let met = new Set();
  // Everything that hums: what the view hung up, and things on the course.
  const ear = { machines: [] };

  function setPaused(on) {
    if (over) return;
    paused = on;
    input.release();
    hud.pause(on, { mode: id, name: mode.name, stats: stage.stats });
    audio.pause(on);
  }

  function begin(from, past) {
    stage = new Stage(course, { from, keep: past });
    view.bind(stage);
    director.stop();
    gone = 0;
    over = false;
    paused = false;
    pilot = demo ? new Pilot(stage, { from, show: true }) : null;
    lost = false;
    lag = 0;
    input.release();
    hud.pause(false);
    hud.results(null);
    audio.pause(false);
  }

  // The next clip of the trailer, on the beat of a cut.
  function cut() {
    const next = reel.take();
    if (next.lost) return;
    const { clip, run } = next;
    ({ stage } = run);
    pilot = run;
    ({ course, view } = film.places[clip.mode || 'valley']);
    lag = 0;
    lost = false;
    view.bind(stage);
    director.play({ shots: clip.shots, firm: true }, stage);
    cards = (clip.cards || []).map(([at, card]) => ({ at: clip.at + at, card }));
    // What is written may stay over the next picture.
    if (!clip.keep) hud.trailer?.(clip.card || null);
  }

  // Picture follows sound. Without sound it keeps its own time.
  function roll(dt) {
    clock += dt;
    const heard = audio.clock;
    if (heard !== null && heard !== undefined) clock = Math.abs(heard - clock) > 0.2 ? heard : clock + (heard - clock) * 0.12;
    while (clock >= reel.due) cut();
    while (cards.length && clock >= cards[0].at) hud.trailer?.(cards.shift().card);
    if (clock < film.length || ended) return;
    ended = over = true;
  }

  // The crew of a full run: every one gets his picture once. Some wait for
  // something to happen, the others look around once a frame.
  function watch(e) {
    if (director.on) return;
    const i = cues.findIndex((c) => (e ? c.on === e.type || c.on === `${e.type}/${e.kind}` : !c.on) && (!c.ready || c.ready(stage)));
    if (i < 0) return;
    const [clip] = cues.splice(i, 1);
    director.play(clip, stage);
  }

  // A long night is kept from one visit to the next.
  const kept = () => mode.keeps && !assisted;

  // From the top, with the opening picture.
  function open(from = -1) {
    met = new Set();
    const was = kept() && from < 0 ? recall(id, course) : null;
    if (was) {
      begin(was.at, was.stage);
      hud.card({ title: mode.name, sub: `${stage.freed} of ${stage.hums.total} are home` });
      return;
    }
    begin(from);
    cues = demo && !reduce && mode.shots ? mode.shots() : [];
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
    // Whoever is still missing is worth going back for.
    if (course.roam) run.more = s.freed < s.hums;
    if (rules.score !== undefined) {
      Object.assign(run, { score: rules.score, round: rules.index + 1, rounds: rules.rounds.length, chain: rules.best });
      delete run.time;
      Object.assign(run, gradeArena(run));
    } else Object.assign(run, gradeRun(run));
    const book = assisted ? null : record(id, run);
    if (kept()) keep(id, course, stage);
    hud.results({ ...run, time: s.time, best: book?.was ?? null, fresh: book?.fresh ?? {} });
  }

  function handle(e) {
    view.event(e);
    audio.cue(e);
    hud.event?.(e, stage);
    // The trailer brings its own cards and angles.
    if (reel) return;
    if (KEEP.has(e.type) && kept()) keep(id, course, stage);
    // Whoever sends an event may bring the picture for it along.
    if (e.moment && e.type !== 'entrance' && !reduce) director.play(e.moment, stage);
    if (cues.length) watch(e);
    if (e.type === 'act' && course.acts[e.power] && !course.acts[e.power].boss) {
      const a = course.acts[e.power];
      hud.card({ title: a.title, sub: a.sub });
    } else if (e.type === 'entrance' || (e.type === 'roar' && e.kind === 'king')) {
      // Somebody important has arrived. One good look each.
      const kind = e.who || e.kind;
      if (met.has(kind)) return;
      met.add(kind);
      hud.card({ title: e.title || 'King Vertex', sub: e.sub || 'All fists', act: true, kind });
      if (!reduce) director.play(e.moment || facing((s) => e.foe || s.boss), stage);
    }
  }

  // What the band and the sounds want to know, once a frame.
  function listen() {
    const { hero: h, boss, hums, things } = stage;
    const fight = boss && !boss.dead;
    ear.machines.length = 0;
    for (const m of view.machines) if (stage.near(m, 28)) ear.machines.push(m);
    for (const t of things.all) if (t.hum && stage.near(t, 28)) ear.machines.push({ kind: t.hum, x: t.x, y: t.y, z: t.z, load: t.load });
    Object.assign(ear, {
      x: h.x, y: h.y, z: h.z, height: h.y, act: stage.act, works: course.acts[stage.act].works,
      flow: stage.flow, speed: Math.hypot(h.vx, h.vz) / 14, freed: hums.total ? stage.freed / hums.total : 1, hums: hums.total,
      round: fight ? boss.round || 1 : 0, boss: fight ? boss.kind : null, quiet: director.hold,
      danger: stage.foes.some((f) => !f.dead && f.awake && !f.sleep && stage.near(f, 13)) ? 1 : 0,
    });
    audio.live(ear);
  }

  function act(name, value) {
    const { rules } = stage;
    if (name === 'resume') setPaused(false);
    else if (name === 'checkpoint') begin(stage.checkpoint, stage.snapshot());
    else if (name === 'on') begin(stage.checkpoint, stage.snapshot());
    else if (name === 'restart' || name === 'again') {
      demo = assisted = false;
      forget(id);
      open();
    } else if (name === 'title') onExit();
    else if (name === 'spar' && rules.call) rules.call(value.kind, value.tier);
  }

  function build(of) {
    const c = MODES[of].build();
    const v = new StageView(renderer, { reduce });
    v.build(c);
    v.warm();
    return { course: c, view: v };
  }

  function stopBuild() {
    if (film) for (const f of Object.values(film.places)) f.view.dispose();
    else view?.dispose();
    film = view = null;
    id = '';
  }

  // Everything the trailer visits is built before the paper opens.
  function openFilm({ clips, length, from = 0 }) {
    stopBuild();
    const places = {};
    const courses = {};
    for (const { mode: of = 'valley' } of clips) {
      places[of] ||= build(of);
      courses[of] = places[of].course;
    }
    film = { places, length };
    reel = new Reel(courses, schedule(clips, length));
    stage = null;
    clock = from;
    cards = [];
    over = paused = false;
    reel.prepare(1200);
    cut();
  }

  return {
    get active() { return active; },
    get stage() { return stage; },
    get view() { return view; },
    get mode() { return id; },
    get demo() { return demo; },
    get director() { return director; },
    // The trailer is on, or has shown its last card.
    get film() { return !!film; },
    get ended() { return ended; },
    // Hands off the pilot. Pip stands exactly where he left him.
    takeover() {
      demo = false;
      pilot = reel = null;
      cues = [];
      director.stop();
      hud.trailer?.(null);
      input.release();
    },
    start(next, { from = -1, watch: self = false, trailer = false, foe, tier } = {}) {
      demo = assisted = self || trailer;
      const wants = MODES[next];
      if (trailer && wants.trailer) {
        mode = wants;
        openFilm(wants.trailer(max(0, from)));
        id = next;
      } else {
        reel = null;
        if (next !== id || !view || film) {
          stopBuild();
          id = next;
          mode = wants;
          ({ course, view } = build(id));
        }
        if (foe) Object.assign(course.rules, { foe, tier });
      }
      active = true;
      ended = false;
      input.onPause = () => active && !over && setPaused(!paused);
      hud.onAction = act;
      hud.mode?.(id, mode);
      audio.scene(reel ? 'trailer' : mode.music);
      if (!reel) open(from);
    },
    stop() {
      active = false;
      paused = false;
      reel = null;
      director.stop();
      hud.trailer?.(null);
      hud.pause(false);
      hud.results(null);
      hud.hint(null);
      audio.pause(false);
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
      if (reel && !over) roll(dt);
      // Whole steps of 120 Hz where the display allows it, slightly shorter
      // ones where it does not, so motion never beats against the refresh.
      const real = dt;
      dt *= director.rate;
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
      if (cues.length) watch();
      const shot = director.tick(stage, real, view.camera.aspect);
      if (reel && !over) reel.prepare(4);
      listen();
      hud.update(stage.view);
      hud.hint(stage.hint && !demo && !director.hold ? { action: stage.hint.hint, text: stage.hint.text } : null);
      if (reel || over) {
        // The trailer moves on by itself, whatever happens in the clip.
      } else if (lost) begin(stage.checkpoint, stage.snapshot());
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
