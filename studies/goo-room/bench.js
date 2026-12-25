// One part in the gray room, or the whole room. Built by tool.mjs, which fills in `parts` and `mode`.
import * as T from 'three';
import { makeRoom } from '../hero-v2/room.js';
import { materials } from 'goo:materials';
import { build } from './kit/put.js';
import { CAMERA, LAYOUT } from 'goo:layout';
import { world } from 'goo:world';
import { cast } from 'goo:cast';
import { clock } from '../materials/index.js';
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
  const plain = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.7 });
  world({ T, scene, room, mats, parts, renderer });
  // One entry may stand in several places (`copies`): each with its own place, turn, lean, size and stage.
  let twins = 1;
  for (const l of LAYOUT) for (const c of l.copies ?? [l]) {
    const p = parts[l.id], g = new T.Group(), n = +l.team.slice(-1); g.position.set(...c.at); g.rotation.set(c.lean ?? 0, c.turn ?? 0, 0, 'YXZ'); g.scale.setScalar(c.size ?? 1); scene.add(g);
    if (p) { const b = build(p, mats, p.info.stages ? { stage: c.stage ?? p.info.stages[0] } : {}); b.root.traverse((o) => { if (o.isMesh) o.userData.seed = twins; }); twins++; g.add(b.root); running.push(b); continue; }
    if (l.waits || l.room || l.id === 'melted-rim') continue;
    const m = new T.Mesh(new T.BoxGeometry(...l.box), plain(new T.Color().setHSL((l.team.startsWith('GPT') ? 0.2 : 0.7) + n * 0.025, 0.4, 0.3 + n * 0.06))); m.position.y = /top|mouth/.test(l.origin ?? '') ? -l.box[1] / 2 : /outlet|wheel|room|hub/.test(l.origin ?? '') ? 0 : l.box[1] / 2; g.add(m);
  }
  if (cast) running.push({ tick: cast({ T, scene, renderer, camera, still }) });
  mid.set(...(CAMERA.middle ?? [0, 1.5, -9])); view.far = CAMERA.far ?? 24;
  // The picture may be a cut-out of a taller one: `shift` moves it up without tilting anything.
  const lens = (k) => { camera.projectionMatrix.elements[9] = -k; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); };
  start = () => { camera.fov = CAMERA.fov; camera.updateProjectionMatrix(); camera.position.set(...CAMERA.eye); camera.rotation.set(CAMERA.pitch, 0, 0); camera.updateMatrixWorld(); lens(CAMERA.shift ?? 0); }; let free = false; addEventListener('pointerdown', () => { if (!free) { free = true; start = () => {}; lens(0); } });
  window.sheet = async () => { renderer.setPixelRatio(1); renderer.setSize(1536, 1024); camera.aspect = 1.5; camera.updateProjectionMatrix(); start(); for (let i = 1; i < (cast ? 50 : 9); i++) for (const r of running) r.tick(i / 60); start(); renderer.render(scene, camera); return renderer.domElement.toDataURL('image/jpeg', 0.9); };
}
let from = null; addEventListener('pointerdown', (e) => (from = [e.clientX, e.clientY])); addEventListener('pointerup', () => (from = null)); addEventListener('pointermove', (e) => { if (from) { view.yaw -= (e.clientX - from[0]) * 0.008; view.pitch = Math.max(-1.4, Math.min(1.5, view.pitch + (e.clientY - from[1]) * 0.006)); from = [e.clientX, e.clientY]; } }); addEventListener('wheel', (e) => (view.far *= Math.exp(e.deltaY * 0.001)));
const frame = (t) => { clock.value = t / 1000; for (const r of running) r.tick(t / 1000); look(view.yaw, view.pitch, view.far); start(); renderer.render(scene, camera); if (!still) requestAnimationFrame(frame); }; frame(0); document.body.classList.add('ready');
