// Everything on a course that Pip can use and that is not a bully. A kind is a
// function from (stage, data) to a thing:
//   { x, y, z,  tick?(stage, dt), solid? | solids?, hold? | holds?,
//     target? | targets?, event?(e, stage), save?(), load?(saved), always? }
// `hold` is something the hands can take, `target` something a punch can hit.
import { skit } from '../hums/skit.js';
import { bridge } from './things/bridge.js';
import { cable } from './things/cable.js';
import { hill } from './things/hill.js';
import { hook } from './things/hook.js';
import { hush } from './things/hush.js';
import { trial } from './things/trial.js';
import { winch } from './things/winch.js';

const KINDS = { bridge, cable, hill, hook, hush, skit, trial, winch };
const RANGE = 27;
const NONE = [];
const list = (one, many) => many || (one ? [one] : NONE);

export class Things {
  constructor(stage, course = []) {
    this.stage = stage;
    this.all = course.map((data) => {
      const make = KINDS[data.kind];
      if (!make) throw new Error(`Unknown thing ${data.kind}`);
      const thing = make(stage, data);
      thing.kind = data.kind;
      thing.data = data;
      for (const s of list(thing.solid, thing.solids)) stage.solids.push(s);
      return thing;
    });
  }

  tick(dt) {
    const { stage } = this;
    for (const t of this.all) if (t.tick && (t.always || stage.near(t, t.range ?? RANGE))) t.tick(stage, dt);
  }

  // What the hands could reach right now.
  gather(targets, holds) {
    const { stage } = this;
    for (const t of this.all) {
      if (!stage.near(t, t.reach ?? 20)) continue;
      for (const o of list(t.target, t.targets)) if (!o.dead) targets.push(o);
      for (const o of list(t.hold, t.holds)) if (!o.off) holds.push(o);
    }
  }

  event(e) {
    for (const t of this.all) t.event?.(e, this.stage);
  }

  save() {
    return this.all.map((t) => t.save?.());
  }

  load(saved) {
    this.all.forEach((t, i) => {
      if (saved[i] !== undefined) t.load?.(saved[i]);
    });
  }
}
