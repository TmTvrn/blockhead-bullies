// Runs Spring Valley: input in, simulation, picture and sound out.
import { load, save } from '../ui/storage.js';
import { StageView } from '../render/stage/stageView.js';
import { buildCourse } from './course.js';
import { Pilot } from './pilot.js';
import { Stage } from './stage.js';
import { STEP } from './tuning.js';

const { ceil, min, max } = Math;
const INTRO = 3.6;
// The Bruiser gets one good look. Swing over, hold, and back.
const ROAR = { in: 0.55, hold: 1.9, out: 0.7 };

export function makeValley({ renderer, audio, hud, input, reduce = false, onExit }) {
  let view = null;
  let stage = null;
  let course = null;
  let active = false;
  let paused = false;
  let intro = 0;
  let roar = -1;
  let met = false;
  let gone = 0;
  let over = false;
  // The demo: a pilot on the same buttons. Take over and the run stops counting.
  let demo = false;
  let assisted = false;
  let pilot = null;
  let lost = false;
  let lag = 0;
  const edges = { jump: false, hand: false, clap: false };
  const quiet = { x: 0, z: 0, jump: false, jumpHeld: false, hand: false, handHeld: false, clap: false };

  function setPaused(on) {
    if (over) return;
    paused = on;
    input.release();
    hud.pause(on, { finish: view.finish.crafted ? 'crafted' : 'flat' });
    audio.music(!on);
  }

  function begin(from, keep) {
    stage = new Stage(course, { from, keep });
    view.bind(stage);
    gone = 0;
    roar = -1;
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

  function drive() {
    try {
      return pilot.read();
    } catch {
      lost = true;
      return quiet;
    }
  }

  function card(index) {
    const a = course.acts[index];
    if (!a || a.boss) return;
    hud.card({ title: a.title, sub: a.sub });
  }

  function finish() {
    over = true;
    const best = Number(load('valleyBest')) || null;
    const s = stage.stats;
    if (!assisted && (!best || s.time < best)) save('valleyBest', s.time.toFixed(2));
    hud.results({ ...s, best, assisted });
  }

  function handle(e) {
    view.event(e);
    audio.cue(e, stage.hero);
    if (e.type === 'act') card(e.power);
    else if (e.type === 'roar' && e.kind === 'bruiser') {
      hud.card({ title: 'Vertex Bruiser', sub: 'All fists', act: true });
      if (!met && !reduce) roar = 0;
      met = true;
    }
  }

  // What the lens is doing when it is not simply following Pip.
  function staged() {
    if (roar >= 0) return { kind: 'boss', k: min(1, roar / ROAR.in, (ROAR.hold + ROAR.out - roar) / ROAR.out) };
    return intro > 0 ? { kind: 'open', k: max(0, min(1, (intro - 0.1) / 1.7)) } : null;
  }

  function act(name) {
    if (name === 'resume') setPaused(false);
    else if (name === 'checkpoint') begin(stage.checkpoint, stage.snapshot());
    else if (name === 'restart' || name === 'again') {
      demo = assisted = false;
      begin(-1);
      intro = INTRO;
      hud.card({ title: 'World 1', sub: 'Spring Valley' });
    } else if (name === 'finish') {
      const on = !view.finish.crafted;
      view.setCrafted(on);
      save('valleyFinish', on ? 'crafted' : 'flat');
    } else if (name === 'title') onExit();
  }

  return {
    get active() { return active; },
    get stage() { return stage; },
    get view() { return view; },
    get demo() { return demo; },
    // Hands off the pilot. Pip stands exactly where he left him.
    takeover() {
      demo = false;
      pilot = null;
      input.release();
    },
    start({ from = -1, watch = false } = {}) {
      demo = assisted = watch;
      if (!view) {
        course = buildCourse();
        view = new StageView(renderer, { reduce, crafted: load('valleyFinish') !== 'flat' });
        view.build(course);
        view.warm();
      }
      active = true;
      met = false;
      input.onPause = () => active && !over && setPaused(!paused);
      hud.onAction = act;
      audio.scene('valley');
      begin(from);
      intro = from < 0 && !reduce ? INTRO : 0;
      hud.card(from < 0 ? { title: 'World 1', sub: 'Spring Valley' } : { title: course.acts[stage.act].title, sub: course.acts[stage.act].sub });
    },
    stop() {
      active = false;
      paused = false;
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
        view.draw(stage, 0, { cine: staged() });
        return;
      }
      const now = input.read();
      for (const k of ['jump', 'hand', 'clap']) edges[k] ||= now[k];
      let held = now;
      if (intro > 0) {
        // Any button cuts the opening shot short.
        intro = now.any && !pilot ? min(intro, 0.5) : intro - dt;
        held = intro > 0.5 ? quiet : now;
      }
      if (roar >= 0) {
        roar += dt;
        if (roar > 0.4 && roar < ROAR.hold && (edges.jump || edges.hand || edges.clap)) roar = ROAR.hold;
        if (roar < ROAR.hold) held = quiet;
        if (roar > ROAR.hold + ROAR.out) roar = -1;
      }
      // Whole steps of 120 Hz where the display allows it, slightly shorter
      // ones where it does not, so motion never beats against the refresh.
      const n = max(1, min(11, ceil(dt / STEP - 0.02)));
      if (pilot) {
        // He learned to play at exactly 120 Hz.
        for (lag = min(0.1, lag + dt); lag >= STEP && !lost; lag -= STEP) stage.tick(held === quiet ? quiet : drive());
      } else for (let i = 0; i < n; i++) {
        stage.tick({
          x: held.x, z: held.z, jumpHeld: held.jumpHeld, handHeld: held.handHeld,
          jump: !i && edges.jump && held === now, hand: !i && edges.hand && held === now, clap: !i && edges.clap && held === now,
        }, dt / n);
      }
      edges.jump = edges.hand = edges.clap = false;
      for (const e of stage.events) handle(e);
      stage.events.length = 0;
      const a = course.acts[stage.act];
      audio.mix({ works: a.works, sky: a.sky, boss: stage.boss && !stage.boss.dead ? 1 : 0 });
      hud.update(stage.view);
      hud.hint(stage.hint && !intro && roar < 0 ? { action: stage.hint.hint, text: stage.hint.text } : null);
      if (lost) begin(stage.checkpoint, stage.snapshot());
      else if (stage.status === 'dead') {
        gone += dt;
        if (gone > 0.7) begin(stage.checkpoint, stage.snapshot());
      } else if (stage.status === 'win' && !over) finish();
      view.draw(stage, dt, { cine: staged() });
      intro = max(0, intro);
    },
  };
}
