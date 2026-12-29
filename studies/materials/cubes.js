// Every surface of the car canyon that is not the hero or a bully, each on a cube. Built and photographed by cubes.mjs.
//   drag: turn · tap a cube: come closer · buttons: the layers a surface is made of
import * as T from 'three';
import { HDRI, hdri, makeRoom } from '../hero-v2/room.js';
import { noise } from '../goo-room/kit/shapes.js';
import { KINDS, clock, materials, see } from './index.js';
const { sin, cos, min, max, abs, exp, ceil, tan, PI } = Math,
  ask = new URLSearchParams(location.search),
  still = ask.has('still'),
  $ = (id) => document.getElementById(id);
// kind: [name, where it is, edge of the cube in metres, shape]
export const LIST = {
  track: ['Aqua track', 'The race track, the loops and the spiral', 0.8, 'crisp'],
  rail: ['Ivory rail', 'The thick rails beside the track', 0.5, 'soft'],
  clip: ['Brushed brass', 'Rail clamps and big screws', 0.4, 'soft'],
  chrome: ['Turned steel', 'The big spinning rollers', 0.6, 'crisp'],
  iron: ['Rusty cast iron', 'Frames of the rollers', 0.5, 'soft'],
  chute: ['Wet steel', 'The chute the steel balls run down', 0.6, 'crisp'],
  ball: ['Polished steel', 'The steel balls', 0.3, 'soft'],
  bronze: ['Old bronze', 'Bridge, chains and gears', 0.6, 'soft'],
  plum: ['Plum block', 'Canyon walls', 1, 'stone'],
  terracotta: ['Terracotta block', 'Canyon walls', 1, 'stone'],
  sandstone: ['Cream block', 'Canyon walls', 1, 'stone'],
  apricot: ['Apricot block', 'Canyon walls', 1, 'stone'],
  cliff: ['Rose cliff', 'Far cliffs, arch and rock tower', 3, 'stone'],
  magenta: ['Magenta metal flake', "The hero's car", 0.4, 'soft'],
  stripe: ['Scuffed black enamel', 'Stripe and fenders of the car', 0.4, 'soft'],
  chalk: ['White pinstripe', 'Lines beside the black stripe', 0.4, 'soft'],
  worn: ['Worn chrome', 'Bumper, coil springs, lamp rings', 0.35, 'soft'],
  leather: ['Cream leather', "The car's seat", 0.35, 'soft'],
  fin: ['Pink resin', 'The fin on the tail', 0.35, 'soft'],
  glass: ['Lit headlight', 'Lamps of car and truck', 0.25, 'soft'],
  rubber: ['Tire rubber', 'All tires, the steering wheel', 0.35, 'soft'],
  whitewall: ['White tire ring', 'Sides of the tires', 0.35, 'soft'],
  red: ['Battered red enamel', "Bomb's truck", 0.4, 'soft'],
  blue: ['Battered blue enamel', "Bomb's truck", 0.4, 'soft'],
};
const names = Object.keys(LIST),
  have = names.filter((k) => KINDS.includes(k));
// A cube of edge 1 with rounded edges; `edge` is 1 on the middle line of a bevel and 0 on the faces. Stone is a little uneven and has lost some corners.
function cube(size, shape, foot) {
  const r = { crisp: 0.03, soft: 0.07, stone: 0.075 }[shape],
    b = 7,
    inner = shape === 'stone' ? 26 : 10,
    t = [];
  for (let i = 0; i < b; i++) t.push([-1, i / b]);
  for (let i = 0; i <= inner; i++) t.push([0, i / inner]);
  for (let i = 1; i <= b; i++) t.push([1, i / b]);
  const n = t.length,
    P = [],
    N = [],
    E = [],
    I = [],
    h = 0.5 - r,
    p = new T.Vector3(),
    d = new T.Vector3(),
    lay = ([s, u]) => (s < 0 ? [-h, -tan(((1 - u) * PI) / 4)] : s > 0 ? [h, tan((u * PI) / 4)] : [-h + 2 * h * u, 0]);
  for (let f = 0; f < 6; f++) {
    const a = f >> 1,
      u = (a + 1) % 3,
      v = (a + 2) % 3,
      s = f & 1 ? 1 : -1,
      base = P.length / 3;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const [x, dx] = lay(t[i]),
          [y, dy] = lay(t[j]);
        d.setComponent(a, s).setComponent(u, dx).setComponent(v, dy).normalize();
        p.setComponent(a, s * h)
          .setComponent(u, x)
          .setComponent(v, y)
          .addScaledVector(d, r);
        const m = max(abs(d.x), abs(d.y), abs(d.z));
        if (shape === 'stone') {
          const q = p,
            big = noise(q.x * 1.7 + 4, q.y * 1.7, q.z * 1.7) - 0.5,
            small = noise(q.x * 6 + 1, q.y * 6, q.z * 6 + 5) - 0.5,
            bite = max(0, noise(q.x * 3.4, q.y * 3.4 + 9, q.z * 3.4) - 0.6);
          p.addScaledVector(d, big * 0.02 + small * 0.006 - bite * 0.11 * min(1, (1 - m) * 3.4));
        }
        P.push(p.x, p.y, p.z);
        N.push(d.x, d.y, d.z);
        E.push(min(1, (1 - m) / (1 - Math.SQRT1_2)) ** 1.5);
        if (i && j) {
          const q = base + i * n + j,
            w = [q - n - 1, q - 1, q, q - n - 1, q, q - n];
          I.push(...(s > 0 ? w : [w[0], w[2], w[1], w[3], w[5], w[4]]));
        }
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      P.map((v, i) => (v + (foot && i % 3 === 1 ? 0.5 : 0)) * size),
      3,
    ),
  );
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('edge', new T.Float32BufferAttribute(E, 1));
  g.setIndex(I);
  if (shape === 'stone') {
    // new normals across the seams between the six sides
    g.computeVertexNormals();
    const at = new Map(),
      q = g.attributes.normal;
    for (let i = 0; i < q.count; i++) {
      const k = [0, 1, 2].map((c) => Math.round(P[3 * i + c] * 2e3)).join();
      (at.get(k) ?? at.set(k, []).get(k)).push(i);
    }
    for (const l of at.values())
      if (l.length > 1) {
        d.set(0, 0, 0);
        for (const i of l) d.add(p.fromBufferAttribute(q, i));
        d.normalize();
        for (const i of l) q.setXYZ(i, d.x, d.y, d.z);
      }
  }
  return g;
}
const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: still,
  }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(24, 1, 0.1, 200);
document.body.prepend(renderer.domElement);
const room = makeRoom(renderer, scene),
  mats = materials(have, { low: ask.has('low') }),
  any = new T.MeshStandardMaterial({ color: '#9a9896', roughness: 0.8 });
for (const m of Object.values(mats)) m.defines.SEE = '';
HDRI.dusk ??= `vec3 s=normalize(vec3(.62,.26,-.74));float k=max(dot(d,s),0.);vec3 c=mix(vec3(1.05,.74,.50),vec3(.20,.50,.74),smoothstep(-.02,.55,d.y));c+=vec3(1.,.62,.28)*(pow(k,6.)*.9+pow(k,300.)*26.);c=mix(c,mix(vec3(.20,.29,.30),vec3(.36,.27,.23),smoothstep(-.1,.5,d.x))*(1.+1.6*pow(max(dot(normalize(d*vec3(1.,-1.,1.)),s),0.),18.)),smoothstep(-.005,-.03,d.y));c+=vec3(1.,.72,.42)*.9*box(d,vec2(-38.,-17.),vec2(.26,.16),.3,.10)+vec3(1.,.8,.6)*.6*box(d,vec2(58.,-15.),vec2(.2,.12),-.3,.08);c+=vec3(.95,.97,1.)*2.4*box(d,vec2(-35.,48.),vec2(.60,.34),.2,.3);`;
// A bright workshop. The upright sides of a cube mirror the floor, so the floor has pools of window light, seams and shade, too.
HDRI.shop ??= `float az=atan(d.x,d.z),up=d.y;vec3 c=mix(vec3(.30,.30,.315),vec3(.42,.43,.46),smoothstep(0.,.9,up));c=mix(c,vec3(.56,.52,.48)*(1.-.45*smoothstep(-.25,-.95,up)),smoothstep(.015,-.015,up));
    c*=1.-.72*smoothstep(.10,.02,abs(up-.045))*(.6+.4*sin(az*5.));if(up>0.){c*=1.-.80*flag(d,-68.,9.,.9);c*=1.-.80*flag(d,12.,7.,.7);c*=1.-.85*flag(d,96.,12.,.9);c*=1.-.7*flag(d,150.,12.,.9);}
    if(up<0.){vec2 g=(mat2(.92,.39,-.39,.92)*d.xz)/max(-up,.02)*1.25,q=abs(fract(g)-.5),i=floor(g);float far_=smoothstep(-.05,-.16,up);c*=1.+far_*((mod(i.x+i.y,2.)-.5)*.34-.45*smoothstep(.46,.49,max(q.x,q.y)));}
    c+=vec3(1.,.985,.96)*6.4*box(d,vec2(-32.,56.),vec2(.60,.42),.15,.07);c+=vec3(.90,.95,1.)*3.0*box(d,vec2(74.,18.),vec2(.24,.62),-.06,.03);c+=vec3(1.,.95,.88)*2.6*box(d,vec2(-92.,18.),vec2(.30,.62),.05,.05);c+=vec3(.93,.97,1.)*1.6*box(d,vec2(40.,24.),vec2(.12,.40),0.,.03);
    c+=vec3(1.,.93,.82)*1.15*box(d,vec2(-44.,-20.),vec2(.20,.20),.35,.10);c+=vec3(1.,.94,.85)*.95*box(d,vec2(-20.,-13.),vec2(.10,.13),.35,.06);c+=vec3(.86,.93,1.)*1.0*box(d,vec2(62.,-16.),vec2(.22,.15),-.3,.09);c+=vec3(1.,.95,.88)*.8*box(d,vec2(112.,-18.),vec2(.24,.16),.2,.09);
    c+=vec3(1.,.95,.88)*1.25*box(d,vec2(-74.,-19.),vec2(.24,.20),.4,.13)*(.55+.45*smoothstep(-.4,-.15,up));c+=vec3(.90,.95,1.)*.9*box(d,vec2(100.,-20.),vec2(.10,.20),-.4,.08);
    c+=vec3(1.)*2.8*box(d,vec2(172.,42.),vec2(.75,.20),0.,.05);c+=vec3(1.,.97,.95)*1.2*box(d,vec2(-150.,-15.),vec2(.3,.16),0.,.08);`;
let shop = null,
  dusk = null;
const light = (n) => {
  room.set('studio');
  if (n !== 'sunset') {
    shop ??= new T.PMREMGenerator(renderer).fromEquirectangular(hdri(renderer, 'shop', 1024).texture).texture;
    scene.environment = shop;
    scene.environmentIntensity = 0.62;
    return n;
  }
  dusk ??= new T.PMREMGenerator(renderer).fromEquirectangular(hdri(renderer, 'dusk', 1024).texture).texture;
  scene.environment = dusk;
  scene.environmentIntensity = 0.85;
  scene.background = new T.Color('#8f8188');
  room.key.color.set('#ffc78a');
  room.key.intensity = 3.4;
  room.rim.color.set('#dfe9ff');
  room.rim.intensity = 1.1;
  return n;
};
const boxes = names.map((kind) => {
  const [, , size, shape] = LIST[kind],
    g = new T.Group(),
    foot = kind !== 'chrome',
    m = new T.Mesh(cube(size, shape, foot), mats[kind] ?? any);
  m.scale.setScalar(1 / size);
  m.position.y = foot ? -0.5 : 0; // the lathe turns round the middle; everything else stands on its origin
  m.castShadow = m.receiveShadow = true;
  m.userData = { kind, seed: 1 + names.indexOf(kind) * 0.37 };
  g.add(m);
  scene.add(g);
  return { kind, g, m, spot: new T.Vector3() };
});
// ---- the stand: steps like in a stadium, so that every cube is seen whole
const stand = new T.Group(),
  gray = new T.MeshStandardMaterial({ color: '#6f6d6c', roughness: 0.92 });
scene.add(stand);
let cols = 8,
  wide = 10,
  high = 6;
const GAP = 1.5,
  RISE = 1.62,
  DEEP = 1.35;
const label = (text) => {
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = 512;
  c.height = 72;
  g.font = '600 42px ui-rounded,"SF Pro Rounded",system-ui,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#f4f1ee';
  g.fillText(text, 256, 38, 500);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return new T.Mesh(
    new T.PlaneGeometry(1.42, 0.2),
    new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }),
  );
};
const signs = names.map((k) => label(LIST[k][0]));
function lay(n) {
  cols = n;
  const rows = ceil(names.length / n);
  wide = n * GAP;
  high = rows * RISE + 0.3;
  stand.clear();
  room.floor.position.y = -RISE - 4;
  for (let r = 0; r < rows; r++) {
    const y = (rows - 1 - r) * RISE,
      z = -(rows - 1 - r) * DEEP,
      deep_ = r === rows - 1 ? RISE + 4 : RISE,
      s = new T.Mesh(new T.BoxGeometry(wide + 0.5, deep_, DEEP + 0.02), gray);
    s.position.set(0, y - deep_ / 2, z);
    s.receiveShadow = s.castShadow = true;
    stand.add(s);
  }
  boxes.forEach((b, i) => {
    const r = (i / n) | 0,
      y = (rows - 1 - r) * RISE;
    b.spot.set(((i % n) - (n - 1) / 2) * GAP, y + 0.5, -(rows - 1 - r) * DEEP + 0.03);
    b.g.position.copy(b.spot);
    signs[i].position.set(b.spot.x, y - 0.19, b.spot.z + DEEP / 2);
    stand.add(signs[i]);
  });
}
const view = { yaw: 0, pitch: 0.2, turn: 0.62, spin: 0, near: 0, tilt: 0 },
  at = new T.Vector3(),
  eye = new T.Vector3(),
  a = new T.Vector3();
let picked = null,
  last = null;
function look() {
  const f = tan((camera.fov * PI) / 360),
    h = high,
    all = max((h * 0.5 + 0.1) / f, (wide * 0.5 + (camera.aspect < 1.15 ? 0.3 : 0.02)) / f / camera.aspect) + 1.6;
  at.set(0, h / 2 - 0.86, (-(ceil(names.length / cols) - 1) * DEEP) / 2);
  eye.set(0, sin(0.24), cos(0.24)).multiplyScalar(all).add(at);
  if (last) {
    const k = view.near * view.near * (3 - 2 * view.near),
      far = ((2.35 * max(1, 0.95 / camera.aspect)) / f) * 0.36;
    a.copy(last.spot);
    const low = camera.aspect < 0.9 ? 0 : 0;
    at.lerp(a.clone().add(new T.Vector3(0, low, 0)), k);
    a.add(new T.Vector3(0, 0.36, 1).normalize().multiplyScalar(far));
    eye.lerp(a, k);
  }
  camera.position.copy(eye);
  camera.lookAt(at);
  camera.updateMatrixWorld();
}
const step = (dt) => {
  clock.value += dt;
  view.near += ((picked ? 1 : 0) - view.near) * (dt ? 1 - exp(-5 * dt) : 1);
  view.turn += view.spin * dt;
  for (const l of signs) {
    l.visible = view.near < 0.98;
    l.material.opacity = max(0, 1 - view.near * 3);
  }
  view.spin *= exp(-3 * dt);
  for (const b of boxes) {
    b.g.rotation.set(b === last ? view.tilt * view.near : 0, -view.turn, 0);
    b.g.position.y = b.spot.y + (b === last ? sin(abs(view.tilt)) * 0.45 * view.near : 0);
  }
  look();
};
const frame_ = () => {
    room.span(max(wide, high) * 0.62 + 1.2, 60);
    room.follow(0, high / 2 - 2.2, -1.5, 2.6);
  },
  fit = (w = innerWidth, h = innerHeight, px = min(devicePixelRatio, 2)) => {
    renderer.setPixelRatio(px);
    renderer.setSize(w, h);
    const bar = still
      ? 0
      : max(0, innerHeight - document.querySelector('#layers').getBoundingClientRect().top + (h > w ? 34 : 0));
    camera.aspect = w / (h - bar);
    if (bar) camera.setViewOffset(w, h - bar, 0, 0, w, h);
    else camera.updateProjectionMatrix();
    const n = camera.aspect > 1.15 ? 8 : camera.aspect > 0.75 ? 6 : 4;
    lay(n);
    frame_();
  };
fit();
light(ask.get('light') ?? 'studio');
// ---- for the helpers: one row a surface: finished from two sides, close by, evening sun, then the layers. crop: its place in the picture.
window.card = async (kinds, crops = [], W = 420) => {
  const views = [
      ['finished', 0.62, 0.3, 1, 0],
      ['other side', 2.5, 0.75, 1, 0],
      ['close', 0.35, 0.25, 0.42, 0],
      ['evening sun', 0.62, 0.3, 1, 0, 'sunset'],
      ['color', 0.62, 0.3, 1, 1],
      ['gloss (black = mirror)', 0.62, 0.3, 1, 2],
      ['relief', 0.62, 0.3, 1, 4],
    ],
    out = document.createElement('canvas'),
    g = out.getContext('2d');
  out.width = W * (views.length + 1);
  out.height = W * kinds.length;
  g.font = '600 17px sans-serif';
  stand.visible = false;
  room.floor.position.y = 0;
  renderer.setPixelRatio(1);
  renderer.setSize(W, W);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
  for (const [i, kind] of kinds.entries()) {
    const b = boxes.find((o) => o.kind === kind);
    for (const o of boxes) o.g.visible = o === b;
    b.g.position.set(0, 0.5, 0);
    b.g.rotation.set(0, 0, 0);
    room.span(1.6, 30);
    if (crops[i]) {
      const im = new Image();
      im.src = crops[i];
      await im.decode();
      g.drawImage(im, 0, i * W, W, W);
    }
    g.fillStyle = '#fff';
    g.fillText('picture: ' + kind, 10, i * W + 24);
    for (const [j, [label, yaw, pitch, near, layer, lit]] of views.entries()) {
      light(lit ?? 'studio');
      room.follow(0, -0.6, 0, 0.6);
      room.span(1.8, 24);
      see.value = layer;
      at.set(0, near < 1 ? 0.72 : 0.47, 0);
      camera.position
        .set(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
        .multiplyScalar(4.4 * near)
        .add(at);
      camera.lookAt(at);
      camera.updateMatrixWorld();
      renderer.render(scene, camera);
      g.drawImage(renderer.domElement, (j + 1) * W, i * W, W, W);
      g.fillText(label, (j + 1) * W + 10, i * W + 24);
    }
  }
  see.value = 0;
  room.floor.position.y = -RISE - 4;
  return out.toDataURL('image/jpeg', 0.92);
};
window.wall = (w = 1920, h = 1080, layer = 0, lit = 'studio') => {
  for (const b of boxes) {
    b.g.visible = true;
  }
  stand.visible = true;
  light(lit);
  see.value = layer;
  fit(w, h, 1);
  step(0);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
};
window.info = () => ({
  missing: names.filter((k) => !have.includes(k)),
  programs: renderer.info.programs.length,
  triangles: renderer.info.render.triangles,
});
// ---- the page
const caption = $('name'),
  where = $('where'),
  back = $('back');
function pick(b) {
  picked = b;
  if (b) {
    last = b;
    view.tilt = 0;
    caption.textContent = LIST[b.kind][0];
    where.textContent = LIST[b.kind][1];
  }
  document.body.classList.toggle('close', !!b);
}
back && (back.onclick = () => pick(null));
const go = (d) => pick(boxes[(boxes.indexOf(picked) + d + boxes.length) % boxes.length]);
$('prev') && ($('prev').onclick = () => go(-1));
$('next') && ($('next').onclick = () => go(1));
for (const b of document.querySelectorAll('[data-see]'))
  b.onclick = () => {
    see.value = +b.dataset.see;
    for (const o of document.querySelectorAll('[data-see]')) o.setAttribute('aria-pressed', o === b);
  };
const sun = $('sun');
if (sun)
  sun.onclick = () => {
    const on = sun.getAttribute('aria-pressed') !== 'true';
    sun.setAttribute('aria-pressed', on);
    light(on ? 'sunset' : 'studio');
    frame_();
  };
const ray = new T.Raycaster(),
  el = renderer.domElement;
let drag = null;
el.addEventListener('pointerdown', (e) => {
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
  el.setPointerCapture(e.pointerId);
  view.spin = 0;
});
el.addEventListener('pointermove', (e) => {
  if (drag?.id !== e.pointerId) return;
  const x = e.clientX - drag.x,
    y = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.far += abs(x) + abs(y);
  view.turn -= x * 0.008;
  view.spin = -x * 0.25;
  if (picked) view.tilt = min(1.2, max(-1.2, view.tilt + y * 0.007));
});
const up = (e) => {
  if (drag?.id !== e.pointerId) return;
  if (drag.far < 7 && e.type === 'pointerup') {
    ray.setFromCamera(new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
    const hit = ray.intersectObjects(boxes.map((b) => b.m))[0];
    pick(hit ? boxes.find((b) => b.m === hit.object) : null);
  }
  drag = null;
};
el.addEventListener('pointerup', up);
el.addEventListener('pointercancel', up);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') pick(null);
  if (e.key === 'ArrowRight') go(1);
  if (e.key === 'ArrowLeft') go(-1);
});
addEventListener('resize', () => fit());
(async () => {
  step(0);
  if (!still) {
    await renderer.compileAsync(scene, camera);
    let t0 = performance.now();
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const loop = (t) => {
      const dt = min(0.05, (t - t0) / 1000);
      t0 = t;
      if (!drag && !calm && !picked) view.turn += sin(t / 5200) * 0.0016;
      step(dt);
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  document.body.classList.add('ready');
})();
