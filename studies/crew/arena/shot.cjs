// node studies/crew/arena/shot.cjs out.jpg who [moments] [WIDTHxHEIGHT] [friend|burst]     pictures out of a fight that plays itself, side by side in one file
//   moments: start,wind,strike,open,hit,off,sorry,helps,ko or seconds. Builds nothing: run tools/arena.mjs first. COLS=3 SIZE=1024
const fs = require('fs'),
  path = require('path'),
  { chromium } = require('playwright');
const [out, who, what = 'wind,strike,open,off,helps', box = '800x500', way = 'friend'] = process.argv.slice(2),
  [W, H] = box.split('x').map(Number),
  COLS = +(process.env.COLS || 3);
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    }),
    p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => console.log('ERR', e.message, e.stack?.slice(0, 400)));
  p.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text().slice(0, 600)));
  await p.goto(
    `file://${path.join(__dirname, '../dist/arena.html')}?still&quality=${process.env.QUALITY || 'medium'}&size=${process.env.SIZE || 1024}#${who}`,
  );
  await p.waitForFunction(
    () => window.go?.ready || /could not/.test(document.getElementById('wait').textContent),
    null,
    { timeout: 400000 },
  );
  const u = await p.evaluate(
    ([list, way, COLS, W, H]) => {
      const G = window.go,
        cells = [],
        f = () => G.A.foes[0],
        seen = {};
      for (const n of ['hit', 'toolOff', 'surrender', 'helps', 'ko', 'stun', 'hurt'])
        G.A.on(n, () => (seen[n] ??= G.A.stage.time));
      G.bot(way);
      const at = {
        start: () => G.A.time > 0.5,
        wind: () => f().attack && f().phase === 'wind' && f().body.state.p > 0.6,
        strike: () => f().attack && f().phase === 'strike' && f().body.state.p > 0.3,
        open: () => f().open,
        hit: () => f().body.state.flash > 0.7,
        off: () => seen.toolOff && G.A.stage.time > seen.toolOff + 0.25,
        sorry: () => seen.surrender && G.A.stage.time > seen.surrender + 1.6,
        helps: () => seen.helps && G.A.stage.time > seen.helps + 2.2,
        ko: () => seen.ko && G.A.stage.time > seen.ko + 0.35,
        hurt: () => seen.hurt && G.A.stage.time > seen.hurt + 0.1,
      };
      for (const m of list) {
        const until = at[m] ?? (() => G.A.stage.time > +m);
        G.run(50, until);
        G.step(0);
        G.draw();
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        c.getContext('2d').drawImage(G.renderer.domElement, 0, 0, W, H);
        cells.push([c, `${m} ${G.A.stage.time.toFixed(1)} s ${f().clip ?? f().doing}`]);
      }
      const g = document.createElement('canvas'),
        n = Math.min(COLS, cells.length);
      g.width = W * n;
      g.height = H * Math.ceil(cells.length / n);
      const x = g.getContext('2d');
      x.font = 'bold 16px sans-serif';
      cells.forEach(([c, t], i) => {
        const X = (i % n) * W,
          Y = Math.floor(i / n) * H;
        x.drawImage(c, X, Y);
        x.fillStyle = '#000a';
        x.fillRect(X, Y + H - 24, x.measureText(t).width + 14, 24);
        x.fillStyle = '#fff';
        x.fillText(t, X + 7, Y + H - 7);
      });
      console.log('info', JSON.stringify(G.info));
      return [g.toDataURL('image/jpeg', 0.9), JSON.stringify(G.info)];
    },
    [what.split(','), way, COLS, W, H],
  );
  fs.writeFileSync(out, Buffer.from(u[0].split(',')[1], 'base64'));
  console.log(out, u[1]);
  await b.close();
})().catch((e) => {
  console.log(e.message.slice(0, 800));
  process.exit(1);
});
