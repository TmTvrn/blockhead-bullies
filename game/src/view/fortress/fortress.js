// The Overhang in the game: how far they have built it, the hat it really is,
// the way in, and the ring under the crown with everybody who came to watch.
import * as T from 'three';
import { ink } from '../../core/palette.js';
import { FINALE } from '../../game/beats.js';
import { makeCrowd } from './crowd.js';
import { Forge } from '../works/forge.js';
import { blades, links } from '../works/iron.js';
import { ironPaint } from '../works/ironPaint.js';
import { chin, hat } from '../nature/oom.js';
import { crownFloor, EYE, FIST, HEAD, nose, overhang, portrait, royalBox, shopping, STACKS, tongue } from './overhang.js';
import { makeRing } from './ring.js';

const { sin, cos, hypot, min, max, atan2, floor, PI } = Math;
// Farther than this it is drawn closer and smaller, at the same size on
// screen, so it stands in front of the hills from the very first step.
const LANDMARK = 235;
// The real building is only for the last act and the end of the one before.
const NEAR = 190;
// It leans back over this point, the crown of somebody's head.
const PIVOT = -38;
const PUFFS = 7;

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

  const steel = ironPaint({ floors: true });
  const paint = new T.MeshLambertMaterial({ vertexColors: true });
  const lamps = new T.MeshBasicMaterial({ vertexColors: true });
  const bake = (build, { material = paint, cast = false, floors = false } = {}) => {
    const f = new Forge(1024);
    build(f);
    const m = f.mesh(material, { cast, receive: cast, floors });
    m.frustumCulled = false;
    return m;
  };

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
  const look = (grown, far) => {
    const g = new T.Group();
    const glow = new Forge(256);
    g.add(bake((f) => overhang(f, { glow, grown, far }), { material: far ? paint : steel, cast: !far, floors: !far }), glow.mesh(lamps, { cast: false, receive: false }));
    for (const o of g.children) o.frustumCulled = false;
    g.visible = false;
    body.add(g);
    return g;
  };
  for (let i = 1; i <= 5; i++) looks.push(look(i, true));
  const real = look(5, false);
  const rooms = bake((f) => {
    f.solid = true;
    f.push(fort.tongue.x - c.x, fort.tongue.y - c.y, fort.tongue.to - c.z);
    tongue(f, fort.tongue);
    f.pop();
    f.push(fort.crown.x - c.x, fort.crown.y - c.y, fort.crown.z - c.z);
    crownFloor(f, fort.crown);
    f.pop();
    f.push(fort.box.x - c.x, fort.box.y - c.y, fort.box.z - c.z);
    royalBox(f, fort.box);
    f.pop();
  }, { material: steel, cast: true, floors: true });
  body.add(rooms);
  const lift = bake(nose, { cast: true });
  body.add(lift);
  const hills = FIST.map((o) => {
    const m = bake((f) => shopping(f, o, true));
    m.position.set(o.x, o.y, o.z);
    body.add(m);
    return m;
  });
  const pupils = [-1, 1].map((k) => {
    const m = bake((f) => f.box(ink, 0, 0, 0, 2.1, 2.7, 0.24));
    m.position.set(k * EYE.x, EYE.y, EYE.z);
    body.add(m);
    return m;
  });
  const strap = bake((f) => {
    const line = [[-26, -23, 16], ...chin, [26, -23, 16]];
    for (let i = 1; i < line.length; i++) links(f, line[i - 1], line[i], 6);
  });
  castle.add(strap);

  // Smoke comes in blocks here.
  const smoke = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: 0xffe3bd }), PUFFS * STACKS.length);
  const wheel = new Forge(128);
  blades(wheel);
  const rotors = new T.InstancedMesh(wheel.geometry(), paint, 6);
  smoke.frustumCulled = rotors.frustumCulled = false;
  body.add(smoke);
  scene.add(rotors);

  let ring = null;
  let crowd = null;
  let floorArt = null;
  if (spot) {
    ring = makeRing({ r: spot.r, gap: spot.gap, reduce });
    ring.root.position.set(spot.x, spot.y, spot.z);
    ring.k = 0;
    floorArt = bake((f) => portrait(f, 12.4));
    floorArt.receiveShadow = true;
    floorArt.position.copy(ring.root.position);
    crowd = makeCrowd(seats(c, spot), { dust: 0.12 });
    root.add(ring.root, floorArt);
    // They sit on the hat, so they go where it goes.
    crowd.root.position.set(-c.x, -c.y, -c.z);
    body.add(crowd.root);
  }

  const m4 = new T.Matrix4();
  const e = new T.Euler();
  const q = new T.Quaternion();
  const at = new T.Vector3();
  const size = new T.Vector3();
  const put = (mesh, i, x, y, z, ry, s) => mesh.setMatrixAt(i, m4.compose(at.set(x, y, z), q.setFromEuler(e.set(0, ry, 0)), size.setScalar(s)));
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
      rooms.visible = lift.visible = near;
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
      strap.visible = drop < 2.2;
      strap.position.y = -16 * drop * drop;

      // His eyes keep to Pip, even when his head has not been built yet.
      const px = max(-1, min(1, (h.x - c.x) / 40));
      const py = max(-1, min(1, (h.y - c.y - EYE.y) / 40));
      pupils.forEach((o, i) => {
        const k = i ? 1 : -1;
        o.position.set(k * EYE.x + px * 1.7, EYE.y + py * 1 + px * k * 0.7, EYE.z - (near || grown > 1 ? 0 : 0.5));
      });
      const { dusk = 0 } = lights.now || {};
      lamps.color.setScalar(0.82 + 0.5 * dusk);

      smoke.visible = near || grown > 1;
      if (smoke.visible) {
        STACKS.forEach(([x, y, z], j) => {
          for (let i = 0; i < PUFFS; i++) {
            const u = (t * (reduce ? 0.03 : 0.07) + i / PUFFS + j * 0.07) % 1;
            put(smoke, j * PUFFS + i, x + 9 * u * u, y + 26 * u, z - 6 * u, i + u * 1.5, 5.4 * (1 - u) * min(1, u * 6) + 0.01);
          }
        });
        smoke.instanceMatrix.needsUpdate = true;
      }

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
      let n = 0;
      const speed = reduce ? 1.4 : 5;
      if (castle.visible && (stage.act > 3 || hypot(hx - c.x, hz - c.z) < NEAR)) {
        for (const o of FIST) {
          at.set(o.x + o.k * 0.7, o.y + 15, o.z);
          body.localToWorld(at);
          put(rotors, n++, at.x, at.y, at.z, t * speed * o.k, 5.6 * k);
        }
      }
      const age = stage.finale ? stage.time - stage.finale.from : -1;
      if (spot && age > 1.6) {
        for (let i = 0; i < 4; i++) {
          const a = PI / 4 + (i * PI) / 2;
          const left = max(0.02, 1 - max(0, age - FINALE.crown - i * 1.6) / 1.4);
          put(rotors, n++, spot.x + 11 * sin(a), spot.y - 3.4, spot.z + 11 * cos(a), t * speed * 2 * left, 1.1);
        }
      }
      rotors.count = n;
      rotors.instanceMatrix.needsUpdate = n > 0;
      rotors.visible = n > 0;
    },
    event(ev) {
      if (ev.type === 'rope') ring?.bump(ev.x, ev.z, (ev.power || 8) / 8);
    },
  };
}
