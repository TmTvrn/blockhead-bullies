// The same posters, for walls inside the world. One sheet with four of them
// side by side, so that a whole valley of walls costs one texture.
import { BLUE, GOLD, INK, IVORY, RED, brush, getGrain, setGrain, sheet, step } from './ink.js';
import { dots, trace } from './paper.js';
import { lay } from './texture.js';
import { AMBER, RUST } from './tones.js';
import { type, word } from './type.js';
import { makeStickers } from './stickers.js';

const LIST = [['king', 'MINE', GOLD, AMBER, RED], ['queen', 'OBEY', RED, RUST, GOLD], ['king', 'SMILE', BLUE, '#0a1f96', IVORY], ['boing', 'KEEP OUT', GOLD, AMBER, INK]];

// -> canvas, 1024 x 384. Poster n covers u from n / 4 to (n + 1) / 4.
export async function printPosters(renderer) {
  await type();
  const art = makeStickers(renderer);
  const was = getGrain();
  setGrain(1);
  const w = 256;
  const h = 384;
  const all = sheet(w * LIST.length, h, 1);
  const x = brush(all);
  LIST.forEach(([kind, text, ground, tone, ink], i) => {
    const one = sheet(w, h, 1);
    const y = brush(one);
    y.fillStyle = ground;
    y.fillRect(0, 0, w, h);
    dots(y, w, h, { pitch: 11, color: tone, tone: (u, v) => step(0.2, 1.1, v * 0.8 + u * 0.3) });
    const him = art.foe(kind, i === 2 ? 'laugh' : 'angry', 'face');
    y.drawImage(him, (w - 270) / 2, 8, 270, (270 * him.height) / him.width);
    y.fillStyle = INK;
    trace(y, [[0, 282], [w, 262], [w, h], [0, h]]);
    y.fill();
    const t = word(text, { w: w - 28, h: 66, fill: ink === INK ? IVORY : ink, top: [6, -8], bot: [6, -6], worn: 0.5, seed: 4 + i });
    y.drawImage(t, 14 - t.pad, 300 - t.pad + t.lo, t.w, t.h);
    lay(y, 'folds', 'hard-light', 0.34, w, h, { ox: i * 120, scale: 0.8 });
    x.drawImage(one, i * w, 0, w, h);
  });
  setGrain(was);
  return all;
}
