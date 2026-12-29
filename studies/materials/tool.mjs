// The bench of the materials.   node studies/materials/tool.mjs build            studies/materials/dist/bench.html, opens by itself
//                               node studies/materials/tool.mjs plank,rose sun   photographs them beside the approved pictures: dist/plank,rose-sun.jpg
//                               node studies/materials/tool.mjs maps             the shared tiles, dist/maps.jpg
import { readFileSync } from 'node:fs';
import { savePicture } from '../tools/browser.mjs';
import { writePage } from '../tools/bundle.mjs';
import { look, pathOf } from './page.mjs';
const [what = 'build', light = 'studio', near = '1,.42', flags = ''] = process.argv.slice(2),
  save = (name, url) => savePicture(pathOf('dist', name), url);
// Where each material lies in the approved pictures: x, y, width, height.
const A = 'scene-A-wind-up-valley.png',
  B = 'scene-B-slime-lab.png',
  C = 'scene-C-car-canyon.png',
  CROP = {
    plank: [A, 150, 800, 300, 225],
    rose: [A, 820, 700, 200, 150],
    gold: [A, 1000, 610, 200, 150],
    meadow: [A, 40, 640, 270, 200],
    leaf: [A, 0, 370, 200, 230],
    trunk: [A, 30, 600, 100, 90],
    brass: [A, 1340, 440, 196, 200],
    spring: [A, 225, 490, 180, 150],
    river: [A, 1120, 720, 340, 280],
    rim: [A, 1180, 540, 250, 130],
    cloud: [A, 480, 0, 240, 100],
    hill: [A, 620, 120, 280, 180],
    slime: [B, 230, 40, 170, 300],
    foam: [B, 0, 720, 330, 260],
    floor: [B, 400, 860, 460, 160],
    lilac: [B, 1160, 670, 340, 280],
    violet: [B, 100, 60, 180, 230],
    clear: [B, 0, 60, 180, 180],
    steel: [B, 1340, 730, 60, 60],
    wall: [B, 380, 180, 120, 200],
    track: [C, 1080, 760, 360, 270],
    rail: [C, 200, 700, 200, 150],
    clip: [C, 140, 800, 180, 180],
    silver: [C, 700, 720, 280, 210],
    stripe: [C, 870, 720, 170, 128],
    red: [C, 330, 290, 180, 135],
    blue: [C, 660, 370, 240, 180],
    chrome: [C, 60, 640, 220, 200],
    worn: [C, 350, 510, 210, 100],
    iron: [C, 0, 680, 90, 180],
    rubber: [C, 625, 750, 140, 210],
    teal: [C, 0, 120, 260, 200],
    rock: [C, 60, 20, 260, 195],
    haze: [C, 980, 380, 200, 120],
    glass: [C, 780, 800, 100, 100],
  };
// In the browser: these pieces of the pictures, three times as large.
const cutOut = async (list) => {
  const got = {},
    out = [];
  for (const [url, x, y, w, h] of list) {
    if (!url) {
      out.push(null);
      continue;
    }
    const im = (got[url.length] ??= await (async () => {
        const i = new Image();
        i.src = url;
        await i.decode();
        return i;
      })()),
      c = document.createElement('canvas');
    c.width = w * 3;
    c.height = h * 3;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, x, y, w, h, 0, 0, w * 3, h * 3);
    out.push(c.toDataURL('image/png'));
  }
  return out;
};
async function photograph(p) {
  const kinds = what.split(','),
    nears = near.split(',').map(Number),
    scene = (name) =>
      'data:image/png;base64,' + readFileSync(pathOf('../../assets/requests/toy-scenes/v1', name), 'base64'),
    pieces = kinds.map((k) => (CROP[k] ? [scene(CROP[k][0]), ...CROP[k].slice(1)] : [null])),
    cuts = await p.evaluate(cutOut, pieces),
    jobs = kinds.flatMap((k, i) => [...(cuts[i] ? [[k, '', 1, cuts[i]]] : []), ...nears.map((n) => [k, light, n])]),
    name = `${what}-${light}.jpg`,
    began = Date.now();
  save(name, await p.evaluate(([j, cols]) => window.sheet(j, 640, 480, cols), [jobs, 1 + nears.length]));
  console.log(pathOf('dist', name), Date.now() - began, 'ms', await p.evaluate(() => window.info()));
}
async function photographTiles(p) {
  const [url, stat] = await p.evaluate(() => window.maps());
  save('maps.jpg', url);
  console.log(stat);
}
const page = pathOf('dist/bench.html');
await writePage(page, pathOf('bench.js'), { title: 'Materials' });
console.log(page);
if (what !== 'build') await look(page, '?still' + flags, what === 'maps' ? photographTiles : photograph);
