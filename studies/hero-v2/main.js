// The hero in his gray room: turn him around, look at every map he wears, hit him, or play him with the original's moves.
import * as T from 'three';
import { makeRoom } from './room.js';
import { dress, SCALE } from './rig.js';
import { build } from './hero.js';
import { makePlace } from './place.js';
import { makeMoves } from './moves.js';
import { makeActing } from './acting.js';
import { makeProps } from './props.js';
import { makeSparks } from './sparks.js';
const { sin, cos, min, max, hypot, exp, PI, abs } = Math,
  $ = (id) => document.getElementById(id),
  clamp = (x, a, b) => min(b, max(a, x)),
  q = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches && !q.has('still'),
  weak = matchMedia('(pointer:coarse)').matches;
// ?quality=low|medium|high fixes the look. Without it he starts high (medium on a phone) and steps down by measured time per picture.
const LEVELS = {
    low: { fine: 0, shadow: 1024, size: 1024, anisotropy: 2, pixel: 1 },
    medium: { fine: 1, shadow: 1024, size: weak ? 1024 : 2048, anisotropy: 4, pixel: 1.5 },
    high: { fine: 2, shadow: 2048, size: 2048, anisotropy: 8, pixel: 2 },
  },
  STEPS = ['low', 'medium', 'high'],
  asked = STEPS.includes(q.get('quality')) ? q.get('quality') : null,
  first = asked ?? (weak ? 'medium' : 'high'),
  { anisotropy } = LEVELS[first],
  size = +(q.get('size') ?? LEVELS[first].size);
const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: q.has('still'),
  }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(26, 1, 0.05, 200);
document.body.prepend(renderer.domElement);
async function start() {
  const room = makeRoom(renderer, scene),
    hero = build(renderer, { size, anisotropy, rays: q.has('still') ? 24 : 64 }),
    { rig, skin } = hero,
    place = makePlace(),
    moves = makeMoves(place, calm),
    acting = makeActing(rig, calm),
    props = makeProps(place),
    sparks = makeSparks(calm),
    { me } = moves;
  scene.add(sparks.root, rig.nodes.root, props.root, ...hero.under);
  props.root.visible = false;
  sparks.watch(moves.events, camera);
  for (const [name, k] of [
    ['hit', 0.5],
    ['clap', 1],
    ['catch', 0.7],
    ['handup', 1],
    ['jump', 0.6],
    ['land', 0.7],
    ['sling', 1],
  ])
    moves.events.on(name, () => hero.surge(k));
  // The pointer's camera, in metres. `k` glides from the photo stand to the original's follow camera.
  const view = { yaw: 0.42, pitch: 0.06, far: 6.4, y: 1.0, k: 0, dyaw: 0, dpitch: 0, spin: false },
    at = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    dir = new T.Vector3();
  let playing = false,
    hurting = false,
    pixel = min(devicePixelRatio, 2),
    level = first;
  const fit = () => {
    renderer.setPixelRatio(pixel);
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    sparks.size(innerHeight * pixel);
  };
  addEventListener('resize', fit);
  fit();
  const quality = (name) => {
    const l = LEVELS[(level = name)];
    hero.fine(l.fine);
    room.shadow(l.shadow);
    pixel = min(devicePixelRatio, l.pixel);
    fit();
  };
  quality(first);
  const orbit = (o, y, p, f) => o.set(sin(y) * cos(p), sin(p), cos(y) * cos(p)).multiplyScalar(f);
  function look(dt) {
    if (view.spin && !drag) view.yaw += dt * 0.55;
    view.yaw += view.dyaw * dt;
    view.dyaw *= exp(-4 * dt);
    view.k += ((playing ? 1 : 0) - view.k) * (dt ? 1 - exp(-3.4 * dt) : 1);
    const wide = max(1, 0.72 / camera.aspect),
      c = moves.camera;
    orbit(dir, view.yaw, view.pitch, view.far * wide);
    a.set(me.x * view.k, view.y, me.z * view.k).add(dir);
    at.set(me.x * view.k, view.y, me.z * view.k);
    if (view.k > 0.002) {
      c.eye(b);
      a.lerp(b, view.k);
      b.set(c.x + (calm ? 0 : sin(me.t * 61) * me.kick * 0.13), c.y, c.z);
      at.lerp(b, view.k);
    }
    camera.position.copy(a);
    if (camera.position.y < 0.05) camera.position.y = 0.05;
    camera.fov = 26 + 16 * view.k;
    camera.updateProjectionMatrix();
    camera.lookAt(at);
    camera.updateMatrixWorld();
    const r = 2.1 + 9 * view.k;
    if (abs(room.key.shadow.camera.right - r) > 0.05) room.span(r, 14 + 26 * view.k);
    room.follow(me.x * view.k, view.k * me.y * 0.5, me.z * view.k, 0.43 + 0.9 * view.k);
    acting.eye = Math.atan2(camera.position.x - me.x, camera.position.z - me.z);
  }
  // ---- in play
  const keys = new Set(),
    stick = { id: null, x: 0, y: 0 },
    want = { x: 0, z: 0 },
    GO = {
      KeyW: [0, 1],
      ArrowUp: [0, 1],
      KeyS: [0, -1],
      ArrowDown: [0, -1],
      KeyA: [-1, 0],
      ArrowLeft: [-1, 0],
      KeyD: [1, 0],
      ArrowRight: [1, 0],
    },
    DO = { Space: 'jump', KeyC: 'jump', KeyJ: 'hands', KeyV: 'hands', KeyK: 'clap', KeyX: 'clap' };
  const press = (n) => playing && moves.press[n](),
    release = (n) => moves.release[n]?.();
  let padWas = 0;
  function steer() {
    let x = stick.x,
      y = stick.y;
    const pad = navigator.getGamepads?.()[0];
    if (pad) {
      const d = (i) => pad.buttons[i]?.pressed,
        now = (d(0) ? 1 : 0) | (d(1) || d(2) || d(7) ? 2 : 0) | (d(3) || d(5) ? 4 : 0),
        on = now & ~padWas,
        up = padWas & ~now;
      padWas = now;
      if (on && !playing) play(true);
      if (on & 1) press('jump');
      if (on & 2) press('hands');
      if (on & 4) press('clap');
      if (up & 1) release('jump');
      if (up & 2) release('hands');
      if (hypot(pad.axes[0], pad.axes[1]) > 0.18) {
        x += pad.axes[0];
        y -= pad.axes[1];
      }
      if (abs(pad.axes[2]) > 0.15) turn(-pad.axes[2] * 0.045, 0);
    }
    for (const k of keys)
      if (GO[k]) {
        x += GO[k][0];
        y += GO[k][1];
      }
    const l = max(1, hypot(x, y)),
      c = Math.atan2(moves.camera.x - camera.position.x, moves.camera.z - camera.position.z);
    x /= l;
    y /= l;
    want.x = sin(c) * y - cos(c) * x;
    want.z = cos(c) * y + sin(c) * x;
  }
  const feel = { yaw: 0, pitch: 0.3, dist: 7.5 };
  const turn = (x, y) => {
    feel.yaw += x;
    feel.pitch = clamp(feel.pitch + y, 0.05, 1.1);
    moves.camera.aim(feel.yaw, feel.pitch, feel.dist);
  };
  let still = 0,
    mood = 0;
  function play(on) {
    playing = on;
    view.k = calm ? +on : view.k;
    document.body.classList.toggle('play', on);
    $('play').setAttribute('aria-pressed', on);
    acting.still(null);
    still = 0;
    props.root.visible = on;
    hurt(false);
    hero.mood(null);
    mood = 0;
    $('mood').textContent = 'Mood';
    $('pose').textContent = 'Pose';
    $('play').textContent = on ? 'Stop playing' : 'Play';
    moves.release.all();
    moves.reset();
    hero.horn.reset();
    keys.clear();
    if (on) {
      feel.yaw = view.yaw;
      feel.pitch = 0.3;
      turn(0, 0);
      $('keys').style.opacity = 1;
      clearTimeout(play.t);
      play.t = setTimeout(() => ($('keys').style.opacity = 0), 9000);
      spin(false);
    }
  }
  // ---- hits: where he was struck, on the very spot
  const ray = new T.Raycaster(),
    p2 = new T.Vector2(),
    v = new T.Vector3(),
    base = new T.Vector3();
  function strike(cx, cy, r = 0.24) {
    p2.set((cx / innerWidth) * 2 - 1, 1 - (cy / innerHeight) * 2);
    ray.setFromCamera(p2, camera);
    const h = ray.intersectObjects(skin.meshes, false)[0];
    if (!h) return false;
    // Barycentric place on the mesh as it was before it bent.
    const { position: P } = h.object.geometry.attributes,
      f = h.face;
    h.object.worldToLocal(v.copy(h.point));
    const m = [f.a, f.b, f.c].map((i) => h.object.getVertexPosition(i, new T.Vector3())),
      w = T.Triangle.getBarycoord(v, ...m, new T.Vector3()) ?? new T.Vector3(1, 0, 0);
    base.set(0, 0, 0);
    [f.a, f.b, f.c].forEach((i, k) => base.addScaledVector(v.fromBufferAttribute(P, i), w.getComponent(k)));
    const hard = 0.6 + Math.random() * 0.4;
    skin.damage.hit(h.object.userData.toy, base, {
      r: r * (0.7 + Math.random() * 0.7),
      dent: hard,
      scrape: 0.35 + Math.random() * 0.6,
      chip: Math.random() * 0.9,
    });
    dir.copy(ray.ray.direction);
    const y = rig.nodes.root.rotation.y,
      k = calm ? 1 : 4.5;
    acting.kick(1.2, (dir.x * sin(y) + dir.z * cos(y)) * k, (dir.x * cos(y) - dir.z * sin(y)) * k);
    flash = 1;
    hero.ouch?.();
    return true;
  }
  let flash = 0;
  // ---- pointer
  let drag = null;
  const el = renderer.domElement;
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    if (playing && e.button === 2) return press('clap');
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: false };
    if (playing && e.pointerType === 'mouse') press('hands');
  });
  el.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 7) drag.far = true;
    if (!drag.far) return;
    if (playing) turn(-dx * 0.006, dy * 0.004);
    else {
      view.yaw -= dx * 0.008;
      view.dyaw = -dx * 0.12;
      view.pitch = clamp(view.pitch + dy * 0.005, -0.12, 1.35);
    }
  });
  const up = (e) => {
    if (playing && e.pointerType === 'mouse') release('hands');
    if (drag?.id !== e.pointerId) return;
    if (!drag.far && hurting) strike(e.clientX, e.clientY);
    if (e.timeStamp - (drag.last ?? 0) < 0) view.dyaw = 0;
    drag = null;
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (playing) {
        feel.dist = clamp(feel.dist * exp(e.deltaY * 0.001), 4, 18);
        turn(0, 0);
      } else zoom(exp(e.deltaY * 0.001));
    },
    { passive: false },
  );
  // Closer in, the camera rises to his face.
  const zoom = (k) => {
    view.far = clamp(view.far * k, 1.7, 11);
    view.y = 1.0 + 0.16 * clamp((5.6 - view.far) / 3, 0, 1);
  };
  const touches = new Map();
  let gap = 0;
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch') return;
    touches.set(e.pointerId, e);
    if (touches.size === 2) {
      const [m, n] = [...touches.values()],
        d = hypot(m.clientX - n.clientX, m.clientY - n.clientY);
      if (gap && !playing) zoom(gap / d);
      gap = d;
    }
  });
  for (const n of ['pointerup', 'pointercancel'])
    el.addEventListener(n, (e) => {
      touches.delete(e.pointerId);
      gap = 0;
    });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || ['SELECT', 'INPUT'].includes(e.target.tagName)) return;
    if (GO[e.code]) {
      e.preventDefault();
      if (!playing) play(true);
      keys.add(e.code);
    } else if (e.repeat) return;
    else if (DO[e.code] && !(e.target.tagName === 'BUTTON' && e.code === 'Space' && !playing)) {
      e.preventDefault();
      e.target.blur?.();
      if (!playing) play(true);
      else press(DO[e.code]);
    } else if (e.code === 'KeyR') moves.reset();
    else if (e.code === 'Escape' && playing) play(false);
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (DO[e.code]) release(DO[e.code]);
  });
  addEventListener('blur', () => {
    keys.clear();
    moves.release.all();
  });
  const hold = (id, n) => {
    const o = $(id);
    o.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      o.setPointerCapture(e.pointerId);
      press(n);
    });
    for (const x of ['pointerup', 'pointercancel']) o.addEventListener(x, () => release(n));
  };
  hold('tjump', 'jump');
  hold('thand', 'hands');
  hold('tclap', 'clap');
  const pad = $('stick'),
    nub = $('nub'),
    tilt = (e) => {
      const r = pad.getBoundingClientRect(),
        k = r.width / 2;
      let x = (e.clientX - r.left - k) / (k * 0.75),
        y = (e.clientY - r.top - k) / (k * 0.75);
      const l = max(1, hypot(x, y));
      x /= l;
      y /= l;
      stick.x = x;
      stick.y = -y;
      nub.style.transform = `translate(${x * k * 0.55}px,${y * k * 0.55}px)`;
    };
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    stick.id = e.pointerId;
    tilt(e);
  });
  pad.addEventListener('pointermove', (e) => e.pointerId === stick.id && tilt(e));
  for (const n of ['pointerup', 'pointercancel'])
    pad.addEventListener(n, () => {
      Object.assign(stick, { id: null, x: 0, y: 0 });
      nub.style.transform = '';
    });
  // ---- buttons
  const spin = (on) => {
      view.spin = on;
      $('spin').setAttribute('aria-pressed', on);
    },
    hurt = (on) => {
      hurting = on;
      document.body.classList.toggle('aim', on);
      $('hurt').setAttribute('aria-pressed', on);
    };
  const STILLS = [null, 'sheet', 'sceneD', 'sceneA', 'sceneB'],
    NAMES = ['Alive', 'Sheet', 'Ready', 'Run', 'Kick'];
  $('play').onclick = (e) => {
    e.target.blur();
    play(!playing);
  };
  $('pose').onclick = () => {
    if (playing) play(false);
    still = (still + 1) % STILLS.length;
    acting.still(STILLS[still]);
    $('pose').textContent = 'Pose: ' + NAMES[still];
  };
  $('mood').onclick = () => {
    mood = (mood + 1) % (hero.MOODS.length + 1);
    hero.mood(mood ? hero.MOODS[mood - 1] : null);
    $('mood').textContent = 'Mood: ' + (mood ? hero.MOODS[mood - 1] : 'his own');
  };
  $('spin').onclick = () => spin(!view.spin);
  $('hurt').onclick = () => {
    if (playing) play(false);
    hurt(!hurting);
  };
  $('heal').onclick = () => skin.damage.clear();
  const MAPS = [
    'Finished',
    'Color',
    'Normal',
    'Height',
    'Roughness',
    'Metal',
    'Lacquer amount',
    'Lacquer dullness',
    'Brushing direction',
    'Openness (AO)',
    'Bent normal',
    'Fresh damage',
    'Material',
  ];
  $('map').append(...MAPS.map((n, i) => new Option(n, i)));
  $('map').onchange = (e) => {
    skin.paint.shared.uShow.value = +e.target.value;
    e.target.blur();
  };
  $('room').onchange = (e) => {
    room.set(e.target.value);
    e.target.blur();
  };
  $('eyes').oninput = (e) => hero.eyes(e.target.value);
  // ---- time
  const palms = [rig.nodes.handR, rig.nodes.handL];
  function step(dt) {
    if (playing) {
      steer();
      moves.tick(dt, want);
      acting.tick(me, dt);
      acting.pose(me);
      props.tick();
    } else acting.idle(dt);
    look(dt);
    flash *= exp(-14 * dt);
    skin.paint.shared.uFlash.value = flash * (calm ? 0.02 : 0.1);
    hero.floor = playing ? me.groundY : 0;
    for (let i = 0; i < 2; i++) {
      const v = hero.rig.hands[i].portal.push;
      v.value += ((playing && me.fists[i].away ? 1 : 0) - v.value) * min(1, dt * 12);
    }
    hero.rig.cushion = Math.max(0, acting.cushion - 0.3) * 1.4;
    hero.tick(dt, camera);
    sparks.tick(dt, me, palms, rig.nodes.body, playing);
  }
  const draw = () => renderer.render(scene, camera);
  window.go = {
    T,
    renderer,
    scene,
    camera,
    room,
    hero,
    rig,
    skin,
    moves,
    me,
    place,
    acting,
    view,
    play,
    strike,
    step,
    draw,
    quality,
    get level() {
      return level;
    },
    info: renderer.info,
    set: (o) => Object.assign(view, o),
    run(sec, f) {
      for (let i = 0; i < sec * 60; i++) {
        f?.(i / 60);
        step(1 / 60);
      }
    },
    shot() {
      step(1e-4);
      draw();
      return renderer.domElement.toDataURL('image/png');
    },
  };
  step(1 / 60);
  // The card builds its programs while the page stays awake.
  if (!q.has('still')) await renderer.compileAsync(scene, camera);
  draw();
  if (q.has('still')) return;
  // Watches a second and a half at a time. Too slow: one step down, then fewer pixels. If a step gained nothing, the card was not
  // the reason (a slow screen, a busy processor), so it is taken back. Then it stays; the first play is looked at once more.
  const N = 90,
    times = new Float32Array(N);
  let last = performance.now(),
    n = -40,
    was = 0,
    undo = null,
    done = !!asked,
    played = false;
  const judge = () => {
    times.sort();
    const t = times[N >> 1];
    n = -20;
    if (undo && t > was * 0.92 && t < 0.036) {
      undo();
      undo = null;
      done = true;
      return;
    }
    undo = null;
    was = t;
    if (t < 0.0205) {
      done = true;
      return;
    }
    const at = STEPS.indexOf(level),
      old = level,
      px = pixel;
    if (at > 0) {
      quality(STEPS[at - 1]);
      undo = () => quality(old);
    } else if (pixel > 0.6) {
      pixel = max(0.6, pixel * 0.8);
      fit();
      undo = () => {
        pixel = px;
        fit();
      };
    } else done = true;
  };
  renderer.setAnimationLoop((now) => {
    const raw = (now - last) / 1000,
      dt = min(0.05, raw);
    last = now;
    step(dt);
    draw();
    if (playing && !played) {
      played = true;
      if (!asked) {
        done = false;
        undo = null;
        n = -90;
      }
    }
    if (!done && raw < 0.5) {
      if (n >= 0) times[n] = raw;
      if (++n === N) judge();
    }
  });
}
requestAnimationFrame(() =>
  setTimeout(async () => {
    try {
      await start();
      document.body.classList.add('ready');
    } catch (e) {
      $('wait').textContent = 'He could not be built: ' + e.message;
      console.error(e);
    }
  }, 30),
);
