// The Overhang, the King's ring under it, and everybody who came to watch.
import * as T from 'three';
import { ease } from '../../core/math.js';
import { makeCrowd } from './crowd.js';
import { makeRing } from './ring.js';
import { dustCastle, makeScenery, makeTrophy } from './scenery.js';

const { sin, hypot, min, atan2 } = Math;
// Farther than this it is drawn closer and smaller, at the same size on
// screen, so it stands in front of the hills from the very first step.
const LANDMARK = 235;
// Up close it steps back so the champion can stand in front of it.
const DUST = { from: 132, to: 74, most: 0.55 };

const seats = (ring, home) => {
  const kinds = ['boing', 'bonk', 'boing', 'timber', 'achoo', 'boing', 'bonk', 'timber', 'boing'];
  return [-1, 1].flatMap((side) => [0, 1].flatMap((row) => kinds.map((_, i) => {
    const x = home.x + side * (10 + i * 1.9 + row * 0.95);
    const z = home.z + 34.2 - row * 2.7;
    return { x, y: home.y + 2.45, z, yaw: atan2(ring.x - x, ring.z - z), kind: kinds[(i * 2 + row * 3 + (side > 0 ? 4 : 0)) % kinds.length], s: 1.12 + row * 0.16 };
  })));
};

export function makeFortress({ course, finish, reduce }) {
  const root = new T.Group();
  const home = course.decor.find((d) => d.kind === 'castle');
  let castle = null;
  let trophy = null;
  if (home) {
    castle = makeScenery([], { decor: [{ kind: 'castle', x: 0, y: 0, z: 0 }], finish }).root;
    castle.traverse((o) => {
      o.frustumCulled = false;
      o.castShadow = false;
    });
    trophy = makeTrophy(finish);
    castle.add(trophy.root);
    root.add(castle);
  }
  let ring = null;
  let crowd = null;
  if (course.ring) {
    ring = makeRing({ r: course.ring.r, gap: course.ring.gap, reduce });
    ring.root.position.set(course.ring.x, course.ring.y, course.ring.z);
    ring.k = 0;
    crowd = makeCrowd(seats(course.ring, course.keep));
    root.add(ring.root, crowd.root);
  }
  let free = 0;
  let flinch = 9;
  return {
    root,
    bind() {
      free = 0;
      flinch = 9;
      if (ring) ring.k = 0;
    },
    update(stage, t, dt) {
      const h = stage.hero;
      if (ring) {
        const near = hypot(h.x - course.ring.x, h.z - course.ring.z) < 90;
        const boss = stage.foes.find((f) => f.boss);
        ring.root.visible = crowd.root.visible = near;
        ring.k += ((boss?.awake ? 1 : 0) - ring.k) * min(1, dt * 5);
        if (near) {
          ring.pose(ring.k > 0.995 ? 1 : ring.k, t);
          crowd.draw(stage.time, dt, stage.mood, h);
        }
      }
      if (!castle) return;
      const { keep } = course;
      const cold = stage.mood === 'gone';
      flinch = cold ? flinch + dt : 0;
      if (h.crowned) free = min(1, free + dt / 1.6);
      trophy.pose(cold, free);
      const d = hypot(h.x - keep.x, h.z - keep.z);
      dustCastle(castle, DUST.most * ease((DUST.from - d) / (DUST.from - DUST.to)) * (1 - 0.8 * free));
    },
    frame(camera) {
      if (!castle) return;
      const { x, y, z } = camera.position;
      const dx = home.x - x;
      const dy = home.y - y;
      const dz = home.z - z;
      const k = min(1, LANDMARK / hypot(dx, dz));
      const jolt = flinch < 0.7 && !reduce ? sin(flinch * 52) * 0.9 * (1 - flinch / 0.7) ** 2 : 0;
      castle.position.set(x + dx * k + jolt, y + dy * k, z + dz * k);
      castle.scale.setScalar((home.s || 1) * k);
    },
    event(e) {
      if (e.type === 'rope') ring?.bump(e.x, e.z, (e.power || 8) / 8);
    },
  };
}
