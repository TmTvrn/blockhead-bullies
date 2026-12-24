// The pages that stop the game: Pip leaning in when you pause, and how it
// went. One is open at a time, over everything else.
import { brush, sheet } from '../../print/ink.js';
import { lay } from '../../print/texture.js';
import { KEYMAP, makeMenuKeys } from '../input/menuKeys.js';
import { press } from '../kit/arm.js';
import { el, put } from '../kit/desk.js';
import { sharpen } from '../kit/window.js';
import { drawPause, pauseSummary } from './pause.js';
import { makePicker } from './picker.js';
import { drawResults, summary } from './results.js';

// Every page prints itself into the box and hands back its column of choices.
// The plan it gets says where words and buttons may be: `S.room`.
const PAGES = { pause: { label: 'Paused', draw: drawPause, says: pauseSummary }, results: { label: 'Results', draw: drawResults, says: summary } };
// A thumb still jumping as the page lands must not restart, in milliseconds.
const GRACE = 350;
// These start over. With a kept run at stake they want a second press.
const RISKY = new Set(['restart', 'again']);

export function makePages(root, { plan, art, animate, reduce, play, device, release, onAction, onSound }) {
  const box = el('div', 'pages', root);
  const pad = makeMenuKeys();
  let name = '';
  let about = null;
  let menu = null;
  let picker = null;
  let quiet = false;
  let raf = 0;
  let opened = 0;
  // The button that waits to be pressed again.
  let armed = null;
  let clocks = [];
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');

  function wipe() {
    clocks.forEach(clearTimeout);
    clocks = [];
    box.replaceChildren();
    menu = null;
    armed = null;
  }

  function disarm() {
    if (!armed) return;
    menu.say(armed.id);
    armed = null;
  }

  // The sheet everything lies on. `paint` puts its colours and folds there.
  function ground(paint) {
    const { W, H } = plan();
    const c = sheet(W, H);
    const x = brush(c);
    paint(x, W, H);
    lay(x, 'tooth', 'overlay', 0.45, W, H);
    return put(c, 0, 0, box, { z: 0 });
  }

  function draw() {
    wipe();
    const S = plan();
    box.style.cssText = `width:${S.W}px;height:${S.H}px;scale:${S.u}`;
    sharpen(S.u);
    // Whatever comes later is as fine as the rest, and never comes if he left.
    const later = (fn, ms) => clocks.push(setTimeout(() => {
      sharpen(S.u);
      fn();
    }, ms));
    menu = PAGES[name].draw({ box, S, ground, later, art, animate, reduce, play, device, quiet, onPick: pick, onMove: disarm }, about);
    const said = el('p', 'said', box);
    said.id = 'page-said';
    said.textContent = PAGES[name].says(about, device());
    box.setAttribute('aria-describedby', said.id);
  }

  function openPicker() {
    picker ??= makePicker(root, { art, reduce, play, onPick(kind, tier) {
      picker.hide();
      onAction('spar', { kind, tier });
      onAction('resume');
    } });
    picker.show();
  }

  function pick(choice) {
    const now = performance.now();
    if (now - opened < GRACE) return;
    const next = press(armed, choice, now, RISKY.has(choice) && !!about?.atStake, GRACE);
    if (next.armed?.id !== armed?.id) {
      disarm();
      armed = next.armed;
      if (armed) {
        menu.say(armed.id, 'Sure?');
        play('move');
      }
    }
    if (!next.act) return;
    if (choice === 'bullies') openPicker();
    else if (choice === 'sound') {
      // Says the opposite now, with the cursor where it was.
      onSound();
      const { at } = menu;
      draw();
      menu.start(at);
      menu.grab();
    } else {
      play(choice === 'resume' ? 'resume' : 'select');
      onAction(choice);
    }
  }

  function act(key) {
    if (picker?.open) picker.act(key);
    else if (key !== 'back') menu.act(key);
    else if (name === 'pause') pick('resume');
  }

  function watch() {
    raf = requestAnimationFrame(watch);
    for (const key of pad.read()) if (name) act(key);
  }

  return {
    get up() { return !!name; },
    open(next, what) {
      name = next;
      about = what;
      opened = performance.now();
      box.hidden = false;
      box.setAttribute('aria-label', PAGES[name].label);
      document.body.classList.add('paged');
      if (name === 'pause') play('pause');
      draw();
      menu.grab();
      pad.settle();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(watch);
    },
    // Without a name: whatever is open.
    close(which = name) {
      if (!name || which !== name) return;
      name = '';
      cancelAnimationFrame(raf);
      picker?.hide();
      wipe();
      box.hidden = true;
      document.body.classList.remove('paged');
      document.activeElement?.blur?.();
      release();
    },
    // Menu keys must never reach the game as jumps. Says whether it was one.
    key(e) {
      const key = name && KEYMAP[e.code];
      if (!key) return false;
      e.preventDefault();
      if (!e.repeat || key !== 'ok') act(key);
      return true;
    },
    redraw() {
      if (!name) return;
      draw();
      menu.grab();
    },
    muted(on) {
      quiet = on;
    },
  };
}
