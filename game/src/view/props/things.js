// Pictures for the interactive parts of a course (see src/game/course/things.js).
// A kind is a function from (data, ctx) to { root, update(thing, t, dt, stage) }.
// The root starts at the thing's place and bearing. After that it is yours.
import * as T from 'three';
import { skit } from '../nature/skit.js';
import { bridgeView } from './bridge.js';
import { cableView } from './cable.js';
import { clawView } from './claw.js';
import { hookView } from './hook.js';

const VIEWS = {
  bridge: bridgeView,
  cable: cableView,
  hill: clawView,
  hook: hookView,
  skit,
};
const FAR = 62;

export function makeThingViews(ctx) {
  const root = new T.Group();
  const all = (ctx.course.things || []).map((data) => {
    const make = VIEWS[data.kind];
    if (!make) return null;
    const v = make(data, ctx);
    v.root.position.set(data.x, data.y, data.z);
    v.root.rotation.y = data.yaw || 0;
    root.add(v.root);
    return v;
  });
  return {
    root,
    bind(stage) {
      all.forEach((v, i) => v?.bind?.(stage.things.all[i], stage));
    },
    update(stage, t, dt) {
      const h = stage.hero;
      stage.things.all.forEach((thing, i) => {
        const v = all[i];
        if (!v) return;
        v.root.visible = !!thing.always || Math.hypot(thing.x - h.x, thing.z - h.z) < (v.far ?? FAR);
        if (v.root.visible) v.update(thing, t, dt, stage);
      });
    },
    event(e, stage) {
      for (const v of all) v?.event?.(e, stage);
    },
  };
}
