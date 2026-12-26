// node test/pictures.cjs <page> <folder> [crew]        takes the same pictures of dist/<page>.html at fixed places and moments, every time alike.
// node test/pictures.cjs --compare <folder> <folder>   says how much each picture differs (largest step of a colour, share of changed pixels).
// ONLY=goal,lid takes only these places.
// For changes that must not change what one sees: take them before and after.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PLACES = [
  ['start', 0, 30, 4],
  ['steps', 0, 35.6, -23],
  ['sluice', -12.7, 35, -44.3],
  ['island', -30, 35.4, -60],
  ['scale', 4, 35, -70],
  ['wringers', 0, 43, -83],
  ['presses', 34.6, 48.7, -72.4],
  ['press room', 48.6, 43, -84],
  ['lift', 71, 43, -83.5],
  ['throwing ground', 77, 55, -107.7],
  ['breathing room', 66, 55, -127],
  ['tower', 50, 61.4, -134],
  ['tank', 14, 62, -136],
  ['cable', -3, 78.2, -142],
  ['lid', 0, 87, -124],
  ['goal', -12.9, 28.6, -1],
  ['pit', 48, 14, -98],
  ['pump room', 92, 51, -142],
];

async function take(page, folder, crew) {
  fs.mkdirSync(folder, { recursive: true });
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const tab = await browser.newPage({ viewport: { width: 480, height: 270 } });
  tab.on('pageerror', (e) => console.log('ERROR', e.message));
  tab.on('console', (m) => m.type() === 'error' && console.log('ERROR', m.text().slice(0, 300)));
  // The same dice every time.
  await tab.addInitScript(() => {
    let seed = 1;
    Math.random = () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646;
  });
  const file = path.join(__dirname, '../dist', `${page}.html`);
  await tab.goto(`file://${file}?still&size=512&quality=medium&${crew ? `crew=${crew}` : 'nobody'}`);
  await tab.waitForSelector('body.ready', { timeout: 200000, state: 'attached' });
  const only = process.env.ONLY?.split(',');
  for (const [name, x, y, z] of PLACES.filter(([n]) => !only || only.includes(n))) {
    const url = await tab.evaluate(
      ([a, b, c]) => {
        window.go.put(a, b, c);
        window.go.run(0.7);
        return window.go.shot();
      },
      [x, y, z],
    );
    fs.writeFileSync(path.join(folder, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  await browser.close();
}

const COMPARE = `
import sys, os
from PIL import Image, ImageChops
a, b = sys.argv[1:3]
worst = 0
for n in sorted(os.listdir(b)):
    d = ImageChops.difference(Image.open(f'{a}/{n}').convert('RGB'), Image.open(f'{b}/{n}').convert('RGB')).convert('L')
    h = d.histogram(); changed = sum(h[9:]) / sum(h); worst = max(worst, changed)
    print(f'{n[:-4]:16s} largest {d.getextrema()[1]:3d}   changed {changed:.3%}')
print('SAME' if worst < 0.001 else 'DIFFERENT')
sys.exit(0 if worst < 0.001 else 1)`;

const [first, ...rest] = process.argv.slice(2);
if (first === '--compare') {
  try {
    console.log(execFileSync('python3', ['-c', COMPARE, ...rest]).toString());
  } catch (e) {
    console.log(e.stdout?.toString() ?? e.message);
    process.exit(1);
  }
} else take(first, ...rest);
