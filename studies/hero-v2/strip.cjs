// node strip.cjs out.png 'setup' frames gap 'each' : a strip of play, camera from the side near him
const { chromium } = require('playwright'), fs = require('fs');
(async () => { const [out, setup, frames, gap, each = '0', cam = '[3.6,1.3,2.2]'] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 330, height: 330 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 500)));
  await p.goto('file://' + require('path').join(__dirname, 'dist', (process.env.OUT ?? 'hero') + '.html') + '?still&size=1024'); await p.waitForSelector('body.ready', { timeout: 60000, state: 'attached' });
  await p.evaluate(`go.play(true);go.view.k=1;go.props;window.T0=0;${setup}`);
  for (let i = 0; i < frames; i++) { const u = await p.evaluate(`(()=>{const n=Math.round(${gap}*60);for(let j=0;j<n;j++){const t=window.T0;${each};go.step(1/60);window.T0+=1/60}const c=${cam},m=go.me;go.camera.fov=38;go.camera.aspect=1;go.camera.updateProjectionMatrix();go.camera.position.set(m.x+c[0],m.y+c[1],m.z+c[2]);go.camera.lookAt(m.x,m.y+.8,m.z);go.camera.updateMatrixWorld();go.hero.face.glints(go.camera);go.draw();return [go.renderer.domElement.toDataURL('image/png'),m.act]})()`); fs.writeFileSync(`${out}.${i}.png`, Buffer.from(u[0].split(',')[1], 'base64')); process.stdout.write(u[1] + ' '); }
  console.log(); await b.close(); require('child_process').execFileSync('python3', ['-c', `
from PIL import Image
import sys
o,n=sys.argv[1],int(sys.argv[2]);g=Image.new('RGB',(330*n,330));[g.paste(Image.open(f'{o}.{i}.png').convert('RGB'),(i*330,0)) for i in range(n)];g.save(o)`, out, frames]); })().catch((e) => (console.log(e.message.slice(0, 500)), process.exit(1)));
