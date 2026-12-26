// The page of the arena: the hero against any of the crew. The fight is sim.js, this is the picture, the keys and the clock.
//   #punchy opens with him, #saw+walker with two      ?still nothing moves by itself, window.go steps and shoots (shot.cjs)      ?bot=friend|burst plays itself
//   ?quality=low|medium|high   ?size=1024 paint size
import * as T from 'three';
import { CREW } from 'the-crew';
import { makeRoom } from '../../hero-v2/room.js';
import { build as buildHero } from '../../hero-v2/hero.js';
import { makeActing } from '../../hero-v2/acting.js';
import { makeSparks } from '../../hero-v2/sparks.js';
import { PLAIN } from '../../bullies-v2/rig.js';
import { makeFx } from '../../bullies-v2/fx/fx.js';
import { makeNoise } from '../noise/ear.js';
import { makeMarks } from '../../bullies-v2/marks.js';
import { makeArena } from './sim.js';
import { makeLoader } from './load.js';
import { makeView } from './camera.js';
import { makeBot } from './bot.js';
import { makeFloor } from './floor.js';
const { sin, cos, min, max, hypot, exp, abs, atan2, round, PI } = Math,
  $ = (id) => document.getElementById(id),
  wrap = (a) => a - 2 * PI * round(a / (2 * PI)),
  clamp = (x, a, b) => min(b, max(a, x)),
  q = new URLSearchParams(location.search),
  still = q.has('still'),
  calm = matchMedia('(prefers-reduced-motion:reduce)').matches && !still,
  weak = matchMedia('(pointer:coarse)').matches,
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LEVELS = {
    low: { fine: 0, shadow: 1024, size: 1024, pixel: 1 },
    medium: { fine: 1, shadow: 1024, size: weak ? 1024 : 2048, pixel: 1.5 },
    high: { fine: 2, shadow: 2048, size: 2048, pixel: 2 },
  },
  STEPS = ['low', 'medium', 'high'],
  asked = STEPS.includes(q.get('quality')) ? q.get('quality') : null,
  first = asked ?? (weak ? 'medium' : 'high');
const WORD = {
  saw: 'the hubs of his blades',
  bomb: 'the foot of his fuse',
  walker: 'the axles of his racks',
  boxer: 'the big nut',
  bubbler: 'the collar',
  dredger: 'the eye of the hook',
  foldfrost: 'the steel latch',
  jugglers: 'the snap hook',
  piledriver: 'the yellow pin',
  pincers: 'the bayonet pins',
  potter: 'the steel pin',
  punchy: 'the steel latch',
  roller: 'the steel pins',
  slinger: 'the wind-up key',
  squeezer: 'the press lock',
  swingball: 'the cross pin',
};
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(42, 1, 0.1, 260),
  ids = CREW.map((c) => c.id),
  broken = new Map();
let renderer;
async function start() {
  try {
    renderer = new T.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: still,
    });
  } catch {
    throw new Error('this browser has 3D graphics (WebGL) switched off.');
  }
  document.body.prepend(renderer.domElement);
  const size = max(256, +(q.get('size') ?? LEVELS[first].size)),
    room = makeRoom(renderer, scene),
    A = makeArena({ calm }),
    H = A.me,
    fx = makeFx(scene, { floor: 0, reduce: calm }),
    marks = makeMarks(scene);
  A.lens = camera;
  scene.add(fx.root ?? new T.Group());
  for (const k in room.raw) {
    room.raw[k].dispose();
    delete room.raw[k];
  }
  const F = makeFloor({ scene, room, low: first === 'low', calm, ROOM: A.ROOM });
  await wait(0);
  const hero = buildHero(renderer, { size: min(size, 2048), anisotropy: 4, rays: still ? 16 : 64 }),
    acts = makeActing(hero.rig, calm),
    sparks = makeSparks(calm),
    palms = [hero.rig.nodes.handR, hero.rig.nodes.handL],
    body = hero.rig.nodes;
  sparks.watch({ on: (n, f) => A.on(n, f) }, camera);
  scene.add(sparks.root, body.root, ...hero.under);
  await wait(0);
  // ---- settings
  let level = first,
    pixel = 1,
    flash = 0,
    shown = 0;
  const V = makeView({ calm }),
    S = makeLoader({
      renderer,
      scene,
      camera,
      fx,
      crew: CREW,
      size,
      still,
      weak,
      fine: LEVELS[first].fine,
      frames: () => shown,
    }),
    { cast, title } = S;
  const fit = () => {
    renderer.setPixelRatio(pixel);
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    fx.size?.(innerHeight * pixel, camera.fov);
    sparks.size?.(innerHeight * pixel);
  };
  const quality = (name) => {
    const l = LEVELS[(level = name)];
    hero.fine(l.fine);
    S.fine(l.fine);
    room.shadow(l.shadow);
    pixel = min(devicePixelRatio, l.pixel);
    fit();
  };
  addEventListener('resize', fit);
  quality(first);

  // ---- who fights
  let who = [],
    job = null,
    have = '';
  function choose(list) {
    who = list.filter((n) => cast.has(n)).slice(0, 2);
    if (!who.length) who = [ids[0]];
    label();
    try {
      history.replaceState(null, '', `#${who.join('+')}`);
    } catch {
      /* an opened file may refuse */
    }
    return (job ??= (async () => {
      while (have !== who.join()) {
        const now = [...who];
        try {
          await dressUp(now);
        } catch (e) {
          console.error(e.stack);
          for (const n of now) broken.set(n, e.message);
          say('He could not be built.', 4);
        }
        have = now.join();
      }
    })().finally(() => (job = null)));
  }
  const dressUp = (now) =>
    S.bring(now, {
      wanted: () => who.join() === now.join(),
      before() {
        A.enter([]);
        fx.clear?.();
        F.reset();
        tip('');
        say(now.map(title).join(' and '), 2.2);
      },
      plain(l) {
        label();
        A.enter(l);
        V.cut();
      },
      painted: again,
    });
  function again() {
    const stage = S.bodies;
    if (!stage.length) return;
    F.reset();
    A.enter(stage);
    V.cut();
    if (bot) bot = makeBot(A, { way: bot.way, clumsy: 0.3 });
    document.body.classList.remove('over');
    const b = stage[0];
    tip(
      stage.length > 1
        ? 'Hit the glowing ring. Only one of them strikes at a time.'
        : `Hit ${b.CARD.hit ?? WORD[b.id] ?? (/brass/i.test(b.CARD.tool) ? 'the brass' : 'the ring')} to take his weapon. Jump for the face.`,
      9,
    );
  }
  // ---- words
  let sayT = 0,
    tipT = 0;
  const say = (t, s = 2) => {
      $('say').textContent = t;
      $('say').classList.add('on');
      sayT = s;
    },
    tip = (t, s = 6) => {
      if (t) $('tip').textContent = t;
      $('tip').classList.toggle('on', !!t);
      tipT = t ? s : 0;
    };
  const label = () => {
    $('name').textContent = who.map(title).join(' + ');
    for (const b of $('strip').children) b.setAttribute('aria-pressed', who.includes(b.dataset.id));
    $('two').setAttribute('aria-pressed', who.length > 1);
  };
  const near = (id, d) => ids[(ids.indexOf(id) + d + ids.length) % ids.length],
    go = (d) => choose(who.length > 1 ? [near(who[0], d), near(near(who[0], d), 1)] : [near(who[0], d)]);
  let helped = {};
  try {
    helped = JSON.parse(localStorage.getItem('arena') ?? '{}');
  } catch {
    /* private window */
  }
  $('strip').append(
    ...ids.map((id) => {
      const b = document.createElement('button');
      b.dataset.id = id;
      b.textContent = title(id);
      b.classList.toggle('done', !!helped[id]);
      b.onclick = () => {
        choose(who.length > 1 ? (who.includes(id) ? who.filter((n) => n !== id) : [who[1], id]) : [id]);
      };
      return b;
    }),
  );
  const noise = makeNoise({ on: !still });
  noise.arena(A, fx);
  $('noise').setAttribute('aria-pressed', !still);
  $('noise').onclick = () => {
    $('noise').setAttribute('aria-pressed', noise.toggle());
  };
  $('two').onclick = () => choose(who.length > 1 ? [who[0]] : [who[0], near(who[0], 1)]);
  $('prev').onclick = () => go(-1);
  $('next').onclick = () => go(1);
  $('name').onclick = () => menu(true);
  $('anew').onclick = () => {
    $('anew').blur();
    again();
  };
  const dots = [];
  let hp = -1;
  function hearts() {
    const h = A.stage.hero;
    if (h.hp === hp) return;
    while (dots.length < h.max) {
      const i = document.createElement('i');
      $('hearts').append(i);
      dots.push(i);
    }
    dots.forEach((d, i) => (d.className = i < h.hp ? (i >= hp && hp >= 0 ? 'pop' : '') : 'off'));
    hp = h.hp;
    $('hearts').setAttribute('aria-label', `${hp} beads left`);
    $('hearts').classList.toggle('low', hp === 1);
  }
  // ---- what is heard from the fight
  const P = (e) => ({ at: [e.x, e.y, e.z] }),
    on = A.on;
  on('hurt', () => {
    flash = 1;
    hero.surge(0.7);
  });
  on('crate', (e) => {
    F.break(e.x, max(0.2, e.y - 0.3), e.z, e.yaw ?? 0);
    fx.emit('puff', { ...P(e), dir: [0, 1, 0], kind: 'dust', n: 6, r: 0.4, speed: 2 });
  });
  on(
    'hit',
    (e) =>
      e.foe &&
      fx.emit('clink', { ...P(e), dir: [-sin(e.yaw ?? 0), 0.2, -cos(e.yaw ?? 0)], r: e.part === 'mount' ? 0.75 : 0.6 }),
  );
  on('clink', (e) => fx.emit('clink', { ...P(e), dir: [-sin(e.yaw ?? 0), 0.4, -cos(e.yaw ?? 0)], r: 0.4 }));
  on('boom', (e) => fx.emit('blast', { ...P(e), r: e.kind === 'rocket' ? 0.9 : 1.6 }));
  on('stun', () => say('Caught!', 0.9));
  on('loose', () => tip('It sits loose. Hands, now!', 2.4));
  on('toolOff', (e) => e.left && say('One less!', 1.2));
  on('surrender', () => {
    say('He gives up.', 2.2);
  });
  on('up', () => {
    document.body.classList.add('over');
    tip('Up again. He is still waiting for you.', 3);
  });
  on('helps', (e) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI,
        r = e.foe.r + 0.5;
      fx.emit('puff', {
        at: [e.x + sin(a) * r, 0.4 + (i % 3) * 0.6, e.z + cos(a) * r],
        dir: [sin(a), 0.6, cos(a)],
        kind: 'dust',
        n: 5,
        r: 0.5,
        speed: 1.6,
      });
    }
    if (A.foes.every((f) => f.dead || f.ghost)) {
      helped[e.foe.id] = 1;
      try {
        localStorage.setItem('arena', JSON.stringify(helped));
      } catch {
        /* private window */
      }
      for (const b of $('strip').children) b.classList.toggle('done', !!helped[b.dataset.id]);
      tip(e.foe.body.CARD.helps, 9);
    }
  });
  on('ko', (e) => {
    fx.emit('blast', { at: [e.x, e.h * 0.55, e.z], r: 1.1, colors: ['red', 'yellow', 'blue'] });
    say('In pieces.', 1.8);
  });
  on('over', () => document.body.classList.add('over'));
  let plates = 0;
  on('plate', () => {
    if (++plates % 3 === 1) tip('His face? Then jump, and hit it out of the air.', 4);
  });
  let shuts = 0;
  on('shut', () => {
    if (++shuts % 6 === 3) tip('He is shut now. Let him strike first, then he stands open.', 4);
  });
  // ---- what flies, and the small ring that says what his fist would find
  const barrel = new T.Mesh(new T.CapsuleGeometry(0.17, 0.42, 6, 16).rotateX(PI / 2), PLAIN.red),
    rockets = Array.from({ length: 5 }, () => {
      const g = new T.Group(),
        m = new T.Mesh(barrel.geometry, PLAIN.red),
        t = new T.Mesh(
          new T.CylinderGeometry(0.19, 0.15, 0.16, 16).rotateX(PI / 2).translate(0, 0, -0.32),
          PLAIN.steel,
        );
      m.castShadow = true;
      g.add(m, t);
      g.visible = false;
      scene.add(g);
      return { g, id: 0, h: null };
    });
  const ring = new T.Mesh(
    new T.RingGeometry(0.86, 1, 40),
    new T.MeshBasicMaterial({
      color: '#fff2c4',
      transparent: true,
      opacity: 0.85,
      depthTest: false,
      depthWrite: false,
    }),
  );
  ring.renderOrder = 9;
  ring.visible = false;
  scene.add(ring);
  let ringK = 0;
  function flying() {
    for (const r of rockets) r.on = false;
    for (const s of A.shots) {
      if (s.kind !== 'rocket') continue;
      const r = rockets.find((o) => o.id === s.id) ?? rockets.find((o) => !o.id);
      if (!r) continue;
      r.id = s.id;
      r.on = true;
      r.g.position.set(s.x, s.y, s.z);
      r.g.rotation.set(-atan2(s.vy, hypot(s.vx, s.vz)), atan2(s.vx, s.vz), 0, 'YXZ');
      r.power = 1;
    }
    const c = A.stage.hero.carry;
    if (c?.kind === 'rocket') {
      const r = rockets.find((o) => !o.on);
      if (r) {
        r.on = true;
        r.id = -1;
        r.g.position.set(c.x, c.y, c.z);
        r.g.rotation.set(0, H.turn, 0);
        r.power = 0.15;
      }
    }
    for (const r of rockets) {
      r.g.visible = r.on;
      if (r.on) (r.h ??= fx.attach('rocket', r.g, { r: 0.2 })).power = r.power;
      else {
        r.h?.free?.();
        r.h = null;
        r.id = 0;
      }
    }
  }
  // ---- camera: the original's, plus what the player turns by hand
  const film = { on: null },
    at = new T.Vector3();
  function look(dt) {
    V.aspect = camera.aspect;
    V.tick(dt, A);
    const { eye: E, dir: D } = V;
    camera.position.set(E.x, E.y, E.z);
    if (!calm) camera.position.x += sin(H.t * 61) * H.kick * 0.1;
    camera.lookAt(at.set(E.x + D.x * 9, E.y + D.y * 9, E.z + D.z * 9));
    if (abs(camera.fov - V.fov) > 0.01) {
      camera.fov = V.fov;
      camera.updateProjectionMatrix();
      fx.size?.(innerHeight * pixel, camera.fov);
    }
    if (film.on) film.on(camera, dt);
    camera.updateMatrixWorld();
    A.camera.yaw = A.camera.feel.yaw = V.yaw;
    room.span(13.5, 60);
    room.follow(0, 0, 0, 2.6);
  }
  // ---- hands
  let drag = null,
    playing = still,
    bot = null,
    padWas = 0;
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
    DO = { Space: 'jump', KeyJ: 'hands', KeyX: 'hands', KeyK: 'clap', KeyC: 'clap' };
  const press = (n) => {
      if (playing) A.press[n]();
    },
    release = (n) => A.release[n]?.(),
    byHand = { t: 9 },
    turn = (x, y) => {
      V.turn(x, y);
      byHand.t = 0;
    },
    hold = { yaw: PI, way: 0, on: false, t: 0 };
  let last_ = 0;
  function bearing(x, y, m, now) {
    const t = A.stage.time,
      dt = clamp(t - last_, 0, 0.1);
    last_ = t;
    byHand.t += dt;
    if (m < 0.25) {
      hold.on = false;
      hold.yaw = now;
      return now;
    }
    const way = atan2(x, y);
    if (!hold.on || abs(wrap(way - hold.way)) > 0.45 || byHand.t < 0.3) {
      hold.on = true;
      hold.way = way;
      hold.yaw = now;
      hold.t = 0;
      return now;
    }
    hold.t = A.stage.hero.state === 'ground' ? hold.t + dt : 0;
    if (hold.t > 0.6) hold.yaw += clamp(wrap(now - hold.yaw), -1.8 * dt, 1.8 * dt);
    return hold.yaw;
  }
  function steer() {
    let x = stick.x,
      y = stick.y;
    const pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
    if (pad) {
      const d = (i) => pad.buttons[i]?.pressed,
        now =
          (d(0) ? 1 : 0) |
          (d(1) || d(2) || d(7) ? 2 : 0) |
          (d(3) || d(5) ? 4 : 0) |
          (d(9) ? 8 : 0) |
          (d(14) ? 16 : 0) |
          (d(15) ? 32 : 0) |
          (d(8) ? 64 : 0),
        yes = now & ~padWas,
        up = padWas & ~now;
      padWas = now;
      if (yes & 1) playing ? press('jump') : menu(false);
      if (yes & 2) press('hands');
      if (yes & 4) press('clap');
      if (yes & 8) menu(playing);
      if (yes & 16) go(-1);
      if (yes & 32) go(1);
      if (yes & 64) again();
      if (up & 1) release('jump');
      if (up & 2) release('hands');
      if (hypot(pad.axes[0], pad.axes[1]) > 0.18) {
        x += pad.axes[0];
        y -= pad.axes[1];
      }
      if (abs(pad.axes[2]) > 0.15) turn(-pad.axes[2] * 0.045, 0);
      if (abs(pad.axes[3]) > 0.15) turn(0, pad.axes[3] * 0.025);
    }
    for (const k of keys)
      if (GO[k]) {
        x += GO[k][0];
        y += GO[k][1];
      }
    const l = max(1, hypot(x, y)),
      now = atan2(V.dir.x, V.dir.z),
      c = bearing(x, y, hypot(x, y), now);
    x /= l;
    y /= l;
    want.x = sin(c) * y - cos(c) * x;
    want.z = cos(c) * y + sin(c) * x;
    return want;
  }
  function menu(on) {
    playing = !on;
    document.body.classList.toggle('menu', on);
    if (on) {
      A.release.all();
      keys.clear();
      drag = null;
      $('go').textContent = A.time > 1 ? 'Go on' : 'Fight';
      $('text').textContent = weak
        ? 'Left thumb to move. Jump twice for the hand-up. Clap when his blow arrives.'
        : 'WASD to move · Space to jump, twice for the hand-up · J or click to punch and grab · K to clap · drag to look around · R again · Q and E another bully';
      if (!still) $('go').focus({ preventScroll: true });
    } else document.activeElement?.blur?.();
  }
  $('go').onclick = () => menu(false);
  $('pause').onclick = (e) => {
    e.currentTarget.blur();
    menu(true);
  };
  $('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  for (const n of ['prev', 'next', 'name']) $(n).addEventListener('click', () => $(n).blur());
  const el = renderer.domElement;
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    if (e.button === 2) return press('clap');
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: performance.now(), hit: false };
    const f = A.stage.focus;
    if (e.pointerType === 'mouse' && f && !f.hp && !A.stage.hero.carry) {
      drag.hit = true;
      press('hands');
    }
  });
  el.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    drag.far += abs(e.clientX - drag.x) + abs(e.clientY - drag.y);
    if (drag.far >= 6) turn(-(e.clientX - drag.x) * 0.006, (e.clientY - drag.y) * 0.004);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  const up = (e) => {
    if (drag?.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    if (e.pointerType !== 'mouse') return;
    if (d.hit) release('hands');
    else if (d.far < 6 && performance.now() - d.at < 300) {
      press('hands');
      setTimeout(() => release('hands'), 60);
    }
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      V.zoom = clamp(V.zoom * exp(e.deltaY * 0.001), 0.6, 1.8);
    },
    { passive: false },
  );
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') return void (e.repeat || menu(playing));
    if (!playing) return;
    if (GO[e.code]) {
      e.preventDefault();
      keys.add(e.code);
    } else if (DO[e.code]) {
      e.preventDefault();
      if (!e.repeat) press(DO[e.code]);
    } else if (!e.repeat && e.code === 'KeyR') again();
    else if (!e.repeat && e.code === 'KeyQ') go(-1);
    else if (!e.repeat && e.code === 'KeyE') go(1);
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (DO[e.code]) release(DO[e.code]);
  });
  const away = () => {
    keys.clear();
    A.release.all();
    if (playing && !bot && !still) menu(true);
  };
  addEventListener('blur', away);
  document.addEventListener('visibilitychange', () => document.hidden && away());
  addEventListener('gamepaddisconnected', away);
  for (const [id, n] of [
    ['tjump', 'jump'],
    ['thand', 'hands'],
    ['tclap', 'clap'],
  ]) {
    const o = $(id);
    o.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      o.setPointerCapture(e.pointerId);
      press(n);
    });
    for (const x of ['pointerup', 'pointercancel']) o.addEventListener(x, () => release(n));
  }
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
  addEventListener('hashchange', () => choose(location.hash.slice(1).split('+')));
  // ---- time
  function step(dt) {
    const run = dt && (playing || bot);
    steer();
    if (run) A.tick(dt, bot ? bot.tick(dt) : want);
    acts.tick(H, run ? dt : 0);
    acts.pose(H);
    acts.eye = atan2(camera.position.x - H.x, camera.position.z - H.z);
    hearts();
    if (dt && sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
    if (dt && tipT > 0 && (tipT -= dt) <= 0) $('tip').classList.remove('on');
    marks.begin();
    for (const f of A.foes) f.marks(marks);
    for (const w of A.waves) marks.ring(w);
    flying();
    look(dt);
    F.tick(run ? dt : 0, A);
    const t = A.foes
      .map((f) => f.spot)
      .filter((o) => o.on && hypot(o.x - H.x, o.z - H.z) < 7)
      .sort((a, b) => hypot(a.x - H.x, a.z - H.z) - hypot(b.x - H.x, b.z - H.z))[0];
    ringK += ((t && !A.over ? 1 : 0) - ringK) * min(1, dt * 10);
    ring.visible = !!t && ringK > 0.02;
    if (t) {
      const f = A.foes.find((x) => x.spot === t),
        open = f.open;
      ring.position.set(t.x, t.y + 0.5, t.z);
      ring.quaternion.copy(camera.quaternion);
      ring.scale.setScalar(t.r * (open ? 1.05 + (calm ? 0 : 0.08 * sin(A.stage.time * 11)) : 0.85));
      ring.material.opacity = ringK * (open ? 0.95 : 0.38);
      ring.material.color.set(open ? '#ffd23c' : '#fff2c4');
    }
    flash *= exp(-12 * dt);
    hero.skin.paint.shared.uFlash.value = flash * (calm ? 0.02 : 0.1);
    hero.floor = H.groundY;
    for (let i = 0; i < 2; i++) {
      const p = hero.rig.hands[i].portal.push;
      p.value += ((H.fists[i].away ? 1 : 0) - p.value) * min(1, dt * 12);
    }
    hero.rig.cushion = max(0, acts.cushion - 0.3) * 1.4;
    hero.tick(dt, camera);
    sparks.tick(dt, H, palms, body.body, true);
    fx.tick(run || !dt ? dt : 0, camera);
    noise.tick(run || !dt ? dt : 0, camera);
    shown++;
  }
  const draw = () => renderer.render(scene, camera);
  if (q.has('bot')) {
    bot = makeBot(A, { way: q.get('bot') || 'friend', clumsy: 0.3 });
    playing = true;
  }
  const hash = location.hash
    .slice(1)
    .split('+')
    .filter((n) => cast.has(n));
  const G = (window.go = {
    T,
    A,
    F,
    scene,
    renderer,
    camera,
    hero,
    V,
    film,
    ids,
    broken,
    step,
    draw,
    quality,
    choose,
    again,
    menu,
    laps: [],
    get stage() {
      return S.bodies;
    },
    get who() {
      return who;
    },
    get info() {
      return { ...renderer.info.render, ...renderer.info.memory, level, pixel };
    },
    bot(way, clumsy = 0.2) {
      bot = way ? makeBot(A, { way, clumsy }) : null;
    },
    run(sec, until) {
      for (let i = 0; i < sec * 60 && !until?.(); i++) step(1 / 60);
    },
    shot() {
      step(0);
      draw();
      return renderer.domElement.toDataURL('image/jpeg', 0.92);
    },
  });
  const come = choose(hash.length ? hash : [ids[0]]);
  document.body.classList.add('ready');
  if (still) {
    await come;
    step(1 / 60);
    draw();
    G.ready = true;
    return;
  }
  if (!bot) menu(true);
  // Too slow for this machine: one level down, then fewer pixels (down to 720 lines). A step that gained nothing is taken back.
  const N = 90,
    laps = new Float32Array(N);
  let last = performance.now(),
    n = -60,
    was = 0,
    undo = null,
    done = !!asked;
  const judge = () => {
    laps.sort();
    const t = laps[N >> 1];
    n = -20;
    if (undo && t > was * 0.92 && t < 0.036) {
      undo();
      undo = null;
      done = true;
      return;
    }
    undo = null;
    was = t;
    if (t < 0.0185) return;
    const i = STEPS.indexOf(level),
      old = level,
      px = pixel,
      least = min(1, 720 / innerHeight);
    if (i > 0) {
      quality(STEPS[i - 1]);
      undo = () => quality(old);
    } else if (pixel > least) {
      pixel = max(least, pixel * 0.8);
      fit();
      undo = () => {
        pixel = px;
        fit();
      };
    } else done = true;
  };
  renderer.setAnimationLoop((now) => {
    const raw = (now - last) / 1000;
    last = now;
    step(min(0.05, max(0, raw)));
    draw();
    if (job) n = -60;
    else if (!done && playing && raw < 0.5) {
      if (n >= 0) laps[n] = raw;
      if (++n === N) judge();
    }
  });
  await come;
  G.ready = true;
}
requestAnimationFrame(() =>
  setTimeout(async () => {
    try {
      await start();
    } catch (e) {
      document.body.classList.remove('ready');
      $('wait').textContent = 'It could not be built: ' + e.message;
      console.error(e.stack);
    }
  }, 30),
);
