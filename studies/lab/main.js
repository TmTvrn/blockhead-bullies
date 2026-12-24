// The slime lab: light, haze, and the moment of the picture.
import * as T from 'three';
import valley from 'valley-textures';
import { runStage } from '../common/stage.js';
import { HOMES, SHOT } from './place.js';
import { buildLab } from './build.js';
import { mist } from './mist.js';
import { holdHim, holdThem, letGo } from './pose.js';

// What shiny things reflect: a dark violet hall, a white lamp above, green from the slime.
function hall() {
  const s = new T.Scene();
  s.add(
    new T.Mesh(
      new T.SphereGeometry(30, 32, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d);
          vec3 c=mix(vec3(.10,.09,.17),vec3(.26,.30,.46),smoothstep(-.3,.8,n.y));
          c+=vec3(.86,.94,1.)*smoothstep(.90,.97,dot(n,normalize(vec3(.1,1.,-.25))))*13.;
          c+=vec3(.80,.86,1.)*smoothstep(.93,.96,dot(n,normalize(vec3(-.8,.55,.6))))*5.;
          c+=vec3(.35,1.,.02)*smoothstep(.1,-.7,n.y)*.7*smoothstep(-.6,.8,n.x+n.z*.4);
          c+=vec3(.8,.35,.9)*smoothstep(.75,.95,dot(n,normalize(vec3(1.,.15,.5))))*.9;gl_FragColor=vec4(c,1.);}`,
      }),
    ),
  );
  return s;
}

runStage({
  name: 'lab',
  shot: SHOT,
  chips: valley.chips,
  mist,
  dust: '#b9a9d6',
  splash: '#a6f21a',
  far: 45,
  worn: 0.15,
  gloss: 0.9,
  light({ scene, renderer, pm }) {
    renderer.toneMappingExposure = 1.05;
    scene.background = new T.Color('#1d1f33');
    scene.environment = pm.fromScene(hall()).texture;
    scene.environmentIntensity = 0.8;
    const sun = new T.DirectionalLight('#eef3ff', 3.6);
    Object.assign(sun.shadow, { bias: -0.0004, normalBias: 0.04, radius: 5 });
    Object.assign(sun.shadow.camera, { near: 1, far: 100 });
    const fill = new T.HemisphereLight('#aab8ff', '#7fce1c', 0.35),
      front = new T.DirectionalLight('#dfe2ff', 0.7);
    front.position.set(-5, 6, 9);
    // Lime light from the pool, on everything that hangs over it.
    const pool = new T.PointLight('#a8ff20', 60, 13, 1.8),
      rim = new T.DirectionalLight('#8fb4ff', 1.6);
    pool.position.set(3.5, -0.9, -11.5);
    rim.position.set(5, 7, -14);
    scene.add(fill, front, pool, rim);
    return { sun, from: new T.Vector3(0.1, 1, 0.3) };
  },
  build: buildLab,
  bullies: [
    { kind: 'saw', size: 1.0, turn: 0.2, leash: 2 },
    { kind: 'bomb', size: 0.79, turn: -0.6, leash: 4, pace: 1.5 },
    { kind: 'walker', size: 1.74, turn: -0.84, leash: 3, pace: 1 },
  ].map((b) => ({ ...b, home: HOMES[b.kind] })),
  hold: true,
  after(c) {
    holdHim(c);
    holdThem(c);
    letGo(c);
    if (!c.view.opening) c.me.still = false;
  },
  pose({ pip, me, bullies }) {
    pip.reset();
    for (let i = 0; i < 60; i++) pip.update(1 / 60, { x: 0, z: 0 }, []);
    Object.assign(me, { turn: 0.42, still: true, y: 0.9 });
    pip.S.head.x = 0.4;
    for (const b of bullies) {
      Object.assign(b, { x: b.home.x, y: b.home.y, z: b.home.z, face: b.first, t: 0 });
      for (let i = 0; i < 80; i++) b.toy.update(1 / 60, 0, false);
      b.toy.root.position.set(b.x, b.y, b.z);
      b.toy.root.rotation.y = b.face;
    }
  },
}).catch((e) => {
  document.getElementById('wait').textContent = 'The lab could not be built: ' + e.message;
  console.error(e);
});
