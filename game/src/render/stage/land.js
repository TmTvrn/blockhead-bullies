// The valley itself: the ground you stand on, the quilt far below, the sky and
// the light. The drawing lives in land/, one file for each of them.
import * as T from 'three';
import { mix } from '../../core/math.js';
import { makeAir } from './land/air.js';
import { cutChunk, cutPlank } from './land/chunk.js';
import { cutCloud, dropShadows, makeDrop } from './land/drop.js';
import { hisRoom, waysOf } from './land/lie.js';
import { makePrint } from './land/print.js';
import { dyeAt } from './land/script.js';
import { makeTornHill, wound } from './land/torn.js';
import { Atlas, Sheet, dice, reach } from './land/shape.js';

// Farther off than this a scallop is a few pixels wide.
const COUNTABLE = 68;

export const OURS = new Set(['lawn', 'stone', 'clay', 'plank']);

// Ground, one mesh for every patch of country, all in one material.
export function layGround(solids, lie, paper) {
  const bodies = new Atlas(62);
  const laces = new Atlas(62);
  for (const s of solids) {
    const to = { body: bodies.at(s.x, s.z), lace: laces.at(s.x, s.z) };
    // Somebody lives under this one. Its walls and roof hang on nothing.
    const slab = s.role === 'roof' || (s.role === 'cave' && s.skin === 'stone');
    if (s.skin === 'plank') cutPlank(to.body, s);
    else cutChunk(to, s, { slab, foot: s.held === 'root' && !slab ? lie(s.x, s.z) - 1 : null });
  }
  return { bodies: bodies.meshes(paper, 'ground'), laces: laces.meshes(paper, 'lace') };
}

// Clouds keep to both sides of the way and leave the north to the castle.
function hangClouds(course) {
  const sheet = new Sheet();
  const roll = dice(23);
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
  const near = new T.Group();
  const { bodies, laces } = layGround([...still, ...torn.map(wound)], drop.lie, paper);
  near.add(...bodies, ...laces);
  shade(near);
  for (const m of laces) m.castShadow = false;
  const hills = torn.map((data) => {
    const view = makeTornHill(data, paper);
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
      // Half circles nobody could count, and fields the mist has swallowed.
      const within = (m, d) => {
        const { center, radius } = m.geometry.boundingSphere;
        m.visible = camera.position.distanceTo(center) - radius < d;
      };
      for (const m of laces) within(m, COUNTABLE);
      for (const m of cloth) within(m, lights.now.far);
    },
  };
}
