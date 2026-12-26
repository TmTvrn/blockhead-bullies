// Blocks for judging the paint alone: every color and every metal on the shapes the bullies are made of, no bully in sight.
//   node build.mjs paint && SIZE=1024 node views.cjs paint out.png 900 600 "go.set({far:8,x:0,y:.95})"
// At 2048 the density is about that of the saw; SIZE=1024 is what the walker gets on his 2048 sheet.
import { stage } from './stage.js';
import { dress } from '../rig.js';
import { Board, at, circle, cog } from '../kit/solid.js';
import { mark, wearOf } from '../skin/marks.js';
const { cos, sin, PI } = Math;
function makeModel() {
  const nodes = [],
    parts = [];
  // One block per joint, in rows of four; `turn` shows two sides at once.
  const put = (name, col, row, turn, draw) => {
    nodes.push({ name, at: [(col - 1.5) * 2.35, 1.15 + row * 2.3, 0], turn });
    const b = new Board();
    draw(b, (kind, part = kind, o) => parts.push(b.take(name, kind, part, o)));
  };
  const screw = (b, x, y, z, r = 0.085) => {
    const m = at(x, y, z, PI / 2);
    b.turned(
      [
        [0, 0],
        [r, 0],
        [r, r * 0.35, 1],
        [r * 0.8, r * 0.75, 0.6],
        [r * 0.45, r * 0.95],
        [r * 0.4, r * 0.55],
        [0, r * 0.5],
      ],
      20,
      { at: m },
    );
  };
  put('plate', 0, 1, [-0.1, 0.35, 0], (b, t) => {
    b.box(0, 0, 0, 1.7, 1.7, 0.7, { bevel: 0.05 });
    t('yellow');
    for (const x of [-0.68, 0.68]) for (const y of [-0.68, 0.68]) screw(b, x, y, 0.35);
    t('chrome', 'screws');
  });
  put('cube', 1, 1, [0.1, 0.6, 0], (b, t) => {
    b.block(
      [
        [-0.6, -0.8, -0.5],
        [0.6, -0.8, -0.5],
        [-0.6, -0.8, 0.5],
        [0.6, -0.8, 0.5],
        [-0.85, 0.2, -0.7],
        [0.85, 0.2, -0.7],
        [-0.85, 0.2, 0.7],
        [0.85, 0.2, 0.7],
        [-0.7, 0.8, -0.5],
        [0.7, 0.8, -0.5],
        [-0.7, 0.8, 0.5],
        [0.7, 0.8, 0.5],
      ],
      { bevel: 0.045 },
    );
    t('red');
  });
  put('boot', 2, 1, [0.15, 0.55, 0], (b, t) => {
    b.block(
      [
        [-0.75, -0.45, -0.6],
        [0.75, -0.45, -0.6],
        [-0.75, -0.45, 0.8],
        [0.75, -0.45, 0.8],
        [-0.75, -0.05, 0.8],
        [0.75, -0.05, 0.8],
        [-0.6, 0.35, -0.5],
        [0.6, 0.35, -0.5],
        [-0.6, 0.35, 0.35],
        [0.6, 0.35, 0.35],
      ],
      { bevel: 0.045 },
    );
    t('blue');
    b.box(0, -0.58, 0.1, 1.55, 0.24, 1.5, { bevel: 0.04 });
    t('black', 'sole');
  });
  put('gear', 3, 1, [0, 0.55, 0], (b, t) => {
    b.plate(cog(10, 0.8, 1.04, 0.62, 0.44), -0.18, 0.18, { bevel: 0.035 });
    t('yellow');
    b.plate(circle(0.62, 40), 0.18, 0.24, { bevel: 0.015 });
    t('black');
    b.plate(circle(0.44, 40), 0.24, 0.3, { bevel: 0.015 });
    t('red');
    b.turned(
      [
        [0, 0.25],
        [0.2, 0.25],
        [0.2, 0.42, 1],
        [0.17, 0.45, 1],
        [0.1, 0.45],
        [0.1, 0.52, 1],
        [0.07, 0.55, 1],
        [0, 0.55],
      ],
      32,
      { at: at(0, 0, 0, PI / 2) },
    );
    t('brass', 'hub', {
      axis: [
        [0, 0, 0],
        [0, 0, 1],
      ],
    });
  });
  put('hex', 0, 0, [0.1, 0.3, 0], (b, t) => {
    b.plate(circle(0.85, 6), -0.5, 0.5, { bevel: 0.045 }, [circle(0.5, 28)]);
    t('red');
    b.turned(
      [
        [0, -0.2],
        [0.49, -0.2],
        [0.49, 0.35],
        [0.44, 0.44, 0.6],
        [0.4, 0.4],
        [0.36, 0.1],
        [0, 0.05],
      ],
      40,
      { at: at(0, 0, 0, PI / 2) },
    );
    t('brass', 'cup', {
      axis: [
        [0, 0, 0],
        [0, 0, 1],
      ],
    });
  });
  put('knob', 1, 0, [0.35, 0.4, 0], (b, t) => {
    b.turned(
      [
        [0, -0.8],
        [0.3, -0.8],
        [0.33, -0.76, 1],
        [0.33, -0.1],
        [0.62, -0.1],
        [0.66, -0.06, 1],
        [0.66, 0.3, 0.2],
        [0.62, 0.34, 1],
        [0.5, 0.34],
        [0.5, 0.5],
        [0.46, 0.55, 1],
        [0, 0.55],
      ],
      48,
    );
    t('steel', 'knob', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
  });
  put('key', 2, 0, [0, -0.25, 0], (b, t) => {
    const l = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * 2 * PI,
        k = Math.abs(cos(a)),
        c = 0.58,
        d = Math.sin(a) * c,
        m = k * c + Math.sqrt(Math.max(0, 0.37 ** 2 - d * d)),
        R = k > 0.82 ? m : Math.max(0.2 / Math.max(0.35, Math.abs(sin(a))), 0.2);
      l.push([cos(a) * R, sin(a) * R]);
    }
    b.plate(l, -0.09, 0.09, { bevel: 0.03, band: 0.02 }, [circle(0.2, 20, -0.58, 0), circle(0.2, 20, 0.58, 0)]);
    b.turned(
      [
        [0, -0.6],
        [0.2, -0.6],
        [0.24, -0.56, 1],
        [0.24, -0.4, 1],
        [0.13, -0.36],
        [0.13, 0.2, 1],
        [0, 0.22],
      ],
      28,
      { at: at(0, 0, 0, PI / 2) },
    );
    t('brass', 'key');
  });
  put('blade', 3, 0, [0, 0.5, 0], (b, t) => {
    b.plate(cog(9, 0.72, 0.98, 0.9, 0.12), -0.05, 0.05, { bevel: 0.022 }, [circle(0.2, 20)]);
    t('steel', 'blade');
    b.box(0, -0.05, -0.4, 0.55, 0.55, 0.5, { bevel: 0.05 });
    t('black', 'block');
  });
  const marks = [
    mark('crush', nodes, 'plate', [0.5, 0.45, 0.35], null, 0.26),
    mark('scrape', nodes, 'cube', [-0.2, 0.5, 0.6], [0.35, 0.1, 0.72], 0.09),
    mark('cut', nodes, 'plate', [-0.5, -0.1, 0.35], [-0.1, -0.35, 0.35], 0.02),
    mark('drip', nodes, 'cube', [0.45, 0.12, 0.7], [0.4, -0.35, 0.61], 0.035),
  ];
  return { nodes, parts, marks: [...marks, ...wearOf(nodes, parts, { room: 96 - marks.length })] };
}
if (new URLSearchParams(location.search).has('marks'))
  console.log(JSON.stringify(makeModel().marks.map((m) => [m.kind, m.node, m.w.toFixed(2)])));
stage({ name: 'paint', makeModel });
// How long the whole painting takes, waited for: go.time() in ms.
go.time = (size = 1024, rays = 48) => {
  const m = makeModel(),
    t = performance.now(),
    r = dress(go.renderer, 'again', m.nodes, m.parts, { size, rays, scars: m.marks }),
    b = new Uint8Array(4);
  go.renderer.initRenderTarget(r.maps.targets[1]);
  for (const x of r.maps.targets.slice(0, 2)) go.renderer.readRenderTargetPixels(x, 0, 0, 1, 1, b);
  const all = Math.round(performance.now() - t);
  r.maps.dispose();
  return { size, unfold: Math.round(r.stats.unfold), all };
};
