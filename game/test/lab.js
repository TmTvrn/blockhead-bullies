// A flat test floor and a few ways to press buttons, for anything in src/stage.
import { rect } from '../src/game/course/solids.js';
import { Stage } from '../src/game/stage.js';
import { STEP } from '../src/game/tuning.js';

export const NONE = Object.freeze({ x: 0, z: 0, jump: false, jumpHeld: false, hand: false, handHeld: false, clap: false });

export const block = (x, top, z, w = 4, d = 4, more = {}) => ({ id: `b${x},${top},${z}`, skin: 'stone', x, top, z, poly: rect(w, d), depth: 6, seed: 1, ...more });

export function lab({ floor = true, start = {}, solids = [], ...more } = {}) {
  const course = {
    solids: floor ? [block(0, 0, 0, 90, 90), ...solids] : solids,
    foes: [], springs: [], grips: [], gates: [], drawers: [], bells: [], marbles: [], shooters: [], yarns: [], mallets: [],
    rails: [], crates: [], walls: [], signs: [], decor: [], acts: [],
    frames: [{ x: 0, y: 0, z: 0 }],
    route: [{ x: 0, y: 0, z: 40 }, { x: 0, y: 0, z: -40 }].map((p) => ({ yaw: 0, pitch: 0.4, dist: 13, lift: 0, ...p })),
    start: { x: 0, y: 0, z: 0, yaw: Math.PI, ...start },
    ...more,
  };
  return new Stage(course);
}

// Runs the stage with keys from `press(stage, tick)` and hands back every event.
export function run(stage, seconds, press = () => NONE, until = () => false) {
  const events = [];
  const ticks = Math.round(seconds / STEP);
  for (let i = 0; i < ticks; i++) {
    stage.tick({ ...NONE, ...press(stage, i) });
    for (const e of stage.events) events.push({ ...e, at: stage.time });
    stage.events.length = 0;
    if (until(stage)) break;
  }
  return events;
}

export const named = (events, type) => events.filter((e) => e.type === type);
