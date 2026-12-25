// The bench of the materials.   node studies/materials/tool.mjs build            studies/materials/dist/bench.html, opens by itself
//                               node studies/materials/tool.mjs plank,rose sun   photographs them beside the approved pictures: dist/plank,rose-sun.jpg
//                               node studies/materials/tool.mjs maps             the shared tiles, dist/maps.jpg
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), game = join(here, '../../game'), need = createRequire(join(game, 'package.json')), dist = join(here, 'dist'), [what = 'build', light = 'studio', near = '1,.42', flags = ''] = process.argv.slice(2);
// Where each material lies in the approved pictures: x, y, width, height.
const A = 'scene-A-wind-up-valley.png', B = 'scene-B-slime-lab.png', C = 'scene-C-car-canyon.png', CROP = { plank: [A, 150, 800, 300, 225], rose: [A, 820, 700, 200, 150], gold: [A, 1000, 610, 200, 150], meadow: [A, 40, 640, 270, 200], leaf: [A, 0, 370, 200, 230], trunk: [A, 30, 600, 100, 90], brass: [A, 1340, 440, 196, 200], spring: [A, 225, 490, 180, 150], river: [A, 1120, 720, 340, 280], rim: [A, 1180, 540, 250, 130], cloud: [A, 480, 0, 240, 100], hill: [A, 620, 120, 280, 180], slime: [B, 230, 40, 170, 300], foam: [B, 0, 720, 330, 260], floor: [B, 400, 860, 460, 160], lilac: [B, 1160, 670, 340, 280], violet: [B, 100, 60, 180, 230], clear: [B, 0, 60, 180, 180], steel: [B, 1340, 730, 60, 60], wall: [B, 380, 180, 120, 200], track: [C, 1080, 760, 360, 270], rail: [C, 200, 700, 200, 150], clip: [C, 140, 800, 180, 180], silver: [C, 700, 720, 280, 210], stripe: [C, 870, 720, 170, 128], red: [C, 330, 290, 180, 135], blue: [C, 660, 370, 240, 180], chrome: [C, 60, 640, 220, 200], worn: [C, 350, 510, 210, 100], iron: [C, 0, 680, 90, 180], rubber: [C, 625, 750, 140, 210], teal: [C, 0, 120, 260, 200], rock: [C, 60, 20, 260, 195], haze: [C, 980, 380, 200, 120], glass: [C, 780, 800, 100, 100] };
const r = await need('esbuild').build({ entryPoints: [join(here, 'bench.js')], bundle: true, write: false, minify: true, target: 'es2022', nodePaths: [join(game, 'node_modules')] }), page = join(dist, 'bench.html'); mkdirSync(dist, { recursive: true });
writeFileSync(page, `<!doctype html><meta charset="utf-8"><title>Materials</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#7b7a79}canvas{display:block}</style><body><script>${r.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`); console.log(page);
if (what !== 'build') {
  const b = await need('playwright').chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }), errors = [];
  try {
    const p = await b.newPage({ viewport: { width: 640, height: 480 } }); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|ReadPixels/.test(m.text()) && errors.push(m.text().slice(0, 1500))); await p.goto(pathToFileURL(page).href + '?still' + flags); await p.waitForSelector('body.ready', { timeout: 60000 }).catch(() => {});
    if (errors.length) throw new Error(errors.join('\n'));
    if (what === 'maps') { const [url, stat] = await p.evaluate(() => window.maps()); writeFileSync(join(dist, 'maps.jpg'), Buffer.from(url.split(',')[1], 'base64')); console.log(stat); }
    else {
      const cuts = await p.evaluate(async (list) => { const got = {}, out = []; for (const [url, x, y, w, h] of list) { if (!url) { out.push(null); continue; } const im = (got[url.length] ??= await (async () => { const i = new Image(); i.src = url; await i.decode(); return i; })()), c = document.createElement('canvas'); c.width = w * 3; c.height = h * 3; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, x, y, w, h, 0, 0, w * 3, h * 3); out.push(c.toDataURL('image/png')); } return out; }, what.split(',').map((k) => CROP[k] ? ['data:image/png;base64,' + readFileSync(join(here, '../../assets/requests/toy-scenes/v1', CROP[k][0]), 'base64'), ...CROP[k].slice(1)] : [null]));
      const nears = near.split(',').map(Number), jobs = what.split(',').flatMap((k, i) => [...(cuts[i] ? [[k, '', 1, cuts[i]]] : []), ...nears.map((n) => [k, light, n])]), out = join(dist, `${what}-${light}.jpg`), t = Date.now(), url = await p.evaluate(([j, c]) => window.sheet(j, 640, 480, c), [jobs, 1 + nears.length]);
      writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(out, Date.now() - t, 'ms', await p.evaluate(() => window.info()));
    }
    if (errors.length) throw new Error([...new Set(errors)].join('\n'));
  } finally { await b.close(); }
}
