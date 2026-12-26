// The slime lab: light, haze, and the moment of the picture.
import * as T from 'three';
import valley from 'valley-textures';
import { runStage } from '../common/stage.js';
import { HOMES, SHOT } from './place.js';
import { buildLab } from './build.js';
import { mist, thin } from './mist.js';
import { MODELS } from '../valley/bullies.js';
import { WALKER, walker } from './walker.js';
import { BOMB, bomb, SAW, saw } from './toys.js';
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
          // Dark round about, pale high up, and lime below, where the slime glows.
          vec3 c=mix(vec3(.055,.045,.085),vec3(.30,.35,.50),smoothstep(-.05,.85,n.y));
          c=mix(c,vec3(.40,.62,.03),smoothstep(-.45,-.92,n.y)*(.75+.25*n.z));
          c+=vec3(.86,.94,1.)*smoothstep(.95,.98,dot(n,normalize(vec3(.1,1.,-.25))))*7.;
          // The big lamp at the back, and a window behind the one who looks.
          c+=vec3(.75,.87,1.)*smoothstep(.93,.99,dot(n,normalize(vec3(.05,.55,-.85))))*6.;
          c+=vec3(1.,.97,.98)*smoothstep(.988,.992,dot(n,normalize(vec3(.12,.62,.78))))*36.;
          c+=vec3(.80,.86,1.)*smoothstep(.978,.985,dot(n,normalize(vec3(-.85,.42,.35))))*7.;
          c+=vec3(.72,.30,.85)*smoothstep(.75,.95,dot(n,normalize(vec3(1.,.1,.35))))*.7;gl_FragColor=vec4(c,1.);}`,
      }),
    ),
  );
  return s;
}

let scene, LIGHTS, crumbs;
// three.js ignores a material's own envMapIntensity as long as the room comes from the scene: hand it over by hand.
function rooms() {
  scene.traverse((o) => {
    if (o.isInstancedMesh && o.geometry.type === 'OctahedronGeometry') crumbs = o;
    for (const m of [o.material ?? []].flat())
      if (m.isMeshStandardMaterial && !m.envMap) Object.assign(m, { envMap: scene.environment, envMapIntensity: m.envMapIntensity * scene.environmentIntensity, needsUpdate: true });
  });
}
let ready = false;
Object.assign(MODELS, { saw, bomb, walker }); // the toys of this picture
runStage({
  name: 'lab',
  shot: SHOT,
  chips: valley.chips,
  mist: thin, // nobody is lost in the haze
  dust: '#b9a9d6',
  splash: '#a6f21a',
  far: 45,
  worn: 0,
  lamps: { halo: 2.4 }, // his lamps glow in the haze
  gloss: 0.9,
  light(ctx) {
    const { renderer, pm } = ctx;
    scene = ctx.scene;
    renderer.toneMappingExposure = 1.05;
    scene.background = new T.Color('#1d1f33');
    scene.environment = pm.fromScene(hall()).texture;
    scene.environmentIntensity = 0.7;
    const sun = new T.DirectionalLight('#eaf0ff', 2.0);
    Object.assign(sun.shadow, { bias: -0.0004, normalBias: 0.04, radius: 5 });
    Object.assign(sun.shadow.camera, { near: 1, far: 100 });
    const far = (color, power, x, y, z) => {
      const l = new T.DirectionalLight(color, power);
      l.position.set(x, y, z);
      scene.add(l);
      return l;
    };
    LIGHTS = {
      sun,
      fill: new T.HemisphereLight('#c3c8ff', '#a08898', 0.6),
      key: far('#fff1f0', 1.1, 0.2, 0.55, 0.8),
      // The great lamp behind everybody: a cool rim on every shoulder.
      back: far('#c4dcff', 5, 0.05, 0.5, -0.86),
      // And the slime throws its lime up from below.
      lime: far('#a6ff10', 0.25, 0.0, -1, -0.35),
      pool: new T.PointLight('#a8ff20', 0, 13, 1.8),
    };
    LIGHTS.pool.position.set(3.5, -0.9, -11.5);
    scene.add(LIGHTS.fill, LIGHTS.pool);
    window.labLights = LIGHTS;
    return { sun, from: new T.Vector3(0.1, 1, 0.3) };
  },
  build: buildLab,
  bullies: [
    { kind: 'saw', ...SAW, leash: 2 },
    { kind: 'bomb', ...BOMB, leash: 4, pace: 1.5 },
    { kind: 'walker', ...WALKER, leash: 3, pace: 1 },
  ].map((b) => ({ ...b, home: HOMES[b.kind] })),
  hold: true,
  after(c) {
    c.scene = scene;
    holdHim(c);
    holdThem(c);
    letGo(c);
    if (!ready) (rooms(), (ready = true));
    if (crumbs) crumbs.visible = !c.view.opening;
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
