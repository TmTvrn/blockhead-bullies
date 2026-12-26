// node studies/crew/tools/film.cjs <bully> out.jpg far,yaw,y,pitch 'Clip@from-to/fps' ...   filmstrips of whole clips, seams between phases included, in one picture.
//   far 0 = the distance of his card. Example: node studies/crew/tools/film.cjs punchy /tmp/p.jpg 0,.65,2.5,.12 'Big punch!@2-4/12' 'Knocked out/8'
//   S = size of one picture (190), COLS = pictures per row (9). Rough paint. Builds from the files as they are now. Past the end of Knocked out it films one second more.
const path = require('path'),
  fs = require('fs'),
  os = require('os'),
  R = path.join(__dirname, '../../..'),
  { chromium } = require('playwright');
const [name, out, cam, ...clips] = process.argv.slice(2),
  C = R + '/studies/crew',
  V = R + '/studies/bullies-v2',
  game = R + '/game',
  dir = C + '/cast/' + name;
(async () => {
  const src = `import {stage} from '${V}/bench/stage.js';import {REEL as REELS} from '${V}/reel.js';import {makeModel} from '${dir}/model.js';import * as A from '${dir}/acting.js';stage({name:'${name}',makeModel,makeActing:A.makeActing});window.CAST={REEL:A.REEL??REELS['${name}'],CARD:A.CARD};`;
  const { build } = require(game + '/node_modules/esbuild');
  const r = await build({
    stdin: { contents: src, resolveDir: C },
    bundle: true,
    minify: true,
    write: false,
    target: 'es2022',
    nodePaths: [game + '/node_modules'],
    plugins: [
      {
        name: 'n',
        setup(b) {
          b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
          b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
        },
      },
    ],
  });
  const html = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'film-')), name + '.html');
  fs.writeFileSync(
    html,
    '<!doctype html><meta charset=utf-8><style>body{margin:0}</style><body><script>' +
      r.outputFiles[0].text.replaceAll('</script', '<\\/script') +
      '</script>',
  );
  const S = +(process.env.S || 190),
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
    p = await b.newPage({ viewport: { width: S, height: S } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('file://' + html + '?still&rough');
  await p.waitForSelector('body.ready', { timeout: 50000, state: 'attached' });
  const u = await p.evaluate(
    ([cam, clips, S, COLS]) => {
      const { REEL, CARD } = CAST,
        [far, yaw, y, pitch] = cam.split(',').map(Number);
      const cells = [];
      for (const c of clips) {
        const [, n, a, z, f] = c.match(/^([^@/]+)(?:@([\d.]+)-([\d.]+))?(?:\/([\d.]+))?$/),
          fps = +(f || 12),
          L = REEL[n];
        if (!L) {
          cells.push({ t: 'no ' + n + ' of ' + Object.keys(REEL) });
          continue;
        }
        const total = L.reduce((s, x) => s + x[1], 0) + (L.at(-1)[0] == 'die' ? 1 : 0),
          from = +(a || 0),
          to = Math.min(total - 0.001, +(z || 99));
        Object.assign(go.state, { phase: 'idle', p: 0, move: 0, flash: 0, mode: '', extra: {} });
        go.set({ far: far || (CARD?.size?.[2] ?? 9) * 0.85, yaw, y, pitch, x: 0 });
        go.run(1);
        while (cells.length % COLS) cells.push(null);
        let i = -1,
          age = 0,
          t = 0,
          next = from;
        go.root0 = null;
        const enter = () => {
          const [phase, , o = {}] = L[i];
          Object.assign(go.state, {
            phase,
            p: 0,
            move: o.move ?? 0,
            mode: o.mode ?? '',
            flash: o.hit ?? 0,
            extra: { calm: !!o.calm, from: 0.6, ...o.extra },
          });
        };
        i = 0;
        enter();
        for (let k = 0; k < total * 60; k++) {
          const s = L[i];
          if (k) age += 1 / 60;
          let q = age;
          if (age >= s[1] - 1e-6 && i < L.length - 1) {
            age -= s[1];
            i++;
            enter();
          }
          go.state.p = Math.min(1, age / L[i][1]) * (L[i][2]?.to ?? 1);
          go.state.flash = Math.max(0, go.state.flash - 7 / 60);
          t = k / 60;
          if (k) go.run(1 / 60);
          else go.run(1 / 600);
          if (t >= next - 1e-6 && t <= to) {
            next += 1 / fps;
            go.draw();
            const x = document.createElement('canvas');
            x.width = x.height = S;
            x.getContext('2d').drawImage(go.renderer.domElement, 0, 0, S, S);
            cells.push({ x, t: t.toFixed(2) + ' ' + L[i][0].slice(0, 4) + (t < from + 0.01 ? ' ' + n : '') });
          }
        }
      }
      const g = document.createElement('canvas');
      g.width = S * COLS;
      g.height = S * Math.ceil(cells.length / COLS);
      const q = g.getContext('2d');
      q.fillStyle = '#333';
      q.fillRect(0, 0, g.width, g.height);
      q.font = 'bold 13px sans-serif';
      cells.forEach((c, i) => {
        if (!c) return;
        const X = (i % COLS) * S,
          Y = Math.floor(i / COLS) * S;
        c.x && q.drawImage(c.x, X, Y);
        q.strokeRect(X, Y, S, S);
        q.fillStyle = '#fff';
        q.fillText(c.t, X + 4, Y + 14);
      });
      return g.toDataURL('image/jpeg', 0.85);
    },
    [cam, clips, S, +(process.env.COLS || 9)],
  );
  fs.writeFileSync(out, Buffer.from(u.split(',')[1], 'base64'));
  await b.close();
  fs.rmSync(path.dirname(html), { recursive: true });
})().catch((e) => {
  console.log(e.message.slice(0, 600));
  process.exit(1);
});
