// The page: puts the simulation (sim/, parts/) and the picture (view/) together, reads keys, touch and gamepad, runs the clock.
// ?still          nothing moves by itself; window.go steps and shoots (view/shot.cjs)      ?from=p4 start there     ?bot plays itself
// ?calm          reduced motion, also with ?still
// ?quality=low|medium|high (else chosen by the graphics card, and lowered when pictures come late)   ?size=1024 paint size (512 at least: smaller ones never finish painting the hero)
import * as T from 'three';
import { makeRoom } from '../../hero-v2/room.js';
import { build as buildHero } from '../../hero-v2/hero.js';
import { makeActing } from '../../hero-v2/acting.js';
import { makeSparks } from '../../hero-v2/sparks.js';
import { makeFx } from '../../bullies-v2/fx/fx.js';
import { makeMarks } from '../../bullies-v2/marks.js';
import { materials, clock, GOO_ROOM } from '../../materials/index.js';
import { makeLevel } from '../sim/world.js';
import { floorAt } from '../../../game/src/game/course/solids.js';
import course from '../parts/index.js';
import { makeBot } from '../test/bot.js';
import { makeCtx } from './engine/kit.js';
import { surfaces } from './engine/surfaces.js';
import { clearView } from './engine/clear.js';
import { makeCrew } from './people/crew.js';
import scenery from './engine/scenery.js';
import sponges from './slime/sponges.js';
import slime from './slime/slime.js';
import things from './things.js';
import finds from './people/finds.js';
import chute from '../parts/home/chute.js';
import decor from './decor.js';
import light from './engine/light.js';
import effects from './fx.js';
import hud from './screen/hud.js';
import * as props from './props/index.js';
import sound from './sound.js';
const { sin, cos, min, max, hypot, exp, abs, atan2, round, PI } = Math,
  $ = (id) => document.getElementById(id),
  wrap = (a) => a - 2 * PI * round(a / (2 * PI)),
  clamp = (x, a, b) => min(b, max(a, x)),
  q = new URLSearchParams(location.search),
  still = q.has('still'),
  calm = q.has('calm') || (matchMedia('(prefers-reduced-motion:reduce)').matches && !still),
  weak = matchMedia('(pointer:coarse)').matches;
const LEVELS = {
    low: { detail: 0.45, fine: 0, shadow: 1024, size: 1024, pixel: 1 },
    medium: { detail: 0.7, fine: 1, shadow: 1024, size: weak ? 1024 : 2048, pixel: 1.5 },
    high: { detail: 1, fine: 2, shadow: 2048, size: 2048, pixel: 2 },
  },
  STEPS = ['low', 'medium', 'high'],
  asked = STEPS.includes(q.get('quality')) ? q.get('quality') : null,
  first = asked ?? (weak || !strong() ? 'medium' : 'high');
// Only a graphics card of its own starts on high. Laptops with a shared one (a MacBook Air too) look nearly the same on medium, and stay cool.
function strong() {
  try {
    const g = document.createElement('canvas').getContext('webgl2'),
      x = g.getExtension('WEBGL_debug_renderer_info'),
      name = g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER);
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return /RTX|GTX|GeForce|Radeon (RX|Pro)|Arc|M\d (Pro|Max|Ultra)/i.test(name);
  } catch {
    return false;
  }
}
const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: still,
  }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(42, 1, 0.1, 420), // The bar while it is built. Each step fills its share (seconds on a middling machine), and the page gets a moment to draw it.
  SHARE = {
    slime: 0.5,
    scenery: 0.3,
    sponges: 0.8,
    things: 0.5,
    finds: 0.3,
    chute: 0.3,
    decor: 0.9,
    bake: 1,
    hero: 3,
    crew: 7,
    shaders: 2,
  },
  all_ = Object.values(SHARE).reduce((a, b) => a + b),
  bar = { done: 0, part: 0 };
const show = () => $('bar').style.setProperty('--p', Math.min(1, (bar.done + bar.part) / all_)),
  pause = () =>
    new Promise((r) => {
      show();
      if (document.hidden) setTimeout(r, 0);
      else requestAnimationFrame(() => setTimeout(r, 0));
    });
document.body.prepend(renderer.domElement);
renderer.debug.checkShaderErrors = still || q.has('check'); // asking each shader for its faults means waiting for it: only in tests (?check)
async function start() {
  const size = max(512, +(q.get('size') ?? LEVELS[first].size)),
    times = { before: Math.round(performance.now()) },
    lap = ((t) => (n) => {
      bar.done += SHARE[n] ?? 0;
      bar.part = 0;
      times[n] = Math.round(performance.now() - t);
      t = performance.now();
    })(performance.now());
  const L = makeLevel(course, { calm });
  if (q.get('from'))
    L.restart(
      max(
        0,
        L.checks.findIndex((c) => c.part === q.get('from')),
      ),
    );
  lap('level');
  // Go on where he was. A page without storage (a locked frame) simply starts anew.
  const KEEP = 'slime-lab',
    keep = {
      read() {
        try {
          return JSON.parse(localStorage.getItem(KEEP));
        } catch {
          return null;
        }
      },
      write(o) {
        try {
          o ? localStorage.setItem(KEEP, JSON.stringify(o)) : localStorage.removeItem(KEEP);
        } catch {
          /* not here */
        }
      },
    };
  const again =
    !still &&
    !q.has('bot') &&
    !q.get('from') &&
    (() => {
      try {
        return L.load(keep.read());
      } catch (e) {
        console.warn(e);
        return false;
      }
    })();
  if (!still && !q.has('bot')) {
    const put = () => (L.won ? keep.write(null) : keep.write(L.save()));
    for (const n of ['check', 'friend', 'secret', 'won', 'guzzler', 'press', 'squeezer'])
      L.on(n, () => setTimeout(put, 50));
  }
  const room = makeRoom(renderer, scene),
    mats = surfaces(materials(GOO_ROOM, { low: first === 'low' }), { calm }),
    under = {},
    fx = makeFx(scene, {
      floor: (x, z) => floorAt(L.solids, x, z, L.me.y + 3, 0.1, 0, under)?.y ?? L.me.y - 8,
      reduce: calm,
    });
  scene.add(fx.root ?? new T.Group());
  const ctx = makeCtx({ scene, renderer, camera, L, mats, room, calm, still, fx }),
    marks = makeMarks(scene);
  ctx.quality = LEVELS[first];
  ctx.props = props.default?.(ctx) ?? {};
  await pause();
  const mods = {};
  for (const [n, f] of Object.entries({
    slime,
    scenery,
    sponges,
    things,
    finds,
    chute,
    decor,
    light,
    effects,
    hud,
    sound,
  })) {
    if (q.has('without') && q.get('without').split(',').includes(n)) continue;
    ctx[n] = mods[n] = f(ctx);
    lap(n);
    await pause();
  }
  ctx.bake();
  const clear = clearView(ctx);
  lap('bake');
  await pause();
  const hero = buildHero(renderer, { size: min(size, 2048), anisotropy: 4, rays: still ? 16 : 64 }),
    acts = makeActing(hero.rig, calm),
    sparks = makeSparks(calm),
    palms = [hero.rig.nodes.handR, hero.rig.nodes.handL],
    H = L.me;
  sparks.watch(L.moves.events, camera);
  scene.add(sparks.root, hero.rig.nodes.root, ...hero.under);
  lap('hero');
  await pause();
  const crew = q.has('nobody')
    ? { tick() {} }
    : await makeCrew(ctx, {
        size,
        anisotropy: 4,
        pause: () => {
          bar.part += (SHARE.crew - bar.part) * 0.09;
          return pause();
        },
      });
  ctx.crew = crew;
  lap('crew');
  // ---- settings
  let level = first,
    pixel = 1,
    flash = 0;
  const fit = () => {
    renderer.setPixelRatio(pixel);
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    fx.size?.(innerHeight * pixel, camera.fov);
    sparks.size?.(innerHeight * pixel);
  };
  const quality = (name) => {
    const l = (ctx.quality = LEVELS[(level = name)]);
    hero.fine(l.fine);
    for (const list of Object.values(crew.pools ?? {})) for (const b of list) b.me.paint.shared.uFine.value = l.fine;
    room.shadow(l.shadow);
    ctx.detail = l.detail;
    pixel = min(devicePixelRatio, l.pixel);
    for (const f of ctx.tune) f(l);
    fit();
  };
  addEventListener('resize', fit);
  quality(first);
  // ---- camera: the original's, plus what the player turns by hand, and never inside a wall
  const own = { yaw: 0, pitch: 0, zoom: 1, idle: 9, near: 1, stay: 0 },
    at = new T.Vector3(),
    eye = new T.Vector3(),
    dir = new T.Vector3(),
    film = { on: null };
  // These never push the camera forward: view/clear.js makes a hole in them where it must.
  const SEEN_THROUGH = new Set(['hidden', 'sponge', 'roller', 'sluice', 'shutter']);
  const at_ = new T.Vector3(),
    solid_ = (x, y, z) => {
      const s = L.s.wallAt(x, y, z);
      return s && !SEEN_THROUGH.has(s.skin);
    };
  function room_(x, y, z, far) {
    const rx = cos((own.dirYaw = atan2(dir.x, dir.z))) * 0.4,
      rz = -sin(own.dirYaw) * 0.4,
      hit = (d) => {
        const a = x + dir.x * d,
          b = y + dir.y * d,
          c = z + dir.z * d;
        return solid_(a, b, c) || solid_(a + rx, b, c + rz) || solid_(a - rx, b, c - rz);
      };
    for (let d = 2.4; d <= far; d += 0.6)
      if (hit(d)) {
        let lo = d - 0.6,
          hi = d;
        for (let i = 0; i < 3; i++) {
          const m = (lo + hi) / 2;
          if (hit(m)) hi = m;
          else lo = m;
        }
        return clamp((lo - 0.3) / far, 0.2, 1);
      }
    return 1;
  }
  function look(dt) {
    const c = L.camera;
    own.idle += dt;
    if (own.idle > 2.5 && H.speed > 2) {
      const k = exp(-1.2 * dt);
      own.yaw *= k;
      own.pitch *= k;
    }
    const yaw = c.yaw + own.yaw,
      pitch = clamp(c.pitch + own.pitch + (1 - own.near) * 0.3, 0.04, 1.3),
      wide = clamp(1.25 / camera.aspect, 1, 1.5);
    at.set(c.x, c.y, c.z);
    dir.set(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
    const far = c.dist * own.zoom * wide;
    // How far back is free: a ball of 0.4 m, from here and from where he will be in a moment, so that it starts early and never slams.
    let free = min(
      room_(at.x, at.y, at.z, far),
      room_(at.x + clamp(H.vx ?? 0, -9, 9) * 0.35, at.y, at.z + clamp(H.vz ?? 0, -9, 9) * 0.35, far),
    );
    if (free < own.near - 0.01) own.stay = 0.5;
    else if ((own.stay -= dt) > 0) free = min(free, own.near);
    own.near = dt ? clamp(free, own.near - (24 / far) * dt, own.near + (5 / far) * dt) : free;
    eye.copy(at).addScaledVector(dir, far * own.near);
    const p = L.poolAt(eye.x, eye.y, eye.z);
    if (p && eye.y < p.y + 0.6) eye.y = p.y + 0.6;
    if (!calm) eye.x += sin(H.t * 61) * H.kick * 0.13;
    // A film the level shows for some seconds (L.film): the eye travels there and back again.
    const f = L.show;
    if (f) {
      const k = f.blend;
      eye.lerp(at_.set(...f.eye), k);
      at.lerp(at_.set(...f.at), k);
    }
    camera.position.copy(eye);
    camera.lookAt(at);
    if (film.on) film.on(camera, dt);
    camera.updateMatrixWorld();
    room.span(17, 90);
    room.follow(H.x, H.y, H.z, 2.4);
  }
  // ---- hands
  let drag = null;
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
  let playing = still,
    bot = null,
    padWas = 0;
  const press = (n) => {
      if (!playing) return;
      if (L.show) return void L.skipFilm();
      mods.sound?.wake?.();
      L.press[n]();
    },
    release = (n) => L.release[n]?.(),
    turn = (x, y) => {
      own.yaw += x;
      own.pitch = clamp(own.pitch + y, -0.5, 0.8);
      own.idle = 0;
    };
  // A held stick keeps the direction it was pushed in, also when the camera turns in mid-air. On the ground it slowly follows the camera again.
  const hold = { yaw: PI, way: 0, on: false, t: 0 };
  let last_ = 0;
  function bearing(x, y, m, now) {
    const dt = min(0.1, L.time - last_);
    last_ = L.time;
    if (m < 0.25) {
      hold.on = false;
      hold.yaw = now;
      return now;
    }
    const way = atan2(x, y);
    if (!hold.on || abs(wrap(way - hold.way)) > 0.45 || own.idle < 0.3) {
      hold.on = true;
      hold.way = way;
      hold.yaw = now;
      hold.t = 0;
      return now;
    }
    hold.t = L.s.hero.state === 'ground' ? hold.t + dt : 0;
    if (hold.t > 0.6) hold.yaw += clamp(wrap(now - hold.yaw), -1.8 * dt, 1.8 * dt);
    return hold.yaw;
  }
  function steer() {
    let x = stick.x,
      y = stick.y;
    const pad = navigator.getGamepads?.()[0];
    if (pad) {
      const d = (i) => pad.buttons[i]?.pressed,
        now = (d(0) ? 1 : 0) | (d(1) || d(2) || d(7) ? 2 : 0) | (d(3) || d(5) ? 4 : 0) | (d(9) ? 8 : 0),
        on = now & ~padWas,
        up = padWas & ~now;
      padWas = now;
      if (on & 1) playing ? press('jump') : menu(false);
      if (on & 2) press('hands');
      if (on & 4) press('clap');
      if (on & 8) menu(playing);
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
      now = L.show ? hold.yaw : atan2(at.x - camera.position.x, at.z - camera.position.z),
      m = hypot(x, y),
      c = bearing(x, y, m, now);
    x /= l;
    y /= l;
    want.x = sin(c) * y - cos(c) * x;
    want.z = cos(c) * y + sin(c) * x;
    return want;
  }
  // Ten minutes are not thrown away by one slip.
  function sure(on) {
    const o = $('again');
    if (on) {
      o.dataset.sure = 1;
      o.textContent = 'Really? Press again';
    } else {
      delete o.dataset.sure;
      o.textContent = 'From the beginning';
    }
  }
  function menu(on) {
    playing = !on;
    document.body.classList.toggle('menu', on);
    if (on) {
      L.release.all();
      drag = null;
      sure(false);
      $('go').textContent = L.won ? 'Look around' : L.clock > 1 || again ? 'Go on' : 'Play';
      $('text').textContent = weak
        ? 'Left thumb to move, right side to look. Jump twice for the hand-up. Hands punch, grab and throw. Clap catches a blow.'
        : 'WASD to move · Space to jump, twice for the hand-up · J or click to punch and grab · K to clap · drag to look around';
      $('go').focus();
    }
  }
  $('go').onclick = () => {
    mods.sound?.wake?.();
    menu(false);
  };
  $('again').onclick = () => (L.won || $('again').dataset.sure ? (keep.write(null), location.reload()) : sure(true));
  $('pause').onclick = (e) => {
    e.currentTarget.blur();
    menu(true);
  };
  $('sound').onclick = () => {
    const on = mods.sound?.toggle?.();
    $('sound').textContent = on ? 'Sound off' : 'Sound on';
  };
  $('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  const el = renderer.domElement;
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    if (e.button === 2) return press('clap');
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: performance.now(), hit: false };
    const f = L.s.focus;
    if (e.pointerType === 'mouse' && f && !f.hp && !L.s.hero.carry) {
      drag.hit = true;
      press('hands');
    }
  });
  el.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    drag.far += abs(e.clientX - drag.x) + abs(e.clientY - drag.y);
    if (drag.far < 6) return;
    turn(-(e.clientX - drag.x) * 0.006, (e.clientY - drag.y) * 0.004);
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
      own.zoom = clamp(own.zoom * exp(e.deltaY * 0.001), 0.5, 1.6);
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
    }
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (DO[e.code]) release(DO[e.code]);
  });
  const away = () => {
    keys.clear();
    L.release.all();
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
  // ---- time
  L.on('hurt', () => {
    flash = 1;
    hero.surge(0.7);
  });
  const always = new Set(['p6', 'hall']),
    body = hero.rig.nodes;
  function step(dt) {
    if (dt && (playing || bot)) L.tick(dt, bot ? bot.tick(dt) : steer());
    clock.value = L.time;
    const t = L.time,
      sliding = H.act === 'stand' || H.act === 'run',
      act = H.act;
    if (sliding && L.s.hero.floor?.skin === 'chute') H.act = 'skid';
    acts.tick(H, dt);
    acts.pose(H);
    acts.eye = atan2(camera.position.x - H.x, camera.position.z - H.z);
    H.act = act;
    crew.tick(dt);
    marks.begin();
    for (const f of L.foes)
      if (!f.dead && hypot(f.x - H.x, f.z - H.z) < 30 && (!calm || f.phase !== 'idle')) f.marks?.(marks, L.s.hero);
    for (const w of L.waves) marks.ring(w);
    for (const o of L.things) o.marks?.(marks, L.s.hero);
    look(dt);
    for (const n in mods) mods[n].tick?.(dt, t);
    at.set(H.x, H.y, H.z);
    ctx.near(at, always);
    at.y += 0.75;
    clear.tick(camera, at);
    at.set(L.camera.x, L.camera.y, L.camera.z);
    flash *= exp(-12 * dt);
    hero.skin.paint.shared.uFlash.value = flash * (calm ? 0.02 : 0.1);
    hero.floor = H.groundY;
    for (let i = 0; i < 2; i++) {
      const p = hero.rig.hands[i].portal.push;
      p.value += ((H.fists[i].away ? 1 : 0) - p.value) * min(1, dt * 12);
    }
    hero.rig.cushion = max(0, acts.cushion - 0.3) * 1.4;
    hero.tick(dt, camera);
    body.root.visible = !(L.s.hero.state === 'fall' && L.s.hero.age > 0.25);
    sparks.tick(dt, H, palms, body.body, true);
    fx.tick(dt, camera);
  }
  const draw = () => renderer.render(scene, camera);
  if (q.has('bot')) bot = makeBot(L, { from: q.get('from') });
  window.go = {
    T,
    L,
    ctx,
    scene,
    renderer,
    camera,
    hero,
    crew,
    mods,
    own,
    clear,
    film,
    times,
    step,
    draw,
    quality,
    get info() {
      return { ...renderer.info.render, level, pixel };
    },
    bot(from) {
      bot = from === null ? null : makeBot(L, { from });
    },
    run(sec, f) {
      for (let i = 0; i < sec * 60; i++) {
        f?.(i / 60);
        step(1 / 60);
      }
    },
    // Quick: the simulation alone, without the picture. until: a condition
    skip(sec, until) {
      for (let i = 0; i < sec * 60 && !until?.(); i++) L.tick(1 / 60, bot ? bot.tick(1 / 60) : { x: 0, z: 0 });
      step(1 / 60);
      L.camera.find(L.s.hero);
      step(1 / 60);
    },
    put(x, y, z, yaw = 0) {
      Object.assign(L.s.hero, { x, y, z, yaw, vx: 0, vy: 0, vz: 0, state: 'ground', inv: 9 });
      L.camera.find(L.s.hero);
      L.tick(1 / 60);
      step(1 / 60);
    },
    view(px, py, pz, tx, ty, tz, fov = 42) {
      film.on =
        px === null
          ? null
          : (c) => {
              c.position.set(px, py, pz);
              c.fov = fov;
              c.updateProjectionMatrix();
              c.lookAt(tx, ty, tz);
            };
      step(0);
    },
    // What one picture costs here, with the biggest eaters by part. go.cost([x, y, z])
    cost(at) {
      if (at) this.put(...at);
      step(0);
      const i = renderer.info.render,
        m = renderer.shadowMap;
      m.autoUpdate = false;
      draw();
      const a = [i.calls, i.triangles];
      m.autoUpdate = true;
      draw();
      const f = new T.Frustum().setFromProjectionMatrix(
          new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        ),
        by = {};
      scene.traverseVisible((o) => {
        if (!o.isMesh || !(o.layers.mask & 1) || (o.frustumCulled && !f.intersectsObject(o))) return;
        let g = o;
        while (g.parent && g.parent !== scene) g = g.parent;
        const G = o.geometry,
          n = o.isBatchedMesh
            ? o.triangles
            : (min(G.index ? G.index.count : G.attributes.position.count, G.drawRange.count) / 3) *
              (o.isInstancedMesh ? o.count : 1),
          k = `${g.name || '?'} ${o.name || o.material.name || o.type}${o.isInstancedMesh ? ' many' : ''}`;
        (by[k] ??= [0, 0])[0] += n;
        by[k][1]++;
      });
      return `${at ?? ''}: picture ${a[0]} draws ${round(a[1] / 1e3)}k, shadow ${i.calls - a[0]} draws ${round((i.triangles - a[1]) / 1e3)}k | ${Object.entries(
        by,
      )
        .sort((p, q) => q[1][0] - p[1][0])
        .slice(0, 14)
        .map(([k, v]) => `${k} ${round(v[0] / 1e3)}k/${v[1]}`)
        .join(', ')}`;
    },
    shot() {
      step(0);
      draw();
      return renderer.domElement.toDataURL('image/png');
    },
  };
  // All shaders first and side by side, then the first picture: the other way round each would be waited for on its own.
  step(1 / 60);
  await renderer.compileAsync(scene, camera);
  lap('shaders');
  bar.done -= 1;
  await pause();
  if (!still) await renderer.compileAsync(clear.warm, camera, scene);
  lap('holes');
  draw();
  lap('picture');
  console.log('ready', JSON.stringify(times));
  if (still) return;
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
    step(min(0.05, raw));
    draw();
    if (!done && playing && raw < 0.5) {
      if (n >= 0) laps[n] = raw;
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
      $('bar').remove();
      $('wait').firstElementChild.textContent = 'It could not be built: ' + e.message;
      console.error(e.stack);
    }
  }, 30),
);
