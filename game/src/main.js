// The front door: a title, the modes behind it, and the few things that belong
// to neither (sound, focus, a lost display, a fault).
/* global __BUILD__ */
import { makeSession } from './app/session.js';
import { makeAudio } from './audio/audio.js';
import { makeMusic } from './audio/music/music.js';
import { best } from './modes/best.js';
import { MODES, ORDER } from './modes/index.js';
import { makeDevice } from './view/device.js';
import { makeTitle } from './view/title.js';
import { makeFront } from './ui/front/front.js';
import { makeHud } from './ui/hud/hud.js';
import { makeControls } from './ui/input/controls.js';
import { load, save } from './core/storage.js';

const $ = (id) => document.getElementById(id);
// The build writes this in. A tester reads it out from the title or the box.
const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'unbuilt';
const tag = (name, words) => Object.assign(document.createElement(name), { textContent: words });
const audio = makeAudio({ makeMusic });
const blip = (name, more) => audio.play(name, more);
// At home nobody moves and nothing is dangerous, but the wind still blows.
const still = { x: 0, y: 0, z: 0, height: 0, act: 0, works: 0, flow: 0, speed: 0, freed: 1, hums: 0, round: 0, danger: 0, quiet: true, machines: [] };
const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
let muted = load('mute') === 'true';
let title = null;
let play = null;
let busy = false;
let broken = false;
let loop = 0;

// The yellow box: what is wrong, perhaps a way out, and which build this is.
// After a fault it stays as it is.
function trouble(text, ...more) {
  if (broken && !more.length) return;
  $('error').hidden = !text;
  $('error').replaceChildren(...(text ? [tag('p', text), ...more, tag('small', `Version ${BUILD}`)] : []));
}

// Something broke while it was running. Stop once, say so, and leave what is
// saved where it is. Only a fresh page goes on from here.
function crash(err) {
  if (broken) return;
  broken = true;
  console.error(err);
  const again = tag('button', 'Reload');
  again.onclick = () => location.reload();
  trouble('Something went wrong and the game has stopped. What you saved is still there.', again);
  again.focus();
  // Whatever else is broken, each of these gets its turn.
  for (const stop of [
    () => cancelAnimationFrame(loop),
    () => audio.enable(false),
    () => audio.suspend(),
    () => input.detach(),
    () => { for (const id of ['front', 'play', 'touch']) $(id).inert = true; },
  ]) {
    try {
      stop();
    } catch (more) {
      console.warn(more);
    }
  }
}

let device;
try {
  device = makeDevice($('world'), {
    lost() {
      play?.pause();
      trouble('Graphics interrupted. Waiting for the display to return.');
    },
    back: () => trouble(''),
  });
} catch (err) {
  trouble('This game needs WebGL 2. Try a browser with hardware acceleration turned on.');
  throw err;
}

window.addEventListener('error', (e) => e.error && crash(e.error));
window.addEventListener('unhandledrejection', (e) => crash(e.reason));
// A stopped game takes no more keys. The reload button still does: it is the
// browser that presses it.
window.addEventListener('keydown', (e) => broken && e.stopImmediatePropagation(), true);

const input = makeControls({ canvas: $('world'), touchRoot: $('touch') });
// The motion setting each was built with. A change is taken up at the next
// place entered, and nothing reloads, so a run is not lost to it.
let hud, front, hudStill, frontStill;
function makeScreens() {
  if (frontStill !== reduceQuery.matches) {
    front?.dispose();
    frontStill = reduceQuery.matches;
    front = makeFront($('front'), { renderer: device.renderer, reduce: frontStill, play: blip, modes: MODES, order: ORDER, best, onStart: enter, onSound: sound });
    front.muted(muted);
    $('front').append(Object.assign(tag('p', BUILD), { className: 'build' }));
  }
}
function makePlayScreen() {
  if (hudStill === reduceQuery.matches) return;
  play?.dispose();
  play = null;
  hud?.show(false);
  $('play').replaceChildren();
  hudStill = reduceQuery.matches;
  hud = makeHud($('play'), { renderer: device.renderer, reduce: hudStill, play: blip, device: () => input.device, release: () => input.release() });
  hud.muted(muted);
  hud.onTakeover = takeover;
  hud.onSound = () => sound();
}

function sound(on = muted) {
  muted = !on;
  audio.enable(on);
  front.muted(muted);
  hud.muted?.(muted);
  save('mute', muted);
}

function enter(id, options = {}) {
  if (busy || device.lost) return;
  busy = true;
  trouble('');
  audio.start();
  audio.play('select');
  front.curtain(async () => {
    // The first press may have been this one. Give the recordings a moment.
    await Promise.race([audio.ready, new Promise((r) => setTimeout(r, 300))]);
    audio.prepare(400);
    title?.dispose();
    title = null;
    makePlayScreen();
    play ??= makeSession({
      renderer: device.renderer, audio, hud, input, reduce: reduceQuery.matches, onExit: home, onPlay: enter,
      onHands: () => document.body.classList.remove('watching', 'reel'),
    });
    device.pace.rest();
    front.leave();
    document.body.className = options.trailer ? 'watching reel' : options.watch ? 'watching' : '';
    input.attach();
    hud.show(true);
    play.start(id, options);
    busy = false;
  }, options.watch ? 'Watch' : MODES[id].name).catch(giveUp);
}

// Something broke on the way in, at the curtain or behind it. Back to the title,
// and say so until the next press or key.
function giveUp(err) {
  if (broken) return;
  console.error(err);
  trouble('That did not start. You are back at the title, so you can try again or pick another place.');
  busy = false;
  play?.stop();
  input.detach();
  hud.show(false);
  home();
  const clear = () => {
    trouble('');
    for (const type of ['pointerdown', 'keydown']) document.removeEventListener(type, clear);
  };
  for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, clear);
}

function home() {
  if (play?.active) {
    play.stop();
    input.detach();
    hud.show(false);
  }
  device.pace.rest();
  document.body.className = '';
  audio.scene('title');
  makeScreens();
  front.home();
}

function takeover() {
  play?.takeover();
}

document.addEventListener('pointerdown', () => broken || audio.start());
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  audio.start();
  if (e.code === 'KeyM' && !e.repeat) sound();
  else if (play?.active) {
    if (e.code === 'Enter' && !e.repeat && !(e.target instanceof HTMLButtonElement)) takeover();
  } else front.key(e);
});
window.addEventListener('blur', () => broken || play?.pause());
document.addEventListener('visibilitychange', () => {
  if (broken) return;
  if (!document.hidden) return audio.wake();
  play?.pause();
  return audio.suspend();
});

let old = performance.now();
// The next frame is only asked for when this one came through.
function frame(now) {
  try {
    step(now);
  } catch (err) {
    return crash(err);
  }
  if (!broken) loop = requestAnimationFrame(frame);
}

function step(now) {
  const real = (now - old) / 1000;
  old = now;
  if (device.lost || busy) return;
  const dt = Math.min(0.085, real);
  if (play?.active) {
    device.pace.sample(real, audio.prepare(0));
    play.frame(dt);
    return;
  }
  title ??= makeTitle(device.renderer, { reduce: reduceQuery.matches });
  title.draw(dt, front.plan);
  front.tick(dt);
  // The sounds are made here, a few milliseconds at a time.
  audio.prepare(3);
  audio.live(still);
}

makeScreens();
makePlayScreen();
sound(!muted);
home();
const params = new URLSearchParams(location.search);
const asked = params.has('watch') || params.has('trailer') ? 'valley' : ORDER.find((id) => params.has(id));
if (asked) {
  // Any bell of a stage can be the start: ?valley&bell=4
  enter(asked, { watch: params.has('watch') || params.has('demo'), trailer: params.has('trailer'), from: Number(params.get('bell') || -1) });
}
loop = requestAnimationFrame(frame);
