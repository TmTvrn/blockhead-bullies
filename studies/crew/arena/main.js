// The page of the arena: the hero against any of the crew. The fight is sim.js, this is the picture, the keys and the clock.
//   #punchy opens with him, #saw+walker with two      ?still nothing moves by itself, window.go steps and shoots (shot.cjs)      ?bot=friend|burst plays itself
//   ?quality=low|medium|high   ?size=1024 paint size
import * as T from 'three';
import { CREW } from 'the-crew';
import { makeRoom } from '../../hero-v2/room.js';
import { build as buildHero } from '../../hero-v2/hero.js';
import { makeActing } from '../../hero-v2/acting.js';
import { makeSparks } from '../../hero-v2/sparks.js';
import { makeFx } from '../../bullies-v2/fx/fx.js';
import { hitWord } from '../kit/hit.js';
import { makeNoise } from '../noise/ear.js';
import { makeMarks } from '../../bullies-v2/marks.js';
import { makeArena } from './sim.js';
import { makeLoader } from './load.js';
import { makeView } from './camera.js';
import { makeBot } from './bot.js';
import { makeFloor } from './floor.js';
import { makeAir } from './air.js';
import { makeHands } from './hands.js';
import { hear } from './heard.js';
import { makeWatch } from './watch.js';
import { makeWords } from './words.js';
const { sin, min, max, exp, abs, atan2 } = Math,
  $ = (id) => document.getElementById(id),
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
const HIT_WORD = { saw: 'the hubs of his blades' }; // here there is room for more than kit/hit.js says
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
  const words = makeWords(),
    { say, tip } = words;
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
        : `Hit ${hitWord(b.id, b.CARD, HIT_WORD)} to take his weapon. Jump for the face.`,
      9,
    );
  }
  const label = () => {
    $('name').textContent = who.map(title).join(' + ');
    for (const b of $('strip').children) b.setAttribute('aria-pressed', who.includes(b.dataset.id));
    $('two').setAttribute('aria-pressed', who.length > 1);
  };
  const near = (id, d) => ids[(ids.indexOf(id) + d + ids.length) % ids.length],
    go = (d) => choose(who.length > 1 ? [near(who[0], d), near(near(who[0], d), 1)] : [near(who[0], d)]);
  let friends = {};
  try {
    friends = JSON.parse(localStorage.getItem('arena') ?? '{}');
  } catch {
    /* private window */
  }
  $('strip').append(
    ...ids.map((id) => {
      const b = document.createElement('button');
      b.dataset.id = id;
      b.textContent = title(id);
      b.classList.toggle('done', !!friends[id]);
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
  A.on('hurt', () => {
    flash = 1;
    hero.surge(0.7);
  });
  hear({
    A,
    F,
    fx,
    say,
    tip,
    helped(id) {
      friends[id] = 1;
      try {
        localStorage.setItem('arena', JSON.stringify(friends));
      } catch {
        /* private window */
      }
      for (const b of $('strip').children) b.classList.toggle('done', !!friends[b.dataset.id]);
    },
  });
  const air = makeAir({ scene, camera, A, fx, calm });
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
  // ---- the menu, and his hands
  let bot = null;
  const hands = makeHands({
    A,
    V,
    el: renderer.domElement,
    playing: still,
    menu,
    go,
    again,
    left() {
      if (hands.playing && !bot && !still) menu(true);
    },
  });
  function menu(on) {
    hands.playing = !on;
    document.body.classList.toggle('menu', on);
    if (on) {
      hands.drop();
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
  addEventListener('hashchange', () => choose(location.hash.slice(1).split('+')));
  // ---- time
  function step(dt) {
    const run = dt && (hands.playing || bot);
    hands.steer();
    if (run) A.tick(dt, bot ? bot.tick(dt) : hands.want);
    acts.tick(H, run ? dt : 0);
    acts.pose(H);
    acts.eye = atan2(camera.position.x - H.x, camera.position.z - H.z);
    words.hearts(A.stage.hero);
    if (dt) words.tick(dt);
    marks.begin();
    for (const f of A.foes) f.marks(marks);
    for (const w of A.waves) marks.ring(w);
    air.rockets();
    look(dt);
    F.tick(run ? dt : 0, A);
    air.ring(dt);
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
    hands.playing = true;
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
  // One level down, then fewer pixels, down to 720 lines.
  function slower() {
    const i = STEPS.indexOf(level),
      old = level,
      px = pixel,
      least = min(1, 720 / innerHeight);
    if (i > 0) {
      quality(STEPS[i - 1]);
      return () => quality(old);
    }
    if (pixel <= least) return null;
    pixel = max(least, pixel * 0.8);
    fit();
    return () => {
      pixel = px;
      fit();
    };
  }
  const watch = makeWatch({ slower, done: !!asked });
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const raw = (now - last) / 1000;
    last = now;
    step(min(0.05, max(0, raw)));
    draw();
    if (job) watch.rest();
    else if (hands.playing && raw < 0.5) watch.lap(raw);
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
