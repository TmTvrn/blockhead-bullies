// Menus on a gamepad: which directions and buttons went down since last asked.
import { gamepads } from './stageInput.js';

export function makePad(win = globalThis.window) {
  let held = new Set();
  const look = () => {
    const down = new Set();
    for (const g of gamepads(win)) {
      if (!g?.connected) continue;
      const b = (i) => !!g.buttons[i]?.pressed;
      const [x = 0, y = 0] = g.axes;
      if (b(12) || y < -0.6) down.add('up');
      if (b(13) || y > 0.6) down.add('down');
      if (b(14) || x < -0.6) down.add('left');
      if (b(15) || x > 0.6) down.add('right');
      if (b(0) || b(9)) down.add('ok');
      if (b(1)) down.add('back');
    }
    return down;
  };
  return {
    // Whatever is already held must not count as a press.
    settle() {
      held = look();
    },
    read() {
      const down = look();
      const fresh = [...down].filter((k) => !held.has(k));
      held = down;
      return fresh;
    },
  };
}

export const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', Space: 'ok', Escape: 'back',
};
