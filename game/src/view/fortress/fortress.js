// The Overhang in the game: how far they have built it, the hat it really is,
// the way in, and the ring under the crown with everybody who came to watch.
import * as T from 'three';
import { ink } from '../../core/palette.js';
import { FINALE } from '../../game/beats.js';
import { makeCrowd } from './crowd.js';
import { Still } from '../works/batch.js';
import { Forge, meshOf } from '../works/forge.js';
import { ironPaint } from '../works/ironPaint.js';
import { makeRotors } from '../works/turning.js';
import { hat } from '../nature/oom.js';
import { EYE, FIST, HEAD, overhang, shopping, strap } from './overhang.js';
import { makeRing } from './ring.js';
import { crownFloor, nose, portrait, royalBox, tongue } from './rooms.js';
import { makeSmoke } from './smoke.js';

const { sin, cos, hypot, min, max, atan2, floor, PI } = Math;
// Farther than this it is drawn closer and smaller, at the same size on
// screen, so it stands in front of the hills from the very first step.
const LANDMARK = 235;
// The real building is only for the last act and the end of the one before.
const NEAR = 190;
// It leans back over this point, the crown of somebody's head.
const PIVOT = -38;

const seats = (c, ring) => {
  const kinds = ['boing', 'bonk', 'boing', 'timber', 'achoo', 'boing', 'bonk'];
  // On top of the walls, their boots over the edge.
  return [-1, 1].flatMap((side) => kinds.map((kind, i) => {
    const x = side * 17.4;
    const z = -16.4 + i * 2.5;
    return { x: c.x + x, y: c.y + HEAD.h + 4.1, z: c.z + z, yaw: atan2(ring.x - c.x - x, ring.z - c.z - z), kind: side > 0 ? kind : kinds[(i + 3) % 7], s: 1.1 };
  })).filter((p) => Math.abs(p.z - c.z + 4) > 2.6);
};

export function makeFortress({ course, lights, reduce, scene }) {
  const root = new T.Group();
  const { fort, ring: spot } = course;
  if (!fort) return { root, update() {} };
  const c = { x: fort.x, y: fort.y, z: fort.z - HEAD.d / 2 };

  const paint = new T.MeshLambertMaterial({ vertexColors: true });
  const lamps = new T.MeshBasicMaterial({ vertexColors: true });
  const flat = { cast: false, receive: false };

  // castle: where it is drawn. lid: what leaves with the hat.
  const castle = new T.Group();
  const lid = new T.Group();
  const body = new T.Group();
  castle.add(lid);
  lid.add(body);
  body.position.y = -PIVOT;
  root.add(castle);

  // One building for every act seen from afar, and the real one.
  const looks = [];
  const look = (build) => {
    const g = new T.Group();
    const f = new Forge();
    const glow = new Forge(256);
    g.add(build(f, glow), glow.mesh(lamps, flat));
    body.add(g);
    return g;
  };
  for (let grown = 1; grown <= 5; grown++) looks.push(look((f, glow) => {
    overhang(f, { glow, grown, far: true });
    return f.mesh(paint, flat);
  }));
  const real = look((f, glow) => {
    overhang(f, { glow });
    f.solid = true;
    for (const [build, o, z] of [[tongue, fort.tongue, fort.tongue.to], [crownFloor, fort.crown], [royalBox, fort.box]]) {
      f.push(o.x - c.x, o.y - c.y, (z ?? o.z) - c.z);
      build(f, o);
      f.pop();
    }
    return new Still(f, ironPaint(), { name: 'castle' });
  });
  const lift = meshOf(nose, paint);
  body.add(lift);
  const hills = FIST.map((o) => {
    const m = meshOf((f) => shopping(f, o, true), paint, flat);
    m.position.set(o.x, o.y, o.z);
    body.add(m);
    return m;
  });
  const pupils = [-1, 1].map((k) => {
    const m = meshOf((f) => f.box(ink, 0, 0, 0, 2.1, 2.7, 0.24), paint, flat);
    m.position.set(k * EYE.x, EYE.y, EYE.z);
    body.add(m);
    return m;
  });
  const band = meshOf(strap, paint, flat);
  castle.add(band);

  const smoke = makeSmoke(7, reduce);
  body.add(smoke.root);
  const rotors = makeRotors(FIST.length + 4, new T.MeshLambertMaterial({ vertexColors: true }), { cast: false });
  scene.add(rotors);

  let ring = null;
  let crowd = null;
  let floorArt = null;
  if (spot) {
    ring = makeRing({ r: spot.r, gap: spot.gap, reduce });
    ring.root.position.set(spot.x, spot.y, spot.z);
    ring.k = 0;
    floorArt = meshOf((f) => portrait(f, 12.4), paint, { cast: false });
    floorArt.position.copy(ring.root.position);
    crowd = makeCrowd(seats(c, spot), { dust: 0.12 });
    root.add(ring.root, floorArt);
    // They sit on the hat, so they go where it goes.
    crowd.root.position.set(-c.x, -c.y, -c.z);
    body.add(crowd.root);
  }

  const at = new T.Vector3();
  let mover = null;
  let hx = 0;
  let hz = 0;

  return {
    root,
    machines: [{ kind: 'furnace', x: c.x + 27, y: c.y + 12, z: c.z - 15 }, { kind: 'winch', x: c.x, y: c.y + 28, z: c.z + 14 }, ...FIST.map((o) => ({ kind: 'engine', x: c.x + o.x, y: c.y + o.y, z: c.z + o.z }))],
    bind(stage) {
      mover = stage.movers.find((s) => s.part === 'lift') || null;
      if (ring) ring.k = 0;
    },
    update(stage, t, dt) {
      const h = stage.hero;
      hx = h.x;
      hz = h.z;
      const d = hypot(h.x - c.x, h.z - c.z);
      const near = d < NEAR;
      const age = stage.finale ? stage.time - stage.finale.from : -1;
      const gone = age > FINALE.off;
      castle.visible = !gone;
      const grown = max(0, min(4, floor(stage.act)));
      real.visible = near;
      looks.forEach((o, i) => { o.visible = !near && i === grown; });
      lift.visible = near;
      pupils[0].visible = near || grown > 0;
      pupils[1].visible = near || grown > 1;

      if (mover) lift.position.set(mover.x - c.x, mover.top - c.y, mover.z - c.z);
      // Blown off backwards, over his neck and down behind him.
      const fly = max(0, age - FINALE.sneeze - 0.08);
      lid.position.set(hat.x - 9 * fly, PIVOT + hat.y + 34 * fly - 19 * fly * fly, hat.z - 40 * fly);
      lid.rotation.set(hat.rx - 0.42 * fly, 0, hat.rz + 0.1 * fly);

      // The chains let go: the hills drift home, the strap just falls.
      const drop = max(0, age - FINALE.chains);
      hills.forEach((o, i) => {
        const f = FIST[i];
        o.visible = (near || grown > 1 + i) && drop < 3;
        o.position.y = f.y - 9 * drop * drop;
        o.rotation.z = (reduce ? 0.3 : 1) * 0.03 * sin(t * 0.5 + i * 2) + 0.06 * drop * f.k;
      });
      band.visible = drop < 2.2;
      band.position.y = -16 * drop * drop;

      // His eyes keep to Pip, even when his head has not been built yet.
      const px = max(-1, min(1, (h.x - c.x) / 40));
      const py = max(-1, min(1, (h.y - c.y - EYE.y) / 40));
      pupils.forEach((o, i) => {
        const k = i ? 1 : -1;
        o.position.set(k * EYE.x + px * 1.7, EYE.y + py * 1 + px * k * 0.7, EYE.z - (near || grown > 1 ? 0 : 0.5));
      });
      const { dusk = 0 } = lights.now || {};
      lamps.color.setScalar(0.82 + 0.5 * dusk);

      smoke.root.visible = near || grown > 1;
      if (smoke.root.visible) smoke.update(t);

      if (!ring) return;
      const boss = stage.foes.find((f) => f.kind === 'king');
      const here = near && h.y > c.y - 20 || gone;
      ring.root.visible = here;
      floorArt.visible = near || gone;
      crowd.root.visible = here;
      ring.k += ((boss?.awake ? 1 : 0) - ring.k) * min(1, dt * 5);
      if (here) {
        ring.pose(ring.k > 0.995 ? 1 : ring.k, t);
        crowd.draw(stage.time, dt, stage.mood, h);
      }
    },
    frame(camera, stage, t) {
      const { x, y, z } = camera.position;
      const k = min(1, LANDMARK / hypot(c.x - x, c.y - y, c.z - z));
      castle.position.set(x + (c.x - x) * k, y + (c.y - y) * k, z + (c.z - z) * k);
      castle.scale.setScalar(k);
      // The fists fly on their own two rotors, the ring on four of its own that
      // die one after the other.
      castle.updateMatrixWorld();
      rotors.begin();
      const speed = reduce ? 1.4 : 5;
      if (castle.visible && (stage.act > 3 || hypot(hx - c.x, hz - c.z) < NEAR)) {
        for (const o of FIST) {
          at.set(o.x + o.k * 0.7, o.y + 15, o.z);
          body.localToWorld(at);
          rotors.put(at.x, at.y, at.z, 5.6 * k, t * speed * o.k);
        }
      }
      const age = stage.finale ? stage.time - stage.finale.from : -1;
      if (spot && age > 1.6) {
        for (let i = 0; i < 4; i++) {
          const a = PI / 4 + (i * PI) / 2;
          const left = max(0.02, 1 - max(0, age - FINALE.crown - i * 1.6) / 1.4);
          rotors.put(spot.x + 11 * sin(a), spot.y - 3.4, spot.z + 11 * cos(a), 1.1, t * speed * 2 * left);
        }
      }
      rotors.end();
    },
    event(ev) {
      if (ev.type === 'rope') ring?.bump(ev.x, ev.z, (ev.power || 8) / 8);
    },
  };
}
