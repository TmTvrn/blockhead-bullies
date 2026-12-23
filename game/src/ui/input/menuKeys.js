// Menus: which directions and buttons went down, on a pad and on a keyboard.
import { gamepads } from './gamepad.js';

export const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', Space: 'ok', Escape: 'back',
};

const PRESSED = {
  up: (b, x, y) => b(12) || y < -0.6, down: (b, x, y) => b(13) || y > 0.6, left: (b, x) => b(14) || x < -0.6, right: (b, x) => b(15) || x > 0.6,
  ok: (b) => b(0) || b(9), back: (b) => b(1),
};
const NAMES = Object.keys(PRESSED);

export function makeMenuKeys(win = globalThis.window) {
  const held = {};
  const is = (g, name) => PRESSED[name]((i) => !!g.buttons[i]?.pressed, g.axes[0] ?? 0, g.axes[1] ?? 0);
  // Marks what is down now and says what was not a moment ago.
  function look() {
    const fresh = [];
    const pads = gamepads(win);
    for (const name of NAMES) {
      let down = false;
      for (const g of pads) if (g?.connected && is(g, name)) down = true;
      if (down && !held[name]) fresh.push(name);
      held[name] = down;
    }
    return fresh;
  }
  return {
    // Whatever is already held must not count as a press.
    settle: look,
    // Which names were pressed since last asked.
    read: look,
  };
}
