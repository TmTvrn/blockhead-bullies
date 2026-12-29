// node studies/materials/cubes.mjs                 the page, dist/cubes.html
// node studies/materials/cubes.mjs plum,cliff      one row a surface beside its crop of the picture: dist/card-plum,cliff.jpg
// node studies/materials/cubes.mjs wall [0-5] [sunset] [WxH]     all of them: dist/wall-0-studio.jpg (0 finished, 1 color, 2 roughness, 3 metal, 4 relief, 5 lacquer)
import { readFileSync } from 'node:fs';
import { savePicture } from '../tools/browser.mjs';
import { writePage } from '../tools/bundle.mjs';
import { look, pathOf } from './page.mjs';
const [what, layer = '0', lit = 'studio', px = '1920x1080'] = process.argv.slice(2),
  card = what && what !== 'wall' ? 'card-' + what : '',
  save = (name, url) => savePicture(pathOf('dist', name), url);
// Where each lies in the picture: x, y, edge in pixels.
const CROP = {
  track: [1396, 690, 96],
  rail: [246, 664, 90],
  clip: [1368, 566, 84],
  chrome: [150, 850, 120],
  iron: [300, 812, 70],
  chute: [1395, 330, 80],
  ball: [1398, 368, 60],
  bronze: [380, 120, 80],
  plum: [128, 8, 62],
  terracotta: [200, 206, 64],
  sandstone: [155, 98, 82],
  apricot: [1444, 320, 52],
  cliff: [895, 100, 90],
  magenta: [912, 676, 70],
  stripe: [1096, 696, 65],
  chalk: [1040, 660, 50],
  worn: [1060, 850, 64],
  leather: [738, 580, 54],
  fin: [628, 532, 80],
  glass: [978, 740, 90],
  rubber: [778, 764, 70],
  whitewall: [688, 780, 60],
  red: [470, 512, 44],
  blue: [430, 572, 56],
};
// In the browser: these squares of the picture, all of one size.
const cutOut = async ([u, l]) => {
  const im = new Image();
  im.src = u;
  await im.decode();
  return l.map((c) => {
    if (!c) return null;
    const o = document.createElement('canvas');
    o.width = o.height = 420;
    const g = o.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, c[0], c[1], c[2], c[2], 0, 0, 420, 420);
    return o.toDataURL();
  });
};
async function photographWall(p) {
  const [w, h] = px.split('x').map(Number),
    name = `wall-${layer}-${lit}.jpg`;
  save(name, await p.evaluate((o) => window.wall(...o), [w, h, +layer, lit]));
  console.log(pathOf('dist', name), JSON.stringify(await p.evaluate(() => window.info())));
}
async function photographCard(p) {
  const list = what.split(','),
    picture = 'data:image/jpeg;base64,' + readFileSync(pathOf('../car-canyon/reference/picture.jpg'), 'base64'),
    crops = await p.evaluate(cutOut, [picture, list.map((k) => CROP[k])]);
  save(card + '.jpg', await p.evaluate(([k, c]) => window.card(k, c), [list, crops]));
  console.log(pathOf('dist', card + '.jpg'));
}
const page = pathOf('dist', (card || 'cubes') + '.html');
await writePage(page, pathOf('cubes.js'), { template: pathOf('cubes.html') });
console.log(page);
if (what) await look(page, '?still', what === 'wall' ? photographWall : photographCard);
