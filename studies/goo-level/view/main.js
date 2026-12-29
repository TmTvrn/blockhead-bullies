// The page: puts the simulation (sim/, parts/) and the picture (view/) together and runs the clock.
// What the address line may ask for: page/options.js. Keys, touch and gamepad: page/hands.js. For pictures and the console: page/tools.js.
import * as T from 'three';
import { makeRoom } from '../../hero-v2/room.js';
import { build as buildHero, warm as warmHero } from '../../hero-v2/hero.js';
import { unpack as unpackHero } from '../../hero-v2/packed.js';
import { makeActing } from '../../hero-v2/acting.js';
import { makeSparks } from '../../hero-v2/sparks.js';
import { makeFx } from '../../bullies-v2/fx/fx.js';
import { makeMarks } from '../../bullies-v2/marks.js';
import { materials, clock, GOO_ROOM } from '../../materials/index.js';
import { floorAt } from '../../../game/src/game/course/solids.js';
import { makeLevel } from '../sim/world.js';
import course from '../parts/index.js';
import { makeBot } from '../test/bot.js';
import * as options from './page/options.js';
import { makeProgress } from './page/progress.js';
import { keep, keepOn, mindTheCard, resume } from './page/keep.js';
import { makeCamera } from './page/camera.js';
import { makeHands } from './page/hands.js';
import { makeMenu } from './page/menu.js';
import { makeQuality, makeWatchman } from './page/quality.js';
import { makeTools } from './page/tools.js';
import { makeCtx } from './engine/kit.js';
import { surfaces } from './engine/surfaces.js';
import { clearView } from './engine/clear.js';
import { open } from './engine/baked.js';
import { callHelpers } from './engine/cut.js';
import light from './engine/light.js';
import { makeCrew } from './people/crew.js';
import { STANDING } from './standing.js';
import effects from './fx.js';
import hud from './screen/hud.js';
import props from './props/index.js';
import sound from './sound/index.js';

const { min, max, hypot, exp, atan2 } = Math;
const { still, calm, first, from, size } = options;
const $ = (id) => document.getElementById(id);
// Everything the picture is made of, in the order in which it is built and moved.
const MODULES = { ...STANDING, light, effects, hud, sound };
const ALWAYS = new Set(['p6', 'hall']); // these parts are never hidden

const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: still,
});
renderer.debug.checkShaderErrors = still || options.check; // asking each shader for its faults means waiting for it: only in tests
renderer.extensions.has('WEBGL_multi_draw'); // three.js asks once and remembers. Later the answer would wait for all the card has to do by then
document.body.prepend(renderer.domElement);
const isLost = () => renderer.getContext().isContextLost(); // while it was still loading: the sheet of page/keep.js stays

function startLevel() {
  const L = makeLevel(course, { calm });
  if (from)
    L.restart(
      max(
        0,
        L.checks.findIndex((c) => c.part === from),
      ),
    );
  return L;
}

// What build.mjs has worked out beforehand (engine/baked.js). Where it cannot be unpacked the page works it out itself.
// -> what is ready of the hero
async function unpack() {
  try {
    const packed = new Blob([Uint8Array.from(atob($('baked').textContent), (c) => c.charCodeAt(0))]);
    const bytes = await new Response(packed.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    return unpackHero(open(bytes));
  } catch (e) {
    console.warn('nothing worked out beforehand:', e.message);
    return null;
  }
}

async function start() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.1, 420),
    { lap, creep, pause, times } = makeProgress($('bar')),
    L = startLevel(),
    H = L.me;
  callHelpers();
  const heroPacked = await unpack(),
    askHero = warmHero(renderer); // the card makes the programs that paint him while the level is being built
  lap('level');
  const real = !still && !options.plays, // somebody plays it
    again = real && !from && resume(L);
  if (real) keepOn(L);
  if (!still)
    mindTheCard(renderer.domElement, () => {
      renderer.setAnimationLoop(null);
      if (real) keep(L);
    });

  // ---- the picture
  const room = makeRoom(renderer, scene),
    mats = surfaces(materials(GOO_ROOM, { low: first === 'low' })),
    under = {},
    fx = makeFx(scene, {
      floor: (x, z) => floorAt(L.solids, x, z, H.y + 3, 0.1, 0, under)?.y ?? H.y - 8,
      reduce: calm,
    });
  scene.add(fx.root ?? new T.Group());
  const ctx = makeCtx({ scene, renderer, camera, L, mats, room, calm, still, fx }),
    marks = makeMarks(scene);
  ctx.quality = options.LEVELS[first];
  ctx.props = props(ctx);
  await pause();
  const mods = {};
  for (const [n, make] of Object.entries(MODULES)) {
    if (options.without.has(n)) continue;
    ctx[n] = mods[n] = make(ctx);
    lap(n);
    await pause();
  }
  ctx.bake();
  lap('bake');
  // The graphics card can go to work on the programs of the level while the hero is being made. What he has to know of his own he asks
  // first: afterwards every answer would wait for all of these.
  askHero();
  renderer.compile(scene, camera);
  await pause();
  const hero = buildHero(renderer, {
      size: min(size, 2048),
      anisotropy: 4,
      rays: still ? 16 : 64,
      packed: heroPacked,
    }),
    acts = makeActing(hero.rig, calm),
    sparks = makeSparks(calm),
    nodes = hero.rig.nodes,
    palms = [nodes.handR, nodes.handL];
  ctx.hero = hero;
  sparks.watch(L.moves.events, camera);
  scene.add(sparks.root, nodes.root, ...hero.under);
  lap('hero');
  await pause();
  const slowly = () => {
    creep('crew');
    return pause();
  };
  const crew = options.nobody ? { tick() {} } : await makeCrew(ctx, { size, anisotropy: 4, pause: slowly });
  ctx.crew = crew;
  lap('crew');
  await ctx.settle();
  const clear = clearView(ctx);
  lap('settle');

  // ---- the player
  const quality = makeQuality({ ctx, renderer, camera, room, hero, crew, fx, sparks }, first),
    eye = makeCamera({ L, camera, room, calm }),
    play = { on: still, bot: options.plays ? makeBot(L, { from }) : null },
    wake = () => mods.sound?.wake(),
    menu = makeMenu({
      L,
      play,
      again,
      touch: options.touch,
      letGo: () => hands.letGo(),
      wake,
      toggleSound: () => mods.sound?.toggle(),
    }),
    hands = makeHands({ L, play, camera: eye, canvas: renderer.domElement, still, menu, wake });

  // ---- time
  let flash = 0;
  L.on('hurt', () => {
    flash = 1;
    hero.surge(0.7);
  });
  function poseHero(dt) {
    const act = H.act;
    if ((act === 'stand' || act === 'run') && L.s.hero.floor?.skin === 'chute') H.act = 'skid';
    acts.tick(H, dt);
    acts.pose(H);
    acts.eye = atan2(camera.position.x - H.x, camera.position.z - H.z);
    H.act = act;
  }
  // The signs on the floor before a blow.
  function drawMarks() {
    marks.begin();
    for (const f of L.foes)
      if (!f.dead && hypot(f.x - H.x, f.z - H.z) < 30 && (!calm || f.phase !== 'idle')) f.marks?.(marks, L.s.hero);
    for (const w of L.waves) marks.ring(w);
    for (const o of L.work.marks) o.marks?.(marks, L.s.hero);
  }
  function drawHero(dt) {
    flash *= exp(-12 * dt);
    hero.skin.paint.shared.uFlash.value = flash * (calm ? 0.02 : 0.1);
    hero.floor = H.groundY;
    for (let i = 0; i < 2; i++) {
      const p = hero.rig.hands[i].portal.push;
      p.value += ((H.fists[i].away ? 1 : 0) - p.value) * min(1, dt * 12);
    }
    hero.rig.cushion = max(0, acts.cushion - 0.3) * 1.4;
    hero.tick(dt, camera);
    nodes.root.visible = !(L.s.hero.state === 'fall' && L.s.hero.age > 0.25);
  }
  const at = new T.Vector3();
  function step(dt) {
    if (dt && (play.on || play.bot)) L.tick(dt, play.bot ? play.bot.tick(dt) : hands.steer());
    clock.value = L.time;
    poseHero(dt);
    eye.tick(dt); // before the bullies: they ask whether they are in the picture
    crew.tick(dt);
    drawMarks();
    for (const n in mods) mods[n].tick?.(dt, L.time);
    ctx.near(at.set(H.x, H.y, H.z), ALWAYS);
    at.y += 0.75;
    clear.tick(camera, at);
    drawHero(dt);
    sparks.tick(dt, H, palms, nodes.body, true);
    fx.tick(dt, camera);
  }
  const draw = () => renderer.render(scene, camera);
  window.go = makeTools({
    L,
    scene,
    renderer,
    camera,
    play,
    step,
    draw,
    quality,
    film: eye.film,
    own: eye.own,
    ctx,
    hero,
    crew,
    mods,
    clear,
    times,
  });

  // All shaders first and side by side, then the first picture: the other way round each would be waited for on its own.
  step(1 / 60);
  await renderer.compileAsync(scene, camera);
  lap('shaders', 0.5);
  await pause();
  if (!still) await renderer.compileAsync(clear.warm, camera, scene);
  lap('holes');
  draw();
  lap('picture');
  console.log('ready', JSON.stringify(times));
  if (still || isLost()) return;
  if (!play.bot) menu(true);
  crew.start?.();
  const watch = makeWatchman(quality, !!options.asked);
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const seconds = (now - last) / 1000;
    last = now;
    step(min(0.05, seconds));
    draw();
    if (play.on && !crew.busy) watch(seconds); // a picture that carried other work tells nothing about the machine
  });
}

requestAnimationFrame(() =>
  setTimeout(async () => {
    try {
      await start();
      if (!isLost()) document.body.classList.add('ready');
    } catch (e) {
      $('bar').remove();
      $('wait').firstElementChild.textContent = 'It could not be built: ' + e.message;
      console.error(e.stack);
    }
  }, 30),
);
