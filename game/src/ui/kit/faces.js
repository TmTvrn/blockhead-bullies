// One head with several faces, of which one shows. Every face is cut out when
// it is first wanted.
import { pin } from './desk.js';

export function makeFaces(parent, draw, x, y, tall, more) {
  const made = {};
  let shown = '';
  return (name) => {
    if (name === shown) return;
    if (shown) made[shown].style.visibility = 'hidden';
    shown = name;
    made[name] ??= pin(draw(name), x, y, tall, parent, more);
    made[name].style.visibility = 'visible';
  };
}
