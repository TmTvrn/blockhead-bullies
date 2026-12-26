// node studies/archive/shot.cjs <stage> out.png [js] [width height query] : a picture of a stage study, for checking.
const { chromium } = require('playwright'), { join } = require('path'), { pathToFileURL } = require('url');
(async () => {
  const [, , stage, out, js = stage + '.pose()', w = 1152, h = 768, extra = 'q=medium'] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 600)));
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text()) && console.log(m.type(), m.text().replace(/^[\s\S]*?ERROR:/,"ERROR:").slice(0,500)));
  await p.goto(pathToFileURL(join(__dirname, stage, 'dist', stage + '.html')) + '?still&' + extra);
  await p.waitForFunction('document.body.classList.contains("ready")||document.getElementById("wait").textContent.includes("could not")', null, { timeout: 50000 });
  console.log(JSON.stringify(await p.evaluate(js)));
  await p.addStyleTag({ content: '.ui{display:none!important}' });
  await p.screenshot({ path: out });
  await b.close();
})();
