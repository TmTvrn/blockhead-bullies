// node studies/crew/royals/queen/board.cjs [turn|poses|family]   the pictures of the proposal, beside this file: turn.jpg (four sides, outline, as small as in the game), poses.jpg (stand, laugh, poster), family.jpg (true scale). SIZE=1024
// One light and one long lens for all, 1 browser. Without a word: all three (a minute and a half).
const { chromium } = require('playwright'),
  path = require('path'),
  fs = require('fs'),
  os = require('os'),
  { execFileSync } = require('child_process'),
  crew = path.join(__dirname, '../..'),
  game = path.join(crew, '../../game'),
  { build } = require(require.resolve('esbuild', { paths: [game] })),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'queen-')),
  jobs = process.argv.length > 2 ? process.argv.slice(2) : ['turn', 'poses', 'family'];
let b;
const quiet = {
  name: 'no-pictures',
  setup(p) {
    p.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
    p.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
  },
};
async function open(dir) {
  const q = JSON.stringify,
    name = path.basename(dir),
    { outputFiles } = await build({
      stdin: {
        contents: `import { stage } from ${q(path.join(crew, '../bullies-v2/bench/stage.js'))}; import { makeModel } from ${q(path.join(dir, 'model.js'))}; import { makeActing } from ${q(path.join(dir, 'acting.js'))}; stage({ name: '${name}', makeModel, makeActing });`,
        resolveDir: crew,
      },
      bundle: true,
      minify: true,
      write: false,
      target: 'es2022',
      nodePaths: [path.join(game, 'node_modules')],
      plugins: [quiet],
    }),
    page = path.join(tmp, name + '.html');
  fs.writeFileSync(
    page,
    `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}canvas{display:block}</style><body><script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`,
  );
  const p = await b.newPage({ viewport: { width: 100, height: 100 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.setViewportSize({ width: 900, height: 900 });
  await p.goto(`file://${page}?still&size=${process.env.SIZE ?? 1024}`);
  await p.waitForSelector('body.ready', { timeout: 90000, state: 'attached' });
  // w, h in pixels, `px` pixels for a metre, the floor 60 above the lower edge.
  await p.evaluate(() => {
    window.snap = ({ w, h, px, yaw, pitch = 0.08, black, foot = 60 }) => {
      const { T, camera, scene, renderer, room, me } = go,
        F = 60,
        mid = (h / 2 - foot) / px;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.fov = (Math.atan(h / px / 2 / F) * 360) / Math.PI;
      camera.near = 20;
      camera.far = 200;
      camera.updateProjectionMatrix();
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * F,
        mid + Math.sin(pitch) * F,
        Math.cos(yaw) * Math.cos(pitch) * F,
      );
      camera.lookAt(0, mid, 0);
      camera.updateMatrixWorld();
      go.fx.tick(0, camera);
      room.span(5, 100);
      room.follow(0, 0, 0, 0.7);
      const back = [];
      if (black) {
        const his = new Set(),
          ink = new T.MeshBasicMaterial({ color: 0 });
        me.root.traverse((o) => his.add(o));
        scene.traverse((o) => {
          if (!o.isMesh && !o.isPoints && !o.isSprite) return;
          if (!his.has(o)) {
            const v = o.visible;
            o.visible = false;
            back.push(() => (o.visible = v));
          } else {
            const m = o.material;
            o.material = ink;
            back.push(() => (o.material = m));
          }
        });
        const s = scene.background;
        scene.background = new T.Color('#ffffff');
        back.push(() => (scene.background = s));
      }
      renderer.render(scene, camera);
      const u = renderer.domElement.toDataURL('image/png');
      back.forEach((f) => f());
      return u;
    };
  });
  return p;
}
async function shot(p, o, name) {
  fs.writeFileSync(
    path.join(tmp, name + '.png'),
    Buffer.from((await p.evaluate((o) => snap(o), o)).split(',')[1], 'base64'),
  );
  return name;
}
const paste = (names, out, words = []) =>
  execFileSync('python3', [
    '-c',
    `
from PIL import Image, ImageDraw, ImageFont
import sys, os
d, out, names, words = sys.argv[1], sys.argv[2], sys.argv[3].split(','), sys.argv[4].split('|'); a = [Image.open(f'{d}/{n}.png').convert('RGB') for n in names]; H = max(i.height for i in a); g = Image.new('RGB', (sum(i.width for i in a), H), a[0].getpixel((4, 4))); x = 0; p = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; f = ImageFont.truetype(p, 18) if os.path.exists(p) else ImageFont.load_default(); t = ImageDraw.Draw(g)
for i, w in zip(a, words + [''] * len(a)): g.paste(i, (x, H - i.height)); t.text((x + 10, H - 28), w, (250, 250, 250) if i.getpixel((4, 4))[0] < 200 else (20, 20, 20), font=f); x += i.width
g.save(out, quality=88, optimize=True); print(out, g.size, os.path.getsize(out) // 1024, 'KB')`,
    tmp,
    path.join(__dirname, out),
    names.join(','),
    words.join('|'),
  ])
    .toString()
    .trim();
(async () => {
  b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const job of jobs) {
      if (job === 'family') {
        const l = [];
        for (const [n, w] of [
          ['saw', 390],
          ['bomb', 330],
          ['walker', 500],
          ['../royals/queen', 560],
        ]) {
          const p = await open(path.join(crew, 'cast', n));
          await p.evaluate(() => go.run(1.2));
          l.push(await shot(p, { w, h: 800, px: 104, yaw: 0.5 }, 'f' + path.basename(n)));
          await p.close();
        }
        console.log(paste(l, 'family.jpg', ['Saw', 'Bomb', 'Walker', 'Queen']));
        continue;
      }
      const p = await open(__dirname),
        s = { w: 520, h: 800, px: 100 },
        l = [];
      await p.evaluate(() => go.run(1.2));
      if (job === 'turn') {
        for (const [n, yaw, black] of [
          ['three quarter', 0.5],
          ['front', 0],
          ['side', Math.PI / 2],
          ['back', 3.65],
          ['outline', 0.5, 1],
        ])
          l.push(await shot(p, { ...s, yaw, black, pitch: n === 'back' ? 0.14 : 0.08 }, n.replace(' ', '')));
        l.push(await shot(p, { w: 150, h: 270, px: 28, yaw: 0.5, pitch: 0.4, foot: 30 }, 'small'));
        console.log(paste(l, 'turn.jpg', ['three quarter', 'front', 'side', 'back', 'outline', 'small']));
      }
      if (job === 'poses') {
        l.push(await shot(p, { ...s, yaw: 0.35 }, 'stand'));
        for (const [n, k] of [
          ['two', 0.405],
          ['three', 0.6],
          ['seen', 0.72],
          ['pout', 0.8],
        ]) {
          await p.evaluate((k) => {
            go.act({ phase: 'act', extra: { act: 'laugh' }, p: k - 0.06 });
            go.run(0.216, (t) => ({ p: k - 0.06 + t / 3.6 }));
          }, k);
          l.push(await shot(p, { ...s, h: 860, yaw: 0.35 }, n));
        }
        await p.evaluate(() => {
          go.act({ phase: 'act', extra: { act: 'poster' }, p: 0.5 });
          go.run(1.5);
        });
        l.push(await shot(p, { ...s, w: 600, yaw: 0.05, pitch: 0.03 }, 'poster'));
        console.log(paste(l, 'poses.jpg', ['stand', 'ho', 'HO!', 'you saw that?', 'nothing happened', 'poster']));
      }
      await p.close();
    }
  } finally {
    await b.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((e) => {
  console.log(e.message.slice(0, 500));
  process.exit(1);
});
