// The car canyon: evening light, and the moment of the picture.
import * as T from 'three';
import valley from 'valley-textures';
import { runStage } from '../common/stage.js';
import { buildCanyon } from './build.js';
import { mist, thin } from './mist.js';
import { HOMES, SHOT, SUN } from './place.js';
import { afterAll, holdAll, letGo } from './pose.js';
import { MODELS } from '../valley/bullies.js';
import { BOMB, bomb, SAW, saw } from './toys.js';
import { WALKER, walker } from './walker.js';

Object.assign(MODELS, { saw, bomb, walker }); // the toys of this picture

// What shiny things reflect: a low golden sun, a peach sky that turns lilac, orange road from below.
function evening() {
  const s = new T.Scene();
  s.add(
    new T.Mesh(
      new T.SphereGeometry(30, 32, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d);float s=dot(n,normalize(vec3(.62,.3,-1.)));
          vec3 c=mix(vec3(1.05,.62,.42),vec3(.42,.42,.68),smoothstep(.0,.75,n.y));
          c+=vec3(1.,.55,.2)*pow(max(0.,s),5.)*1.5+vec3(1.,.8,.5)*smoothstep(.975,.99,s)*26.;
          c+=vec3(1.,.93,.85)*smoothstep(.90,.96,dot(n,normalize(vec3(-.5,.8,.7))))*4.;
          c=mix(c,vec3(.42,.16,.07),smoothstep(.02,-.15,n.y));gl_FragColor=vec4(c,1.);}`,
      }),
    ),
  );
  return s;
}

runStage({
  name: 'canyon',
  shot: SHOT,
  chips: valley.chips,
  mist: thin,
  dust: '#f0c9a8',
  worn: 0.75,
  gloss: 0.6,
  far: 70,
  light({ scene, renderer, pm }) {
    renderer.toneMappingExposure = 1.0;
    scene.background = new T.Color('#e8b08c');
    scene.environment = pm.fromScene(evening()).texture;
    scene.environmentIntensity = 0.62;
    const sun = new T.DirectionalLight('#ffd09a', 3.4);
    Object.assign(sun.shadow, { bias: -0.0005, normalBias: 0.05, radius: 4 });
    Object.assign(sun.shadow.camera, { near: 1, far: 150 });
    // The picture is lit from both sides: the sun behind on the right, a big soft light in front on the left.
    const front = new T.DirectionalLight('#f6f4ff', 2.3),
      sky = new T.HemisphereLight('#c3cdff', '#a8502c', 0.5);
    front.position.set(-6, 8, 9);
    scene.add(front, sky);
    return { sun, from: new T.Vector3(0.75, 0.62, -0.75) };
  },
  build: buildCanyon,
  bullies: [
    { kind: 'saw', ...SAW, leash: 3 },
    { kind: 'bomb', ...BOMB, leash: 6, pace: 2.6 },
    { kind: 'walker', ...WALKER, leash: 3, pace: 1.2 },
  ].map((b) => ({ ...b, home: HOMES[b.kind] })),
  lamps: { halo: 0.18 },
  hold: true,
  after(c) {
    holdAll(c);
    letGo(c);
    afterAll(c);
  },
  pose({ pip, me, bullies }) {
    pip.reset();
    for (let i = 0; i < 60; i++) pip.update(1 / 60, { x: 0, z: 0 }, []);
    Object.assign(me, { turn: 0.62, still: false, flare: 0.75 });
    pip.S.stream.x = 1.15;
    pip.S.trailX.x = -1.1;
    pip.S.trailZ.x = -0.2;
    pip.S.trailY.x = 0.3;
    for (const b of bullies) {
      Object.assign(b, { x: b.home.x, y: b.home.y, z: b.home.z, face: b.first, t: 0 });
      for (let i = 0; i < 80; i++) b.toy.update(1 / 60, 0, false);
      b.toy.root.position.set(b.x, b.y, b.z);
      b.toy.root.rotation.y = b.face;
    }
  },
}).catch((e) => {
  document.getElementById('wait').textContent = 'The canyon could not be built: ' + e.message;
  console.error(e);
});
