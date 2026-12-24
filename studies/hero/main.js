// The viewer: light, camera, buttons, and the springs that move him.
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { makeHero, REST } from './hero.js';
import { LAYERS, loadPictures } from './surface.js';

const { sin, cos, min, max, abs, PI, exp } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const q = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('calm');
const $ = (id) => document.getElementById(id);

const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: q.has('still'), powerPreference: 'high-performance' });
renderer.setPixelRatio(q.has('still') ? 1 : min(devicePixelRatio, 2));
renderer.toneMapping = T.NeutralToneMapping;
renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
document.body.prepend(renderer.domElement);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(24, 1, 0.1, 120);

// ---- a small photo studio, seen only in reflections
function studio() {
  const s = new T.Scene(),
    lamp = (w, h, at, power, tint = '#ffffff') => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(power), side: T.DoubleSide }));
      m.position.set(...at);
      m.lookAt(0, 0, 0);
      s.add(m);
      return m;
    };
  const room = new T.Mesh(new T.SphereGeometry(30, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;void main(){vec3 c=mix(vec3(.20,.18,.20),vec3(.66,.66,.69),smoothstep(-.45,.75,y));gl_FragColor=vec4(c,1.);}' }));
  s.add(room);
  // The window: four panes, up and to the left of the camera.
  const win = new T.Group();
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const p = new T.Mesh(new T.PlaneGeometry(1.75, 1.75), new T.MeshBasicMaterial({ color: new T.Color(1, 0.99, 0.97).multiplyScalar(13), side: T.DoubleSide }));
      p.position.set(x, y, 0);
      win.add(p);
    }
  win.position.set(-4.4, 6.6, 7.4);
  win.lookAt(0, 0, 0);
  s.add(win);
  lamp(9, 4, [0, 11, -1], 1.6);
  lamp(1.6, 8, [9, 2, -5], 5, '#dfe6ff');
  lamp(1.6, 8, [-9, 2, -6], 4, '#eee6ff');
  // The same light again from behind, so that his back is lit when he turns.
  lamp(3.2, 3.2, [4.4, 6.6, -7.4], 6);
  return s;
}
// Early sun, low and from one side, under a pale blue sky.
function morning() {
  const s = new T.Scene();
  s.add(
    new T.Mesh(
      new T.SphereGeometry(30, 32, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        uniforms: { sun: { value: SUN.clone().normalize() } },
        vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 d;uniform vec3 sun;void main(){vec3 n=normalize(d);float s=max(0.,dot(n,sun));
          vec3 c=mix(vec3(.95,.62,.38),vec3(.30,.50,.85),smoothstep(-.02,.75,n.y));
          c=mix(c,vec3(.46,.24,.13),smoothstep(.02,-.25,n.y));
          c+=vec3(1.,.62,.28)*pow(s,6.)*1.4+vec3(1.,.80,.52)*smoothstep(.986,.992,s)*34.;gl_FragColor=vec4(c,1.);}`,
      }),
    ),
  );
  return s;
}
const SUN = new T.Vector3(-7.4, 5.0, 5.2);
const pm = new T.PMREMGenerator(renderer);
const key = new T.DirectionalLight();
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -4.4, right: 4.4, top: 4.4, bottom: -4.4, near: 1, far: 24 });
key.shadow.bias = -0.0006;
key.shadow.normalBias = 0.03;
key.shadow.radius = 5;
key.target.position.set(0, 1.8, 0);
scene.add(key, key.target);

const fill = new T.HemisphereLight();
scene.add(fill);

const ground = new T.Mesh(new T.CircleGeometry(40, 40).rotateX(-PI / 2), new T.ShadowMaterial({ opacity: 0.2 }));
ground.receiveShadow = true;
scene.add(ground);
// The morning floor: warm lacquered wood that fades into haze.
const HAZE = '#f0cfa8';
const wood = new T.Mesh(new T.CircleGeometry(200, 64).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: '#d8a67a', roughness: 0.5, envMapIntensity: 0.55 }));
wood.receiveShadow = true;
wood.material.onBeforeCompile = (s) => {
  s.vertexShader = 'varying vec2 vXZ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvXZ=position.xz;');
  s.fragmentShader =
    `varying vec2 vXZ;float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    ` +
    s.fragmentShader.replace(
      '#include <map_fragment>',
      `float row=floor(vXZ.y/2.6+.45),d=abs(fract(vXZ.y/2.6+.45)-.5);float far=length(vXZ);
      float grain=noise(vec2(vXZ.x*.7+row*9.,vXZ.y*9.))*.6+noise(vec2(vXZ.x*2.4,vXZ.y*34.+row*7.))*.4;
      diffuseColor.rgb*=(.86+.26*grain)*mix(vec3(1.),vec3(1.06,.82,.82),hash(vec2(row,3.)))*(1.-.5*smoothstep(.492,.499,d)*smoothstep(18.,6.,far));`,
    );
};
scene.add(wood);
// What the lacquer mirrors: him, softened, and the light of his horn.
const shine = new Reflector(new T.CircleGeometry(9, 40), {
  textureWidth: 512,
  textureHeight: 512,
  clipBias: 0.002,
  shader: {
    name: 'shine',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 w;void main(){vUv=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;varying vec4 vUv;varying vec3 w;void main(){vec2 u=vUv.xy/vUv.w;vec4 c=vec4(0.);
      for(int i=0;i<9;i++){float k=float(i)-4.;c+=texture2D(tDiffuse,u+vec2(k*.0022*(mod(float(i),2.)*2.-1.),k*.0045));}
      c/=9.;vec3 v=normalize(cameraPosition-w);float f=mix(.12,.7,pow(1.-abs(v.y),3.));
      gl_FragColor=vec4(c.rgb*vec3(1.,.90,.80),f*c.a*smoothstep(8.5,1.,length(w.xz)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  },
});
shine.material.transparent = true;
shine.material.depthWrite = false;
shine.rotation.x = -PI / 2;
shine.position.y = 0.004;
scene.add(shine);
// The sky fades into the same haze at the horizon.
const sky = new T.Mesh(
  new T.SphereGeometry(80, 24, 16),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthTest: false,
    depthWrite: false,
    uniforms: { haze: { value: new T.Color(HAZE) }, blue: { value: new T.Color('#7fb0e4') } },
    vertexShader: 'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying float y;uniform vec3 haze,blue;void main(){gl_FragColor=vec4(mix(haze,blue,smoothstep(.01,.32,y)),1.);
      #include <colorspace_fragment>
      }`,
  }),
);
sky.renderOrder = -1;
sky.onBeforeRender = (_r, _s, c) => {
  sky.modelViewMatrix.copy(c.matrixWorldInverse).setPosition(0, 0, 0);
};
sky.frustumCulled = false;
scene.add(sky);
// The two settings of the Light button.
const LIGHTS = {
  studio: { env: pm.fromScene(studio()).texture, power: 0.85, key: ['#fffaf4', 1.45], fill: ['#ffffff', '#b9a4ae', 0.7], back: new T.Color('#7b7a79') },
  morning: { env: pm.fromScene(morning()).texture, power: 0.62, key: ['#ffc98a', 3.6], fill: ['#bcd6ff', '#d79a6a', 0.75], back: new T.Color(HAZE), warm: true },
};
let lit;
function lightUp(name) {
  lit = LIGHTS[name];
  scene.environment = lit.env;
  scene.environmentIntensity = lit.power;
  scene.background = lit.back;
  scene.fog = lit.warm ? new T.Fog(HAZE, 15, 38) : null;
  key.color.set(lit.key[0]);
  key.intensity = lit.key[1];
  fill.color.set(lit.fill[0]);
  fill.groundColor.set(lit.fill[1]);
  fill.intensity = lit.fill[2];
  sky.visible = wood.visible = shine.visible = !!lit.warm;
  ground.visible = !lit.warm;
}
function blobs() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    f = g.createRadialGradient(64, 64, 10, 64, 64, 64);
  f.addColorStop(0, 'rgba(0,0,0,.85)');
  f.addColorStop(0.55, 'rgba(0,0,0,.45)');
  f.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = f;
  g.fillRect(0, 0, 128, 128);
  const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.6 }), 2);
  m.frustumCulled = false;
  scene.add(m);
  return m;
}
const contact = blobs();

// ---- springs
class Spring {
  constructor(x, w, damp) {
    Object.assign(this, { x, v: 0, to: x, w, damp });
  }
  step(dt) {
    this.v += (this.w * this.w * (this.to - this.x) - 2 * this.damp * this.w * this.v) * dt;
    this.x += this.v * dt;
  }
}
const STEP = 1 / 120;

async function start() {
  const tex = await loadPictures(renderer),
    hero = makeHero(tex);
  scene.add(hero.root);

  const S = {
    y: new Spring(0, 40, 0.9), // the bowl
    head: new Spring(0, 21, 0.17), // stretch of the coil
    hx: new Spring(0, 17, 0.17),
    hz: new Spring(0, 17, 0.17),
    trailX: new Spring(0, 9, 0.35),
    trailY: new Spring(0, 9, 0.35),
    trailZ: new Spring(0, 9, 0.35),
    lean: new Spring(0, 14, 0.6),
    stream: new Spring(0, 7, 0.55), // the horn, from upright to blown back
    grip: new Spring(0, 34, 0.8), // his fists
    aim: new Spring(0, 24, 0.75),
    hands: [-1, 1].map((d) => ['x', 'y', 'z'].map((k, i) => new Spring(i ? REST.hand[i] : REST.hand[0] * d, 17, 0.42))),
  };
  const all = [S.y, S.head, S.hx, S.hz, S.trailX, S.trailY, S.trailZ, S.lean, S.stream, S.grip, S.aim, ...S.hands.flat()];
  const me = { t: 0, mode: 'idle', jump: -1, air: 0, vy: 0, charging: false, charge: 0, punch: -1, power: 0, run: 0, flare: 0, blink: 1.6, blinkAt: -1 };
  const ease = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  function sim(dt) {
    me.t += dt;
    const t = me.t,
      quiet = calm ? 0.25 : 1;
    me.run += ((me.mode === 'run' ? 1 : 0) - me.run) * min(1, dt * 7);
    const step = t * 11,
      R = me.run;
    // Jump: sink, fly, land.
    let sink = 0;
    if (me.jump >= 0) {
      me.jump += dt;
      if (me.jump < 0.17) sink = -0.15 * ease(0, 0.14, me.jump);
      else if (!me.flying && !me.landed) {
        me.flying = true;
        me.vy = 8.2 * (calm ? 0.6 : 1);
        S.head.v += 3.4 * quiet;
      }
      if (me.flying) {
        me.vy -= 23 * dt;
        me.air += me.vy * dt;
        if (me.air <= 0) {
          me.air = 0;
          me.flying = false;
          me.landed = me.jump;
          S.head.v -= 5.4 * quiet;
          S.y.v -= 5 * quiet;
          S.hands.forEach((h) => (h[1].v -= 5 * quiet));
          S.trailY.v += 5 * quiet;
        }
      }
      if (me.landed && me.jump > me.landed + 0.12) {
        me.jump = -1;
        me.landed = 0;
      }
    }
    // Punch: hold to wind up, let go to throw.
    if (me.charging) me.charge = min(1, me.charge + dt / 0.9);
    if (me.punch >= 0) {
      me.punch += dt;
      me.charge = max(0, me.charge - dt * 5);
      if (me.punch > 0.55) me.punch = -1;
    }
    const wind = me.charging ? me.charge : 0,
      throwing = me.punch >= 0 ? ease(0, 0.05, me.punch) * (1 - ease(0.2, 0.5, me.punch)) : 0;

    S.y.to = sink - 0.06 * wind + R * 0.05 * abs(sin(step)) + 0.006 * sin(t * 2.4) * quiet;
    S.head.to = sink * 0.75 - 0.10 * wind + 0.014 * sin(t * 2.4 - 0.6) * quiet + (me.flying ? 0.42 * quiet : 0) + 0.06 * R;
    S.stream.to = max(R * 0.95, me.flying ? 0.5 : 0, throwing * 0.55) * (calm ? 0.5 : 1);
    S.grip.to = me.charging || me.punch >= 0 || me.run > 0.5 ? 1 : 0;
    S.aim.to = me.charging || me.punch >= 0 ? 1 : 0;
    S.lean.to = 0.2 * R - 0.12 * wind + 0.2 * throwing;
    S.hx.to = 0.07 * wind + 0.05 * R * sin(step) + 0.012 * sin(t * 1.3) * quiet;
    S.hz.to = 0.06 * R - 0.14 * wind + 0.2 * throwing;
    for (const [n, d] of [
      [0, -1],
      [1, 1],
    ]) {
      const [x, y, z] = S.hands[n],
        swing = sin(step + (d > 0 ? PI : 0)),
        fly = me.flying ? clamp(me.vy * 0.06, -0.35, 0.3) : 0;
      x.to = d * (REST.hand[0] - 0.06 * R);
      y.to = REST.hand[1] + 0.03 * sin(t * 2.4 - 1 - n * 0.5) * quiet + R * (0.12 + 0.12 * abs(swing)) - fly + sink * 0.8 + S.y.x * 0.5;
      z.to = REST.hand[2] + R * 0.62 * swing;
      if (d > 0 && (wind || throwing)) {
        x.to = mix(x.to, 1.18, wind) - throwing * 0.75;
        y.to = mix(y.to, 1.45, max(wind, throwing));
        z.to = mix(z.to, -0.95, wind) + throwing * (1.7 + 1.5 * me.power);
      }
      if (d < 0 && wind) {
        y.to += 0.35 * wind;
        z.to += 0.55 * wind;
        x.to += 0.25 * wind;
      }
    }
    // The horn hangs back from whatever the head does.
    S.trailX.to = -0.1 * S.hx.v;
    S.trailZ.to = -0.2 * R - 0.1 * S.hz.v + 0.25 * wind - 0.9 * throwing;
    S.trailY.to = me.flying ? clamp(-me.vy * 0.075, -0.5, 0.5) : -0.05 * S.head.v;
    me.flare += (max(R * 0.6, wind, throwing, me.flying ? 0.5 : 0) - me.flare) * min(1, dt * 8);
    for (const s of all) s.step(dt);
    S.head.x = clamp(S.head.x, -0.25, 0.75);
    if (me.t > me.blink) {
      me.blinkAt = me.t;
      me.blink = me.t + 1.8 + Math.random() * 3.4;
    }
  }

  const m4 = new T.Matrix4();
  function pose(still) {
    const t = me.t,
      R = me.run,
      step = t * 11,
      y = me.air + S.y.x;
    hero.body.position.set(0, REST.bowl + y, 0);
    hero.body.rotation.set(S.lean.x * 0.6, 0, R * 0.05 * sin(step));
    const h = 1.29 + S.head.x;
    hero.head.position.set(S.hx.x * 0.9, REST.bowl + y + h, S.hz.x * 0.9 + S.lean.x * 0.55);
    hero.head.rotation.set(S.lean.x * 0.5 + S.hz.x * 0.8, 0, -S.hx.x * 0.8);
    hero.hands.forEach(({ g, close, d }, n) => {
      const [hx, hy, hz] = S.hands[n];
      g.position.set(hx.x, hy.x + me.air, hz.x);
      const aim = clamp(S.aim.x, -0.1, 1.1) * (d > 0 ? 1 : 0.8),
        swing = 1 - clamp(aim);
      close(S.grip.x);
      g.rotation.set(-PI * 0.5 * aim + swing * (clamp(-hz.v * 0.05, -0.7, 0.7) - R * 0.45), 0, swing * (clamp(-hx.v * 0.05, -0.4, 0.4) + d * clamp(-hy.v * 0.05, -0.5, 0.5)) - d * 0.35 * clamp(aim));
      g.scale.setScalar(d > 0 ? 1 + 0.35 * me.charge + (me.punch >= 0 ? 0.75 * me.power * ease(0, 0.06, me.punch) * (1 - ease(0.25, 0.5, me.punch)) : 0) : 1);
    });
    hero.boots.forEach((b, n) => {
      const d = n ? 1 : -1,
        p = step + (n ? 0 : PI),
        lift = max(0, sin(p)) * R;
      b.position.set(d * REST.foot[0] * (1 - 0.12 * R), me.air + lift * 0.42, REST.foot[2] - cos(p) * 0.5 * R);
      b.rotation.set((me.flying ? 0.25 : 0) + lift * 0.5 * (cos(p) > 0 ? 1 : -0.4), d * 0.1, 0);
      const s = max(0.25, 1 - b.position.y * 0.5);
      m4.makeScale(1.25 * s, 1, 1.4 * s).setPosition(b.position.x, 0.006 + n * 0.002, b.position.z + 0.03);
      contact.setMatrixAt(n, m4);
    });
    contact.instanceMatrix.needsUpdate = true;
    contact.material.opacity = 0.62 * clamp(1 - me.air * 0.55, 0.12, 1);
    // The flame: the whole horn tips slowly from side to side, the tip last,
    // and small waves climb it.
    const quiet = calm ? 0.12 : 1,
      side = (s) => {
        const w = sin((t - s * 0.42) * 1.25 + PI / 2);
        return Math.sign(w) * Math.pow(abs(w), 0.7);
      },
      A = (0.055 + 0.075 * me.flare) * quiet,
      fast = 5.2 + 4 * me.flare;
    if (still) hero.bendHorn(() => 1, () => [0, 0, 0], 0);
    else
      hero.bendHorn(
        calm ? (s) => 1 - 0.12 * s * (1 + sin(t * 0.8)) : side,
        (s) => {
          const e = s * s;
          return [A * s * sin(t * fast - s * 7) + S.trailX.x * e, S.trailY.x * e * 0.9 + 0.02 * e * sin(t * 3.1) * quiet, A * 0.6 * s * cos(t * fast * 0.83 - s * 6) + S.trailZ.x * e];
        },
        me.flare,
        clamp(S.stream.x, 0, 1.15),
      );
    hero.U.time.value = calm ? 0 : t;
    hero.U.charge.value = max(me.charge * (me.charging ? 1 : 0.8), 0);
    hero.U.flare.value = me.flare + 0.12 * sin(t * 6.1) * sin(t * 3.7) * quiet;
    const b = me.blinkAt < 0 ? 0 : clamp(1 - abs(t - me.blinkAt - 0.07) / 0.07);
    hero.lid.value.set(1.2 - 1.95 * b - 0.4 * me.charge * (me.charging ? 1 : 0), -1.2 + 0.72 * b);
    hero.gaze.value.set(0.05 * sin(t * 0.7) * quiet * (still ? 0 : 1), 0);
    hero.smile.value = 1 + 0.12 * me.flare;
    hero.wind();
  }

  // ---- camera
  const view = { yaw: 0.5, pitch: 0.1, far: 12.4, vyaw: 0, game: false, k: 0, auto: !calm };
  const eye = new T.Vector3(),
    at = new T.Vector3(),
    a2 = new T.Vector3(),
    e2 = new T.Vector3();
  function look() {
    const w = innerWidth,
      h = innerHeight,
      tall = clamp(1.05 / (w / h), 1, 2.1);
    // The studio lens
    eye.set(sin(view.yaw) * cos(view.pitch), sin(view.pitch), cos(view.yaw) * cos(view.pitch)).multiplyScalar(view.far * tall);
    at.set(0, 2.05 + max(0, me.air) * 0.6, 0);
    eye.add(at);
    eye.y = max(0.25, eye.y);
    // The lens of the game: high, far back and looking down.
    // The game's Pip is 1.52 units to the top of his head. This one is 3.37.
    const g = 1 / 0.45;
    e2.set(sin(view.yaw) * 17 * g, 8.67 * g, cos(view.yaw) * 17 * g);
    a2.set(sin(view.yaw) * 2.97 * g, g, cos(view.yaw) * 2.97 * g);
    const k = view.k * view.k * (3 - 2 * view.k);
    // A window narrower than 16:10 opens the lens, as in the game.
    const lens = w / h < 1.6 ? (360 / PI) * Math.atan(Math.tan((23 * PI) / 180) * (1.6 / (w / h)) ** 0.62) : 46;
    camera.fov = mix(24, lens, k);
    camera.position.lerpVectors(eye, e2, k);
    at.lerp(a2, k);
    camera.lookAt(at);
    // The haze starts behind him, however far back the camera is.
    if (scene.fog) {
      scene.fog.near = camera.position.length() + 3;
      scene.fog.far = scene.fog.near + 24;
    }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const fingers = new Map();
  let pinch = 0;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    view.auto = false;
    view.vyaw = 0;
    pinch = 0;
  });
  el.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f[0],
      dy = e.clientY - f[1];
    f[0] = e.clientX;
    f[1] = e.clientY;
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) view.far = clamp((view.far * pinch) / d, 4.5, 20);
      pinch = d;
    } else {
      view.yaw -= dx * 0.009;
      view.vyaw = clamp(-dx * 0.25, -4, 4);
      view.moved = performance.now();
      view.pitch = clamp(view.pitch + dy * 0.006, -0.12, 1.25);
    }
  });
  for (const n of ['pointerup', 'pointercancel'])
    el.addEventListener(n, (e) => {
      fingers.delete(e.pointerId);
      pinch = 0;
      // He only keeps turning if the finger was still moving.
      if (performance.now() - view.moved > 60) view.vyaw = 0;
    });
  el.addEventListener('wheel', (e) => (e.preventDefault(), (view.far = clamp(view.far * exp(e.deltaY * 0.001), 4.5, 20))), { passive: false });

  // ---- buttons
  const press = (id, on) => $(id).setAttribute('aria-pressed', on);
  function mode(m) {
    me.mode = m;
    press('idle', m === 'idle');
    press('run', m === 'run');
  }
  const jump = () => {
    if (me.jump < 0) Object.assign(me, { jump: 0, flying: false, landed: 0 });
  };
  const hold = () => {
    if (me.punch < 0 && !me.charging) Object.assign(me, { charging: true, charge: 0, wants: false });
  };
  const loose = () => me.charging && (me.wants = true);
  $('idle').onclick = () => mode('idle');
  $('run').onclick = () => mode(me.mode === 'run' ? 'idle' : 'run');
  $('jump').onclick = jump;
  const fist = $('punch');
  fist.addEventListener('pointerdown', (e) => (fist.setPointerCapture(e.pointerId), hold()));
  for (const n of ['pointerup', 'pointercancel', 'blur']) fist.addEventListener(n, loose);
  fist.addEventListener('contextmenu', (e) => e.preventDefault());
  $('game').onclick = () => {
    view.game = !view.game;
    press('game', view.game);
  };
  const lights = (name) => {
    lightUp(name);
    $('light').textContent = name === 'morning' ? 'Light: morning' : 'Light: studio';
  };
  $('light').onclick = () => lights(lit.warm ? 'studio' : 'morning');
  $('wear').onclick = () => {
    LAYERS.value = LAYERS.value ? 0 : 1;
    $('wear').textContent = LAYERS.value ? 'Wear: on' : 'Wear: off';
  };
  lights(q.get('light') === 'morning' ? 'morning' : 'studio');
  const keys = { Space: 'jump', KeyR: 'run', KeyI: 'idle', KeyG: 'game', KeyL: 'light', KeyW: 'wear' };
  addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey) return;
    if (e.code === 'KeyP' || ((e.code === 'Enter' || e.code === 'Space') && e.target === fist)) {
      e.preventDefault();
      hold();
    } else if (keys[e.code] && !(e.code === 'Space' && e.target.tagName === 'BUTTON')) {
      e.preventDefault();
      $(keys[e.code]).click();
    }
  });
  addEventListener('keyup', (e) => {
    if (['KeyP', 'Enter', 'Space'].includes(e.code)) {
      if (e.target === fist) e.preventDefault();
      loose();
    }
  });
  function advance(dt) {
    if (me.wants && me.charge > 0.3) Object.assign(me, { charging: false, wants: false, punch: 0, power: me.charge });
    let left = min(dt, 0.1);
    while (left > 0) {
      sim(min(STEP, left));
      left -= STEP;
    }
    if (view.auto) view.yaw += dt * 0.35;
    else if (!fingers.size) {
      view.yaw += view.vyaw * dt;
      view.vyaw *= exp(-dt * 4);
    }
    view.k = clamp(view.k + (view.game ? 1 : -1) * dt * (calm ? 99 : 1.6));
  }
  // The studio turns with the viewer, as if he stood on a turntable. The sun stays put.
  function light() {
    if (lit.warm) {
      key.position.copy(SUN);
      scene.environmentRotation.y = 0;
      return;
    }
    const a = view.yaw;
    key.position.set(-4.2 * cos(a) + 6.4 * sin(a), 8, 4.2 * sin(a) + 6.4 * cos(a));
    scene.environmentRotation.y = a;
  }
  function size() {
    renderer.setSize(innerWidth, innerHeight);
  }
  addEventListener('resize', size);
  size();

  window.hero = {
    renderer,
    info: renderer.info,
    me,
    view,
    S,
    // One of the views of the sheet, flat on: 100 pixels to a unit.
    sheet(yaw, w, h, up, still = true) {
      const c = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 50);
      view.yaw = yaw;
      light();
      c.position.set(sin(yaw) * 20, up, cos(yaw) * 20);
      c.lookAt(0, up, 0);
      pose(still);
      hero.glints(c);
      renderer.render(scene, c);
      return renderer.domElement.toDataURL('image/png');
    },
    shot(dt = 0) {
      for (let i = 0; i < dt / STEP; i++) advance(STEP);
      look();
      light();
      pose(false);
      hero.glints(camera);
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    },
    lights,
    hold,
    loose,
    jump,
    mode,
  };
  if (q.has('still')) return;
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = (now - last) / 1000;
    last = now;
    advance(dt);
    look();
    light();
    pose(false);
    hero.glints(camera);
    renderer.render(scene, camera);
  });
}
start().then(
  () => document.body.classList.add('ready'),
  (e) => {
    $('wait').textContent = 'He could not be loaded: ' + e.message;
    console.error(e);
  },
);
