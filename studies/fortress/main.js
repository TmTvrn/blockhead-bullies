// The magnet fortress: dusk, bulbs, and the moment of the picture.
import * as T from 'three';
import valley from 'valley-textures';
import { runStage } from '../common/stage.js';
import { buildFortress } from './build.js';
import { mist } from './mist.js';
import { MODELS } from '../valley/bullies.js';
import { BOMB, SAW, bomb, saw } from './toys.js';
import { WALKER, walker } from './toys-walker.js';
import { HOMES, SHOT } from './place.js';
import { BEAMS } from './sky-air.js';
import { holdAll, letGo } from './pose.js';

// What shiny things reflect: indigo dusk above, a red band at the horizon, a warm wall of bulbs in front of the gate.
function dusk() {
  const s = new T.Scene();
  s.add(
    new T.Mesh(
      new T.SphereGeometry(30, 32, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d);
          vec3 c=mix(vec3(.75,.24,.16),vec3(.10,.09,.24),smoothstep(.0,.5,n.y));
          c+=vec3(1.,.42,.12)*pow(max(0.,dot(n,normalize(vec3(.25,.1,-1.)))),6.)*2.2;
          c+=vec3(1.,.90,.82)*smoothstep(.88,.95,dot(n,normalize(vec3(-.5,.75,.75))))*6.;
          c+=vec3(.55,.5,1.)*smoothstep(.90,.97,dot(n,normalize(vec3(.9,.6,.2))))*3.;
          c=mix(c,vec3(.10,.05,.08),smoothstep(.02,-.15,n.y));gl_FragColor=vec4(c,1.);}`,
      }),
    ),
  );
  return s;
}

Object.assign(MODELS, { saw, bomb, walker }); // the toys of this picture
// The four beams hang on the lamps of the big one: they turn, nod and go out with his head.
const lamps = [],
  still = new T.Matrix4(),
  now = new T.Matrix4();
let known = false;
function aimBeams({ view, bullies, place }) {
  const big = bullies.find((b) => b.kind === 'walker');
  if (!big) return;
  const head = big.toy.J.head;
  head.updateWorldMatrix(true, false);
  if (!known) {
    still.copy(head.matrixWorld).invert();
    for (const b of BEAMS) lamps.push({ dir: new T.Vector3(), at: new T.Vector3(b.x, b.y, b.z).applyMatrix4(still), go: b.dir.clone().transformDirection(still), reach: b.dir.length(), x: 0, y: 0, z: 0 });
    known = true;
  }
  if (view.opening) return void place.sky.follow(BEAMS);
  now.copy(head.matrixWorld);
  for (const l of lamps) {
    now2.copy(l.at).applyMatrix4(now);
    Object.assign(l, { x: now2.x, y: now2.y, z: now2.z, long: big.toy.root.visible ? l.reach : 0 });
    l.dir.copy(l.go).transformDirection(now);
  }
  place.sky.follow(lamps);
}
const now2 = new T.Vector3();

runStage({
  name: 'fortress',
  shot: SHOT,
  chips: valley.chips,
  mist,
  dust: '#b98a78',
  splash: '#c98f80',
  worn: 0.5,
  gloss: 0.6,
  far: 120,
  light({ scene, renderer, pm }) {
    renderer.toneMappingExposure = 1.0;
    scene.background = new T.Color('#33203c');
    scene.environment = pm.fromScene(dusk()).texture;
    scene.environmentIntensity = 0.75;
    const sun = new T.DirectionalLight('#ffc995', 2.9);
    Object.assign(sun.shadow, { bias: -0.0005, normalBias: 0.05, radius: 4 });
    Object.assign(sun.shadow.camera, { near: 1, far: 150 });
    // A warm key from the front left, a cool edge from the right, and the glow of the gate from below.
    const front = new T.DirectionalLight('#b9b4ff', 0.6),
      sky = new T.HemisphereLight('#5a558f', '#c05a20', 1.0);
    front.position.set(9, 6, 4);
    scene.add(front, sky);
    return { sun, from: new T.Vector3(-0.5, 0.8, 0.7) };
  },
  build: buildFortress,
  bullies: [
    { kind: 'saw', ...SAW, leash: 2 },
    { kind: 'bomb', ...BOMB, leash: 3 },
    { kind: 'walker', ...WALKER, leash: 2, pace: 1.2 },
  ].map((b) => ({ ...b, home: HOMES[b.kind] })),
  lamps: { halo: 0.5 },
  hold: true,
  after(c) {
    holdAll(c);
    letGo(c);
    aimBeams(c);
  },
  pose({ pip, me, bullies }) {
    pip.reset();
    for (let i = 0; i < 60; i++) pip.update(1 / 60, { x: 0, z: 0 }, []);
    Object.assign(me, { turn: 1.1, still: false, flare: 0.3 });
    Object.assign(pip.S.stream, { x: 0.25 });
    Object.assign(pip.S.trailX, { x: 0 });
    for (const b of bullies) {
      Object.assign(b, { x: b.home.x, y: b.home.y, z: b.home.z, face: b.first, t: 0 });
      for (let i = 0; i < 80; i++) b.toy.update(1 / 60, 0, false);
      b.toy.root.position.set(b.x, b.y, b.z);
      b.toy.root.rotation.y = b.face;
    }
  },
}).catch((e) => {
  document.getElementById('wait').textContent = 'The fortress could not be built: ' + e.message;
  console.error(e);
});
