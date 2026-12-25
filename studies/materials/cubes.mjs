// node studies/materials/cubes.mjs                 the page, dist/cubes.html
// node studies/materials/cubes.mjs plum,cliff      one row a surface beside its crop of the picture: dist/card-plum,cliff.jpg
// node studies/materials/cubes.mjs wall [0-5] [sunset] [WxH]     all of them: dist/wall-0-studio.jpg (0 finished, 1 color, 2 roughness, 3 metal, 4 relief, 5 lacquer)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), game = join(here, '../../game'), need = createRequire(join(game, 'package.json')), dist = join(here, 'dist'), [what, layer = '0', lit = 'studio', px = '1920x1080'] = process.argv.slice(2), mine = what && what !== 'wall' ? 'card-' + what : '';
const r = await need('esbuild').build({ entryPoints: [join(here, 'cubes.js')], bundle: true, write: false, minify: true, target: 'es2022', nodePaths: [join(game, 'node_modules')] }), page = join(dist, mine ? mine + '.html' : 'cubes.html'); mkdirSync(dist, { recursive: true });
writeFileSync(page, readFileSync(join(here, 'cubes.html'), 'utf8').replace('/*CODE*/', () => r.outputFiles[0].text.replaceAll('</script', '<\\/script'))); console.log(page);
// Where each lies in the picture: x, y, edge in pixels.
const CROP = { track: [1396, 690, 96], rail: [246, 664, 90], clip: [1368, 566, 84], chrome: [150, 850, 120], iron: [300, 812, 70], chute: [1395, 330, 80], ball: [1398, 368, 60], bronze: [380, 120, 80], plum: [128, 8, 62], terracotta: [200, 206, 64], sandstone: [155, 98, 82], apricot: [1444, 320, 52], cliff: [895, 100, 90], magenta: [912, 676, 70], stripe: [1096, 696, 65], chalk: [1040, 660, 50], worn: [1060, 850, 64], leather: [738, 580, 54], fin: [628, 532, 80], glass: [978, 740, 90], rubber: [778, 764, 70], whitewall: [688, 780, 60], red: [470, 512, 44], blue: [430, 572, 56] };
if (what) {
  const b = await need('playwright').chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }), errors = [];
  try {
    const p = await b.newPage({ viewport: { width: 640, height: 480 } }); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|ReadPixels/.test(m.text()) && errors.push(m.text().slice(0, 1500)));
    await p.goto(pathToFile(page) + '?still'); await p.waitForSelector('body.ready', { state: 'attached', timeout: 120000 });
    if (what === 'wall') { const [w, h] = px.split('x').map(Number), url = await p.evaluate(([a, c, d, e]) => window.wall(a, c, d, e), [w, h, +layer, lit]), out = join(dist, `wall-${layer}-${lit}.jpg`); writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(out, JSON.stringify(await p.evaluate(() => window.info()))); }
    else {
      const list = what.split(','), pic = 'data:image/jpeg;base64,' + readFileSync(join(here, '../car-canyon/reference/picture.jpg')).toString('base64');
      const crops = await p.evaluate(async ([u, l]) => { const im = new Image(); im.src = u; await im.decode(); return l.map((c) => { if (!c) return null; const o = document.createElement('canvas'); o.width = o.height = 420; const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, c[0], c[1], c[2], c[2], 0, 0, 420, 420); return o.toDataURL(); }); }, [pic, list.map((k) => CROP[k])]);
      const url = await p.evaluate(([k, c]) => window.card(k, c), [list, crops]), out = join(dist, mine + '.jpg'); writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(out);
    }
    if (errors.length) throw new Error([...new Set(errors)].join('\n'));
  } finally { await b.close(); }
}
function pathToFile(f) { return 'file://' + encodeURI(f).replaceAll(',', '%2C'); }
