// Two thumbs: a stick that starts wherever the left one lands, and the buttons
// on the right. What the buttons look like is the HUD's business.
import { el } from '../kit/desk.js';
import { deadzone } from './gamepad.js';

const { hypot, min } = Math;
const BUTTONS = { jump: 'Jump', hand: 'Hand', clap: 'Clap', pause: 'Pause' };
const SWALLOW = { passive: false };

// `press(action)` latches an edge, `use()` says that thumbs are playing now.
export function makeTouch({ root, win, press, pause, use }) {
  const base = el('div', 'stick');
  const knob = el('i', '', base);
  const buttons = {};
  // Which finger is on which button.
  const fingers = new Map();
  const stick = { live: false, x: 0, y: 0 };
  let finger = null;
  let ox = 0;
  let oy = 0;
  let touched = -1e9;

  base.setAttribute('aria-hidden', 'true');
  for (const [action, label] of Object.entries(BUTTONS)) {
    const b = buttons[action] = el('button', `tap tap-${action}`, null, label);
    b.dataset.act = action;
    b.tabIndex = -1;
  }

  function holds(action) {
    for (const name of fingers.values()) if (name === action) return true;
    return false;
  }

  const radius = () => min(win.innerWidth, win.innerHeight) * 0.13 || 50;
  function place(r) {
    base.style.transform = `translate(${ox}px,${oy}px)`;
    knob.style.transform = `translate(${stick.x * r * 0.72}px,${stick.y * r * 0.72}px)`;
  }
  function grab(e) {
    finger = e.pointerId;
    ox = e.clientX;
    oy = e.clientY;
    stick.x = stick.y = 0;
    stick.live = true;
    base.classList.add('live');
    place(radius());
  }
  function drag(e) {
    const r = radius();
    let dx = e.clientX - ox;
    let dy = e.clientY - oy;
    const d = hypot(dx, dy);
    // The base follows a thumb that wanders, so turning back is immediate.
    if (d > r) {
      ox += dx * (1 - r / d);
      oy += dy * (1 - r / d);
      dx *= r / d;
      dy *= r / d;
    }
    deadzone(dx / r, dy / r, stick);
    place(r);
  }
  function drop() {
    finger = null;
    stick.x = stick.y = 0;
    stick.live = false;
    base.classList.remove('live');
    knob.style.transform = '';
  }

  // Any finger anywhere says that thumbs are playing, even while the buttons
  // are away, or they would never come back.
  function feel(e) {
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return false;
    touched = Date.now();
    use();
    return true;
  }
  function onDown(e) {
    if (!feel(e)) return;
    e.preventDefault();
    const button = e.target?.closest?.('[data-act]');
    if (button) {
      const { act } = button.dataset;
      if (act === 'pause') return void pause();
      if (!holds(act)) press(act);
      fingers.set(e.pointerId, act);
      button.classList.add('down');
    } else {
      press();
      if (finger === null && e.clientX < win.innerWidth / 2) grab(e);
    }
    try {
      root.setPointerCapture(e.pointerId);
    } catch {
      // A pointer that already lifted cannot be captured.
    }
  }
  function onMove(e) {
    if (e.pointerId !== finger) return;
    e.preventDefault();
    drag(e);
  }
  function onEnd(e) {
    if (e.pointerType === 'touch') touched = Date.now();
    if (e.pointerId === finger) drop();
    const act = fingers.get(e.pointerId);
    if (fingers.delete(e.pointerId) && !holds(act)) buttons[act].classList.remove('down');
  }

  const swallow = (e) => e.preventDefault();
  const LISTEN = [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onEnd], ['pointercancel', onEnd], ['lostpointercapture', onEnd], ['touchmove', swallow, SWALLOW]];

  return {
    stick, holds, feel,
    end: onEnd,
    // Touch screens replay taps as mouse events.
    recent: () => Date.now() - touched < 800,
    show: (on) => root.classList.toggle('on', on),
    release() {
      fingers.clear();
      drop();
      for (const b of Object.values(buttons)) b.classList.remove('down');
    },
    attach() {
      root.replaceChildren(base, ...Object.values(buttons));
      for (const l of LISTEN) root.addEventListener(...l);
    },
    detach() {
      root.classList.remove('on');
      for (const l of LISTEN) root.removeEventListener(...l);
    },
  };
}
