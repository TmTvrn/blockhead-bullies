// Whole-screen paper: the page Pip slams over the picture while a place is
// being built, and the poster a villain arrives on. Both leave the same way. A
// fist comes through and the pieces fly.
import { brush, clamp, getGrain, setGrain, sheet, stick } from '../../print/ink.js';
import { type } from '../../print/type.js';
import { el } from '../kit/desk.js';
import { makeShelf } from '../kit/shelf.js';
import { boardOf, safeArea } from '../kit/window.js';
import { paste, quick, span } from './moves.js';
import { ownPage } from './ownPage.js';
import { fly, shatter } from './shatter.js';
import { villainPage } from './villainPage.js';

const { cos, max, min, round, sin } = Math;
// When the picture shakes: [after, how far, how long].
const SHAKES = { own: [[0.1, 20, 0.16], [0.27, 12, 0.14]], villain: [[0.36, 14, 0.24], [0.6, 10, 0.16]], tear: [[0, 22, 0.2]] };

export function makePaper(parent, { reduce, art, play }) {
  const c = el('canvas', 'paper', parent);
  c.hidden = true;
  const x = c.getContext('2d');
  const once = makeShelf(() => S, () => setGrain(scale));
  let S = null;
  let scale = 1;
  // What is up: { draw(t), t, till, done, shakes }, and `whole` once it goes.
  let scene = null;
  let raf = 0;
  let last = 0;

  function fit() {
    const k = min(devicePixelRatio || 1, 1.25);
    S = boardOf(innerWidth, innerHeight, safeArea());
    c.width = round(innerWidth * k);
    c.height = round(innerHeight * k);
    scale = S.u * k;
  }

  // Prints everything a page needs, and leaves the grain as it was.
  function print(make, card) {
    const was = getGrain();
    const page = make({ x, S, once, art }, card);
    setGrain(was);
    return page;
  }

  function draw() {
    const { t } = scene;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, c.width, c.height);
    x.scale(scale, scale);
    let shake = 0;
    for (const [at, far, long] of scene.shakes) if (t > at && t < at + long) shake += (1 - (t - at) / long) * far;
    if (shake) x.translate(sin(t * 190) * shake, cos(t * 230) * shake);
    scene.draw(t);
    x.globalAlpha = 1;
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    // After a long freeze the frame's own clock can lie behind ours.
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    scene.t += dt;
    draw();
    if (scene.t < scene.till) return;
    const { done } = scene;
    scene.till = Infinity;
    done();
  }

  // The thumbs make room for a villain: the HUD fades them.
  const pose = (on) => document.body.classList.toggle('posing', on);

  function clear() {
    pose(false);
    cancelAnimationFrame(raf);
    scene = null;
    c.hidden = true;
  }

  // Puts a page up and settles once it has landed.
  async function show(kind, make, card, till) {
    fit();
    await type();
    const page = print(make, card);
    return new Promise((done) => {
      scene = { draw: page, t: card.from || 0, till, done, shakes: SHAKES[kind] };
      if (reduce) {
        Object.assign(scene, {
          till: 0.2, shakes: [], draw(t) {
            x.globalAlpha = span(t, 0, 0.15);
            page(9);
          },
        });
      }
      pose(kind === 'villain');
      c.hidden = false;
      last = performance.now();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    });
  }

  // His fist follows the hole it made, and is gone.
  function burst(shards, cx, cy) {
    const fist = art.fist();
    return (t) => {
      fly(x, shards, t);
      const late = max(0, t - 0.13);
      const g = 0.3 + 1.1 * quick(span(t, 0, 0.1)) - 3 * late;
      if (g > 0.05) paste(x, fist, cx - late * 300, cy + late * 1000, -0.1, (g * S.H * 0.62) / fist.height);
    };
  }

  function fade(whole) {
    return (t) => {
      x.globalAlpha = 1 - span(t, 0, 0.18);
      stick(x, whole);
    };
  }

  // The fist comes through whatever is up.
  function tear() {
    if (!scene || scene.whole) return Promise.resolve();
    play('tear');
    pose(false);
    const { W, H } = S;
    const whole = sheet(W, H, scale);
    whole.k = scale;
    brush(whole).drawImage(c, 0, 0, W, H);
    const [cx, cy] = [W * 0.5, H * 0.52];
    return new Promise((resolve) => {
      scene = {
        whole, t: 0, draw: reduce ? fade(whole) : burst(shatter(whole, W, H, cx, cy), cx, cy), till: reduce ? 0.2 : 0.85, shakes: reduce ? [] : SHAKES.tear, done() {
          clear();
          resolve();
        },
      };
      last = performance.now();
    });
  }

  addEventListener('resize', () => {
    if (!scene) return;
    // A page cannot be stretched. It simply goes.
    const { done } = scene;
    clear();
    done();
  });

  return {
    get up() { return !!scene; },
    page(title) {
      play('through');
      return show('own', ownPage, { title: title.toUpperCase() }, 0.55);
    },
    villain: (card) => show('villain', villainPage, card, 0.85),
    tear, clear,
    dispose() {
      clear();
      c.remove();
    },
    // Prints a villain's poster ahead of his cue.
    prepare(card) {
      fit();
      print(villainPage, card);
    },
  };
}
