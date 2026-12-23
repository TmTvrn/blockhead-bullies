// What Pip's hole in the poster looks out on: the royal gang on a lawn they
// have just torn out, jeering at us, and behind them Old Oom with their fort
// on his head. The poster hides most of the picture, so the camera is aimed
// through the part of the hole that Pip leaves free.
import * as T from 'three';
import { ease } from '../../core/math.js';
import { LAUGH } from '../../stage/beats.js';
import { plan } from '../../ui/front.js';
import { makeActor } from '../cast.js';
import { Forge } from './forge.js';
import { blades, clamp, crane, links } from './iron.js';
import { makeAir } from './land/air.js';
import { makeDrop, cutCloud } from './land/drop.js';
import { makePrint } from './land/print.js';
import { Sheet, disc } from './land/shape.js';
import { layGround } from './land.js';
import { makeLights } from './light.js';
import { chin, hat, makeOom } from './oom.js';
import { EYE, FIST, STACKS, overhang, shopping } from './overhang.js';

const { PI, atan, floor, min, sin, cos } = Math;
const PUFFS = 5;
// The free part of the hole, in its own radii: middle and size. Upright, Pip
// sits lower and farther to the right.
const FREE = { wide: [-0.32, -0.4, 0.88, 1.24], tall: [-0.47, -0.42, 1.1, 1.15] };
// How far the camera sees across that part.
const VIEW = { w: 0.235, h: 0.33 };
const AT = [0.4, 2.1, 37];
const TO = [0, 6, 0];
// The valley is shorter here and he is smaller, so that his eyes come out just
// above their crowns. The lawn hides where he ends.
const OOM = { x: -3, y: 59.5, z: -262, s: 0.37 };

const lawn = (x, z, top, depth, poly, seed) => ({ id: `title ${seed}`, skin: 'lawn', x, z, top, depth, poly, seed, gx: 0, gz: 0, held: 'chain' });
const solids = [
  lawn(0, 0, 0, 5.5, disc(10, 28).map(([x, z]) => [x, z * 0.5]), 1),
  lawn(-19, -74, 9, 6, disc(5.4, 18), 2),
  lawn(34, -96, -4, 8, disc(9, 22), 3),
];
const course = {
  solids, things: [], route: [], acts: [{ at: 0, look: 'meadow' }],
  roam: { zones: [0, -1, -2, -3, -4].map((i) => ({ x: 0, y: 0, z: i * 65 })) },
};

// A turn on a shared clock: 0 to 1 while it lasts, else -1.
const cue = (t, every, at, long) => {
  const u = (t + every - at) % every;
  return u < long ? u / long : -1;
};

export function makeTitle(renderer, { reduce = false } = {}) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1.6, 0.5, 1500);
  const lights = makeLights(scene, { span: 9, size: 1024 });
  const own = [];
  const keep = (o) => {
    own.push(o);
    return o;
  };

  // ---- The valley
  const map = keep(makePrint());
  const paper = keep(new T.MeshLambertMaterial({ vertexColors: true, map }));
  const quilt = keep(new T.MeshBasicMaterial({ vertexColors: true, map }));
  const drop = makeDrop({ course });
  const { bodies, laces } = layGround(solids, drop.lie, paper);
  for (const m of bodies) m.receiveShadow = true;
  const sheet = new Sheet();
  [[-62, -20, -190, 19, 3], [58, -8, -170, 17, 4], [-34, 34, -330, 20, 6]].forEach((c) => cutCloud(sheet, ...c));
  const air = makeAir({ scene, course, lights, bearing: [-0.12, 0.23, -1] });
  Object.assign(scene.fog, { near: 90, far: 1050 });
  scene.add(air.root, ...bodies, ...laces, ...drop.books.meshes(quilt, 'drop'), sheet.mesh(keep(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))));

  // ---- What the bullies brought along
  const iron = keep(new T.MeshLambertMaterial({ vertexColors: true }));
  const lamps = keep(new T.MeshBasicMaterial({ vertexColors: true }));
  const bake = (parent, build, material = iron, more = { cast: false, receive: false }) => {
    const f = new Forge();
    build(f);
    const m = f.mesh(material, more);
    parent.add(m);
    return m;
  };
  const floorAt = (x, z) => drop.lie(x, z);
  bake(scene, (f) => {
    for (const [x, z, ry] of [[-8.6, 1.9, -PI / 2], [8.6, 1.9, PI / 2], [-7, -3, -PI / 2], [7, -3, PI / 2]]) {
      clamp(f, x, 0, z, ry, 1);
      links(f, [x, 0.4, z], [x * 0.8, 34, z], 1);
    }
    const tip = [-19, 31, -74];
    crane(f, { base: [-44, 20, -84], tip, foot: floorAt(-44, -84), girth: 3.2, jib: 2.4, cab: 1.4 });
    for (const [x, z] of [[-4, -2.5], [4, -2.5], [0, 4.4]]) links(f, [-19 + x, 9, -74 + z], tip, 0.9);
    crane(f, { base: [52, 12, -118], tip: [34, 26, -96], foot: floorAt(52, -118), girth: 3.2, jib: 2.4, cab: 1.4 });
    for (const [x, z] of [[-6, -4], [6, -4], [0, 7]]) links(f, [34 + x, -4, -96 + z], [34, 26, -96], 1);
  });

  // ---- Old Oom and his hat
  const far = new T.Group();
  far.scale.setScalar(OOM.s);
  far.position.set(OOM.x, OOM.y, OOM.z);
  scene.add(far);
  const oom = makeOom({ course: { oom: true }, reduce });
  const castle = new T.Group();
  far.add(oom.root, castle);
  const glow = new Forge(256);
  bake(castle, (f) => overhang(f, { glow, grown: 5, far: true }));
  castle.add(glow.mesh(lamps, { cast: false, receive: false }));
  const loot = FIST.map((o) => {
    const m = bake(castle, (f) => shopping(f, o, true));
    m.position.set(o.x, o.y, o.z);
    return m;
  });
  const pupils = [-1, 1].map((k) => {
    const m = bake(castle, (f) => f.box(0x14121f, 0, 0, 0, 2.1, 2.7, 0.24));
    m.position.set(k * EYE.x, EYE.y, EYE.z);
    return m;
  });
  bake(far, (f) => {
    const line = [[-26, -23, 16], ...chin, [26, -23, 16]];
    for (let i = 1; i < line.length; i++) links(f, line[i - 1], line[i], 6);
  });
  const smoke = new T.InstancedMesh(keep(new T.BoxGeometry()), keep(new T.MeshLambertMaterial({ color: 0xffe3bd })), PUFFS * STACKS.length);
  const wheel = new Forge(128);
  blades(wheel);
  const rotors = new T.InstancedMesh(keep(wheel.geometry()), iron, FIST.length);
  smoke.frustumCulled = rotors.frustumCulled = false;
  castle.add(smoke, rotors);

  // ---- The gang
  const cast = {};
  for (const [kind, x, y, z, yaw, s, name = kind] of [
    ['bruiser', -1.15, 0, 0.5, 0.1, 1], ['queen', 0.85, 0, -0.9, -0.05, 0.92], ['nut', -3.45, 0, 1.5, 0.35, 0.9], ['bolt', -2.75, 0, -1.7, 0.2, 1.1],
    ['rotor', 0, 0, 0, 0, 1.5, 'one'], ['rotor', 0, 0, 0, 0, 1.5, 'two'],
  ]) {
    const a = makeActor(kind);
    a.root.position.set(x, y, z);
    a.root.rotation.y = yaw;
    a.root.scale.setScalar(s);
    a.root.traverse((o) => {
      if (o.isMesh && o.name !== 'face' && kind !== 'rotor') o.castShadow = o.receiveShadow = true;
    });
    a.state = { yaw, reduce, extra: {}, time: 0, phase: 'idle', p: 0 };
    scene.add(a.root);
    cast[name] = a;
  }
  cast.bruiser.state.extra = { stage: true, crown: true };
  const act = (a, time, phase = 'idle', p = 0) => {
    Object.assign(a.state, { time, phase, p });
    a.pose(a.state);
  };
  const turn = (a, t, every, at, long, phase) => {
    const p = reduce ? -1 : cue(t, every, at, long);
    if (p < 0) act(a, t);
    else act(a, t, phase, p);
  };

  // Each has his number, and twice a round they all laugh at us at once.
  function perform(t) {
    const { bruiser, queen, nut, bolt } = cast;
    act(bruiser, t, !reduce && floor(t / 2.7) % 3 === 1 ? 'taunt' : 'idle');
    if (t % 16 < 8) turn(queen, t, 16, 4, LAUGH.time || 2.6, 'laugh');
    else turn(queen, t, 16, 10.5, 2, 'point');
    for (const a of [nut, bolt]) {
      if (t % 16 < 9) turn(a, t, 16, 5, 1.8, 'laugh');
      else turn(a, t, 16, 11.5, 2.6, 'bicker');
    }
    [cast.one, cast.two].forEach((a, i) => {
      const u = ((t * (reduce ? 0.4 : 1) + i * 9) % 18) / 18;
      const k = i ? -1 : 1;
      a.root.position.set(k * (u - 0.5) * 60, 11 + i * 3 + 0.5 * sin(t * 1.3 + i), -40 - i * 25);
      a.root.rotation.y = k * 1.25;
      act(a, t + i);
    });
  }

  // Nobody is there for him to notice, so he sleeps like up close.
  const quiet = { hero: { x: 0, y: 80, z: -700 }, freed: 6, hums: { total: 10 }, time: 0, finale: null };
  oom.bind(quiet);
  const m4 = new T.Matrix4();
  const at = new T.Vector3();
  const size = new T.Vector3();
  const quat = new T.Quaternion();
  const up = new T.Vector3(0, 1, 0);
  const put = (mesh, i, x, y, z, ry, s) => mesh.setMatrixAt(i, m4.compose(at.set(x, y, z), quat.setFromAxisAngle(up, ry), size.setScalar(s)));
  let peeked = 0;
  function horizon(t, dt) {
    quiet.time = t;
    // Now and then something tickles him.
    if (floor((t + 9) / 18) !== peeked) {
      peeked = floor((t + 9) / 18);
      oom.event({ type: 'oomStir' });
    }
    oom.update(quiet, t, dt);
    castle.position.set(hat.x, hat.y, hat.z);
    castle.rotation.set(hat.rx, 0, hat.rz);
    pupils.forEach((o, i) => {
      const k = i ? 1 : -1;
      o.position.x = k * EYE.x + (reduce ? 1 : 1.7 * ease(sin(t * 0.7) * 2 + 0.5));
    });
    loot.forEach((o, i) => {
      o.rotation.z = (reduce ? 0.3 : 1) * 0.03 * sin(t * 0.5 + i * 2);
      put(rotors, i, FIST[i].x + FIST[i].k * 0.7, FIST[i].y + 15, FIST[i].z, t * (reduce ? 1.4 : 5) * FIST[i].k, 5.6);
    });
    STACKS.forEach(([x, y, z], j) => {
      for (let i = 0; i < PUFFS; i++) {
        const u = (t * (reduce ? 0.03 : 0.07) + i / PUFFS + j * 0.07) % 1;
        put(smoke, j * PUFFS + i, x + 9 * u * u, y + 26 * u, z - 6 * u, i + u * 1.5, 5.4 * (1 - u) * min(1, u * 6) + 0.01);
      }
    });
    smoke.instanceMatrix.needsUpdate = rotors.instanceMatrix.needsUpdate = true;
  }

  // Puts the middle of the lens into the middle of the free part.
  let shape = '';
  function frame() {
    const [w, h] = [innerWidth, innerHeight];
    if (shape === `${w}x${h}`) return;
    shape = `${w}x${h}`;
    const { u, tall, hole: [cx, cy, rx, ry] } = plan(w, h);
    const [x, y, fw, fh] = FREE[tall ? 'tall' : 'wide'];
    const lens = min((fw * rx * u) / VIEW.w, (fh * ry * u) / VIEW.h);
    camera.aspect = w / h;
    camera.fov = (2 * atan(h / 2 / lens) * 180) / PI;
    camera.setViewOffset(w, h, w / 2 - (cx + x * rx) * u, h / 2 - (cy + y * ry) * u, w, h);
  }

  let clock = 0;
  return {
    scene, camera,
    draw(dt) {
      clock += dt;
      frame();
      // A slow walk from one side of them to the other.
      const a = reduce ? 0 : 0.055 * sin(clock * 0.17);
      camera.position.set(AT[0] + AT[2] * sin(a), AT[1] + (reduce ? 0 : 0.25 * sin(clock * 0.23)), AT[2] * cos(a));
      camera.lookAt(...TO);
      camera.updateMatrixWorld();
      lights.follow(0, 1, 0);
      perform(reduce ? clock * 0.45 : clock);
      horizon(clock, min(dt, 0.05));
      air.frame(camera);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      renderer.autoClear = true;
      renderer.toneMapping = T.NoToneMapping;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    dispose() {
      for (const o of own) o.dispose();
      lights.sun.shadow.map?.dispose();
      // The gang's shapes are shared with the game, these are only ours.
      for (const o of scene.children) if (o.isMesh) o.geometry.dispose();
      far.traverse((o) => o.geometry?.dispose());
      scene.clear();
    },
  };
}
