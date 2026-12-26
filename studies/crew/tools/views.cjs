// SIZE=1024 ROUGH=1 node views.cjs <dist name> out.png w h 'code1' 'code2' ... : several views from one page in one picture
const { chromium } = require('playwright'),
  path = require('path'),
  CREW = path.join(__dirname, '..');
(async () => {
  const [name, out, w, h, ...codes] = process.argv.slice(2),
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
    p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on(
    'console',
    (m) =>
      ['error', 'warning', 'log'].includes(m.type()) &&
      !/GPU stall/.test(m.text()) &&
      console.log(m.type(), m.text().slice(0, 700)),
  );
  await p.goto(
    'file://' +
      path.join(CREW, 'dist', name) +
      '.html?still' +
      (process.env.ROUGH ? '&rough' : '') +
      (process.env.SIZE ? '&size=' + process.env.SIZE : ''),
  );
  await p.waitForSelector('body.ready', { timeout: 100000, state: 'attached' });
  const fs = require('fs');
  let i = 0;
  for (const c of codes) {
    await p.evaluate(c);
    const u = await p.evaluate(() => window.go.shot());
    fs.writeFileSync(`${out}.${i++}.png`, Buffer.from(u.split(',')[1], 'base64'));
  }
  await b.close();
  require('child_process').execFileSync('python3', [
    '-c',
    `
from PIL import Image
import sys
o,n=sys.argv[1],int(sys.argv[2]);a=[Image.open(f'{o}.{i}.png').convert('RGB') for i in range(n)];c=min(n,3) if n!=4 else 2;r=(n+c-1)//c;W,H=a[0].size
g=Image.new('RGB',(W*c,H*r));[g.paste(x,(i%c*W,i//c*H)) for i,x in enumerate(a)];g.save(o)`,
    out,
    String(i),
  ]);
})().catch((e) => (console.log(e.message.slice(0, 500)), process.exit(1)));
