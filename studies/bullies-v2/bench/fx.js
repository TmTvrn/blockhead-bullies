// Every effect on a dummy in the gray room. go.act('swish', { ... }) picks one, go.run(s) lets time pass, go.set moves the camera, go.shot() pictures.
import * as T from 'three';
import { makeRoom } from '../../hero-v2/room.js';
import { PLAIN, SCALE } from '../rig.js';
import { Board, cog } from '../kit/solid.js';
import { makeFx } from '../fx/fx.js';
const q = new URLSearchParams(location.search),
  renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(24, innerWidth / innerHeight, 0.05, 100);
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
const room = makeRoom(renderer, scene);
room.set(q.get('room') ?? 'studio');
const fx = makeFx(scene),
  view = { yaw: 0.6, pitch: 0.14, far: 7, y: 1.2, x: 0 },
  set = new T.Group();
scene.add(set);
fx.size(innerHeight);
const cast = (draw, kind, parent) => {
  const b = new Board();
  draw(b);
  const m = new T.Mesh(b.take('x', kind).geometry, PLAIN[kind]);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};
const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
function wheel(parent, r, teeth) {
  // lies in y/z, turns about x
  const g = group(parent),
    flat = group(g);
  flat.rotation.y = Math.PI / 2;
  const line = [];
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * 2 * Math.PI,
      w = (2 * Math.PI) / teeth;
    for (const [k, l] of [
      [0, 0.78],
      [0.5, 1],
      [0.62, 0.99],
      [0.72, 0.79],
    ])
      line.push([Math.cos(a + k * w) * r * l, Math.sin(a + k * w) * r * l]);
  }
  cast((b) => b.plate(line, -0.09, 0.09, { bevel: 0.03 }), 'yellow', flat);
  cast(
    (b) =>
      b.turned(
        [
          [0, -0.16],
          [r * 0.62, -0.16, 1],
          [r * 0.62, 0.16, 1],
          [0, 0.16],
        ],
        40,
        { at: new T.Matrix4().makeRotationX(Math.PI / 2) },
      ),
    'black',
    flat,
  );
  cast(
    (b) =>
      b.turned(
        [
          [0, -0.2],
          [r * 0.48, -0.2, 1],
          [r * 0.48, 0.2, 1],
          [0, 0.2],
        ],
        40,
        { at: new T.Matrix4().makeRotationX(Math.PI / 2) },
      ),
    'red',
    flat,
  );
  return g;
}
let state = {},
  each = null,
  acts = [];
const DEMO = {
  swish(o) {
    const s = group(set);
    s.scale.setScalar(SCALE);
    const body = group(s, 0, 2.9, 0);
    body.rotation.set(0, o.turn ?? 0, 0);
    cast(
      (b) => {
        b.box(0, 0, 0, 1.7, 1.9, 1.7, { bevel: 0.07 });
      },
      'red',
      body,
    );
    cast((b) => b.box(0, 1.8, 0, 1.6, 1.5, 1.6, { bevel: 0.07 }), 'yellow', body);
    cast((b) => b.box(0, 0, 0, 3.6, 0.5, 0.5, { bevel: 0.05 }), 'blue', body);
    const L = group(body, 2.05, 0, 0),
      R = group(body, -2.05, 0, 0);
    L.rotation.z = -0.12;
    R.rotation.z = 0.12;
    const l = wheel(L, 1.75, 9),
      r = wheel(R, 1.75, 9),
      a = fx.attach('swish', l, { r: 1.75, teeth: 9 }),
      b = fx.attach('swish', r, { r: 1.75, teeth: 9 });
    acts.push(a, b);
    state = { spin: 32, ...o };
    each = (dt) => {
      a.spin = b.spin = state.spin;
      l.rotation.x += a.turn(state.spin, dt);
      r.rotation.x += b.turn(state.spin, dt);
    };
  },
  dash(o) {
    const s = group(set, 0, 1.1, 0);
    s.scale.setScalar(SCALE);
    cast((b) => b.box(0, 0, 0, 1.7, 1.9, 1.7, { bevel: 0.07 }), 'red', s);
    const h = fx.attach('dash', s, { r: 1.1, h: 1.1 });
    acts.push(h);
    let t = 0;
    state = { speed: 12, ...o };
    each = (dt) => {
      t += dt;
      h.power = 1;
      s.position.x = -3.4 + ((t * state.speed) % 6.8);
    };
  },
  slash(o) {
    cast((b) => b.box(0, 1, 0, 0.5, 1.6, 0.5, { bevel: 0.04 }), 'blue', set);
    let t = 9;
    each = (dt) => {
      if ((t += dt) > 0.7) {
        t = 0;
        fx.emit('slash', { y: 1.2, dir: [0, 0, 1], axis: [0.35, 1, 0], ...o });
      }
    };
  },
  grind(o) {
    const s = group(set);
    s.scale.setScalar(SCALE);
    const arm = group(s, 0, 1.72, 0),
      w = wheel(arm, 1.75, 9),
      a = fx.attach('swish', w, { r: 1.75, teeth: 9 }),
      h = fx.attach('grind', arm, { at: [0, -1.68, 0], dir: [0, 0.3, -1] });
    acts.push(a, h);
    each = (dt) => {
      a.spin = 40;
      h.power = o.power ?? 1;
      w.rotation.x += a.turn(40, dt);
    };
  },
  sparks(o) {
    let t = 9;
    each = (dt) => {
      if ((t += dt) > 0.8) {
        t = 0;
        fx.emit('sparks', { y: 1, dir: [1, 0.6, 0], n: 26, ...o });
      }
    };
  },
  fuse(o) {
    const s = group(set);
    s.scale.setScalar(SCALE);
    const b0 = group(s, 0, 1.7, 0);
    cast(
      (b) =>
        b.turned(
          [
            [0, -1.7],
            [0.9, -1.45, 0],
            [1.6, -0.6, 0],
            [1.6, 0.6, 0],
            [0.9, 1.45, 0],
            [0, 1.6],
          ],
          28,
        ),
      'red',
      b0,
    );
    cast(
      (b) =>
        b.hose(
          [
            [0, 1.5, 0],
            [0, 2.0, 0],
            [0.35, 2.45, 0],
            [0.8, 2.5, 0],
          ],
          0.12,
          12,
        ),
      'black',
      b0,
    );
    const h = fx.attach('fuse', b0, { at: [0.85, 2.52, 0], r: 0.36 });
    acts.push(h);
    state = { burn: 0.6, sway: 0, ...o };
    each = () => {
      h.burn = state.burn;
      s.position.x = Math.sin(fx.time * 3) * state.sway;
    };
  },
  blast(o) {
    if (o.body) {
      cast((b) => b.box(0.9, 0.6, 0.2, 0.7, 1.2, 0.7, { bevel: 0.04 }), 'blue', set);
    }
    let t = 9;
    each = (dt) => {
      if ((t += dt) > 2.6) {
        t = 0;
        fx.emit('blast', { y: 0.8, ...o });
      }
    };
  },
  puff(o) {
    cast((b) => b.box(0, 0.4, -0.2, 0.6, 0.8, 0.6, { bevel: 0.04 }), 'blue', set);
    let t = 9;
    each = (dt) => {
      if ((t += dt) > 0.9) {
        t = 0;
        fx.emit('puff', { x: 0.1, z: 0.25, ...o });
      }
    };
  },
  slam(o) {
    const w = cast((b) => b.box(0, 0.35, 0, 0.8, 0.7, 0.8, { bevel: 0.05 }), 'blue', set);
    let t = 9;
    each = (dt) => {
      if ((t += dt) > 1.6) {
        t = 0;
        fx.emit('slam', o);
      }
      w.position.y = 0;
    };
  },
  clink(o) {
    cast((b) => b.box(0, 1, 0, 1, 1.6, 1, { bevel: 0.05 }), 'red', set);
    let t = 9;
    each = (dt) => {
      if ((t += dt) > 0.6) {
        t = 0;
        fx.emit('clink', { x: 0, y: 1.3, z: 0.52, dir: [0, 0.2, 1], ...o });
        fx.emit('chips', { x: 0, y: 1.3, z: 0.55, dir: [0, 0.2, 1], colors: ['red', 'yellow'] });
      }
    };
  },
  lamp(o) {
    const s = group(set, 0, 1.6, 0);
    s.scale.setScalar(SCALE);
    s.rotation.set(0.24, o.turn ?? 0, 0);
    cast((b) => b.box(0, 0, -0.3, 1.8, 1.8, 1.6, { bevel: 0.07 }), 'yellow', s);
    state = { power: 1, ...o };
    for (const [x, y] of [
      [-1.45, 0.5],
      [1.45, 0.5],
      [-1.45, -0.5],
      [1.45, -0.5],
    ]) {
      cast(
        (b) =>
          b.turned(
            [
              [0.3, -0.7],
              [0.48, -0.7, 1],
              [0.48, 0.42, 1],
              [0.36, 0.42, 1],
              [0.31, 0.24],
              [0, 0.24],
            ],
            6,
            { at: new T.Matrix4().makeTranslation(x, y, 0).multiply(new T.Matrix4().makeRotationX(Math.PI / 2)) },
          ),
        'red',
        s,
      );
      acts.push(
        fx.attach('lamp', s, { at: [x, y, 0.25], r: 0.3 }),
        fx.attach('beam', s, { at: [x, y, 0.42], r: 0.3, wide: 0.16, long: 9 }),
      );
    }
    each = () => {
      for (const h of acts) h.power = state.power;
    };
  },
  rocket(o) {
    if (o.still) {
      const s = group(set, 0, 1.2, 0);
      s.rotation.y = o.turn ?? 0;
      const h = fx.attach('rocket', s, { r: 0.3 });
      acts.push(h);
      each = () => {
        h.power = o.power ?? 0;
        h.spin = o.spin ?? 0;
      };
    } else {
      let t = 9;
      each = (dt) => {
        if ((t += dt) > 2) {
          t = 0;
          fx.emit('rocket', { x: -2.6, y: 1.2, dir: [1, 0.05, 0.15], life: 0.6, speed: 7, ...o });
        }
      };
    }
  },
  stars(o) {
    const s = group(set, 0, 1.2, 0);
    s.scale.setScalar(SCALE);
    cast((b) => b.box(0, 0, 0, 1.6, 1.5, 1.6, { bevel: 0.07 }), 'yellow', s);
    const h = fx.attach('stars', s, { at: [0, 1.15, 0], r: 1.15, size: 0.3 });
    acts.push(h);
    each = () => {
      h.power = o.power ?? 1;
    };
  },
  oil(o) {
    let t = 9;
    each = (dt) => {
      if ((t += dt) > 0.35) {
        t = 0;
        fx.emit('oil', { x: 0, y: 1.2, size: 0.06, ...o });
      }
    };
  },
  steam(o) {
    const s = group(set, 0, 1, 0);
    cast((b) => b.box(0, -0.5, 0, 0.6, 1, 0.6, { bevel: 0.05 }), 'red', s);
    const h = fx.attach('steam', s, { at: [0.3, 0, 0], dir: [1, 0.7, 0], ...o });
    acts.push(h);
    each = () => {
      h.power = o.power ?? 1;
    };
  },
};
const draw = () => {
  const c = Math.cos(view.pitch);
  camera.position.set(
    view.x + Math.sin(view.yaw) * c * view.far,
    view.y + Math.sin(view.pitch) * view.far,
    Math.cos(view.yaw) * c * view.far,
  );
  camera.lookAt(view.x, view.y, 0);
  camera.updateMatrixWorld();
  room.span(2.6, 20);
  room.follow(0, 0, 0, 0.7);
  renderer.render(scene, camera);
};
const step = (dt) => {
  each?.(dt);
  fx.tick(dt, camera);
};
const act = (name, o = {}) => {
  for (const h of acts) h.free();
  acts = [];
  set.clear();
  state = {};
  for (let i = 0; i < 40; i++) fx.tick(0.1, camera);
  each = null;
  DEMO[name](o);
};
window.go = {
  T,
  fx,
  scene,
  camera,
  renderer,
  room,
  view,
  draw,
  act,
  tune: (o) => Object.assign(state, o),
  set: (o) => Object.assign(view, o),
  run(s, dt = 1 / 60) {
    const n = Math.max(1, Math.round(s / dt));
    for (let i = 0; i < n; i++) step(dt);
  },
  shot() {
    draw();
    return renderer.domElement.toDataURL('image/png');
  },
};
draw();
act('swish');
step(1 / 60);
draw();
document.body.classList.add('ready');
if (!q.has('still')) {
  let last = performance.now(),
    d = null;
  const el = renderer.domElement,
    bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:8px;top:8px;display:flex;flex-wrap:wrap;gap:4px';
  for (const k in DEMO) {
    const b = document.createElement('button');
    b.textContent = k;
    b.onclick = () => act(k);
    bar.append(b);
  }
  for (const k of ['studio', 'sunset']) {
    const b = document.createElement('button');
    b.textContent = k;
    b.onclick = () => room.set(k);
    bar.append(b);
  }
  document.body.append(bar);
  el.onpointerdown = (e) => (d = [e.clientX, e.clientY]);
  addEventListener('pointerup', () => (d = null));
  addEventListener('pointermove', (e) => {
    if (d) {
      view.yaw -= (e.clientX - d[0]) * 0.01;
      view.pitch = Math.max(0, Math.min(1.4, view.pitch + (e.clientY - d[1]) * 0.006));
      d = [e.clientX, e.clientY];
    }
  });
  el.onwheel = (e) => (view.far *= Math.exp(e.deltaY * 0.001));
  renderer.setAnimationLoop((t) => {
    step(Math.min(0.05, (t - last) / 1000));
    last = t;
    draw();
  });
}
