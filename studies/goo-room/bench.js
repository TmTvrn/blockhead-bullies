// One part in the gray room, or the whole room. Built by tool.mjs, which fills in `parts` and `mode`.
import * as T from 'three';
import { makeRoom } from '../hero-v2/room.js';
import { materials } from './kit/materials.js';
import { build } from './kit/put.js';
import { CAMERA, HOLE, LAYOUT, POOL } from './layout.js';
import { parts, one } from 'goo:parts';
const still = new URLSearchParams(location.search).has('still'), renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.05, 200), mats = materials(), box = new T.Box3(), v = new T.Vector3(), size = new T.Vector3(), mid = new T.Vector3();
document.body.append(renderer.domElement); const room = makeRoom(renderer, scene); room.set('studio');
const fit = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
const view = { yaw: 0.6, pitch: 0.25, far: 5 }, running = []; let start = () => {}, stages = null, shown = null;
const look = (yaw, pitch, far) => { const c = Math.cos(pitch); camera.position.set(mid.x + Math.sin(yaw) * c * far, mid.y + Math.sin(pitch) * far, mid.z + Math.cos(yaw) * c * far); camera.lookAt(mid); camera.updateMatrixWorld(); };
if (one) {
  const part = parts[one]; stages = part.info.stages ?? null;
  const show = (options) => { if (shown) scene.remove(shown.root); shown = build(part, mats, options); shown.tick(0); scene.add(shown.root); running[0] = shown; box.setFromObject(shown.root); box.getSize(size); box.getCenter(mid); };
  show(stages ? { stage: stages[0] } : {}); const reach = () => size.length() * 0.5, light = () => { const r = reach() * 1.4; room.span(r, 40); room.follow(mid.x, box.min.y, mid.z, 0.7); room.floor.position.y = box.min.y; };
  view.far = reach() / Math.sin(Math.PI / 12) * 0.95; light(); if (stages) { let i = 0; addEventListener('keydown', (e) => { if (e.code === 'Space') { show({ stage: stages[(i = (i + 1) % stages.length)] }); light(); } }); }
  // The sheet: reference, five views, and every stage.
  window.sheet = async (reference) => {
    const W = 640, H = 480, views = [[0.6, 0.25], [0, 0.05], [Math.PI, 0.1], [Math.PI / 2, 0.1], [0.4, 1.2]], n = 1 + views.length + (stages ? stages.length : 1), out = document.createElement('canvas'), g = out.getContext('2d'); out.width = W * 3; out.height = H * Math.ceil(n / 3); g.fillStyle = '#7b7a79'; g.fillRect(0, 0, out.width, out.height); g.font = '20px sans-serif';
    renderer.setPixelRatio(1); renderer.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix(); let i = 0;
    const put = (name, draw) => { const x = (i % 3) * W, y = Math.floor(i / 3) * H; draw(x, y); g.fillStyle = '#fff'; g.fillText(name, x + 12, y + 28); i++; }, shoot = () => { renderer.render(scene, camera); return renderer.domElement; };
    if (reference) { const im = new Image(); im.src = reference; await im.decode(); put('picture', (x, y) => { const k = Math.min(W / im.width, H / im.height); g.drawImage(im, x + (W - im.width * k) / 2, y + (H - im.height * k) / 2, im.width * k, im.height * k); }); } else put('no picture', () => {});
    const far = () => reach() / Math.sin(Math.PI / 12) * 0.95; ['three-quarter', 'front', 'back', 'side', 'top'].forEach((name, j) => put(name, (x, y) => { look(...views[j], far()); g.drawImage(shoot(), x, y); }));
    if (stages) for (const s of stages) { show({ stage: s }); light(); put('stage ' + s, (x, y) => { look(0.6, 0.3, far()); g.drawImage(shoot(), x, y); }); } else put('close', (x, y) => { look(0.5, 0.35, far() * 0.42); g.drawImage(shoot(), x, y); });
    return out.toDataURL('image/jpeg', 0.88);
  };
} else {
  const plain = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.7 }), shape = new T.Shape([[-30, -30], [30, -30], [30, 12], [-30, 12]].map(([x, y]) => new T.Vector2(x, y))), put = (o) => { o.receiveShadow = true; scene.add(o); return o; };
  shape.holes.push(new T.Path(HOLE.map(([x, z]) => new T.Vector2(x, z)))); const floor = put(new T.Mesh(new T.ShapeGeometry(shape), mats.floor)); floor.geometry.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(floor.geometry.attributes.position.count), 1)); floor.rotation.x = Math.PI / 2; floor.scale.y = 1; mats.floor.side = T.DoubleSide;
  if (parts['floor-cut']) floor.position.y = -0.02; const pool = put(new T.Mesh(new T.PlaneGeometry(26, 26), mats.slime)); pool.geometry.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(4), 1)); pool.rotation.x = -Math.PI / 2; pool.position.set(3, POOL, -8); pool.visible = !parts['pool-surface'];
  for (const l of LAYOUT) { const p = parts[l.id], g = new T.Group(); g.position.set(...l.at); g.rotation.y = l.turn; scene.add(g); if (p) { const b = build(p, mats, p.info.stages ? { stage: p.info.stages[0] } : {}); g.add(b.root); running.push(b); } else { const m = new T.Mesh(new T.BoxGeometry(...l.box), plain(new T.Color().setHSL((l.team.startsWith('GPT') ? 0.2 : 0.7) + +l.team.slice(-1) * 0.025, 0.4, 0.3 + +l.team.slice(-1) * 0.06))); m.position.y = /top|mouth/.test(l.origin ?? '') ? -l.box[1] / 2 : /outlet|wheel|room/.test(l.origin ?? '') ? 0 : l.box[1] / 2; if (l.id !== 'melted-rim' && !l.waits) g.add(m); } }
  room.span(14, 60); room.follow(0, 0, -9, 0.4); room.floor.visible = false;
  // The light of the picture: blue haze, one cool lamp high up at the back, the slime shining from below.
  scene.background = new T.Color('#39405c'); scene.fog = new T.FogExp2('#454d6e', 0.028); scene.environmentIntensity = 0.42; room.key.intensity *= 0.55; room.key.color.set('#dfe6ff');
  const lamp = (c, k, x, y, z, far) => { const l = new T.PointLight(c, k, far, 1.7); l.position.set(x, y, z); scene.add(l); return l; }; lamp('#b4ff14', 24, 2.6, POOL + 0.5, -7, 7); lamp('#b4ff14', 22, -4, 3.4, -11.8, 8); lamp('#cfdcff', 230, 0.3, 11.5, -10, 32); lamp('#c9a4ff', 14, 5, 4, -6, 14);
  const stand = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 2.8, 48), mats.violet); stand.geometry.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(stand.geometry.attributes.position.count), 1)); stand.position.set(-5.37, 1.36, -8.5); if (!parts['dome-stand']) scene.add(stand); mid.set(0, 1.5, -9); view.far = 24;
  start = () => { camera.fov = CAMERA.fov; camera.updateProjectionMatrix(); camera.position.set(...CAMERA.eye); camera.rotation.set(CAMERA.pitch, 0, 0); camera.updateMatrixWorld(); }; let free = false; addEventListener('pointerdown', () => { if (!free) { free = true; start = () => {}; } });
  window.sheet = async () => { renderer.setPixelRatio(1); renderer.setSize(1536, 1024); camera.aspect = 1.5; camera.updateProjectionMatrix(); start(); renderer.render(scene, camera); return renderer.domElement.toDataURL('image/jpeg', 0.9); };
}
let from = null; addEventListener('pointerdown', (e) => (from = [e.clientX, e.clientY])); addEventListener('pointerup', () => (from = null)); addEventListener('pointermove', (e) => { if (from) { view.yaw -= (e.clientX - from[0]) * 0.008; view.pitch = Math.max(-1.4, Math.min(1.5, view.pitch + (e.clientY - from[1]) * 0.006)); from = [e.clientX, e.clientY]; } }); addEventListener('wheel', (e) => (view.far *= Math.exp(e.deltaY * 0.001)));
const frame = (t) => { for (const r of running) r.tick(t / 1000); look(view.yaw, view.pitch, view.far); start(); renderer.render(scene, camera); if (!still) requestAnimationFrame(frame); }; frame(0); document.body.classList.add('ready');
