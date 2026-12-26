// Does everybody still look and move exactly as before? For cleaning up: take a fingerprint, move and rewrite the code, compare.
//   node studies/crew/same.mjs --write <file> [names...]             takes the fingerprint of everybody (or of these)
//   node studies/crew/same.mjs --against <file> [names...]           compares, names what differs and by how much. Ends with 1 if anything does
//        --eps 1e-9          numbers may be this far apart (else not at all). Corners of bent surfaces are 32-bit numbers: 1e-6 is their last digit
//        --full              plays also those whose code has not changed by a letter (they are the same without it)
//        --pictures a,b      draws these too, before and after: two views each, compared pixel by pixel. `needed` = only who asks for it, `all` = everybody
//        --shots <folder>    where the pictures go (else they are thrown away)
//        --root <folder>     compares the code of another copy of this repository. JOBS=4 before it: how many at once
// Who: every folder of the cast, the three originals (saw-original ...) and the hero (hero-v2).
// What:  MODEL    joints, parts with all their corners, mounts, core, marks, card, clips
//        DRESS    his sheet, materials, shader texts, and every step of painting him, taken down by a graphics card that only listens. If one of these differs, the numbers cannot say how it looks: PICTURE NEEDED
//        MOTION   every clip at 1/60 s and 160 random poses with fixed dice: joints, what is visible, bent surfaces, materials and lamps, his face, what he asks of the effects, and the effects themselves
// The fingerprint also keeps the code of that day, bundled. So a difference is measured by playing old and new side by side, and it does not matter where the files have moved since.
// Time: writing everybody 80 s on a quiet machine with 4 cores, 195 s on a crowded one; comparing with --full 120 to 145 s; one bully 4 s, the hero 20 to 40 s. Code that has not changed by a letter costs nothing. A picture takes about 20 s per body.
// Works (26 Dec 2026): all 57 twice unchanged say "same", also after folders were moved. Found in a copy: a corner by 0.0001, a joint by 4e-14, a digit in a shader, in the wear and in the effects. Pictures: tried on potter, saw-original and hero-v2 only.
// Not in here: the arena, the showroom, fights (kit/*.test.mjs), falling apart, blows and scars from play (only in the picture "fighting"), far versions, sound, frame rate.
// Mind: one corner moved also lays out the whole sheet anew, so many DRESS lines follow; read the MODEL lines first. If play.mjs or sum.mjs change, everybody is played old beside new, which takes longer. One browser at a time: --pictures opens its own.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { quiet } from './same/sum.mjs';
import { brotliCompressSync, brotliDecompressSync, constants } from 'node:zlib';

// ---- WHERE THINGS ARE. Moved something? Add its new place here, seen from the root of the repository: the first one that exists counts. Nothing else in this tool knows a path.
const PLACES = {
  cast: ['studies/crew/cast'], //            <name>/model.js and <name>/acting.js
  originals: ['studies/bullies-v2'], //      saw, bomb and walker as the owner approved them
  rig: ['studies/bullies-v2/rig.js'], //     dress
  reel: ['studies/bullies-v2/reel.js'], //   player, REEL
  fx: ['studies/bullies-v2/fx/fx.js'], //    makeFx
  hero: ['studies/hero-v2/hero.js'], //      build
  heroActing: ['studies/hero-v2/acting.js'], //   makeActing
  heroMoves: ['studies/hero-v2/moves.js'], //     makeMoves
  heroPlace: ['studies/hero-v2/place.js'], //     makePlace
  heroProps: ['studies/hero-v2/props.js'], //     makeProps
  heroSparks: ['studies/hero-v2/sparks.js'], //   makeSparks
  heroPlays: ['studies/hero-v2/bench/plays.js'], // plays: what the player does. If it is gone, that of the fingerprint is played
  room: ['studies/hero-v2/room.js'], //      makeRoom, only for pictures
};
const ORIGINALS = ['saw', 'bomb', 'walker'],
  HERO = 'hero-v2',
  TOOL = fileURLToPath(new URL('./same/', import.meta.url));

// ---- what was asked
const args = process.argv.slice(2);
const take = (flag, has = true) => {
  const i = args.indexOf(flag);
  if (i < 0) return null;
  const [, x] = args.splice(i, has ? 2 : 1);
  if (has && (x === undefined || x.startsWith('--'))) throw new Error(`${flag} what?`);
  return has ? x : true;
};
const write = take('--write'),
  against = take('--against'),
  eps = +(take('--eps') ?? 0),
  full = !!take('--full', false),
  pictures = take('--pictures'),
  shots = take('--shots');
const top = (dir) =>
  existsSync(join(dir, 'game/package.json')) ? dir : dirname(dir) === dir ? null : top(dirname(dir));
const home = top(TOOL),
  root = resolve(take('--root') ?? home),
  game = join(home, 'game'),
  need = createRequire(join(game, 'package.json')),
  { build } = need('esbuild');
if (!write === !against || args.some((a) => a.startsWith('--')) || !(eps >= 0)) {
  console.log(
    readFileSync(fileURLToPath(import.meta.url), 'utf8')
      .split('\n')
      .slice(1, 9)
      .join('\n'),
  );
  process.exit(2);
}
const place = (k) => PLACES[k].map((p) => join(root, p)).find(existsSync),
  q = JSON.stringify,
  hash = (s) => createHash('sha1').update(s).digest('hex');
const age = {
  three: JSON.parse(readFileSync(join(game, 'node_modules/three/package.json'), 'utf8')).version,
  node: process.version,
  tool: hash(['play.mjs', 'sum.mjs'].map((f) => readFileSync(join(TOOL, f), 'utf8')).join()),
};

// ---- the code of one of them, in one piece. three stays outside: both sides share it.
const all = () => {
  for (const k of ['cast', 'originals', 'rig', 'reel', 'fx', 'hero', 'room'])
    if (!place(k))
      throw new Error(`"${k}" is not at ${PLACES[k].join(' or ')}: tell PLACES in same.mjs where it is now`);
  const whole = (d) => ['model.js', 'acting.js'].every((f) => existsSync(join(d, f)));
  return [
    ...readdirSync(place('cast'))
      .filter((n) => !/^[_.]/.test(n) && whole(join(place('cast'), n)))
      .sort()
      .map((n) => ({ id: n, name: n, dir: join(place('cast'), n) })),
    ...ORIGINALS.map((n) => ({ id: `${n}-original`, name: n, dir: join(place('originals'), n) })).filter((x) =>
      whole(x.dir),
    ),
    { id: HERO },
  ];
};
const silent = {
  name: 'no-pictures',
  setup(b) {
    b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
    b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
  },
};
const names = {
  name: 'names',
  setup(b) {
    b.onLoad({ filter: /three\.core\.js$/ }, ({ path }) => ({ contents: quiet(readFileSync(path, 'utf8')) }));
  },
};
async function pack({ id, dir }) {
  const line = (k, what) => (place(k) ? `export { ${what} } from ${q(place(k))};` : ''),
    contents =
      id === HERO
        ? line('hero', 'build') +
          line('heroActing', 'makeActing') +
          line('heroMoves', 'makeMoves') +
          line('heroPlace', 'makePlace') +
          line('heroProps', 'makeProps') +
          line('heroSparks', 'makeSparks') +
          line('heroPlays', 'plays') +
          line('room', 'makeRoom')
        : `export * as M from ${q(join(dir, 'model.js'))}; export * as A from ${q(join(dir, 'acting.js'))};` +
          line('rig', 'dress') +
          line('reel', 'player, REEL as REELS') +
          line('fx', 'makeFx') +
          line('room', 'makeRoom');
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: root },
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2022',
    logLevel: 'silent',
    external: ['three', 'three/*'],
    plugins: [silent],
  });
  return outputFiles[0].text.replace(/^\/\/ .*\.js$/gm, ''); // the names of the files do not count
}
// How node finds three from a folder that has none.
const at = (code) =>
  code.replace(
    /(from\s*|import\s*)"(three(?:\/[^"]*)?)"/g,
    (_, a, n) =>
      `${a}${q(pathToFileURL(n === 'three' ? join(game, 'node_modules/three/build/three.module.js') : join(game, 'node_modules/three', n.replace('three/addons', 'examples/jsm').slice(n.startsWith('three/addons') ? 0 : 6))).href)}`,
  );

// ---- each in a process of his own, several at once
const box = mkdtempSync(join(tmpdir(), 'crew-same-')),
  sweep = () => rmSync(box, { recursive: true, force: true }),
  running = new Set();
for (const s of ['SIGINT', 'SIGTERM'])
  process.on(s, () => {
    for (const p of running) p.kill('SIGKILL');
    sweep();
    process.exit(130);
  });
const play = (id, spec) =>
  new Promise((done) => {
    const file = join(box, `${id}.json`);
    writeFileSync(file, JSON.stringify({ id, ...spec }));
    let out = '',
      err = '';
    const p = spawn(process.execPath, ['--max-old-space-size=3000', join(TOOL, 'play.mjs'), file], {
        stdio: ['ignore', 'pipe', 'pipe'],
      }),
      late = setTimeout(() => p.kill('SIGKILL'), 900000);
    running.add(p);
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('close', (code, signal) => {
      clearTimeout(late);
      running.delete(p);
      const l = out.split('\n').find((x) => x.startsWith('{'));
      done(
        l
          ? JSON.parse(l)
          : { error: (err.split('\n').find((x) => /Error/.test(x)) ?? `ended with ${signal ?? code}`).slice(0, 400) },
      );
    });
  });
const codeFile = (id, side, code) => {
  const f = join(box, `${id}.${side}.mjs`);
  writeFileSync(f, at(code));
  return f;
};
async function each(list, work) {
  const wait = [...list],
    many = Math.max(1, +(process.env.JOBS ?? Math.min(6, availableParallelism())));
  await Promise.all(
    Array.from({ length: many }, async () => {
      while (wait.length) await work(wait.shift());
    }),
  );
}

const began = Date.now(),
  took = () => `${Math.round((Date.now() - began) / 1000)} s`;
try {
  process.exitCode = await (write ? take_() : compare());
} catch (e) {
  console.log(e.message);
  process.exitCode = 2;
} finally {
  sweep();
}

async function take_() {
  const who = all().filter((x) => !args.length || args.includes(x.id)),
    made = {},
    bad = [];
  for (const n of args) if (!who.some((x) => x.id === n)) throw new Error(`nobody called ${n}`);
  await each(who, async (x) => {
    let code;
    try {
      code = await pack(x);
    } catch (e) {
      bad.push(x.id);
      return void console.log(`${x.id}: does not build: ${e.errors?.[0]?.text ?? e.message}`);
    }
    const r = await play(x.id, { name: x.name, now: codeFile(x.id, 'now', code) });
    if (r.error) {
      bad.push(x.id);
      return void console.log(`${x.id}: ${r.error}`);
    }
    made[x.id] = { name: x.name, code, print: r.print };
    console.log(`${x.id.padEnd(16)} ${r.said}`);
  });
  const text = Buffer.from(
    JSON.stringify({
      age,
      made: new Date().toISOString(),
      bodies: Object.fromEntries(Object.entries(made).sort(([a], [b]) => (a < b ? -1 : 1))),
    }),
  );
  mkdirSync(dirname(resolve(write)), { recursive: true });
  writeFileSync(
    write,
    brotliCompressSync(text, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: 6,
        [constants.BROTLI_PARAM_LGWIN]: 24,
        [constants.BROTLI_PARAM_SIZE_HINT]: text.length,
      },
    }),
  );
  console.log(
    `\n${Object.keys(made).length} of ${who.length} in ${write}, ${(readFileSync(write).length / 1048576).toFixed(1)} MB, ${took()}${bad.length ? `. MISSING: ${bad.join(', ')}` : ''}`,
  );
  return +!!bad.length;
}

async function compare() {
  const old = JSON.parse(brotliDecompressSync(readFileSync(against))),
    here = new Map(all().map((x) => [x.id, x])),
    every = [...new Set([...Object.keys(old.bodies), ...here.keys()])],
    who = args.length ? args : every,
    codes = {},
    out = { same: [], differ: [], needed: [] };
  for (const n of args) if (!every.includes(n)) throw new Error(`nobody called ${n}`);
  const alike = Object.keys(age).every((k) => age[k] === old.age[k]);
  if (!alike)
    console.log(
      `Other ${Object.keys(age)
        .filter((k) => age[k] !== old.age[k])
        .join(', ')} than when the fingerprint was taken: everybody is played old beside new.`,
    );
  await each(who, async (id) => {
    const o = old.bodies[id],
      x = here.get(id),
      tell = (list, line, more = []) => {
        out[list].push(id);
        console.log([`${id.padEnd(16)} ${line}`, ...more.map((l) => `    ${l}`)].join('\n'));
      };
    if (!o) return tell('differ', 'NEW: not in the fingerprint');
    if (!x) return tell('differ', 'GONE: only in the fingerprint');
    let code;
    try {
      code = await pack(x);
    } catch (e) {
      return tell(
        'differ',
        `DOES NOT BUILD: ${e.errors?.[0]?.text ?? e.message} (${e.errors?.[0]?.location?.file ?? ''}:${e.errors?.[0]?.location?.line ?? ''})`,
      );
    }
    codes[id] = [o.code, code];
    if (code === o.code && !full && alike) return tell('same', 'same (not a letter changed)');
    const r = await play(id, {
      name: x.name,
      now: codeFile(id, 'now', code),
      was: codeFile(id, 'was', o.code),
      print: alike ? o.print : null,
      eps,
    });
    if (r.error) return tell('differ', `BROKEN: ${r.error}`);
    if (r.differs.length) tell('differ', 'DIFFERENT', [...r.differs, ...r.dress]);
    else if (!r.dress.length) tell('same', `same  ${r.said}`);
    if (r.dress.length) {
      out.needed.push(id);
      if (!r.differs.length)
        console.log([`${id.padEnd(16)} moves the same, PICTURE NEEDED`, ...r.dress.map((l) => `    ${l}`)].join('\n'));
    }
  });
  const draw = !pictures
      ? []
      : pictures === 'all'
        ? who.filter((n) => codes[n])
        : pictures === 'needed'
          ? out.needed
          : pictures.split(','),
    seen = [];
  if (draw.length) {
    for (const n of draw)
      if (!codes[n]) {
        const o = old.bodies[n],
          x = here.get(n);
        if (!o || !x) throw new Error(`no picture of ${n}: not on both sides`);
        codes[n] = [o.code, await pack(x)];
      }
    for (const r of await paint(draw.map((id) => ({ id, name: here.get(id).name, codes: codes[id] })))) {
      console.log(`${r.id.padEnd(16)} pictures: ${r.line}`);
      if (r.bad) seen.push(r.id);
    }
  }
  const open = out.needed.filter((n) => !draw.includes(n) && !out.differ.includes(n));
  console.log(
    `\n${who.length} compared in ${took()}${eps ? `, up to ${eps} apart allowed` : ''}: ${out.differ.length + open.length + seen.length ? [out.differ.length && `${out.differ.length} DIFFERENT (${out.differ.join(', ')})`, open.length && `${open.length} NEED A PICTURE: --pictures needed (${open.join(', ')})`, seen.length && `${seen.length} LOOK DIFFERENT (${seen.join(', ')})`].filter(Boolean).join(', ') : 'all the same'}`,
  );
  return +!!(out.differ.length + open.length + seen.length);
}

// ---- pictures, with a real (software) graphics card
async function paint(list) {
  const { chromium } = createRequire(import.meta.url)('playwright'),
    out = [],
    b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    });
  if (shots) mkdirSync(shots, { recursive: true });
  try {
    for (const { id, name, codes } of list) {
      const files = codes.map((c, i) => {
          const f = join(box, `${id}.page${i}.mjs`);
          writeFileSync(f, c);
          return f;
        }),
        page = join(box, `${id}.html`);
      const { outputFiles } = await build({
        stdin: {
          contents: `import { compare } from ${q(join(TOOL, 'page.js'))}; import * as was from ${q(files[0])}; import * as now from ${q(files[1])}; window.go = () => compare(was, now, ${q(name ?? null)});`,
          resolveDir: root,
        },
        bundle: true,
        write: false,
        logLevel: 'error',
        plugins: [names],
        nodePaths: [join(game, 'node_modules')],
      });
      writeFileSync(
        page,
        `<!doctype html><meta charset=utf-8><body><script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`,
      );
      const p = await b.newPage({ viewport: { width: 400, height: 400 } }),
        bad = [];
      p.setDefaultTimeout(300000);
      p.on('pageerror', (e) => bad.push(e.message));
      p.on('console', (m) => m.type() === 'error' && bad.push(m.text().slice(0, 200)));
      try {
        await p.goto(pathToFileURL(page).href);
        await p.waitForFunction('window.go');
        const views = await p.evaluate(() => go());
        if (shots)
          for (const v of views)
            for (const k of ['was', 'now'])
              writeFileSync(join(shots, `${id}-${v.view}-${k}.png`), Buffer.from(v[k].split(',')[1], 'base64'));
        const no = views.filter((v) => v.pixels);
        out.push({
          id,
          bad: !!(no.length || bad.length),
          line: [
            no.length
              ? no
                  .map((v) => `${v.view} DIFFERENT, ${v.pixels} of ${v.of} pixels, by ${v.most} of 255 at most`)
                  .join('; ')
              : 'the same to the last bit',
            ...bad,
          ].join('; '),
        });
      } catch (e) {
        out.push({ id, bad: true, line: `BROKEN: ${e.message.slice(0, 200)}` });
      } finally {
        await p.close();
      }
    }
  } finally {
    await b.close();
  }
  return out;
}
