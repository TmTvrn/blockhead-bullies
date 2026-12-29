// Old and new in one page, each with its own graphics card, room and dice: two views of him, compared pixel by pixel. Opened by same.mjs --pictures.
//   standing   from the front, whole and unhurt        fighting   from behind his shoulder in the middle of his main attack, after three blows
import * as T from 'three';
const SIZE = 600,
  DT = 1 / 60;
const dice = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
let rolling = dice(1);
Math.random = () => rolling();

function set(X) {
  rolling = dice(7);
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(24, 1, 0.05, 100),
    gl = renderer.getContext();
  renderer.setSize(SIZE, SIZE);
  const room = X.makeRoom(renderer, scene);
  room.set('studio');
  room.span(2.6, 20);
  room.follow(0, 0, 0, 0.7);
  const shot = (yaw) => {
    camera.position.set(Math.sin(yaw) * 9, 2.4, Math.cos(yaw) * 9);
    camera.lookAt(0, 1.3, 0);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    const l = new Uint8Array(SIZE * SIZE * 4);
    gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA, gl.UNSIGNED_BYTE, l);
    return { l, url: renderer.domElement.toDataURL('image/png') };
  };
  return {
    renderer,
    scene,
    camera,
    shot,
    end() {
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
function bully(X, s, name) {
  const { M, A } = X,
    model = M.makeModel(),
    rig = X.dress(s.renderer, name, model.nodes, model.parts, {
      size: 1024,
      rays: 48,
      anisotropy: 4,
      scars: model.marks ?? [],
      tears: !!A.REEL,
    }),
    me = Object.assign({}, model, rig),
    fx = X.makeFx(s.scene);
  me.live ??= {};
  me.fx = fx;
  s.scene.add(me.root);
  const act = A.makeActing(me),
    REEL = (X.REELS[name] = A.REEL ?? X.REELS[name]),
    state = {
      time: 3,
      phase: 'idle',
      p: 0,
      move: 0,
      flash: 0,
      mode: '',
      yaw: 0,
      enraged: false,
      locked: false,
      reduce: false,
      extra: { calm: true },
    },
    play = X.player(name, state);
  fx.wire(me);
  const run = (t) => {
      for (let i = Math.round(t / DT); i > 0; i--) {
        state.time += DT;
        play.tick(DT);
        act.pose(state);
        act.tick?.(DT, s.camera);
        fx.tick(DT, s.camera);
      }
    },
    clip = Object.keys(REEL)[0],
    long = REEL[clip].reduce((n, x) => n + x[1], 0);
  return [
    ['standing', 0.5, () => run(0.5)],
    [
      'fighting',
      3.7,
      () => {
        me.root.updateMatrixWorld(true);
        const ray = new T.Raycaster(),
          from = new T.Vector3(-3, 2, -6);
        for (const [x, y] of [
          [0.1, 0.9],
          [-0.2, 1.5],
          [0.4, 1.1],
        ]) {
          ray.set(from, new T.Vector3(x, y, 0).sub(from).normalize());
          const shown = me.meshes.map((m) => m.visible);
          me.meshes.forEach((m) => (m.visible = true));
          const h = ray.intersectObjects(me.meshes, false)[0];
          me.meshes.forEach((m, i) => (m.visible = shown[i]));
          if (h) me.damage.hit(h.object.userData.toy, h.object.worldToLocal(h.point.clone()), { r: 0.4, soot: 0.7 });
        }
        play.play(clip);
        run(long * 0.45);
      },
    ],
  ];
}
function hero(X, s) {
  const h = X.build(s.renderer, { size: 1024, rays: 24, anisotropy: 4 }),
    acting = X.makeActing(h.rig);
  s.scene.add(h.rig.nodes.root, ...h.under);
  const run = (t) => {
    for (let i = Math.round(t / DT); i > 0; i--) {
      acting.idle(DT);
      h.tick(DT, s.camera);
    }
  };
  return [
    ['standing', 0.42, () => run(1)],
    [
      'posing',
      2.6,
      () => {
        acting.still('sceneB');
        run(1.5);
      },
    ],
  ];
}
export function compare(was, now, name) {
  const sides = [was, now].map((X) => {
    const s = set(X),
      views = name ? bully(X, s, name) : hero(X, s),
      out = views.map(([view, yaw, before]) => {
        before();
        return { view, ...s.shot(yaw) };
      });
    s.end();
    return out;
  });
  return sides[0].map((a, i) => {
    const b = sides[1][i];
    let pixels = 0,
      most = 0;
    for (let k = 0; k < a.l.length; k += 4) {
      const d = Math.max(
        Math.abs(a.l[k] - b.l[k]),
        Math.abs(a.l[k + 1] - b.l[k + 1]),
        Math.abs(a.l[k + 2] - b.l[k + 2]),
      );
      if (d) {
        pixels++;
        most = Math.max(most, d);
      }
    }
    return { view: a.view, pixels, most, of: SIZE * SIZE, was: a.url, now: b.url };
  });
}
