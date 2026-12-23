// Reading gamepads, for the game and for the menus.
const INNER = 0.22;
const OUTER = 0.94;
const NONE = [];

// An embedded page that may not use gamepads throws where others return none.
export function gamepads(win) {
  try {
    return win.navigator?.getGamepads?.() ?? NONE;
  } catch {
    return NONE;
  }
}

// Radial, rescaled so the first movement past the dead zone is gentle.
export function deadzone(x, y, out = { x: 0, y: 0 }) {
  const d = Math.hypot(x, y);
  const k = d <= INNER ? 0 : Math.min(1, (d - INNER) / (OUTER - INNER)) / d;
  out.x = x * k;
  out.y = y * k;
  return out;
}
