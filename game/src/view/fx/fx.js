// The stage answers every action, in cut paper. Pip's answers are round or
// bladed, white and pink. The bullies' answers are square, yellow and red.
// Everything snaps open, holds for a beat and is gone.
//
// answers/ has one entry per event of the simulation. phrases.js has the words
// they are written in, cuts, motes, bursts and marks do the drawing.
import * as T from 'three';
import { bullies } from './answers/bullies.js';
import { course } from './answers/course.js';
import { finds } from './answers/finds.js';
import { pip } from './answers/pip.js';
import { royals } from './answers/royals.js';
import { makeBursts } from './burst.js';
import { makeCuts } from './cuts.js';
import { makeMarks } from './marks.js';
import { makeMotes } from './motes.js';
import { makePhrases } from './phrases.js';
import { makeStrokes } from './strokes.js';

const { max, exp } = Math;
// What makes him faster also makes the frame of the picture surge.
const BOOSTS = new Set(['flowUp', 'fling', 'slingGo', 'follow', 'hook', 'cable', 'counter', 'kick', 'bounce']);

export function makeFx(scene, { reduce = false } = {}) {
  const lens = new T.Matrix4().makeRotationX(-0.6);
  const marks = makeMarks(scene, lens),
    motes = makeMotes(scene),
    cuts = makeCuts(scene, lens, { reduce });
  const bursts = makeBursts(scene, { reduce, cut: cuts.cut });
  let kick = 0;
  const thump = (k) => {
    if (!reduce) kick = max(kick, k);
  };
  const say = makePhrases({ cut: cuts.cut, facing: cuts.facing, emit: motes.emit, reduce, thump });
  const strokes = makeStrokes({ cuts, lens, reduce });
  const on = {};
  for (const answers of [pip, finds, course, bullies, royals]) Object.assign(on, answers(say, on));

  const { begin, end, shadow, disc, lane, wave, reticle, landing } = marks;
  return {
    begin,
    end,
    shadow,
    disc,
    lane,
    wave,
    reticle,
    landing,
    burst: bursts.burst,
    handles: Object.keys(on),
    get kick() {
      return kick;
    },
    get count() {
      return motes.alive;
    },
    event(e) {
      if (BOOSTS.has(e.type)) strokes.surge();
      if (Object.hasOwn(on, e.type)) on[e.type](e);
    },
    // `stage` lets fists, flying bullies and flow leave their own marks.
    update(dt, camera, stage) {
      if (camera) lens.copy(camera.matrixWorld);
      kick *= exp(-7 * dt);
      if (kick < 0.004) kick = 0;
      say.step(dt);
      motes.step(dt, lens);
      cuts.begin(dt, stage?.hero);
      strokes.step(dt, stage, camera);
      cuts.end();
      bursts.step(dt, lens);
    },
    clear() {
      kick = 0;
      for (const part of [motes, bursts, cuts, say, strokes]) part.clear();
    },
  };
}
