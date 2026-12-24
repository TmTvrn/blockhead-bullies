// The controls of the game: keyboard and mouse, gamepad, and two thumbs. Edges
// latch until read() takes them; any buffering belongs to the game.
import { deadzone, gamepads } from './gamepad.js';
import { makeTouch } from './touch.js';

const { SQRT1_2, hypot, max } = Math;

const KEYS = {
  jump: ['Space', 'KeyC'], hand: ['KeyV', 'KeyJ'], clap: ['KeyX', 'KeyK'],
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
};
const NAMES = Object.keys(KEYS);
const PAD = { jump: [0], hand: [2, 1], clap: [5, 7, 3], pause: [9] };
function plugged(win) {
  for (const g of gamepads(win)) if (g?.connected) return g;
  return null;
}
const pushed = (g, i) => !!g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5);

export function makeControls({ canvas, touchRoot, win = globalThis.window }) {
  const doc = win.document ?? globalThis.document;
  const keys = new Set();
  const mouse = new Set();
  // Buttons of the pad that were down when it was last looked at, by number.
  const held = [];
  const does = { jump: false, hand: false, clap: false, pause: false };
  const offs = [];
  const edge = { jump: false, hand: false, clap: false, any: false };
  const out = { x: 0, z: 0, jump: false, jumpHeld: false, hand: false, handHeld: false, clap: false, any: false };
  const lean = { x: 0, y: 0 };
  let device = win.matchMedia?.('(pointer:coarse)').matches ? 'touch' : 'keys';
  let attached = false;
  let raf = 0;
  let looked = false;
  // Whether a pad was there the last time it was looked for.
  let had = false;

  // `onLost` hears that the pad he was playing with has gone.
  const api = { read, release, attach, detach, onPause: null, onLost: null, get device() { return device; } };

  function use(next) {
    if (device === next) return;
    device = next;
    touch?.show(device === 'touch');
  }
  const press = (action) => {
    if (action in edge) edge[action] = true;
    edge.any = true;
  };
  const pause = () => api.onPause?.();
  const touch = touchRoot && makeTouch({ root: touchRoot, win, press, pause, use: () => use('touch') });
  const down = (action) => KEYS[action].some((code) => keys.has(code));

  // `silent` only marks what is down, so that none of it counts as a press.
  function pollPad(silent = false) {
    const g = plugged(win);
    if (!silent) {
      const lost = had && !g && device === 'pad';
      had = !!g;
      if (lost) api.onLost?.();
    }
    lean.x = lean.y = 0;
    let active = false;
    if (g) {
      deadzone(g.axes[0] ?? 0, g.axes[1] ?? 0, lean);
      const dx = pushed(g, 15) - pushed(g, 14);
      const dy = pushed(g, 13) - pushed(g, 12);
      if (dx || dy) {
        const d = hypot(dx, dy);
        lean.x = dx / d;
        lean.y = dy / d;
      }
      active = !!(lean.x || lean.y);
    }
    // Anything that goes down counts as a sign of life.
    for (let i = max(held.length, g?.buttons.length ?? 0) - 1; i >= 0; i--) {
      const on = !!g && pushed(g, i);
      if (on && !held[i]) active = edge.any = true;
      held[i] = on;
    }
    if (active) use('pad');
    for (const action in PAD) {
      const on = !!g && PAD[action].some((i) => pushed(g, i));
      const fresh = on && !does[action];
      does[action] = on;
      if (!fresh || silent) continue;
      if (action === 'pause') pause();
      else press(action);
    }
  }

  function read() {
    pollPad();
    looked = true;
    let x = down('right') - down('left');
    let z = down('down') - down('up');
    if (x && z) {
      x *= SQRT1_2;
      z *= SQRT1_2;
    }
    if (!x && !z) {
      const thumb = touch?.stick;
      x = thumb?.live ? thumb.x : lean.x;
      z = thumb?.live ? thumb.y : lean.y;
    }
    out.x = x;
    out.z = z;
    Object.assign(out, edge);
    out.jumpHeld = down('jump') || does.jump || !!touch?.holds('jump');
    out.handHeld = down('hand') || mouse.has(0) || does.hand || !!touch?.holds('hand');
    edge.jump = edge.hand = edge.clap = edge.any = false;
    return out;
  }

  // For a fresh start: after a page, a defeat or a restart. Presses not yet
  // read are dropped, and whatever is physically held stays held, so he walks
  // on. Buttons still down must not arrive again as new presses, or the A that
  // chose "Resume" would also jump.
  function release() {
    pollPad(true);
    edge.jump = edge.hand = edge.clap = edge.any = false;
  }

  // When nothing can be trusted any more: what is let go out of sight is never
  // heard of.
  function clear() {
    keys.clear();
    mouse.clear();
    touch?.release();
    release();
  }

  function onKeyDown(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const { code } = e;
    if (code === 'Escape' || code === 'KeyP') {
      e.preventDefault();
      if (e.repeat) return;
      use('keys');
      pause();
      return;
    }
    const action = NAMES.find((name) => KEYS[name].includes(code));
    if (!action) return;
    e.preventDefault();
    use('keys');
    // A direction still held after the window came back says so by repeating.
    // A button does not: it has to be pressed again.
    if (e.repeat) {
      if (!(action in edge)) keys.add(code);
      return;
    }
    keys.add(code);
    press(action);
  }

  function onMouseDown(e) {
    if (touch?.recent() || (e.button !== 0 && e.button !== 2)) return;
    e.preventDefault();
    use('keys');
    mouse.add(e.button);
    press(e.button === 0 ? 'hand' : 'clap');
  }

  function listen(target, type, fn) {
    if (!target) return;
    target.addEventListener(type, fn);
    offs.push(() => target.removeEventListener(type, fn));
  }
  // Start must pause and unpause even while the game is not reading.
  function watch() {
    if (!looked) pollPad();
    looked = false;
    raf = win.requestAnimationFrame(watch);
  }
  function attach() {
    if (attached) return;
    attached = true;
    touch?.attach();
    touch?.show(device === 'touch');
    listen(win, 'keydown', onKeyDown);
    listen(win, 'keyup', (e) => keys.delete(e.code));
    listen(win, 'mouseup', (e) => mouse.delete(e.button));
    listen(win, 'blur', clear);
    if (touch) {
      listen(win, 'pointerdown', touch.feel);
      // A finger that lifts over a page, or anywhere else, must not stick.
      listen(win, 'pointerup', touch.end);
      listen(win, 'pointercancel', touch.end);
    }
    listen(doc, 'visibilitychange', () => doc.hidden && clear());
    for (const e of [canvas, touchRoot]) {
      listen(e, 'mousedown', onMouseDown);
      listen(e, 'contextmenu', (menu) => menu.preventDefault());
    }
    clear();
    had = !!plugged(win);
    if (win.requestAnimationFrame) raf = win.requestAnimationFrame(watch);
  }
  function detach() {
    if (!attached) return;
    attached = false;
    while (offs.length) offs.pop()();
    if (raf) win.cancelAnimationFrame(raf);
    raf = 0;
    clear();
    touch?.detach();
  }
  return api;
}
