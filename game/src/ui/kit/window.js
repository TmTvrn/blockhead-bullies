// The window everything is laid out in: its shape, its safe edges, its pixels.
import { roomOf, shapeOf } from '../../core/space.js';
import { setGrain } from '../../print/ink.js';
import { el } from './desk.js';

const { min } = Math;

// The board the HUD, the cards and the pages share. `u` is how many pixels a
// design unit gets. `g` makes the corners larger on a phone, where a tenth of
// the screen is not much. `room` is where words and buttons may be.
export function boardOf(w, h, safe) {
  const { tall, short, small } = shapeOf(w, h);
  const u = tall ? w / 1000 : min(w / 1600, h / 1000);
  return { u, W: w / u, H: h / u, tall, short, small, room: roomOf(w, h, u, safe), g: small ? (tall ? 1.14 : 1.42) : 1 };
}

// Whatever is printed next is as fine as the screen can show it.
export const sharpen = (u) => setGrain(u * min(devicePixelRatio || 1, 2));

// The safe area of a phone, asked of the browser the only way it answers.
export function safeArea(parent = document.body) {
  const probe = el('div', 'probe', parent);
  const pads = getComputedStyle(probe);
  const [top, right, bottom, left] = ['Top', 'Right', 'Bottom', 'Left'].map((side) => parseFloat(pads[`padding${side}`]) || 0);
  probe.remove();
  return { top, right, bottom, left };
}

// Calls back once the window has kept a new shape for a moment. Turning a phone
// upside down is one: the notch is on the other side.
export function onReshape(redraw) {
  let wait = 0;
  let was = '';
  const shape = () => [innerWidth, innerHeight, ...Object.values(safeArea())].join();
  addEventListener('resize', () => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      if (was === shape()) return;
      was = shape();
      redraw();
    }, 120);
  });
  was = shape();
}
