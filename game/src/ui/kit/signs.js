// Pictures beside the choices that no figure stands for: go on, the last bell,
// once more, home. They draw on a round of 100 by 100.
import { INK, IVORY, getGrain, setGrain } from '../../print/ink.js';
import { trace } from '../../print/paper.js';
import { disc } from './marks.js';

const DRAW = {
  go(x) {
    trace(x, [[34, 22], [80, 50], [34, 78]]);
    x.fill();
  },
  bell(x) {
    x.beginPath();
    x.moveTo(24, 68);
    x.bezierCurveTo(34, 58, 30, 26, 50, 24);
    x.bezierCurveTo(70, 26, 66, 58, 76, 68);
    x.closePath();
    x.fill();
    x.beginPath();
    x.arc(50, 74, 8, 0, 7);
    x.arc(50, 22, 6, 0, 7);
    x.fill();
  },
  again(x) {
    x.lineWidth = 12;
    x.beginPath();
    x.arc(50, 52, 22, -0.5, 4.3);
    x.stroke();
    trace(x, [[40, 14], [66, 30], [38, 46]]);
    x.fill();
  },
  home(x) {
    trace(x, [[50, 18], [84, 50], [74, 50], [74, 78], [57, 78], [57, 58], [43, 58], [43, 78], [26, 78], [26, 50], [16, 50]]);
    x.fill();
  },
};

const kept = {};

// Printed once and at full size, like the figures, whatever the page around it.
export function badge(name) {
  if (kept[name]) return kept[name];
  const d = 190;
  const grain = getGrain();
  setGrain(1);
  kept[name] = disc(d, d, {
    fill: IVORY, tone: null, seed: 7, paint(x) {
      x.scale(d / 100, d / 100);
      x.fillStyle = x.strokeStyle = INK;
      DRAW[name](x);
    },
  });
  setGrain(grain);
  return kept[name];
}
