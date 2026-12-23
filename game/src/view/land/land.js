// The valley itself: the ground you stand on, the quilt far below, the sky and
// the light. The drawing lives in land/, one file for each of them.
import * as T from 'three';
import { mix } from '../../core/math.js';
import { makeAir } from './air.js';
import { within } from './batch.js';
import { cutCloud } from './cloud.js';
import { dropShadows, makeDrop } from './drop.js';
import { OURS, layGround } from './ground.js';
import { hisRoom, waysOf } from './lie.js';
import { makePrint } from './print.js';
import { dyeAt } from './script.js';
import { Sheet, chance, reach } from './shape.js';
import { makeTornHill, wound } from './torn.js';

// Clouds keep to both sides of the way and leave the north to the castle.
function hangClouds(course) {
  const sheet = new Sheet();
  const roll = chance(23);
  const way = waysOf(course);
  const his = hisRoom(course);
  const end = way.at(-1);
  const step = 74;
  let far = 0;
  way.forEach((p, i) => {
    const last = way[i - 1] || p;
    far += Math.hypot(p.x - last.x, p.z - last.z);
    if (i && far < step) return;
    far = 0;
    for (const side of [-1, 1]) {
      const x = p.x + side * (56 + roll() * 60);
      const z = p.z - 40 - roll() * 60;
      const s = 15 + roll() * 15;
      const y = p.y - 17 - roll() * 12;
      const shut = course.solids.some((o) => Math.hypot(o.x - x, o.z - z) < reach(o.poly) + s * 1.5 + 6);
      if (!shut && !his(x, z, s * 1.4) && !(z < end.z - 20 && Math.abs(x - end.x) < 170)) cutCloud(sheet, x, y, z, s, i * 2 + side + 5);
    }
  });
  return sheet;
}

export function makeLand(ctx) {
  const { scene, course, lights, shade } = ctx;
  const root = new T.Group();
  const map = makePrint();
  const drop = makeDrop({ course });
  // For everybody who puts things down there.
  ctx.drop = drop;

  const still = course.solids.filter((s) => OURS.has(s.skin) && !s.path && s.swap === undefined);
  const torn = course.things.filter((o) => o.kind === 'hill');
  const paper = new T.MeshLambertMaterial({ vertexColors: true, map });
  // These move, so they are not in the batch and need a program of their own.
  const loose = paper.clone();
  const near = new T.Group();
  const ground = layGround([...still, ...torn.map(wound)], drop.lie, paper);
  near.add(...ground.bodies, ...ground.laces);
  shade(near);
  for (const m of ground.laces) m.castShadow = false;
  const hills = torn.map((data) => {
    const view = makeTornHill(data, loose);
    shade(view.root);
    root.add(view.root);
    return { view, at: course.things.indexOf(data) };
  });

  const quilt = new T.MeshBasicMaterial({ vertexColors: true, map });
  const cloth = drop.books.meshes(quilt, 'drop');
  root.add(near, ...cloth);
  const murk = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false });
  const dark = dropShadows(course, drop).mesh(murk);
  const dye = dyeAt(course);
  dark.name = 'shadows';
  const puff = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const clouds = hangClouds(course).mesh(puff);
  clouds.name = 'clouds';
  root.add(dark, clouds);

  const air = makeAir({ scene, course, lights });
  root.add(air.root);
  return {
    root,
    bind(stage) {
      air.bind(stage);
    },
    update(stage, t, dt) {
      const h = stage.hero;
      air.update(stage, dt);
      for (const { view, at } of hills) view.update(stage.things.all[at], t);
      puff.color.copy(lights.now.cloud);
      quilt.color.setRGB(...dye(lights.now.dusk));
      murk.color.copy(quilt.color);
      lights.follow(mix(stage.camera.x, h.x, 0.5), stage.camera.y, stage.camera.z - 2);
    },
    frame(camera) {
      air.frame(camera);
      ground.look(camera.position);
      // Fields the mist has swallowed. A few more, so none goes while he looks.
      for (const m of cloth) within(m, camera.position, lights.now.far + 80);
    },
  };
}
