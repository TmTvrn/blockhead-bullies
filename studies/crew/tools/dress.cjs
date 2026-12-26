// node studies/crew/tools/dress.cjs [names...]      what it costs to dress each of them: a table in milliseconds. bench/dress.js explains the columns.
//   SIZE=1024 RAYS=48     as in the level        OUT=a.json   keep the numbers and fingerprints        SAME=a.json   compare: every map and two pictures of everybody must be the same to the last bit
//   MB = what the card holds for him in textures, hit MB = after his first blow, corners = MB in lists of corners (counted where it is ordered, not reckoned)
//   WHOLE=1   every map apart and fine, as it was at first        TEARS=1   the crew's way of being hurt        SHOTS=<dir>   pictures of each, near, far and hit
//   KIT=<another studies/>   the same bullies with that hero-v2, bullies-v2 and crew        SLICE=6   dress in bits        BUSY=1   (with SAME) all at once, in bits, while the page draws        TWIN=1   a second one of each, `like` the first        DROP=1   clears each away before the next, as the showroom does
const { chromium } = require('playwright'),
  path = require('path'),
  CREW = path.join(__dirname, '..'),
  fs = require('fs'),
  os = require('os'),
  game = path.join(CREW, '../../game'),
  { build } = require(require.resolve('esbuild', { paths: [game] })),
  E = process.env,
  root = path.resolve(E.KIT ?? path.join(CREW, '..'));
const names = process.argv.slice(2).length
    ? process.argv.slice(2)
    : ['saw', 'cobra', 'slinger', 'squeezer', 'guzzler', 'tunnel'],
  q = JSON.stringify,
  dir = (n) =>
    [path.join(root, 'crew/cast', n), path.join(root, 'bullies-v2', n)].find((d) =>
      fs.existsSync(path.join(d, 'acting.js')),
    );
(async () => {
  const source =
    `import { bench } from ${q(path.join(CREW, 'bench/dress.js'))}; import { dress, rough } from ${q(path.join(root, 'bullies-v2/rig.js'))}; import { freeBake } from ${q(path.join(root, 'bullies-v2/skin/bake.js'))}; import { makeFx } from ${q(path.join(root, 'bullies-v2/fx/fx.js'))};\n` +
    names
      .map(
        (n, i) =>
          `import * as M${i} from ${q(path.join(dir(n), 'model.js'))}; import * as A${i} from ${q(path.join(dir(n), 'acting.js'))};`,
      )
      .join('\n') +
    `\nbench({ dress, rough, makeFx, freeBake, whole: ${!!E.WHOLE}, tears: ${!!E.TEARS}, size: ${+(E.SIZE ?? 1024)}, rays: ${+(E.RAYS ?? 48)}, crew: { ${names.map((n, i) => `${q(n)}: { ...M${i}, ...A${i} }`).join(', ')} } });`;
  const none = {
    name: 'no-pictures',
    setup(p) {
      p.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
      p.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
    },
  };
  const { outputFiles } = await build({
      stdin: { contents: source, resolveDir: CREW },
      bundle: true,
      minify: true,
      write: false,
      target: 'es2022',
      logLevel: 'error',
      nodePaths: [path.join(game, 'node_modules')],
      plugins: [none],
    }),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dress-')),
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
    const p = await b.newPage({ viewport: { width: 420, height: 420 } }),
      bad = [];
    p.setDefaultTimeout(300000);
    p.on('pageerror', (e) => bad.push(e.message));
    p.on(
      'console',
      (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text()) && bad.push(m.text().slice(0, 300)),
    );
    await p.goto(`file://${page}`, { timeout: 200000 });
    await p.waitForFunction('window.go', null, { timeout: 200000 });
    const rows = [],
      f = (x) => String(Math.round(x)).padStart(7),
      was = E.SAME ? JSON.parse(fs.readFileSync(E.SAME, 'utf8')) : null;
    let other = 0;
    console.log(
      'ms'.padEnd(13),
      ...[
        'model',
        'unfold',
        'paint',
        'acting',
        'first',
        '= own',
        'wait',
        'chip',
        'links',
        'draws',
        'MB',
        'hit MB',
        'corners',
        ...(E.SLICE ? ['longest'] : []),
      ].map((x) => x.padStart(7)),
    );
    const line = (r) =>
      console.log(
        r.name.padEnd(13),
        ...[
          r.model,
          r.unfold,
          r.paint,
          r.acting,
          r.first,
          r.own,
          r.wait,
          r.chip,
          r.links,
          r.draws,
          r.megabytes,
          r.hurt,
          r.corners,
          ...(E.SLICE ? [r.longest] : []),
        ].map(f),
      );
    if (E.BUSY) {
      const r = await p.evaluate(([n, s]) => go.busy(n, s), [names, +(E.SLICE ?? 6)]);
      console.log('drawn', r.frames, 'times meanwhile, longest gap', Math.round(r.longest), 'ms');
      for (const n of names) {
        const look = await p.evaluate((n) => go.look(n), n),
          o = was?.find((x) => x.name === n)?.look,
          not = o ? Object.keys(o).filter((k) => o[k] !== look[k]) : ['nothing to compare'];
        console.log(n, not.length ? '! not the same: ' + not.join(', ') : 'the same to the last bit');
      }
      for (const x of new Set(bad)) console.log('!', x);
      return;
    }
    for (const n of names)
      for (const twin of E.TWIN ? [false, true] : [false]) {
        const r = await p.evaluate(
          ([n, o]) => go.one(n, o),
          [n, { slice: +(E.SLICE ?? 0) || undefined, ...(twin && { like: n, as: n + ' 2' }) }],
        );
        line(r);
        if (E.OUT || was) {
          r.look = await p.evaluate((n) => go.look(n), r.name);
          const o = was?.find((x) => x.name === r.name)?.look,
            not = o ? Object.keys(o).filter((k) => o[k] !== r.look[k]) : [];
          if (not.length) {
            other++;
            console.log('  ! not the same:', not.join(', '));
          }
        }
        if (E.SHOTS) {
          fs.mkdirSync(E.SHOTS, { recursive: true });
          const VIEWS = {
            far: { far: 9 },
            play: { far: 16, size: 500 },
            near: { far: 3.2, high: 1.75 },
            nose: { far: 1.7, high: 1.6, yaw: 0.25 },
            side: { far: 2.4, high: 1.1, yaw: 1.9 },
            blow: { sore: 2 },
            blow2: { sore: 4.5 },
          };
          for (const hit of ['', 'hit-']) {
            if (hit) await p.evaluate((n) => go.blows(n), r.name);
            for (const [k, v] of Object.entries(VIEWS))
              fs.writeFileSync(
                path.join(E.SHOTS, `${r.name}-${hit}${k}.png`),
                Buffer.from((await p.evaluate(([n, v]) => go.shot(n, v), [r.name, v])).split(',')[1], 'base64'),
              );
          }
          await p.evaluate((n) => go.all[n].damage.clear(), r.name);
        }
        rows.push(r);
        if (E.DROP && !twin) await p.evaluate((n) => go.drop(n), n);
      }
    const all = { name: 'all' };
    for (const k of Object.keys(rows[0]))
      if (typeof rows[0][k] === 'number')
        all[k] = rows.reduce((s, r) => (k === 'longest' ? Math.max(s, r[k]) : s + r[k]), 0);
    line(all);
    if (was) console.log(other ? `${other} differ from ${E.SAME}` : `all the same as ${E.SAME}, to the last bit`);
    if (E.OUT) fs.writeFileSync(E.OUT, JSON.stringify(rows, null, 1));
    for (const x of new Set(bad)) console.log('!', x);
  } finally {
    await b?.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((e) => {
  console.log(e.message.slice(0, 900));
  process.exit(1);
});
