// node studies/crew/tools/stage.cjs         eight bullies come into a level one after another (kit/stage.js): how long does the page stand still? bench/stage.js explains the numbers
//   READY=1   their bodies were built behind the loading picture        READY=paint   painted too        SIZE=1024 BUDGET=160 SLICE=4 EVERY=20        SHOTS=<dir>   pictures        STRIP=slinger:<joint>   one from plain to painted, who loses that tool first (needs SHOTS)        SAME=1   each against one who was dressed the old way        ONLY=cobra,saw        LISTS=<dir>   far lists from elsewhere
const { chromium } = require('playwright'),
  path = require('path'),
  CREW = path.join(__dirname, '..'),
  fs = require('fs'),
  os = require('os'),
  game = path.join(CREW, '../../game'),
  { build } = require(require.resolve('esbuild', { paths: [game] })),
  E = process.env,
  q = JSON.stringify;
const names = E.ONLY?.split(',') ?? ['cobra', 'slinger', 'saw', 'squeezer', 'guzzler', 'walker', 'punchy', 'bomb'];
const lists = E.LISTS ?? path.join(CREW, 'far/lists');
(async () => {
  const f = (p) => q(path.join(CREW, p)),
    source =
      `import { bench } from ${f('bench/stage.js')}; import { makeStage } from ${f('kit/stage.js')}; import { dress } from ${f('../bullies-v2/rig.js')}; import { makeFx } from ${f('../bullies-v2/fx/fx.js')};\n` +
      names
        .map(
          (n, i) =>
            `import * as M${i} from ${f(`cast/${n}/model.js`)}; import * as A${i} from ${f(`cast/${n}/acting.js`)};${fs.existsSync(path.resolve(lists, `${n}.js`)) ? ` import L${i} from ${q(path.resolve(lists, `${n}.js`))};` : ` const L${i} = undefined;`}`,
        )
        .join('\n') +
      `\nbench({ makeStage, dress, makeFx, size: ${+(E.SIZE ?? 1024)}, budget: ${+(E.BUDGET ?? 160)}, slice: ${+(E.SLICE ?? 4)}, crew: { ${names.map((n, i) => `${n}: { ...M${i}, ...A${i} }`)} }, lists: { ${names.map((n, i) => `${n}: L${i}`)} } });`;
  const { outputFiles } = await build({
    stdin: { contents: source, resolveDir: CREW },
    bundle: true,
    minify: !E.PLAIN,
    write: false,
    target: 'es2022',
    logLevel: 'error',
    nodePaths: [path.join(game, 'node_modules')],
    plugins: [
      {
        name: 'none',
        setup(p) {
          p.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'n' }));
          p.onLoad({ filter: /.*/, namespace: 'n' }, () => ({ contents: 'export default {}' }));
        },
      },
    ],
  });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stage-')),
    page = path.join(tmp, 'x.html');
  fs.writeFileSync(
    page,
    `<!doctype html><meta charset=utf-8><body><script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`,
  );
  let b;
  try {
    b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    });
    const p = await b.newPage({ viewport: { width: 500, height: 320 } }),
      bad = new Set();
    p.setDefaultTimeout(560000);
    p.on('pageerror', (e) => bad.add(e.message));
    p.on(
      'console',
      (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text()) && bad.add(m.text().slice(0, 300)),
    );
    await p.goto(`file://${page}`, { timeout: 200000 });
    await p.waitForFunction('window.go');
    const s = await p.evaluate(() => go.start());
    console.log(`all programs built in ${Math.round(s.ms)} ms`);
    const save = async (n) => {
      if (E.SHOTS) {
        fs.mkdirSync(E.SHOTS, { recursive: true });
        fs.writeFileSync(
          path.join(E.SHOTS, n + '.png'),
          Buffer.from((await p.evaluate(() => go.shot())).split(',')[1], 'base64'),
        );
      }
    };
    const r = await p.evaluate((o) => go.arrive(o), {
      every: +(E.EVERY ?? 20),
      ready: E.READY === 'paint' ? 'paint' : !!E.READY,
    });
    await save('all');
    console.log(
      `longest work on one picture ${Math.round(r.work)} ms (${r.who})   longest wait for the chip ${Math.round(r.wait)} ms   longest from picture to picture ${Math.round(r.gap)} ms   ${r.frames} pictures in ${r.seconds.toFixed(1)} s`,
    );
    console.log('the longest ones:', r.stages.join(' '), `  over 16 ms: ${r.over16}`);
    console.log(
      'arrival:',
      Object.entries(r.each)
        .map(([k, v]) => `${k} ${v}`)
        .join('  '),
    );
    console.log('longest bit of each work:', r.times);
    console.log(r.looks.join('\n'));
    const { broken, ...rep } = r.report;
    console.log(
      q(rep),
      `counted on the card: textures ${r.textures.toFixed(0)} MB, corners ${r.corners.toFixed(0)} MB`,
    );
    for (const x of broken) console.log('! broken:', x.join(': '));
    if (E.STRIP) {
      const [n, t] = E.STRIP.split(':');
      for (const [k, u] of await p.evaluate(([n, t]) => go.strip(n, t), [n, t]))
        fs.writeFileSync(path.join(E.SHOTS, `strip-${n}-${k}.png`), Buffer.from(u.split(',')[1], 'base64'));
    }
    if (E.SAME)
      await p.evaluate(async () => {
        for (const b of go.cast.bodies) b.near = true;
        for (let i = 0; i < 3000 && go.cast.bodies.some((b) => b.look !== 'painted'); i++) {
          go.shot();
          await new Promise((g) => setTimeout(g));
        }
      });
    if (E.SAME)
      for (const n of names)
        for (const hits of [0, 3]) {
          const d = await p.evaluate(([n, h]) => go.same(n, h), [n, hits]);
          console.log(
            `${n} ${hits ? 'hit ' : ''}against the old way: mean ${d.mean.toFixed(3)}, over 8: ${(d.over * 100).toFixed(2)} %, most ${d.most}`,
          );
          if (E.SHOTS)
            for (const [k, u] of [
              ['old', d.u1],
              ['new', d.u2],
            ])
              fs.writeFileSync(path.join(E.SHOTS, `${n}-${hits}-${k}.png`), Buffer.from(u.split(',')[1], 'base64'));
        }
    for (const x of bad) console.log('!', x);
  } finally {
    await b?.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((e) => {
  console.log(e.message.slice(0, 900));
  process.exit(1);
});
