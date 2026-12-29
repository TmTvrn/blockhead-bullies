// node studies/crew/tools/showroom.mjs [names...] [--check]   every finished bully on one offline page -> dist/showroom.html
//   Finished = cast/<name>/ with model.js and acting.js that bundle and export makeModel, makeActing, CARD and REEL. The rest is skipped and listed.
//   No names: all of cast/. A name with a slash is a folder anywhere (test bullies). saw, bomb and walker always stay in the page and stand first.
//   --check opens the page without a window, dresses every one, plays every clip, fights him both ways (disarmed until he gives up and helps, then on the face until he bursts), watches the memory, then tries the running page at two widths. LOOPS=30 adds that many switches.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const CREW = fileURLToPath(new URL('..', import.meta.url)),
  game = join(CREW, '../../game'),
  { build } = createRequire(join(game, 'package.json'))('esbuild'),
  args = process.argv.slice(2),
  names = args.filter((a) => !a.startsWith('--'));
const cast = readdirSync(join(CREW, 'cast'), { withFileTypes: true })
    .filter((d) => d.isDirectory() && !/^[_.]/.test(d.name))
    .map((d) => d.name)
    .sort(),
  three = ['saw', 'bomb', 'walker'],
  folders = [...new Set([...three, ...(names.length ? names : cast)])].map((n) =>
    n.includes('/') ? resolve(n) : join(CREW, 'cast', n),
  );
const none = {
  name: 'no-pictures',
  setup(b) {
    b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
    b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
  },
};
const setup = {
  bundle: true,
  write: false,
  target: 'es2022',
  logLevel: 'silent',
  nodePaths: [join(game, 'node_modules')],
};
// What is missing for the page, or nothing.
async function lacks(dir) {
  const files = ['model.js', 'acting.js'].map((f) => join(dir, f)),
    gone = files.filter((f) => !existsSync(f)).map((f) => basename(f));
  if (gone.length) return `no ${gone.join(', no ')}`;
  try {
    const { metafile } = await build({
        ...setup,
        entryPoints: files,
        outdir: join(CREW, 'dist'),
        format: 'esm',
        metafile: true,
        plugins: [none],
      }),
      has = Object.values(metafile.outputs).flatMap((o) => o.exports),
      want = ['makeModel', 'makeActing', 'CARD', 'REEL'].filter((x) => !has.includes(x));
    return want.length && `no export ${want.join(', ')}`;
  } catch (e) {
    const m = e.errors?.[0];
    return m ? `${m.text} (${basename(m.location?.file ?? '')}:${m.location?.line ?? ''})` : e.message;
  }
}
const ready = [],
  skipped = [];
for (const dir of folders) {
  const why = await lacks(dir);
  if (why) skipped.push([basename(dir), why]);
  else ready.push(dir);
}
// Each one wakes up on his own, so that a broken bully cannot take the page down.
const list = `export const CREW=[${ready.map((d) => `{id:${JSON.stringify(basename(d))},load:async()=>({...await import(${JSON.stringify(join(d, 'model.js'))}),...await import(${JSON.stringify(join(d, 'acting.js'))})})}`).join(',')}];`;
const crew = {
  name: 'crew',
  setup(b) {
    b.onResolve({ filter: /^the-crew$/ }, () => ({ path: 'crew', namespace: 'crew' }));
    b.onLoad({ filter: /.*/, namespace: 'crew' }, () => ({ contents: list, resolveDir: CREW }));
  },
};
const { outputFiles } = await build({
    ...setup,
    logLevel: 'error',
    entryPoints: [join(CREW, 'bench/showroom.js')],
    minify: true,
    plugins: [none, crew],
  }),
  code = outputFiles[0].text.replaceAll('</script', '<\\/script'),
  out = join(CREW, 'dist/showroom.html');
mkdirSync(join(CREW, 'dist'), { recursive: true });
writeFileSync(
  out,
  readFileSync(join(CREW, 'bench/showroom.html'), 'utf8').replace('/*CODE*/', () => code),
);
console.log(out, Math.round(code.length / 1024), 'KB');
console.log(`In the page: ${ready.map((d) => basename(d)).join(', ')}`);
for (const [n, why] of skipped) console.log(`Skipped ${n}: ${why}`);
if (args.includes('--check')) {
  const { chromium } = createRequire(import.meta.url)('playwright'),
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
    p = await b.newPage({ viewport: { width: 480, height: 480 } }),
    bad = [];
  p.on('pageerror', (e) => bad.push(e.message));
  p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
  await p.goto(`file://${out}?still&size=512`);
  await p.waitForFunction('window.go?.ready', null, { timeout: 100000 });
  const ids = await p.evaluate(() => go.ids),
    loops = +(process.env.LOOPS ?? 0);
  for (const id of ids) {
    const r = await p.evaluate((id) => go.test(id), id);
    console.log(
      id.padEnd(14),
      r.error
        ? `BROKEN ${r.error}`
        : `${r.clips} clips, ${r.triangles} triangles, ${r.draws} draws, dressed in ${r.ms} ms`,
      r.memory,
    );
    if (r.error) {
      bad.push(`${id}: ${r.error}`);
      continue;
    }
    const f = await p.evaluate((id) => go.brawl(id).catch((e) => ({ error: e.message })), id);
    console.log(
      ''.padEnd(14),
      f.error ? `FIGHT BROKEN ${f.error}` : `fought both ways, ${f.open} of ${f.mounts} mounts were open to a tap`,
    );
    if (f.error) bad.push(`${id}, fight: ${f.error}`);
    else if (f.open < f.mounts) console.log(''.padEnd(14), 'some mount never came within reach of the camera');
  }
  for (let i = 0; i < loops; i++) {
    const id = ids[i % ids.length],
      m = await p.evaluate(async (id) => {
        await go.show(id);
        go.draw();
        return go.memory();
      }, id);
    if (i % 5 === 4 || i < ids.length) console.log(`switch ${i + 1}`.padEnd(14), id.padEnd(10), m);
  }
  const lost = await p.evaluate(() => [...go.broken]);
  for (const [id, why] of lost) bad.push(`${id}: ${why}`);
  await p.close();
  // The same page with its clock running, as a visitor gets it: arrival, camera, line-up, and turning the phone on the last page.
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ]) {
    const c = await b.newContext({
        viewport: { width: w, height: h },
        deviceScaleFactor: 0.5,
        isMobile: w < 500,
        hasTouch: w < 500,
      }),
      l = await c.newPage(),
      must = (ok, what) => ok || bad.push(`${w} wide: ${what}`),
      full = () =>
        l.waitForFunction(() => !document.getElementById('busy').textContent && go.stage.length, null, {
          timeout: 40000,
        }),
      at = () =>
        l.evaluate(() => ({
          want: go.want,
          n: go.stage.length,
          count: document.getElementById('count').textContent,
          far: go.view.far,
          aim: go.aim.far,
          frame: go.info.render.frame,
        }));
    l.on('pageerror', (e) => bad.push(e.message));
    l.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
    await l.addInitScript(() => {
      const t = setInterval(() => {
        if (!window.go?.stage[0]) return;
        if (go.stage[0].painted) clearInterval(t);
        else window.early = go.info.render.frame;
      }, 5);
    });
    await l.goto(`file://${out}?size=256&quality=low#bomb`);
    await l.waitForFunction('window.go?.ready', null, { timeout: 55000, polling: 20 });
    let x = await at();
    must(x.far > 0 && x.far < x.aim * 3, `camera at ${x.far}, not ${x.aim}`);
    must(await l.evaluate(() => window.early > 0), 'nothing to see while he is painted');
    await l
      .waitForFunction(() => go.stage[0].player.name, null, { timeout: 6000 })
      .catch(() => must(false, 'no attack at arrival'));
    await l.keyboard.press('l');
    await full();
    await l.click('#prev');
    await full();
    const old = await at();
    await l.setViewportSize({ width: h, height: w });
    await l.waitForTimeout(300);
    await full();
    x = await at();
    const fit = Math.min(8, Math.max(3, Math.floor(h / 118))),
      page = +x.want.slice(4),
      most = Math.min(fit, ids.length - page * fit);
    must(x.n <= most && x.n >= most - lost.length, `line-up not laid out again: ${x.n} on ${x.count}`);
    await l.setViewportSize({ width: w, height: h });
    await l.waitForTimeout(300);
    await full();
    x = await at();
    must(x.count === old.count, `another page after turning back: ${old.count}, ${x.count}`);
    await l.keyboard.press('l');
    await l
      .waitForFunction(() => go.stage[0]?.id === 'bomb', null, { timeout: 20000 })
      .catch(() => must(false, 'the line-up forgot who was here'));
    await l
      .waitForFunction(() => go.stage[0]?.painted, null, { timeout: 60000 })
      .catch(() => must(false, 'he is still not painted after a minute'));
    const f = (await at()).frame;
    await l.waitForTimeout(500);
    must((await at()).frame > f, 'the picture froze');
    // The fight by hand: F, a tap on a mount, buttons large enough and beside each other, F again.
    await l.keyboard.press('f');
    await l.waitForFunction(() => go.bout.on, null, { timeout: 5000 }).catch(() => must(false, 'F starts no fight'));
    const crowd = () =>
      l.evaluate(() => {
        const b = [...document.querySelectorAll('button')]
          .filter((e) => e.checkVisibility())
          .map((e) => [e.textContent || e.title, e.getBoundingClientRect()]);
        return [
          ...b
            .filter(
              ([, r]) =>
                r.width < 43.5 ||
                r.height < 43.5 ||
                r.left < 0 ||
                r.right > innerWidth + 0.5 ||
                r.bottom > innerHeight + 0.5,
            )
            .map(([n]) => `${n} is too small or cut off`),
          ...b.flatMap(([n, r], i) =>
            b
              .slice(i + 1)
              .filter(
                ([, q]) =>
                  r.left < q.right - 0.5 && q.left < r.right - 0.5 && r.top < q.bottom - 0.5 && q.top < r.bottom - 0.5,
              )
              .map(([m]) => `${n} lies on ${m}`),
          ),
        ];
      });
    const hit = async (which) => {
      const [a, z] = await l.evaluate((n) => go.bout.where(n), which);
      await (w < 500 ? l.touchscreen.tap(a, z) : l.mouse.click(a, z));
      await l.waitForTimeout(700);
    };
    for (let i = 0; i < 12 && (await l.evaluate(() => go.bout.state)) !== 'surrendered'; i++) await hit(0);
    must((await l.evaluate(() => go.bout.state)) === 'surrendered', 'taps on the mount do not disarm him');
    await l
      .waitForSelector('#choice button', { timeout: 9000 })
      .catch(() => must(false, 'no choice after the surrender'));
    for (const c of await crowd()) must(false, c);
    await l.keyboard.press('f');
    must(!(await l.evaluate(() => go.bout.on)), 'F does not end the fight');
    console.log(`live at ${w}`.padEnd(14), `line-up ${old.count}, turned and back: ${x.count}`);
    await c.close();
  }
  await b.close();
  console.log(bad.length ? 'PROBLEMS\n' + [...new Set(bad)].join('\n') : 'No errors.');
  process.exitCode = +!!bad.length;
}
