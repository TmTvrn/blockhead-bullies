// The gray room with one bully. Pages: bench/saw.js, bomb.js, walker.js. `?rough` = plain paint, no baking (quick); `?size=1024` = smaller sheet.
//   go.set({ yaw, pitch, far, y, x })   camera, metres and radians
//   go.act({ phase, p, move, mode, extra, ... })   the state handed to pose(); see PLAN.md
//   go.run(seconds, each?)              lets time pass; `each(t)` may return changes of the state
//   go.shot()                           data URL, for views.cjs
import * as T from 'three';
import { makeRoom } from '../../hero-v2/room.js';
import { makeFx } from '../fx/fx.js';
import { dress, rough } from '../rig.js';
export function stage({ name, makeModel, makeActing, scars = [], tears }) {
  const q = new URLSearchParams(location.search),
    renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(24, innerWidth / innerHeight, 0.05, 100);
  renderer.setSize(innerWidth, innerHeight);
  document.body.append(renderer.domElement);
  const room = makeRoom(renderer, scene);
  room.set(q.get('room') ?? 'studio');
  const model = makeModel();
  scars = model.marks ?? scars;
  const rig = q.has('rough')
    ? rough(name, model.nodes, model.parts)
    : dress(renderer, name, model.nodes, model.parts, {
        size: +(q.get('size') ?? 2048),
        rays: q.has('still') ? 24 : 48,
        scars,
        tears,
      });
  scene.add(rig.root);
  const me = Object.assign({}, model, rig),
    fx = makeFx(scene);
  me.live ??= {};
  fx.size(innerHeight);
  const acting = makeActing?.(me),
    view = { yaw: 0.5, pitch: 0.12, far: 7, y: 1, x: 0 },
    state = {
      time: 0,
      phase: 'idle',
      p: 0,
      move: 0,
      flash: 0,
      mode: '',
      yaw: 0,
      enraged: false,
      locked: false,
      reduce: false,
      extra: {},
    };
  fx.wire(me);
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
    state.time += dt;
    acting?.pose(state);
    acting?.tick?.(dt, camera);
    fx.tick(dt, camera);
  };
  window.go = {
    T,
    scene,
    camera,
    renderer,
    room,
    view,
    state,
    me,
    acting,
    fx,
    draw,
    set: (o) => Object.assign(view, o),
    act: (o) => Object.assign(state, o),
    run(s, each) {
      const n = Math.max(1, Math.round(s * 60));
      for (let i = 0; i < n; i++) {
        if (each) Object.assign(state, each(i / 60));
        step(1 / 60);
      }
    },
    shot() {
      draw();
      return renderer.domElement.toDataURL('image/png');
    },
  };
  step(0);
  draw();
  console.log(name, JSON.stringify(rig.stats));
  document.body.classList.add('ready');
  if (!q.has('still')) {
    let last = performance.now(),
      d = null;
    const el = renderer.domElement;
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
}
