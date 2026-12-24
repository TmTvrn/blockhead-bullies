// The acting, on the real parts in plain paint, driven by the real moves. No skins: this is about shapes and time.
//   go.strip('jump', {n, cols})   one act as a contact sheet;  go.scripts lists them;  go.pose('sceneB') a still
import * as T from 'three';
import { makeRoom } from '../room.js';
import { plain } from '../paint.js';
import { makeBody, REST } from '../body.js';
import { makeHands } from '../hands.js';
import { makeHorn } from '../horn.js';
import { makeFace } from '../face.js';
import { makeMoves } from '../moves.js';
import { makePlace } from '../place.js';
import { makeActing, SCALE } from '../acting.js';

const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new T.Scene(), camera = new T.PerspectiveCamera(22, 1, 0.1, 200);
renderer.setSize(innerWidth, innerHeight); document.body.append(renderer.domElement);
const room = makeRoom(renderer, scene);
room.key.shadow.mapSize.set(1024, 1024); room.span(2.6, 14);
const root = new T.Group(), node = {};
root.scale.setScalar(SCALE); scene.add(root);
for (const n of ['body', 'head', 'bootL', 'bootR', 'handL', 'handR', 'coil']) root.add((node[n] = new T.Group()));
const B = makeBody(), H = makeHands(), horn = makeHorn(), face = makeFace();
plain.steel.anisotropy = 0;
for (const p of [...B.parts, ...H.parts, ...horn.parts, ...face.parts]) {
  const o = p.mesh ?? new T.Mesh(p.geometry, plain[p.kind]), k = p.side > 0 ? 'L' : 'R';
  o.name = p.name ?? p.kind; if (!p.mesh) o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  node[p.node === 'boot' || p.node === 'hand' ? p.node + k : p.node].add(o);
}
H.hands.forEach((h) => h.bind(h.side > 0 ? node.handL : node.handR));
const rig = { nodes: { root, ...node }, hands: H.hands, face, REST, horn: {}, wind() { node.body.updateMatrix(); node.head.updateMatrix(); B.wind(node.body.matrix, node.head.matrix); } };
const place = makePlace(), moves = makeMoves(place); let acting = makeActing(rig, location.search.includes('calm')), DT = 1 / 60;
// Just enough of the room to see what he holds on to.
const grey = new T.MeshStandardMaterial({ color: '#8f8d8b', roughness: 0.8 }), props = new T.Group(); scene.add(props);
const prop = (g, x, y, z, m = grey) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = o.castShadow = true; props.add(o); return o; };
const blocks = place.blocks.map((b) => prop(new T.BoxGeometry(b.w, b.top, b.d), b.x, b.top / 2, b.z));
prop(new T.TorusGeometry(0.16, 0.05, 8, 20), place.hook.x, place.hook.y, place.hook.z);
for (const p of place.gate.posts) prop(new T.CylinderGeometry(0.08, 0.08, p.y, 12), p.x, p.y / 2, p.z);
const dolls = place.dummies.map((d) => prop(new T.CylinderGeometry(d.r, d.r, d.h, 16).translate(0, d.h / 2, 0), d.x, d.y, d.z, new T.MeshBasicMaterial({ color: '#555', wireframe: true })));
const step = (dt, want) => {
  const { me } = moves; moves.tick(dt, want); acting.tick(me, dt); acting.pose(me); root.updateMatrixWorld(true);
  horn.tick(dt, node.head.matrixWorld, rig.horn); place.dummies.forEach((d, i) => dolls[i].position.set(d.x, d.y, d.z));
};
const hook = place.hook, gate = place.gate, near = (o, d, yaw) => ({ x: o.x - Math.sin(yaw) * d, z: o.z - Math.cos(yaw) * d, yaw });
const N = 1 / 60, at = (t, a) => Math.abs(t - a) < N / 2, run = { x: 0, z: 1 }, no = {};
// from: where he starts; each(t): what the player does; view: camera yaw against his facing; a: first picture, b: last one.
const S = {
  walk: { a: 0, b: 0.4, view: 1.35, each: () => ({ x: 0, z: 0.35 }) },
  start: { a: 0, b: 0.4, view: 1.35, each: () => run },
  run: { a: 0.8, b: 1.036, view: 1.57, n: 12, each: () => run },
  runFront: { a: 0.8, b: 1.036, view: 0.45, n: 12, each: () => run },
  runBack: { a: 0.8, b: 1.036, view: 2.7, n: 12, each: () => run },
  stop: { a: 0.68, b: 1.5, view: 1.35, each: (t) => (t < 0.7 ? run : no) },
  turn: { a: 0.68, b: 1.1, view: 0.6, fix: 1, each: (t) => (t < 0.7 ? run : { x: -1, z: 0.1 }) },
  back: { a: 0.68, b: 1.2, view: 1.2, fix: 1, each: (t) => (t < 0.7 ? run : { x: 0, z: -1 }) },
  jump: { a: 0.08, b: 1.05, view: 0.9, each: (t) => (at(t, 0.1) && moves.press.jump(), at(t, 0.45) && moves.release.jump(), no) },
  runJump: { a: 0.6, b: 1.6, view: 1.3, each: (t) => (at(t, 0.65) && moves.press.jump(), at(t, 1) && moves.release.jump(), run) },
  handUp: { a: 0.35, b: 1.5, view: 0.7, each: (t) => (at(t, 0.1) && moves.press.jump(), at(t, 0.3) && moves.release.jump(), at(t, 0.42) && moves.press.jump(), no) },
  punch: { a: 0.08, b: 0.75, n: 12, far: 8.5, view: 1.0, each: (t) => (at(t, 0.1) && (moves.press.hands(), moves.release.hands()), no) },
  double: { a: 0.7, b: 1.4, n: 12, far: 9, view: 1.2, each: (t) => ([0.1, 0.42, 0.74].some((x) => at(t, x)) && (moves.press.hands(), moves.release.hands()), no) },
  punchRun: { a: 0.6, b: 1.2, view: 1.2, each: (t) => (at(t, 0.62) && (moves.press.hands(), moves.release.hands()), run) },
  clap: { a: 0.08, b: 0.75, view: 0.7, each: (t) => (at(t, 0.1) && moves.press.clap(), no) },
  charged: { a: 0.08, b: 1.3, view: 0.7, from: () => near(place.dummies[2], 1.7, 0), each: (t) => (at(t, 0.1) && moves.press.clap(), at(t, 0.8) && (moves.press.hands(), moves.release.hands()), no) },
  hook: { a: 0.05, b: 1.4, n: 12, view: 1.45, far: 17, up: 2.4, from: () => near(hook, 5, 0.3), each: (t) => (at(t, 0.05) && moves.press.jump(), at(t, 0.2) && moves.release.jump(), at(t, 0.3) && moves.press.hands(), at(t, 1.12) && moves.release.hands(), t < 0.4 ? { x: 0.3, z: 0.95 } : { x: 0.3, z: 0.95 }) },
  carry: { a: 0.08, b: 1.0, view: 0.7, from: () => near(place.dummies[1], 1.5, 0), each: (t) => (at(t, 0.1) && moves.press.clap(), t > 0.5 ? run : no) },
  throw: { a: 0.6, b: 1.2, view: 1.2, from: () => near(place.dummies[1], 1.5, 0), each: (t) => (at(t, 0.1) && moves.press.clap(), at(t, 0.65) && (moves.press.hands(), moves.release.hands()), no) },
  ledge: { blocks: 1, a: 0.15, b: 1.3, n: 12, view: 2.3, far: 10, from: () => ({ x: 1.6, z: -8.2, yaw: Math.PI }), each: (t) => (at(t, 0.05) && moves.press.jump(), at(t, 0.35) && moves.release.jump(), at(t, 0.95) && (moves.press.jump(), moves.release.jump()), t < 0.6 ? { x: 0, z: -1 } : no) },
  sling: { a: 0.1, b: 1.5, view: 1.2, far: 10, from: () => ({ x: gate.x - Math.sin(gate.yaw) * 0.6, z: gate.z - Math.cos(gate.yaw) * 0.6, yaw: gate.yaw }), each: (t) => (at(t, 0.1) && moves.press.hands(), at(t, 0.95) && moves.release.hands(), no) },
  drop: { blocks: 0, a: 0.4, b: 1.5, view: 0.8, far: 9, from: () => ({ x: 3, y: 7, z: 2, yaw: 0 }), each: () => no },
};
const shots = document.createElement('canvas'), pen = shots.getContext('2d');
function frame(x, y, z, yaw, pitch, far, up = 0.78) {
  const c = Math.cos(pitch); camera.position.set(x + Math.sin(yaw) * c * far, y + up + Math.sin(pitch) * far, z + Math.cos(yaw) * c * far); camera.lookAt(x, y + up, z);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); room.follow(x, y, z, SCALE); face.glints(camera); renderer.render(scene, camera);
}
function cells(n, cols) { shots.width = innerWidth * cols; shots.height = innerHeight * Math.ceil(n / cols); pen.font = '13px sans-serif'; }
const cell = (i, cols, label) => { const x = (i % cols) * innerWidth, y = Math.floor(i / cols) * innerHeight; pen.drawImage(renderer.domElement, x, y); pen.fillStyle = '#fff'; pen.fillText(label, x + 6, y + 15); };
const go = (window.go = { moves, get acting() { return acting; }, calm(on) { acting = makeActing(rig, on); }, rig, root, node, camera, scene, face, scripts: Object.keys(S), T,
  shot: null,
  strip(name, { n, cols = 5, view, far, pitch = 0.1, a, b } = {}) {
    const o = S[name]; blocks.forEach((b) => (b.visible = !!o.blocks)); n ??= o.n ?? 10; if (n % cols && n === 12) cols = 6;
    moves.reset(); const h = moves.stage.hero;
    if (o.from) { const f = o.from(); h.x = f.x; h.z = f.z; h.y = f.y ?? 0; h.yaw = f.yaw; if (f.y) h.state = 'air'; }
    for (let i = 0; i < 12; i++) step(1 / 60, no);
    if (o.from?.().y) Object.assign(h, { y: o.from().y, vy: 0 });
    cells(n, cols); a ??= o.a; b ??= o.b; let i = 0, t = 0, yaw = null, log = [];
    while (i < n) {
      if (t >= a + ((b - a) * i) / (n - 1) - 1e-6) {
        const { me } = moves, Y = (yaw ??= me.turn);
        frame(me.x, me.y * 0.75, me.z, Y + (view ?? o.view), pitch, far ?? o.far ?? 6.6, o.up ?? (o.far ? 1.1 : 0.9));
        cell(i++, cols, `${name} ${t.toFixed(2)} ${me.act}`); if (i > n - 1) break;
      }
      step(DT, o.each(t)); t += DT;
    }
    go.shot = () => shots.toDataURL('image/png');
  },
  idle(name, { n = 10, cols = 5, len = 3, view = 0.4 } = {}) {
    root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); acting.still(null); for (let i = 0; i < 60; i++) acting.idle(DT);
    if (name) acting.fidget(name); cells(n, cols); let t = 0;
    for (let i = 0; i < n; i++) { while (t < (len * i) / (n - 1)) { acting.idle(DT); root.updateMatrixWorld(true); horn.tick(DT, node.head.matrixWorld, rig.horn); t += DT; } frame(0, 0, 0, view, 0.05, 6.6, 0.9); cell(i, cols, `${name} ${t.toFixed(2)}`); }
    go.shot = () => shots.toDataURL('image/png');
  },
  stills(list) {
    cells(list.length, Math.min(4, list.length)); root.position.set(0, 0, 0); root.rotation.set(0, 0, 0);
    list.forEach(([name, yaw, pitch = 0.05, far = 6.6], i) => { acting.still(name); for (let k = 0; k < 90; k++) { acting.idle(DT); root.updateMatrixWorld(true); horn.tick(DT, node.head.matrixWorld, rig.horn); } frame(0, 0, 0, yaw, pitch, far, 0.95); cell(i, 4, `${name} ${yaw}`); });
    go.shot = () => shots.toDataURL('image/png');
  },
  // Numbers over time, to see springs settle and boots stay put.
  trace(name, read, every = 3, DT = 1 / 60) { const o = S[name], r = []; moves.reset(); let t = 0; for (let i = 0; t < o.b + 1.2; i++, t += DT) { step(DT, o.each(t)); if (i % every === 0) r.push(read(acting, moves.me, node, t)); } return r; },
});
step(DT, no); frame(0, 0, 0, 0.5, 0.1, 6.6); document.body.classList.add('ready');
if (!location.search.includes('still')) {
  const keys = new Set(), on = { Space: 'jump', KeyJ: 'hands', KeyK: 'clap' }; let last = performance.now();
  addEventListener('keydown', (e) => { if (!e.repeat) { keys.add(e.code); if (on[e.code]) moves.press[on[e.code]](); } });
  addEventListener('keyup', (e) => { keys.delete(e.code); if (on[e.code]) moves.release[on[e.code]](); });
  requestAnimationFrame(function draw(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt, { x: keys.has('KeyD') - keys.has('KeyA'), z: keys.has('KeyS') - keys.has('KeyW') }); const { me } = moves; frame(me.x, me.y * 0.6, me.z, 0.5, 0.25, 9); requestAnimationFrame(draw); });
}
