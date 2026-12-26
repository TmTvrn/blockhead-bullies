// The three bullies in one gray room: turn them, make them do everything they can, dent them, or fight them with the hero.
import * as T from 'three';
import { makeRoom } from '../hero-v2/room.js';
import { dress } from './rig.js';
import { player, REEL } from './reel.js';
import { makeMarks } from './marks.js';
import { makeArena } from './arena.js';
import { makeFx } from './fx/fx.js';
import * as SAW from './saw/model.js';
import * as SAWS from './saw/acting.js';
import * as BOMB from './bomb/model.js';
import * as BOMBS from './bomb/acting.js';
import * as WALKER from './walker/model.js';
import * as WALKERS from './walker/acting.js';
import { build as buildHero } from '../hero-v2/hero.js';
import { makeActing as heroActing } from '../hero-v2/acting.js';
import { makeSparks } from '../hero-v2/sparks.js';
const { sin, cos, min, max, hypot, exp, abs, atan2 } = Math,
  $ = (id) => document.getElementById(id),
  clamp = (x, a, b) => min(b, max(a, x)),
  q = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches && !q.has('still'),
  weak = matchMedia('(pointer:coarse)').matches,
  still = q.has('still');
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
    preserveDrawingBuffer: still,
  }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(26, 1, 0.05, 200),
  pause = () => new Promise((r) => setTimeout(r, 0));
document.body.prepend(renderer.domElement);
const CAST = {
    saw: [SAW, SAWS, -3.0, 0.3, 1.2],
    bomb: [BOMB, BOMBS, 3.0, 0.1, 1.2],
    walker: [WALKER, WALKERS, 0, 0.12, -1.9],
  },
  KINDS = Object.keys(CAST);
async function start() {
  const room = makeRoom(renderer, scene),
    fx = makeFx(scene, { floor: 0, reduce: calm }),
    marks = makeMarks(scene),
    crew = {},
    seconds = {};
  room.set(q.get('room') ?? 'studio');
  scene.add(fx.root ?? new T.Group());
  for (const kind of KINDS) {
    const t0 = performance.now(),
      [model, acting, x, yaw, z] = CAST[kind],
      m = model.makeModel(),
      rig = dress(renderer, kind, m.nodes, m.parts, {
        size,
        anisotropy,
        rays: still ? 24 : 64,
        scars: m.marks ?? [],
        whole: true,
      }),
      me = Object.assign({}, m, rig),
      state = {
        time: 3 + x,
        phase: 'idle',
        p: 0,
        move: 0,
        flash: 0,
        mode: '',
        yaw: 0,
        enraged: false,
        locked: false,
        reduce: calm,
        extra: { calm: true },
      };
    me.live ??= {};
    me.act = acting.makeActing(me);
    if (fx.wire) fx.wire(me);
    crew[kind] = { kind, me, state, player: player(kind, state), x, yaw, z, gone: false };
    scene.add(rig.root);
    seconds[kind] = Math.round(performance.now() - t0);
    await pause();
  }
  // ---- camera
  const view = { yaw: 0.35, pitch: 0.1, far: 15.2, x: 0, y: 2.05, z: 0, dyaw: 0, spin: false, k: 0 },
    at = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    dir = new T.Vector3(),
    aim = { ...view };
  let who = 'all',
    playing = false,
    hurting = false,
    pixel = 1,
    level = first,
    arena = null,
    hero = null,
    sparks = null,
    acts = null,
    flash = 0,
    H = null,
    palms = null;
  const fit = () => {
    renderer.setPixelRatio(pixel);
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    fx.size?.(innerHeight * pixel);
    sparks?.size(innerHeight * pixel);
  };
  const quality = (name) => {
    const l = LEVELS[(level = name)];
    for (const k of KINDS) crew[k].me.paint.shared.uFine.value = l.fine;
    hero?.fine(l.fine);
    room.shadow(l.shadow);
    pixel = min(devicePixelRatio, l.pixel);
    fit();
  };
  addEventListener('resize', fit);
  quality(first);
  const orbit = (o, y, p, f) => o.set(sin(y) * cos(p), sin(p), cos(y) * cos(p)).multiplyScalar(f),
    FRAME = {
      all: [0, 2.05, 15.2, 0],
      saw: [-3, 1.4, 8.6, 1.2],
      bomb: [3, 1.85, 10.4, 1.2],
      walker: [0, 2.25, 13.6, -1.9],
    };
  function pick(n) {
    who = n;
    const [x, y, far, z] = FRAME[n];
    Object.assign(aim, { x, y, far, z });
    if (calm || still) Object.assign(view, { x, y, far, z });
    for (const o of document.querySelectorAll('.who')) o.setAttribute('aria-pressed', o.dataset.who === n);
    const names =
      n === 'all'
        ? Object.keys(REEL.saw)
            .filter((c) => KINDS.every((k) => REEL[k][c]))
            .sort((p, r) => (p === 'Walk' ? -1 : 0))
        : Object.keys(REEL[n]);
    $('moves').replaceChildren(
      ...(n === 'all' ? ['Attack!', ...names] : names).map((c) =>
        Object.assign(document.createElement('button'), { textContent: c, onclick: () => does(n, c) }),
      ),
    );
  }
  const does = (n, c) => {
    for (const k of n === 'all' ? KINDS : [n]) {
      crew[k].gone = false;
      crew[k].player.play(c === 'Attack!' ? Object.keys(REEL[k])[0] : c);
    }
  };
  function look(dt) {
    if (view.spin && !drag) view.yaw += dt * 0.5;
    view.yaw += view.dyaw * dt;
    view.dyaw *= exp(-4 * dt);
    const g = dt ? 1 - exp(-6 * dt) : 1;
    for (const k of ['x', 'y', 'z', 'far']) view[k] += (aim[k] - view[k]) * g;
    view.k += ((playing ? 1 : 0) - view.k) * (dt ? 1 - exp(-3.4 * dt) : 1);
    const wide = max(1, (who === 'all' ? 1.5 : 0.8) / camera.aspect);
    orbit(dir, view.yaw, view.pitch, view.far * wide);
    at.set(view.x, view.y, view.z);
    a.copy(at).add(dir);
    let cx = view.x,
      cz = view.z,
      span = who === 'all' ? 6.4 : 3.4;
    if (view.k > 0.002 && arena) {
      const c = arena.camera;
      c.eye(b);
      a.lerp(b, view.k);
      b.set(c.x + (calm ? 0 : sin(H.t * 61) * H.kick * 0.13), c.y, c.z);
      at.lerp(b, view.k);
      cx += (H.x - cx) * view.k;
      cz += (H.z - cz) * view.k;
      span += (13 - span) * view.k;
    }
    camera.position.copy(a);
    if (camera.position.y < 0.05) camera.position.y = 0.05;
    camera.fov = 26 + 16 * view.k;
    camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.045 * (1 - view.k), innerWidth, innerHeight);
    camera.updateProjectionMatrix();
    camera.lookAt(at);
    camera.updateMatrixWorld();
    if (abs(room.key.shadow.camera.right - span) > 0.05) room.span(span, 22 + 26 * view.k);
    room.follow(cx, 0, cz, 0.9 + 0.5 * view.k);
  }
  // ---- fight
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
    DO = { Space: 'jump', KeyJ: 'hands', KeyK: 'clap' };
  const press = (n) => playing && arena.press[n](),
    release = (n) => arena?.release[n]?.(),
    feel = { yaw: 0, pitch: 0.3, dist: 13 },
    turn = (x, y) => {
      feel.yaw += x;
      feel.pitch = clamp(feel.pitch + y, 0.05, 1.1);
      arena.camera.aim(feel.yaw, feel.pitch, feel.dist);
    };
  const rockets = Array.from({ length: 8 }, () => {
    const g = new T.Group();
    g.visible = false;
    scene.add(g);
    return { g, h: null, id: 0 };
  });
  const show = (r) => {
      r.g.visible = true;
      return (r.h ??= fx.attach('rocket', r.g, { r: 0.23 }));
    },
    hide = (r) => {
      r.g.visible = false;
      r.h?.free();
      r.h = null;
      r.id = 0;
    };
  let padWas = 0,
    barrel = 0;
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
      c = atan2(arena.camera.x - camera.position.x, arena.camera.z - camera.position.z);
    x /= l;
    y /= l;
    want.x = sin(c) * y - cos(c) * x;
    want.z = cos(c) * y + sin(c) * x;
  }
  async function enter() {
    if (!hero) {
      document.body.classList.add('busy');
      $('wait').textContent = 'Here comes the hero…';
      await new Promise((r) => setTimeout(r, 40));
      hero = buildHero(renderer, { size: min(size, 2048), anisotropy, rays: still ? 24 : 64 });
      arena = makeArena(calm);
      H = arena.me;
      acts = heroActing(hero.rig, calm);
      sparks = makeSparks(calm);
      sparks.watch(arena.events, camera);
      palms = [hero.rig.nodes.handR, hero.rig.nodes.handL];
      scene.add(sparks.root, hero.rig.nodes.root, ...hero.under);
      hero.fine(LEVELS[level].fine);
      hear();
      fit();
      document.body.classList.remove('busy');
    }
    play(true);
  }
  function play(on) {
    playing = on;
    document.body.classList.toggle('play', on);
    $('play').setAttribute('aria-pressed', on);
    $('play').textContent = on ? 'Stop the fight' : 'Fight them';
    hurt(false);
    marks.begin();
    for (const r of rockets) hide(r);
    hero.rig.nodes.root.visible = on;
    for (const u of hero.under) u.visible = on;
    for (const k of KINDS) {
      const c = crew[k];
      c.player.stop();
      c.gone = false;
    }
    if (on) {
      arena.reset();
      Object.assign(feel, { yaw: 0, pitch: 0.3, dist: 13 * clamp(1 / camera.aspect, 1, 1.45) });
      turn(0, 0);
      $('keys').style.opacity = 1;
      clearTimeout(play.t);
      play.t = setTimeout(() => ($('keys').style.opacity = 0), 9000);
    } else {
      arena.release.all();
      keys.clear();
      if (calm || still) view.k = 0;
    }
  }
  const v = new T.Vector3(),
    v2 = new T.Vector3(),
    base = new T.Vector3(),
    ray = new T.Raycaster(),
    p2 = new T.Vector2();
  function hear() {
    const on = arena.events.on.bind(arena.events),
      P = (e) => ({ x: e.x, y: e.y, z: e.z });
    on('boom', (e) => fx.emit('blast', { ...P(e), r: e.kind === 'rocket' ? 0.9 : (e.power ?? 2) }));
    on('ko', (e) => {
      fx.emit('blast', {
        x: e.x,
        y: e.y + 0.9,
        z: e.z,
        r: e.kind === 'walker' ? 2.4 : 1.3,
        colors: e.kind === 'walker' ? ['blue', 'red', 'yellow'] : ['red', 'yellow', 'blue'],
      });
    });
    on('clink', (e) => {
      if (e.kind !== 'stone') fx.emit('clink', { ...P(e), dir: [-sin(H.turn), 0, -cos(H.turn)] });
    });
    on('hit', (e) => {
      const c = crew[e.kind];
      if (!c) return;
      dent(c, e);
      const w = (e.yaw ?? 0) - c.me.root.rotation.y;
      c.me.act.punch?.([sin(w), 0, cos(w)], min(1.5, e.power ?? 1));
      fx.emit('chips', {
        ...P(e),
        n: 6,
        dir: [-sin(e.yaw ?? 0), 0.6, -cos(e.yaw ?? 0)],
        colors: [e.kind === 'walker' ? 'blue' : 'red', 'yellow'],
      });
    });
    on('revive', (e) => {
      fx.emit('puff', { ...P(e), kind: 'steam', n: 6 });
      crew[e.kind]?.me.damage.clear();
    });
    on('hurt', () => {
      flash = 1;
      hero.surge(0.7);
    });
  }
  // A blow in the arena leaves its mark: from the fist towards his middle, first thing it meets.
  function dent(c, e) {
    v.set(e.x, e.y, e.z);
    v2.set(sin(e.yaw ?? 0), 0, cos(e.yaw ?? 0));
    ray.set(v.addScaledVector(v2, -1.2), v2);
    mark(c, 0.2);
  }
  function mark(c, r) {
    const h = ray.intersectObjects(c.me.meshes, false)[0];
    if (!h) return null;
    h.object.worldToLocal(base.copy(h.point));
    const k = c.kind === 'walker' ? 1.5 : 1;
    c.me.damage.hit(h.object.userData.toy, base, {
      r: r * k * (0.8 + Math.random() * 0.8),
      dent: 0.6 + Math.random() * 0.4,
      scrape: 0.35 + Math.random() * 0.6,
      chip: 0.3 + Math.random() * 0.7,
    });
    return h;
  }
  function strike(cx, cy) {
    p2.set((cx / innerWidth) * 2 - 1, 1 - (cy / innerHeight) * 2);
    ray.setFromCamera(p2, camera);
    let best = null;
    for (const k of KINDS) {
      const c = crew[k],
        h = c.me.root.visible && ray.intersectObjects(c.me.meshes, false)[0];
      if (h && (!best || h.distance < best.h.distance)) best = { c, h };
    }
    if (!best) return;
    const { c, h } = best,
      n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
    mark(c, 0.26);
    c.state.flash = 1;
    c.player.play('Punched');
    fx.emit('chips', {
      x: h.point.x,
      y: h.point.y,
      z: h.point.z,
      n: 8,
      dir: n.toArray(),
      colors: [c.kind === 'walker' ? 'blue' : 'red', 'yellow'],
    });
    fx.emit('clink', { x: h.point.x, y: h.point.y, z: h.point.z, dir: n.toArray() });
  }
  // ---- pointer and keys
  let drag = null,
    gap = 0;
  const el = renderer.domElement,
    touches = new Map(),
    zoom = (k) => {
      aim.far = clamp(aim.far * k, 1.6, 24);
    };
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    if (playing && e.button === 2) return press('clap');
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: false };
    view.dyaw = 0;
    if (playing && e.pointerType === 'mouse') press('hands');
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, e);
      if (touches.size === 2) {
        const [m, n] = [...touches.values()],
          d = hypot(m.clientX - n.clientX, m.clientY - n.clientY);
        if (gap && !playing) zoom(gap / d);
        gap = d;
      }
    }
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.far = true;
    if (playing) turn(-dx * 0.006, dy * 0.004);
    else {
      view.yaw -= dx * 0.008;
      view.pitch = clamp(view.pitch + dy * 0.005, -0.02, 1.4);
      view.dyaw = -dx * 0.2;
    }
  });
  const up = (e) => {
    touches.delete(e.pointerId);
    gap = 0;
    if (playing && e.pointerType === 'mouse') release('hands');
    if (drag?.id !== e.pointerId) return;
    if (!drag.far && hurting) strike(e.clientX, e.clientY);
    drag = null;
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (playing) {
        feel.dist = clamp(feel.dist * exp(e.deltaY * 0.001), 4, 20);
        turn(0, 0);
      } else zoom(exp(e.deltaY * 0.001));
    },
    { passive: false },
  );
  addEventListener('keydown', (e) => {
    if (!playing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (GO[e.code]) {
      e.preventDefault();
      keys.add(e.code);
    } else if (e.repeat) return;
    else if (DO[e.code]) {
      e.preventDefault();
      document.activeElement?.blur?.();
      press(DO[e.code]);
    } else if (e.code === 'Escape') play(false);
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (DO[e.code]) release(DO[e.code]);
  });
  addEventListener('blur', () => {
    keys.clear();
    arena?.release.all();
  });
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
  // ---- buttons
  const hurt = (on) => {
    hurting = on;
    document.body.classList.toggle('aim', on);
    $('hurt').setAttribute('aria-pressed', on);
  };
  for (const o of document.querySelectorAll('.who')) o.onclick = () => pick(o.dataset.who);
  $('spin').onclick = () => {
    view.spin = !view.spin;
    $('spin').setAttribute('aria-pressed', view.spin);
  };
  $('hurt').onclick = () => hurt(!hurting);
  $('heal').onclick = () => {
    for (const k of KINDS) crew[k].me.damage.clear();
  };
  $('play').onclick = (e) => {
    e.target.blur();
    if (playing) play(false);
    else enter();
  };
  $('room').onchange = (e) => {
    room.set(e.target.value);
    e.target.blur();
  };
  $('map').append(
    ...[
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
    ].map((n, i) => new Option(n, i)),
  );
  $('map').onchange = (e) => {
    for (const k of KINDS) crew[k].me.paint.shared.uShow.value = +e.target.value;
    e.target.blur();
  };
  // ---- time
  // Nobody there: nothing of his spins, glows or smokes on.
  const hush = (me) => {
    for (const k in me.live) {
      const l = me.live[k];
      if (typeof l === 'number') me.live[k] = 0;
      else l?.fill?.(0);
    }
  };
  function lineup(dt) {
    for (const k of KINDS) {
      const c = crew[k],
        { root } = c.me,
        s = c.state;
      if (who !== 'all' && who !== k) {
        root.visible = false;
        hush(c.me);
        continue;
      }
      root.position.set(c.x, 0, c.z);
      root.rotation.set(0, c.yaw, 0);
      s.yaw = c.yaw - view.yaw;
      s.time += dt;
      s.flash = max(0, s.flash - dt * 7);
      const said = c.player.tick(dt);
      if (said === 'boom') {
        fx.emit('blast', { x: c.x, y: 1.2, z: c.z, r: 2.4 });
        c.gone = true;
      } else if (said === 'gone') {
        fx.emit('blast', {
          x: c.x,
          y: k === 'walker' ? 1.8 : 1.1,
          z: c.z,
          r: k === 'walker' ? 2.2 : 1.3,
          colors: k === 'walker' ? ['blue', 'red', 'yellow'] : ['red', 'yellow', 'blue'],
        });
        c.gone = true;
      } else if (said === 'back') {
        c.gone = false;
        fx.emit('puff', { x: c.x, y: 0.2, z: c.z, kind: 'steam', n: 6 });
      }
      root.visible = !c.gone;
      c.me.act.pose(s);
      if (dt) c.me.act.tick?.(dt, camera);
      if (!root.visible) hush(c.me);
    }
  }
  function fight(dt) {
    steer();
    arena.tick(dt, want);
    acts.tick(H, dt);
    acts.pose(H);
    acts.eye = atan2(camera.position.x - H.x, camera.position.z - H.z);
    marks.begin();
    for (const f of arena.foes) {
      if (f.kind === 'walker' && f.phase !== 'strike') barrel = 0;
      const c = crew[f.kind],
        { root } = c.me,
        s = c.state;
      root.visible = !f.dead;
      if (f.dead) {
        hush(c.me);
        continue;
      }
      root.position.set(f.x, f.y, f.z);
      root.rotation.set(0, f.yaw, 0);
      Object.assign(s, {
        time: arena.stage.time + 3,
        phase: f.rig(),
        p: f.p,
        move: f.move,
        flash: f.flash,
        mode: f.mode,
        yaw: f.yaw - arena.camera.yaw,
        extra: f.extra,
        enraged: f.round === 3,
        locked: f.p > 0.66,
      });
      c.me.act.pose(s);
      if (dt) c.me.act.tick?.(dt, camera);
      if (!calm || f.phase !== 'idle') f.marks(marks, arena.stage.hero);
    }
    for (const w of arena.waves) marks.ring(w);
    for (const r of rockets) r.on = false;
    for (const s of arena.shots)
      if (s.kind === 'rocket') {
        const r = rockets.find((o) => o.id === s.id) ?? rockets.find((o) => !o.g.visible);
        if (!r) continue;
        if (r.id !== s.id) {
          r.id = s.id;
          r.off =
            s.owner === 'foe' && s.age < 0.1 && crew.walker.me.mouth
              ? crew.walker.me.mouth(barrel++ % 4, new T.Vector3()).sub(v.set(s.x, s.y, s.z))
              : null;
        }
        r.on = true;
        show(r).power = 1;
        r.g.position.set(s.x, s.y, s.z);
        if (r.off) r.g.position.addScaledVector(r.off, exp(-s.age * 5));
        r.g.rotation.set(0, atan2(s.vx, s.vz), 0);
      }
    const c = arena.stage.hero.carry;
    if (c?.kind === 'rocket') {
      const r = rockets.find((o) => !o.on);
      r.on = true;
      r.id = -1;
      show(r).power = 0.15;
      r.g.position.set(c.x, c.y, c.z);
      r.g.rotation.set(0, H.turn, 0);
    }
    for (const r of rockets) if (!r.on && r.g.visible) hide(r);
  }
  function step(dt) {
    if (playing) fight(dt);
    else lineup(dt);
    look(dt);
    fx.tick(dt, camera);
    flash *= exp(-12 * dt);
    for (const k of KINDS) crew[k].me.paint.shared.uFlash.value = crew[k].state.flash * (calm ? 0.02 : 0.1);
    if (hero && playing) {
      hero.skin.paint.shared.uFlash.value = flash * (calm ? 0.02 : 0.1);
      hero.floor = H.groundY;
      for (let i = 0; i < 2; i++) {
        const p = hero.rig.hands[i].portal.push;
        p.value += ((H.fists[i].away ? 1 : 0) - p.value) * min(1, dt * 12);
      }
      hero.rig.cushion = max(0, acts.cushion - 0.3) * 1.4;
      hero.tick(dt, camera);
      sparks.tick(dt, H, palms, hero.rig.nodes.body, playing);
    }
  }
  const draw = () => renderer.render(scene, camera);
  window.go = {
    T,
    renderer,
    scene,
    camera,
    room,
    fx,
    crew,
    view,
    aim,
    seconds,
    does,
    pick,
    enter,
    play,
    strike,
    step,
    draw,
    quality,
    get arena() {
      return arena;
    },
    get level() {
      return level;
    },
    info: renderer.info,
    set: (o) => (Object.assign(view, o), Object.assign(aim, o)),
    run(sec, f) {
      for (let i = 0; i < sec * 60; i++) {
        f?.(i / 60);
        step(1 / 60);
      }
    },
    shot() {
      step(0);
      draw();
      return renderer.domElement.toDataURL('image/png');
    },
  };
  pick('all');
  step(1 / 60);
  if (!still) await renderer.compileAsync(scene, camera);
  draw();
  console.log('ready', JSON.stringify(seconds));
  if (still) return;
  // Too slow for the machine: one level down, then fewer pixels. A step that gained nothing is taken back.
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
    const i = STEPS.indexOf(level),
      old = level,
      px = pixel;
    if (i > 0) {
      quality(STEPS[i - 1]);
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
    const raw = (now - last) / 1000;
    last = now;
    step(min(0.05, raw));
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
      $('wait').textContent = 'They could not be built: ' + e.message;
      console.error(e);
    }
  }, 30),
);
