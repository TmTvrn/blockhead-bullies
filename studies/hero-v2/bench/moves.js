// A stick figure in the training room: WASD, Space, J hands, K clap, R. go.play(script) draws a whole move as a strobe.
import * as T from 'three';
import { makeMoves } from '../moves.js';
import { makePlace } from '../place.js';
const place = makePlace(),
  moves = makeMoves(place),
  { me } = moves;
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 200);
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
scene.background = new T.Color('#8b8a89');
scene.add(new T.HemisphereLight('#fff', '#667', 3), new T.GridHelper(place.rim * 2, 32, '#777', '#7f7e7d'));
const mat = (c, o = 1) => new T.MeshLambertMaterial({ color: c, transparent: o < 1, opacity: o }),
  ball = new T.SphereGeometry(1, 16, 12),
  can = new T.CylinderGeometry(1, 1, 1, 20);
const put = (g, m, [x, y, z], [a, b, c], to = scene) => {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.scale.set(a, b, c);
  to.add(o);
  return o;
};
for (const b of place.blocks) put(new T.BoxGeometry(), mat('#a9a7a4'), [b.x, b.top / 2, b.z], [b.w, b.top, b.d]);
for (const p of place.gate.posts) put(can, mat('#ff2988'), [p.x, p.y / 2, p.z], [0.09, p.y, 0.09]);
const { hook } = place,
  chain = new T.Group();
chain.position.set(hook.x, hook.top, hook.z);
scene.add(chain);
put(can, mat('#333'), [0, (hook.y - hook.top) / 2, 0], [0.04, hook.top - hook.y, 0.04], chain);
put(new T.TorusGeometry(0.25, 0.06, 8, 20, 4.4), mat('#ffb400'), [0, hook.y - hook.top - 0.2, 0], [1, 1, 1], chain);
const dolls = place.dummies.map((d) => {
  const g = new T.Group();
  scene.add(g);
  put(can, mat({ post: '#4b7bd8', light: '#f2c21c', heavy: '#c33' }[d.name]), [0, d.h / 2, 0], [d.r, d.h, d.r], g);
  put(ball, mat('#111'), [0, d.h * 0.75, d.r], [0.09, 0.09, 0.09], g);
  return g;
});
const pink = mat('#ff2988'),
  ink = mat('#17161a'),
  white = mat('#f6f1ea'),
  line = new T.LineBasicMaterial({ color: '#ff2988' });
function figure(to) {
  const g = new T.Group(),
    hands = [0, 1].map(() => put(ball, white, [0, 0, 0], [0.2, 0.2, 0.2], to)),
    yarn = new T.Line(
      new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)),
      line,
    );
  yarn.frustumCulled = false;
  to.add(g, yarn);
  put(ball, ink, [0, 1.12, 0], [0.36, 0.33, 0.36], g);
  put(ball, pink, [0, 0.62, 0], [0.22, 0.2, 0.22], g);
  put(ball, white, [0, 1.15, 0.3], [0.2, 0.12, 0.1], g);
  const boots = [-1, 1].map((d) => put(ball, ink, [d * 0.2, 0.12, 0.05], [0.14, 0.12, 0.22], g));
  return () => {
    g.position.set(me.x, me.y, me.z);
    g.rotation.y = me.turn;
    boots.forEach((b, i) => {
      const a = me.step + i * Math.PI;
      b.position.z = 0.05 + 0.25 * me.run * Math.sin(a);
      b.position.y = 0.12 + (me.air ? 0.1 : 0.14 * me.run * Math.max(0, Math.cos(a)));
    });
    const p = yarn.geometry.attributes.position;
    me.fists.forEach((f, i) => {
      hands[i].position.set(f.x, f.y, f.z);
      hands[i].scale.setScalar(0.17 + 0.07 * f.power);
      p.setXYZ(i * 2, f.x, f.y, f.z);
    });
    p.setXYZ(1, me.x, me.y + 0.7, me.z);
    p.needsUpdate = true;
  };
}
const him = figure(scene),
  trail = new T.Group();
scene.add(trail);
const pose = () => {
  him();
  chain.rotation.set(-hook.lean.z, 0, hook.lean.x);
  place.dummies.forEach((d, i) => {
    const g = dolls[i];
    g.position.set(d.x, d.y, d.z);
    g.rotation.set(d.wobble.z, d.yaw, -d.wobble.x, 'YXZ');
    if (d.roll) g.rotation.set(d.roll, d.out, 0, 'YXZ');
  });
};
const keys = new Set(),
  want = { x: 0, z: 0 },
  eye = new T.Vector3();
let still = location.search.includes('still');
const on = { Space: ['jump'], KeyJ: ['hands'], KeyK: ['clap'] };
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  keys.add(e.code);
  if (on[e.code]) moves.press[on[e.code]]();
  if (e.code === 'KeyR') moves.reset();
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (on[e.code]) moves.release[on[e.code]]();
});
const look = () => {
  const c = moves.camera;
  camera.position.copy(c.eye(eye));
  camera.lookAt(c.x + Math.sin(me.t * 61) * me.kick * 0.16, c.y, c.z);
};
const go = (window.go = {
  me,
  moves,
  place,
  shot() {
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
  },
  // each(me, i) presses and steers at 120 Hz. A ghost every `gap` seconds.
  play(each, time = 3, gap = 0.09, from = [0, 3, 24, 0, 2, -6]) {
    moves.reset();
    for (let i = 0; i < time * 120; i++) {
      moves.tick(1 / 120, each(me, i) ?? {});
      if (i % Math.round(gap * 120) === 0) figure(trail)();
    }
    pose();
    camera.position.set(...from.slice(0, 3));
    camera.lookAt(...from.slice(3));
    return me.act;
  },
});
pose();
look();
go.shot();
document.body.classList.add('ready');
let last = performance.now();
if (!still)
  requestAnimationFrame(function draw(now) {
    want.x = keys.has('KeyD') - keys.has('KeyA');
    want.z = keys.has('KeyS') - keys.has('KeyW');
    moves.tick(Math.min(0.05, (now - last) / 1000), want);
    last = now;
    pose();
    look();
    renderer.render(scene, camera);
    requestAnimationFrame(draw);
  });
