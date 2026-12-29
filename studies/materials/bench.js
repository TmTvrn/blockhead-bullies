// Every material on a ball, a beveled block and a large plate. Built and photographed by tool.mjs; opens by itself too.
//   keys: 1 studio, 2 low sun, 3 the goo room's haze · left and right: next material · t: the tiles
import * as T from 'three';
import { HDRI, hdri, makeRoom } from '../hero-v2/room.js';
import { Board, brick, own, rod, soft, melt, noise } from '../goo-room/kit/shapes.js';
import { meshes } from '../goo-room/kit/put.js';
import { CAR_CANYON, KINDS, WIND_UP, clock, materials } from './index.js';
import { tiles } from './maps.js';
const ask = new URLSearchParams(location.search),
  renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(30, 4 / 3, 0.05, 200),
  mats = materials(KINDS, { low: ask.has('low') });
document.body.append(renderer.domElement);
const room = makeRoom(renderer, scene);
room.span(3, 40);
room.floor.visible = false;
// A clear morning: low warm sun behind the left shoulder of the hills, blue above, pale ground.
HDRI.morning = `vec3 s=normalize(vec3(-.62,.42,-.66));float k=max(dot(d,s),0.);vec3 c=mix(vec3(.92,.80,.72),vec3(.24,.44,.86),smoothstep(-.02,.60,d.y));c+=vec3(1.,.62,.30)*(pow(k,5.)*.7+pow(k,60.)*3.);
  float az=atan(d.x,d.z),hill=.08+.05*sin(az*3.+.6)+.03*sin(az*7.);c=mix(c,vec3(.30,.33,.20),smoothstep(hill,hill-.03,d.y));c=mix(c,vec3(.62,.44,.29),smoothstep(-.02,-.10,d.y));c+=vec3(1.,.96,.9)*2.2*box(d,vec2(-150.,52.),vec2(.55,.30),.2,.3)+vec3(1.,.93,.86)*1.1*box(d,vec2(60.,34.),vec2(.5,.22),-.2,.3);c+=vec3(1.,.80,.55)*smoothstep(.990,.995,k)*40.;`;
const morning = new T.PMREMGenerator(renderer).fromEquirectangular(hdri(renderer, 'morning', 1024).texture).texture,
  lamps = new T.Group();
scene.add(lamps);
for (const [c, k, x, y, z] of [
  ['#b4ff14', 9, 1.6, -0.4, 1.4],
  ['#cfdcff', 60, 0.3, 6, -3],
  ['#c9a4ff', 8, -3, 3, 1],
]) {
  const l = new T.PointLight(c, k, 20, 1.7);
  l.position.set(x, y, z);
  lamps.add(l);
}
function light(name) {
  room.set('studio');
  lamps.visible = name === 'goo';
  scene.fog = null;
  if (name === 'sun') {
    scene.environment = morning;
    scene.environmentIntensity = 0.75;
    scene.background = new T.Color('#b9cbe0');
    room.key.color.set('#ffdfba');
    room.key.intensity = 3.3;
    room.key.position.set(-5, 4.2, -4.6);
    room.key.target.position.set(0, 0, 0);
    room.rim.intensity = 0.5;
    room.rim.color.set('#ffe9d6');
  }
  if (name === 'goo') {
    scene.background = new T.Color('#39405c');
    scene.environmentIntensity = 0.42;
    room.key.intensity *= 0.55;
    room.key.color.set('#dfe6ff');
  }
}
const flat = (g) => (
  g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1)),
  g
);
const plate = flat(new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2)),
  b = new Board();
b.box(0, 0.3, 0, 1.15, 0.6, 0.75, { bevel: 0.022 });
const block = b.take('dark'),
  ball = own('dark', 'ball', flat(new T.SphereGeometry(0.48, 72, 48)));
const loaf = soft(
  'dark',
  'loaf',
  (x, y, z) => brick(x, y, z, 0, 0.3, 0, 1.5, 0.62, 0.95, 0.24) + 0.03 * (noise(x * 3, y * 3, z * 3) - 0.5),
  [
    [-0.95, -0.15, -0.65],
    [0.95, 0.8, 0.65],
  ],
  0.035,
);
const drip = soft(
  'dark',
  'drip',
  (x, y, z) =>
    melt(
      rod(x, y, z, [0, 1.6, 0], [0.04, 0.5, 0], 0.2, 0.1),
      rod(x, y, z, [0.04, 0.6, 0], [0.05, 0.2, 0], 0.09, 0.16),
      0.1,
    ),
  [
    [-0.4, -0.1, -0.4],
    [0.4, 1.95, 0.4],
  ],
  0.03,
);
const cone = new Board();
cone.turned(
  [
    [0, 0.3],
    [0.5, 0.3, 0],
    [0.53, 0.33, 1],
    [0.52, 0.37, 0.3],
    [0.2, 1.05, 0.2],
    [0.17, 1.1, 1],
    [0, 1.1],
  ],
  56,
  {},
);
const tree = cone.take('dark');
cone.turned(
  [
    [0, 0],
    [0.19, 0],
    [0.18, 0.32],
  ],
  40,
  {},
);
const post = cone.take('dark');
const coil = new Board();
for (let i = 0; i < 4; i++)
  coil.hose(
    Array.from({ length: 49 }, (_, j) => [
      Math.cos((j / 48) * 6.2832) * 0.36,
      0.1 + i * 0.22 + (j / 48) * 0.22,
      Math.sin((j / 48) * 6.2832) * 0.36,
    ]),
    0.062,
    14,
    {},
  );
const springs = coil.take('dark');
// A drum on its side for what is turned round x, and a tire with grooves.
const roll = new Board(),
  lying = (o) => {
    o.geometry.rotateZ(-Math.PI / 2);
    return o;
  };
roll.turned(
  [
    [0, -0.42],
    [0.3, -0.42, 0],
    [0.33, -0.39, 1],
    [0.33, 0.39, 0.2],
    [0.3, 0.42, 1],
    [0, 0.42, 0],
  ],
  64,
  {},
);
const drum = lying(roll.take('dark'));
const G = [
  [0.2, -0.13],
  [0.34, -0.15, 0.4],
  [0.38, -0.11, 1],
];
for (let i = 0; i < 5; i++) {
  const x = -0.09 + i * 0.045;
  G.push([0.385, x - 0.012, 0.8], [0.385, x + 0.012, 0.8]);
  if (i < 4) G.push([0.365, x + 0.017, 0], [0.365, x + 0.028, 0]);
}
G.push([0.38, 0.11, 1], [0.34, 0.15, 0.4], [0.2, 0.13]);
roll.turned(G, 64, {});
const tire = lying(roll.take('dark'));
let set = null;
const wear = {
  chrome: [drum],
  worn: [loaf],
  silver: [loaf],
  red: [loaf],
  blue: [loaf],
  rubber: [tire],
  rail: [loaf],
  iron: [drum],
  teal: [loaf],
  rock: [loaf],
  foam: [loaf],
  lilac: [loaf, drip],
  slime: [drip],
  leaf: [tree],
  spring: [springs],
  trunk: [post],
};
function show(kind) {
  if (set) scene.remove(set);
  set = new T.Group();
  const put = (o, x, y, z, turn = 0) => {
    const g = new T.Group();
    g.add(...meshes([{ ...o, kind }], mats));
    g.position.set(x, y, z);
    g.rotation.y = turn;
    set.add(g);
    return g;
  };
  const see = mats[kind].transparent;
  const ground = new T.Mesh(plate, see ? new T.MeshStandardMaterial({ color: '#5b5266', roughness: 0.6 }) : mats[kind]);
  ground.receiveShadow = true;
  set.add(ground);
  if (see) put(own('dark', 'pane', flat(new T.PlaneGeometry(1.5, 1.2))), -0.1, 1.4, -1.3, 0.2);
  put(ball, -0.95, 0.48, 0.1);
  put(block, 0.55, 0, 0.35, -0.5);
  for (const [i, o] of (wear[kind] ?? []).entries())
    put(o, i ? 1.5 : 0.1, o === drum || o === tire ? 0.95 : 0, i ? -0.9 : -1.15, 0.3);
  scene.add(set);
}
const eye = (near = 1) => {
  const c = new T.Vector3(0, 0.42, -0.1);
  camera.position.set(0.25, 1.75, 4.6).sub(c).multiplyScalar(near).add(c);
  camera.lookAt(c);
  camera.updateMatrixWorld();
};
const shoot = (w, h) => {
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  return renderer.domElement;
};
// jobs: [[kind, light, how near, crop as data url]...]
window.sheet = async (jobs, W = 480, H = 360, cols = 4) => {
  const out = document.createElement('canvas'),
    g = out.getContext('2d');
  out.width = W * cols;
  out.height = H * Math.ceil(jobs.length / cols);
  g.font = '16px sans-serif';
  for (const [i, [kind, lit, near, crop]] of jobs.entries()) {
    const x = (i % cols) * W,
      y = Math.floor(i / cols) * H;
    if (crop) {
      const im = new Image();
      im.src = crop;
      await im.decode();
      const k = Math.min(W / im.width, H / im.height);
      g.drawImage(im, x, y, im.width * k, im.height * k);
    } else {
      show(kind);
      light(lit);
      eye(near);
      g.drawImage(shoot(W, H), x, y);
    }
    g.fillStyle = '#fff';
    g.strokeText(kind + ' ' + (crop ? 'picture' : lit), x + 8, y + 20);
    g.fillText(kind + ' ' + (crop ? 'picture' : lit), x + 8, y + 20);
  }
  return out.toDataURL('image/jpeg', 0.92);
};
// The tiles themselves: red, green, blue, alpha of each, side by side.
window.maps = () => {
  const t = tiles();
  t.ready(renderer, Object.keys(t.all));
  const s = new T.Scene(),
    q = new T.Mesh(new T.PlaneGeometry(2, 2));
  q.frustumCulled = false;
  s.add(q);
  q.material = new T.ShaderMaterial({
    depthTest: false,
    uniforms: Object.fromEntries(Object.entries(t.all).map(([k, v]) => [k + '_', { value: v.texture }])),
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:
      'varying vec2 u;uniform sampler2D mix_,wood_,wear_,foam_;void main(){vec2 q=u*4.;ivec2 i=ivec2(q);vec4 t=i.y==3?texture2D(mix_,q):i.y==2?texture2D(wood_,q):i.y==1?texture2D(wear_,q):texture2D(foam_,q);gl_FragColor=vec4(vec3(t[i.x]),1.);}',
  });
  renderer.setPixelRatio(1);
  renderer.setSize(1600, 1600, false);
  renderer.render(s, camera);
  const stat = {};
  for (const [k, v] of Object.entries(t.all)) {
    const n = v.width,
      px = new Uint8Array(n * n * 4);
    renderer.readRenderTargetPixels(v, 0, 0, n, n, px);
    stat[k] = [0, 1, 2, 3].map((c) => {
      const a = [];
      for (let i = c; i < px.length; i += 4 * 37) a.push(px[i]);
      a.sort((x, y) => x - y);
      return [0.01, 0.1, 0.5, 0.9, 0.99].map((f) => a[Math.floor(f * a.length)]).join(' ');
    });
  }
  return [renderer.domElement.toDataURL('image/jpeg', 0.9), stat];
};
// How much a far plate flickers while the eye creeps sideways by a third of a pixel a step: the mean jump of a pixel against its neighbours in time, 0..255.
window.flicker = (list = KINDS) =>
  Object.fromEntries(
    list.map((kind) => {
      show(kind);
      light(WIND_UP.includes(kind) || CAR_CANYON.includes(kind) ? 'sun' : 'studio');
      const got = [];
      for (let i = 0; i < 3; i++) {
        camera.position.set(0.25 + i * 0.004, 1.2, 7);
        camera.lookAt(i * 0.004, 0.2, -3);
        shoot(320, 200);
        const gl = renderer.getContext(),
          px = new Uint8Array(320 * 90 * 4);
        gl.readPixels(0, 30, 320, 90, gl.RGBA, gl.UNSIGNED_BYTE, px);
        got.push(px);
      }
      let sum = 0,
        n = 0;
      for (let i = 1; i < got[0].length; i += 4) {
        sum += Math.abs(got[0][i] - 2 * got[1][i] + got[2][i]) / 2;
        n++;
      }
      return [kind, +(sum / n).toFixed(2)];
    }),
  );
let at = Math.max(0, KINDS.indexOf(ask.get('kind') ?? 'plank')),
  lit = ask.get('light') ?? 'studio';
const fit = () => {
  show(KINDS[at]);
  light(lit);
  eye();
  document.title = KINDS[at];
};
addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '3') lit = ['studio', 'sun', 'goo'][e.key - 1];
  else if (e.key === 'ArrowRight') at = (at + 1) % KINDS.length;
  else if (e.key === 'ArrowLeft') at = (at + KINDS.length - 1) % KINDS.length;
  else return;
  fit();
});
fit();
if (!ask.has('still')) {
  const frame = (t) => {
    clock.value = t / 1000;
    if (set) set.rotation.y = Math.sin(t / 4000) * 0.4;
    shoot(innerWidth, innerHeight);
    requestAnimationFrame(frame);
  };
  frame(0);
}
window.info = () => ({ programs: renderer.info.programs.length, textures: renderer.info.memory.textures });
document.body.classList.add('ready');
