// What the bullies built: every floor of theirs, still, moving or flipping
// with a clap, and whatever holds the rest up in the air.
import * as T from 'three';
import { FINALE } from '../../game/beats.js';
import { Still } from './batch.js';
import { makeConvoy } from './convoy.js';
import { makeCrumbs } from './crumbs.js';
import { crew, deck } from './decks.js';
import { Forge } from './forge.js';
import { makeHolds } from './holds.js';
import { clearView, ironPaint } from './ironPaint.js';
import { makeMovers } from './movers.js';
import { makePosters } from './posters.js';
import { makeRigs } from './rigs.js';
import { makeSite } from './site.js';
import { makeTown } from './skyline.js';
import { furnish } from './stories.js';
import { makeSwaps } from './swaps.js';
import { makeDrums, makePropellers } from './turning.js';

const { max } = Math;
const SEEN = 215;

export function makeWorks(ctx) {
  const { course, lights, reduce, renderer } = ctx;
  const steel = ironPaint();
  const site = makeSite(course);
  // What stands on the land or over it, what is below or high up and throws no
  // shadow that anybody could see, and the chains that hang from their castle.
  const heaps = { stand: new Forge(65536), deep: new Forge(32768), castle: new Forge() };
  // Whatever belongs together is one piece. It comes and goes as a whole.
  const next = () => { for (const f of Object.values(heaps)) f.next(); };
  const holds = makeHolds(site, heaps, { fort: course.fort || course.keep });
  for (const s of course.solids) {
    if (s.path || s.swap !== undefined) continue;
    next();
    if (crew[s.skin] && !s.part) {
      const f = heaps.stand.push(s.x, s.top, s.z);
      f.solid = true;
      deck(f, s);
      f.solid = false;
      f.pop();
    }
    holds.hold(s);
  }
  ctx.rigs = makeRigs(course, site, heaps, holds, next);
  const shine = new Forge(256);
  const winches = furnish(site, course, heaps.stand, shine);

  const { hubs, loose } = holds;
  // These add to the heaps and to the hubs, so they come before those are done.
  const parts = [
    makeMovers(course, heaps.stand, steel),
    makeSwaps(course),
    makeTown(course, lights, hubs),
    course.fort && makeConvoy(course, steel, reduce),
    winches.length && makeDrums(winches, steel, reduce),
    hubs.length && makePropellers(hubs, steel, reduce),
    loose.length && !reduce && makeCrumbs(loose, steel),
    makeIron(heaps, steel),
  ].filter(Boolean);

  const root = new T.Group();
  root.add(...parts.map((p) => p.root));
  if (shine.n) root.add(shine.mesh(new T.MeshBasicMaterial({ vertexColors: true }), { cast: false, receive: false }));
  const posters = renderer && makePosters(course.solids, renderer);
  if (posters) root.add(posters);

  return {
    root,
    // What there is to hear, for whoever plays it.
    machines: hubs.map(({ x, y, z }) => ({ kind: 'prop', x, y, z })),
    bind(stage) {
      for (const p of parts) p.bind?.(stage);
    },
    update(stage, t, dt) {
      for (const p of parts) p.update(stage, t, dt);
    },
    frame(camera, stage) {
      clearView(camera, stage.hero);
    },
  };
}

function makeIron(heaps, steel) {
  const root = new T.Group();
  const weld = (f, cast) => {
    if (!f.n) return null;
    const m = new Still(f, steel, { cast, name: 'iron' });
    root.add(m);
    return m;
  };
  const still = [weld(heaps.stand, true), weld(heaps.deep, false)].filter(Boolean);
  const castle = weld(heaps.castle, false);
  return {
    root,
    update({ hero, finale, time }) {
      for (const m of still) m.near(hero, SEEN);
      if (!castle) return;
      // Seconds since the castle had to let go.
      const free = finale ? max(0, time - finale.from - FINALE.chains) : 0;
      castle.visible = free < 2.6;
      castle.position.y = -16 * free * free;
      castle.near(hero, SEEN);
    },
  };
}
