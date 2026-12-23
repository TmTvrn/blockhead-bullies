// The one renderer. It fits the window, eases off on slow machines and waits
// out a lost display.
import * as T from 'three';
import { makePace } from './pace.js';

const { min, max } = Math;

export function makeDevice(canvas, { lost, back } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, stencil: false });
  let gone = false;
  const pace = makePace(() => size());
  function size() {
    const dpr = min(devicePixelRatio, 2, 2048 / max(1, canvas.clientWidth)) * pace.scale;
    renderer.setSize(max(1, canvas.clientWidth * dpr), max(1, canvas.clientHeight * dpr), false);
  }
  size();
  new ResizeObserver(size).observe(canvas);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    gone = true;
    lost?.();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    gone = false;
    back?.();
  });
  return { renderer, pace, get lost() { return gone; } };
}
