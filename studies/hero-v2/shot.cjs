// node studies/hero-v2/shot.cjs <name|hero> out.png [w] [h] ['code'] : the page sets body.ready, `window.go` may take part in `code`.
const { chromium } = require('playwright'),
  path = require('path');
(async () => {
  const [name, out, w = 900, h = 900, code] = process.argv.slice(2),
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
    p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on(
    'console',
    (m) =>
      ['error', 'warning', 'log'].includes(m.type()) &&
      !/GPU stall|SwiftShader/.test(m.text()) &&
      console.log(m.type(), m.text().slice(0, 900)),
  );
  await p.goto('file://' + path.join(__dirname, 'dist', name + '.html') + '?still');
  await p.waitForSelector('body.ready', { timeout: 50000, state: 'attached' });
  if (code) console.log((await p.evaluate(code)) ?? '');
  const u = await p.evaluate(() => window.go?.shot?.());
  if (u) require('fs').writeFileSync(out, Buffer.from(u.split(',')[1], 'base64'));
  else await p.screenshot({ path: out, timeout: 50000 });
  await b.close();
})().catch((e) => (console.log(e.message.slice(0, 400)), process.exit(1)));
