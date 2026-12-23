// The valley itself: ground, hills, sky and the light on it.
import * as T from 'three';
import { mix } from '../../core/math.js';
import { makeScenery } from './scenery.js';
import { makeSky } from './sky.js';
import { makeTerrain } from './terrain.js';

export const OURS = new Set(['lawn', 'stone', 'clay', 'plank']);

export function makeLand({ scene, course, lights, finish, reduce }) {
  const root = new T.Group();
  const sky = makeSky(scene);
  const still = course.solids.filter((s) => OURS.has(s.skin) && !s.path && s.swap === undefined);
  const scenery = makeScenery(course.solids, {
    decor: course.decor.filter((d) => d.kind !== 'castle'), clear: course.clear, seed: 7, finish,
  });
  root.add(makeTerrain(still, finish).root, scenery.root);
  const noon = lights.sun.color.clone();
  const dusk = new T.Color(0xffdca8);
  let warmth = 0;
  return {
    root,
    bind(stage) {
      warmth = stage.course.acts[stage.act].warmth;
    },
    update(stage, t, dt) {
      const h = stage.hero;
      warmth += (stage.course.acts[stage.act].warmth - warmth) * Math.min(1, dt * 0.6);
      lights.sun.color.lerpColors(noon, dusk, warmth);
      lights.follow(mix(stage.camera.x, h.x, 0.5), stage.camera.y, stage.camera.z - 2);
      scenery.update(t, h, { reduce });
    },
    frame(camera, stage, t) {
      sky.update(t, camera, warmth);
    },
  };
}
