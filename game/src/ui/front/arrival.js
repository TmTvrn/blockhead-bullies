// How the title arrives: the poster slaps on, he comes through it, the name
// lands on top. Times are milliseconds.
import { DROP, SLAM } from '../kit/motion.js';

const FIST = 480;
export const SOUNDS = [['paste', 90], ['through', FIST], ['stamp', FIST + 330], ['uiSlam', FIST + 420]];

export function arrive({ L, wall, layers, poster: { page, plug, flaps }, logo, menu, stickers, animate }) {
  const { hole: [cx, cy] } = L;
  const at = `${cx}px ${cy}px`;
  for (const c of [page, plug]) animate(c, [{ transform: 'translateY(-104%) skewX(3deg)' }, { transform: 'none' }], { duration: 230, easing: DROP });
  plug.hidden = false;
  plug.style.transformOrigin = at;
  animate(plug, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.2 }, { transform: 'scale(1.9) rotate(9deg)', opacity: 0 }], { delay: FIST, duration: 240, easing: 'ease-out', fill: 'both', composite: 'add' })
    .onfinish = () => (plug.hidden = true);
  for (const f of flaps) animate(f, [{ opacity: 0 }, { opacity: 0 }], { duration: FIST });
  for (const n of ['body', 'head', 'fist']) {
    const [small, large] = n === 'fist' ? [0.1, 1.22] : [0.45, 1.07];
    layers[n].style.transformOrigin = at;
    animate(layers[n], [{ scale: small, opacity: 0 }, { scale: small, opacity: 1, offset: 0.01 }, { scale: large, offset: 0.55 }, { scale: 1, opacity: 1 }], { delay: FIST - 20, duration: 300, easing: DROP });
  }
  animate(wall, [0, 18, -14, 9, -5, 0].map((d) => ({ transform: `translate(${d}px,${-d * 0.7}px)` })), { delay: FIST + 60, duration: 260 });
  [...logo.children].forEach((c, i) => animate(c, [{ transform: i ? 'scale(2.4)' : 'translateX(-110%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: FIST + 180 + i * 90, duration: 130, easing: i ? DROP : SLAM }));
  menu.flyIn(FIST + 330);
  stickers.forEach(({ b }, i) => animate(b, [{ scale: 0 }, { scale: 1 }], { delay: FIST + 580 + i * 70, duration: 200, easing: SLAM }));
}
