// node studies/goo-level/shot.cjs out.png w h 'code' 'code' ...    Runs each code in the page, then takes a picture; all in one image.
//   QUERY='nobody&size=512&quality=low' PAGE=level   go.put(x, y, z) go.view(eye, target, fov) go.bot('p3') go.skip(5) go.run(1): see view/page/tools.js
const { chromium } = require('playwright'),
  path = require('path'),
  fs = require('fs');
(async () => {
  const [out, w, h, ...codes] = process.argv.slice(2),
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
    p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on(
    'console',
    (m) =>
      ['error', 'warning', 'log'].includes(m.type()) &&
      !/GPU stall|GL Driver/.test(m.text()) &&
      console.log(m.type(), m.text().slice(0, 900)),
  );
  await p.goto(
    'file://' +
      path.join(__dirname, 'dist', (process.env.PAGE ?? 'level') + '.html') +
      '?still&' +
      (process.env.QUERY ?? 'nobody&size=512'),
  );
  await p.waitForSelector('body.ready', { timeout: 170000, state: 'attached' });
  let i = 0;
  for (const c of codes) {
    const r = await p.evaluate(c);
    if (r !== undefined && typeof r !== 'object') console.log('=>', r);
    const u = await p.evaluate(() => window.go.shot());
    fs.writeFileSync(`${out}.${i++}.png`, Buffer.from(u.split(',')[1], 'base64'));
  }
  console.log(JSON.stringify(await p.evaluate(() => window.go.info ?? {})));
  await b.close();
  require('child_process').execFileSync('python3', [
    '-c',
    `
from PIL import Image
import sys,os
o,n=sys.argv[1],int(sys.argv[2]);a=[Image.open(f'{o}.{i}.png').convert('RGB') for i in range(n)];c=1 if n==1 else 2 if n<5 else 3;r=(n+c-1)//c;W,H=a[0].size
g=Image.new('RGB',(W*c,H*r));[g.paste(x,(i%c*W,i//c*H)) for i,x in enumerate(a)];g.save(o);[os.remove(f'{o}.{i}.png') for i in range(n)]`,
    out,
    String(i),
  ]);
})().catch((e) => {
  console.log(e.message.slice(0, 700));
  process.exit(1);
});
