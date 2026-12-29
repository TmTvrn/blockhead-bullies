// node studies/crew/tools/facts.mjs [names]     measures the crew and writes crew.json (for machines) and CREW.md (for people). Both are made here: run this again, never edit them.
//   Without names: everybody. With names: only those; the others keep their entry. JOBS=2 = how many at a time.
// node studies/crew/tools/facts.mjs --new       only those whose files changed since.
// node studies/crew/tools/facts.mjs --check [names]     measures nothing. Fails when somebody's files are newer than his entry (his code counts, comments do not), or when a number makes no sense.
// Lengths in crew.json are METRES and seconds, angles radians from his nose, + to his left (the side with +x). Every clip starts at 0 s. A field listed in `told` was said by the bully (CARD), all others were measured.
//   attack.tell    from the first wind-up to the first hit          attack.hits    [{ t, at: [x, y, z], r, by }]: `by` an effect (slam, blast, slash, clink, sparks) during the strike,
//                  or 'reach: <part>' = no effect marks it, so it is the moment that he, his weapon or his shot is stretched to the full.
//   attack.full    when and where he, his weapon or his shot is farthest from his middle.
//   attack.far     how far from his middle anything of the strike gets on the bench. What the GAME adds by moving him is not in it.
//   open           when a fist gets at a mount: rays as in fights.cjs, level, from the front, the corners and the sides, between .34 m and as high as the hero's fist gets with one jump. What fight.js says counts.
//   ground         the same moment without a jump: thrown upward from 3 m away.          best = the longest opening after the main attack; the rule is 1.5 s there, or 30 % of standing and his first two clips.
//                  A bully who bursts at the end has no after: `before: true`, the time until then.
//   windows        { clip: [[mount, from, to]] } = when the game lets a fist count: the recover of his attacks and what JOKE below adds. kit/open.js makes it visible.
//   mount.at/wide  the middle and half the width of the angle from which it can be hit in that best moment (16 ways, his back included).
// The rest of the numbers (triangles, draws, height, pace) come from check.mjs itself, so there is one truth.
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MITT, PIP } from '../../../game/src/game/tuning.js';
const { abs, atan2, cos, hypot, max, min, round, sin, PI } = Math,
  VERSION = 1,
  CREW = fileURLToPath(new URL('..', import.meta.url)),
  game = join(CREW, '../../game'),
  JSONFILE = join(CREW, 'crew.json'),
  MDFILE = join(CREW, 'CREW.md');
const HERO = {
    tall: 1.72,
    fist: 0.86,
    r: 0.16,
    jump: +(PIP.jump ** 2 / (2 * PIP.up)).toFixed(2),
    range: MITT.range,
    run: PIP.run,
  },
  LOW = 0.34,
  HIGH = HERO.fist + HERO.jump,
  OPEN = 1.5,
  SHARE = 0.3,
  TELL = 0.5,
  HZ = 10;
// Whose joke needs him open at another time than after his attack: seconds of the clip, `instead` of the recover or besides it, a third number = only this mount.
const JOKE = {
  bomb: { 'Short fuse!': { at: [[1.0, 3.4]] }, Leap: { at: [[0.3, 2.8]] } }, // afterwards there is no bomb
  saw: { 'Charge!': { at: [[3.5, 5.08]] } }, // the last bit of his roll, or it would not be 1.5 s
  bridge: { 'No entry!': { at: [[2.95, 5]] } }, // the slammed plank lies there: that is still his strike
  slinger: { 'Fire!': { at: [[1.2, 2.9, 0]] }, 'It sticks': { at: [[0.6, 2.3, 0]] } }, // the key, while he cranks
};
const args = process.argv.slice(2),
  checkOnly = args.includes('--check'),
  all = readdirSync(join(CREW, 'cast')).filter(
    (n) => !n.startsWith('_') && existsSync(join(CREW, 'cast', n, 'acting.js')),
  ),
  asked = args.filter((a) => !a.startsWith('--')),
  names = asked.length ? asked : all;
const { build } = createRequire(join(game, 'package.json'))('esbuild'),
  q = (...p) => JSON.stringify(join(CREW, ...p)),
  noPictures = {
    name: 'no-pictures',
    setup(b) {
      b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
      b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
    },
  };
const sourceOf = (n) =>
  `export * as T from 'three'; export { rough, SCALE } from ${q('../bullies-v2/rig.js')}; export { REEL as REELS, player } from ${q('../bullies-v2/reel.js')}; export { makeFight, fallTimes } from ${q('kit/fight.js')}; export * as M from ${q('cast', n, 'model.js')}; export * as A from ${q('cast', n, 'acting.js')};`;
const bundle = (n, o) =>
  build({
    stdin: { contents: sourceOf(n), resolveDir: CREW },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'neutral',
    mainFields: ['module', 'main'],
    target: 'es2022',
    logLevel: 'silent',
    nodePaths: [join(game, 'node_modules')],
    plugins: [noPictures],
    ...o,
  });
// What he is made of, as one number: the code of his own folder (saw, bomb, walker: of their first one too), without comments, spaces and paint. What all of them share (rig, kit, reel) is not in it,
// or every small change there would put all of them out of date; the way he is hit is, as a number of its own (`rules`): --check only mentions it.
const digest = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12),
  shared = {
    name: 'shared',
    setup(b) {
      b.onResolve({ filter: /^\./ }, (a) => {
        if (a.kind === 'entry-point') return;
        const f = join(a.resolveDir, a.path);
        return !/[/]marks[.]js$/.test(f) && /[/](cast|bullies-v2)[/](?!kit|skin|fx|bench)[a-z]+[/][^/]+$/.test(f)
          ? null
          : { path: a.path.split('/').pop(), external: true };
      });
    },
  };
const code = async (entry) =>
  (
    await build({
      stdin: { contents: entry, resolveDir: CREW },
      bundle: true,
      write: false,
      format: 'esm',
      target: 'es2022',
      logLevel: 'silent',
      minify: true,
      external: ['three', 'three/*', 'hero-textures'],
      plugins: [shared],
    })
  ).outputFiles[0].text;
const stampOf = async (n) =>
  digest(
    `${VERSION}\n${await code(`export * as M from './cast/${n}/model.js'; export * as A from './cast/${n}/acting.js';`)}`,
  );
const rulesOf = async () =>
  digest(
    (
      await build({
        entryPoints: [join(CREW, 'kit/fight.js')],
        bundle: true,
        write: false,
        format: 'esm',
        minify: true,
        external: ['three'],
        logLevel: 'silent',
      })
    ).outputFiles[0].text,
  );

// ---- what makes no sense
export function faults(b) {
  const l = [],
    m = b.attacks[0],
    say = (t) => l.push(t);
  if (!m) return ['no attack'];
  const num = (v, what) => {
    if (!(Number.isFinite(v) && v > 0)) say(`${what} is ${v}`);
  };
  num(b.height, 'height');
  num(b.reach, 'reach');
  if (b.speed !== null) num(b.speed, 'walking speed');
  else say('walking speed unknown: put `pace` (m/s) in his CARD');
  num(b.triangles, 'triangles');
  num(b.draws, 'draws');
  for (const c of b.clips)
    if (!(c.seconds > 0) || c.steps.some((s) => !(s.seconds > 0))) say(`clip "${c.name}" has no length`);
  for (const a of b.attacks) {
    if (a.kind === 'attack' && !(a.tell >= TELL)) say(`"${a.name}": the tell is ${a.tell} s, at least ${TELL} asked`);
    if (a.kind === 'attack' && !a.hits.length) say(`"${a.name}" hits nothing`);
    if (a.hits.some((h) => h.t > a.seconds + 0.05)) say(`"${a.name}" hits after its end`);
  }
  if (!b.mounts.length) say('no mounts');
  for (const x of b.mounts) {
    if (x.best.seconds < OPEN && x.share < SHARE)
      say(`mount ${x.name}: open for ${x.best.seconds} s after the main attack and ${round(x.share * 100)} % in all`);
    if (!x.hits) say(`mount ${x.name}: a blow on its middle does not count`);
    if (!x.then) say(`mount ${x.name}: nothing happens when it is gone`);
  }
  const round_ = max(
    0,
    ...b.mounts.map((_, i) => max(0, ...(b.windows?.[m.name] ?? []).filter((w) => w[0] === i).map((w) => w[2] - w[1]))),
  );
  if (round_ < OPEN - 0.01) say(`"${m.name}" gives an opening of ${round_.toFixed(2)} s, at least ${OPEN} asked`);
  b.mounts.forEach((x, i) => {
    if (
      !Object.values(b.windows ?? {})
        .flat()
        .some((w) => w[0] === i)
    )
      say(`mount ${x.name}: never open`);
  });
  if (!b.face.share) say('the face can never be hit');
  return l;
}
const read = () => (existsSync(JSONFILE) ? JSON.parse(readFileSync(JSONFILE, 'utf8')) : { bullies: {} });

// ---- one bully in a process of his own
if (process.env.FACTS_CHILD) {
  await measure(args[0]);
  process.exit(0);
}
if (checkOnly) {
  const old = read(),
    rules = await rulesOf(),
    other = names.filter((n) => old.bullies[n] && old.bullies[n].rules !== rules);
  if (other.length) console.log(`note: kit/fight.js has changed since ${other.length} of them were measured`);
  let bad = 0;
  const gone = asked.length ? [] : Object.keys(old.bullies).filter((n) => !all.includes(n));
  for (const n of gone) {
    console.log(`${n}: is in crew.json but not in cast/`);
    bad++;
  }
  for (const n of names) {
    const b = old.bullies[n],
      l = [];
    if (!b) l.push('not in crew.json');
    else {
      let now = '';
      try {
        now = await stampOf(n);
      } catch (e) {
        l.push(`does not build: ${e.errors?.[0]?.text ?? e.message}`);
      }
      if (now && now !== b.stamp) l.push('older than his files: run facts.mjs again');
      l.push(...faults(b));
    }
    if (l.length) {
      bad++;
      console.log(`${n}: FAIL\n${l.map((x) => '  ' + x).join('\n')}`);
    }
  }
  if (existsSync(JSONFILE) && existsSync(MDFILE) && readFileSync(MDFILE, 'utf8') !== page(old)) {
    console.log('CREW.md does not belong to crew.json: run facts.mjs, do not edit it');
    bad++;
  }
  console.log(bad ? `${bad} to look at, ${names.length} asked` : `all ${names.length} are up to date and make sense`);
  process.exit(bad ? 1 : 0);
} else {
  const run = (cmd, env) =>
    new Promise((done) => {
      const p = spawn(process.execPath, cmd, { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
      let o = '',
        e = '';
      const t = setTimeout(() => p.kill('SIGKILL'), 900000);
      p.stdout.on('data', (d) => (o += d));
      p.stderr.on('data', (d) => (e += d));
      p.on('close', () => {
        clearTimeout(t);
        done({ o, e });
      });
    });
  const made = {},
    failed = [],
    before = read().bullies,
    queue = [];
  for (const n of names)
    if (!args.includes('--new') || !before[n] || before[n].stamp !== (await stampOf(n).catch(() => ''))) queue.push(n);
  const work = async () => {
    for (let n; (n = queue.shift());) {
      const { o, e } = await run([fileURLToPath(import.meta.url), n], { FACTS_CHILD: '1' }),
        line = o.split('\n').find((l) => l.startsWith('{"id"'));
      if (!line) {
        failed.push(n);
        console.log(`${n}: BROKEN  ${e.split('\n').find((l) => /Error/.test(l)) ?? 'no answer'}`);
        continue;
      }
      const b = JSON.parse(line),
        c = (await run([join(CREW, 'tools/check.mjs'), n], { LIMIT: '400' })).o,
        get = (r) => {
          const x = c.match(r)?.[1];
          return x === undefined ? null : +x.replaceAll(',', '');
        };
      b.check = c.match(/: (PASS|FAIL)/)?.[1] ?? 'none';
      b.triangles = get(/([\d,]+) triangles, /);
      b.draws = get(/ (\d+) draws/);
      const units = get(/([\d.]+) units tall/);
      if (units) b.height = +(units * 0.43).toFixed(2);
      const pace = get(/walks ([\d.]+) m\/s/);
      if (pace > 0 && !b.told.includes('speed')) b.speed = pace;
      made[n] = b;
      const l = faults(b);
      console.log(`${n}: ${l.length ? 'LOOK  ' + l.join(' · ') : 'ok'}`);
    }
  };
  await Promise.all(Array.from({ length: +(process.env.JOBS ?? 2) }, work));
  // Read again right before writing: somebody else may have measured others meanwhile.
  const old = read(),
    l = {};
  for (const n of all) {
    const b = made[n] ?? old.bullies[n];
    if (b) l[n] = b;
  }
  const out = {
    about:
      'Made by studies/crew/tools/facts.mjs. Do not edit. Metres, seconds, radians; what each field means: top of facts.mjs.',
    hero: HERO,
    bullies: l,
  };
  writeFileSync(
    JSONFILE,
    `{\n${JSON.stringify('about')}: ${JSON.stringify(out.about)},\n"hero": ${JSON.stringify(out.hero)},\n"bullies": {\n${Object.entries(
      l,
    )
      .map(([n, b]) => `${JSON.stringify(n)}: ${JSON.stringify(b)}`)
      .join(',\n')}\n}\n}\n`,
  );
  writeFileSync(MDFILE, page(read()));
  console.log(
    `${Object.keys(made).length} measured, ${Object.keys(l).length} of ${all.length} in crew.json${failed.length ? `, broken: ${failed.join(', ')}` : ''}`,
  );
  process.exit(failed.length ? 1 : 0);
}

// ---- the page for people
function page({ hero, bullies }) {
  const f = (x, n = 1) => (x === null || x === undefined ? '?' : (+x).toFixed(n)),
    list = Object.entries(bullies),
    t = (b, k, v) => (b.told.includes(k) ? `${v} (told)` : v),
    pc = (x) => `${round(x * 100)} %`,
    way = (a) => {
      const d = round((a * 180) / PI);
      return abs(d) <= 20 ? 'front' : abs(d) >= 160 ? 'behind' : `${abs(d)}° ${d > 0 ? 'his left' : 'his right'}`;
    };
  const clean = (s) => String(s).replaceAll('|', '/').replace(/\.$/, ''),
    best = (b) => [...b.mounts].sort((x, y) => y.best.seconds - x.best.seconds)[0];
  const rows = list.map(([n, b]) => {
    const a = b.attacks[0],
      h = a?.hits[0],
      m = best(b);
    return `| [${n}](#${n})${b.giant ? ' *giant*' : ''} | ${f(b.height)} | ${f(b.room.radius)} / ${f(b.room.height)} | ${f(b.speed, 2)} | ${b.triangles} / ${b.draws} | ${clean(a?.name)} | ${f(a?.tell)} | ${h ? `${f(h.t)} s, ${f(hypot(h.at[0], h.at[2]))} m` : '-'} | ${f(a?.far)} | ${b.mounts.length} | ${m?.best.seconds ? `${f(m.best.from)}-${f(m.best.to)} (${f(m.best.seconds)} s)${m.best.ground ? '' : ', jump'}, ${pc(m.share)}` : 'none'} | ${b.needs.join(', ') || '-'} |`;
  });
  const one = ([n, b]) => {
    const l = faults(b);
    return [
      `## ${n}`,
      `**${b.name}**${b.giant ? ' (giant)' : ''}. ${b.line}`,
      '',
      `- **Weapon:** ${b.weapon}`,
      `- **Taking it:** ${b.tool}`,
      `- **Helps:** ${b.helps}`,
      `- **Body:** ${f(b.height, 2)} m tall, walks ${t(b, 'speed', `${f(b.speed, 2)} m/s`)}, ${b.triangles} triangles, ${b.draws} draws.`,
      `- **Give him:** ${f(b.room.radius)} m free all round, ${f(b.room.height)} m of height${b.room.up ? ` (highest in "${b.room.up}")` : ''}, flat ground ${f(b.room.flat)} m round his middle; lost tools roll up to ${f(b.room.litter)} m.${b.needs.length ? ` Needs (told): ${b.needs.join(', ')}.` : ''}`,
      '',
      '| attack | tell | hits | reaches | ends |',
      '|---|---|---|---|---|',
      ...b.attacks.map(
        (a) =>
          `| ${clean(a.name)}${a.kind === 'trick' ? ' (trick)' : ''} | ${f(a.tell, 2)} s | ${a.hits.map((h) => `${f(h.t, 2)} s at (${h.at.map((v) => f(v)).join(', ')}), r ${f(h.r)}, ${h.by}`).join('; ') || '-'} | ${f(a.far)} m (${a.who}), full at ${f(a.full.t)} s | strike ${a.strike.map((v) => f(v, 2)).join('-')}, all ${f(a.seconds, 2)} s |`,
      ),
      '',
      '| part | blows | height | from | best opening | in all | falls | then |',
      '|---|---|---|---|---|---|---|---|',
      ...b.mounts.map(
        (m) =>
          `| ${m.name} | ${m.hp} | ${f(m.y)} m | ${way(m.at)} ± ${round((m.wide * 180) / PI)}° | ${m.best.seconds ? `${f(m.best.from, 1)}-${f(m.best.to, 1)} s of "${clean(m.best.clip)}"${m.best.before ? ', before it' : ''}${m.best.ground ? '' : ', needs a jump'}` : 'none after the attack'} | ${pc(m.share)} | ${m.tool.join(' + ')}${m.falls === null ? '' : `, ${f(m.falls, 2)} s into Disarmed`} | ${m.then} |`,
      ),
      `| face | ${b.face.hp} | ${f(b.face.y)} m | front | ${b.face.best.seconds ? `${f(b.face.best.from, 1)}-${f(b.face.best.to, 1)} s${b.face.best.ground ? '' : ', needs a jump'}` : 'none after the attack'} | ${pc(b.face.share)} | | bursts |`,
      '',
      `Clips: ${b.clips.map((c) => `${clean(c.name)} ${f(c.seconds)} (${c.steps.map((s) => `${s.phase}${s.act ? ` ${s.act}` : ''}${s.mode ? ` ${s.mode}` : ''} ${f(s.seconds, 2)}`).join(', ')})`).join(' · ')}`,
      ...(l.length ? ['', `**Looks wrong:** ${l.join('; ')}.`] : []),
      '',
    ].join('\n');
  };
  return `# The crew in numbers\n\nMade by \`node studies/crew/tools/facts.mjs\`; run it again instead of editing it. \`--check\` says who is out of date. The same for machines: \`crew.json\`; what each number means and how it was measured: top of \`facts.mjs\`.\nMetres and seconds; every clip starts at 0. Measured from the bullies' own files, except where it says "told". The hero: ${hero.tall} m tall, his fist leaves at ${hero.fist} m, a jump lifts it by ${hero.jump} m, it flies ${hero.range} m.\n**Opening** = the mount that is longest open after the main attack: from, to, in seconds of that clip. "jump" = not from the ground; %: how much of the time in all, attack included. **Reaches** = at least so far: steam, shock and shots that only the game lets fly are not in it. **Hit** = the first one: when, and how far from his middle. **Room** = radius all round / height, from his middle, for walking and attacking on the spot; add what the game moves him.\n\n| bully | tall | room | speed | triangles / draws | main attack | tell | first hit | reaches | mounts | opening | needs (told) |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n${rows.join('\n')}\n\n${list.map(one).join('\n')}`;
}

// ======================================================================
async function measure(name) {
  const tmp = mkdtempSync(join(tmpdir(), 'crew-facts-')),
    paint = new Proxy(function () {}, {
      get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : paint),
      apply: () => paint,
      set: () => true,
    }),
    node = () => ({
      style: {},
      width: 1,
      height: 1,
      getContext: () => paint,
      append() {},
      addEventListener() {},
      setAttribute() {},
    });
  globalThis.location ??= { search: '' };
  globalThis.matchMedia ??= () => ({ matches: false });
  globalThis.devicePixelRatio ??= 1;
  const stamp = await stampOf(name),
    rules = await rulesOf();
  let X;
  try {
    writeFileSync(join(tmp, 'x.mjs'), (await bundle(name)).outputFiles[0].text);
    X = await import(pathToFileURL(join(tmp, 'x.mjs')));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  const { T, M, A, SCALE, makeFight, fallTimes } = X,
    CARD = A.CARD ?? {},
    REEL = (X.REELS[name] = A.REEL ?? X.REELS[name]),
    camera = new T.PerspectiveCamera(24, 1, 0.05, 100),
    n2 = (x) => +(+x).toFixed(2),
    n1 = (v) => v.map(n2),
    dt = 1 / 60;
  camera.position.set(3.4, 1.8, 6.1);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld();
  let sink = null;
  const raise = () => {
    const model = M.makeModel(),
      rig = X.rough(name, model.nodes, model.parts),
      me = Object.assign({}, model, rig);
    me.live ??= {};
    me.fx = { emit: (n, o = {}) => sink?.(n, o), attach: () => ({ free() {}, turn: () => 0 }) };
    return { me, act: A.makeActing(me) };
  };
  let b;
  try {
    b = raise();
  } catch (e) {
    if (!/document/.test(e.message)) throw e;
    globalThis.document = { createElement: node, createElementNS: node, body: node(), addEventListener() {} };
    b = raise();
  }
  const { me, act } = b,
    J = me.joints,
    painted = new Set(me.meshes);
  const state = {
      time: 3,
      phase: 'idle',
      p: 0,
      move: 0,
      flash: 0,
      mode: '',
      yaw: 0,
      enraged: false,
      locked: false,
      reduce: false,
      extra: {},
    },
    play = X.player(name, state),
    pose = () => {
      act.pose(state);
      act.tick?.(dt, camera);
    };
  const stand = (s = 2) => {
    play.stop();
    Object.assign(state, { phase: 'idle', p: 0, move: 0, flash: 0, mode: '', extra: {} });
    for (let i = 0; i < s * 60; i++) {
      state.time += dt;
      pose();
    }
    me.root.updateMatrixWorld(true);
  };
  // ---- his points, in metres
  const boxes = new WeakMap(),
    hidden = (m) =>
      !m ||
      m.visible === false ||
      (m.transparent && m.opacity < 0.02) ||
      m.colorWrite === false ||
      m.blending === T.AdditiveBlending,
    Mi = new T.Matrix4(),
    DECOR = /crack|broken floor|grass|shadow|hum|dust|ghost|glow|halo/i;
  const shape = (g) => {
    const P = g.attributes.position;
    let s = boxes.get(g);
    if (s?.v === P.version) return s;
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9],
      seen = s ? null : new Set(),
      pts = [];
    for (let i = 0; i < P.count; i++) {
      const p = [P.getX(i), P.getY(i), P.getZ(i)];
      if (!p.every(Number.isFinite)) continue;
      if (seen) {
        const k = p.map((x) => x.toFixed(3)).join();
        if (seen.has(k)) continue;
        seen.add(k);
      }
      pts.push(...p);
      for (let k = 0; k < 3; k++) {
        lo[k] = min(lo[k], p[k]);
        hi[k] = max(hi[k], p[k]);
      }
    }
    s = { v: P.version, lo, hi, pts };
    boxes.set(g, s);
    if (seen === null) {
      g.boundingSphere = null;
      g.boundingBox = null;
    }
    return s;
  };
  const owner = (o) => {
    while (o && !J[o.name]) o = o.parent;
    return o?.name ?? 'body';
  };
  function each(f) {
    me.root.updateMatrixWorld(true);
    (function walk(o) {
      if (!o.visible) return;
      if (
        o.isMesh &&
        o.geometry?.attributes.position &&
        o.geometry.drawRange.count &&
        !hidden([o.material].flat()[0]) &&
        !DECOR.test(o.name)
      ) {
        const s = shape(o.geometry);
        if (s.pts.length) {
          if (o.isInstancedMesh)
            for (let i = 0; i < o.count; i++) {
              o.getMatrixAt(i, Mi);
              if (Mi.getMaxScaleOnAxis() > 0.01) f(o, Mi.premultiply(o.matrixWorld).elements, s);
            }
          else if (o.matrixWorld.getMaxScaleOnAxis() > 0.01 * SCALE) f(o, o.matrixWorld.elements, s);
        }
      }
      for (const c of o.children) walk(c);
    })(me.root);
  }
  const side = (e, s, r, far) => {
    let y = e[12 + r];
    for (let k = 0; k < 3; k++) {
      const c = e[k * 4 + r];
      y += far > 0 ? max(c * s.lo[k], c * s.hi[k]) : min(c * s.lo[k], c * s.hi[k]);
    }
    return y;
  };
  // to: { r, at, who, up, flat }: grows to what it sees. `only(o)` picks the meshes.
  function grow(to, only) {
    each((o, e, s) => {
      if (only && !only(o)) return;
      const wide = hypot(max(side(e, s, 0, 1), -side(e, s, 0, -1)), max(side(e, s, 2, 1), -side(e, s, 2, -1))),
        top = side(e, s, 1, 1),
        low = side(e, s, 1, -1);
      if (wide <= to.r && top <= to.up && (low > 0.05 || wide <= to.flat)) return;
      for (let k = 0; k < s.pts.length; k += 3) {
        const a = s.pts[k],
          b = s.pts[k + 1],
          c = s.pts[k + 2],
          x = e[0] * a + e[4] * b + e[8] * c + e[12],
          y = e[1] * a + e[5] * b + e[9] * c + e[13],
          z = e[2] * a + e[6] * b + e[10] * c + e[14],
          r = hypot(x, z);
        if (r > to.r) {
          to.r = r;
          to.at = [x, y, z];
          to.who = o.name || owner(o);
          to.own = !painted.has(o);
          to.mesh = o;
        }
        if (y > to.up) to.up = y;
        if (y < 0.05 && r > to.flat) to.flat = r;
      }
    });
    return to;
  }
  const empty = () => ({ r: 0, at: [0, 0, 0], who: '', up: 0, flat: 0 }),
    solid = (o) => painted.has(o);

  // ---- can a fist get there? The way of fights.cjs
  const mounts = me.mounts ?? [],
    core = me.core,
    ray = new T.Raycaster(),
    V = () => new T.Vector3(),
    c = V(),
    d = V(),
    up = V(),
    o = V(),
    WAYS = [0, 0.8, -0.8, 1.57, -1.57],
    OFF = [
      [0, 0],
      [0.55, 0],
      [-0.55, 0],
      [0, 0.55],
      [0, -0.55],
    ],
    body = [...me.meshes, ...(me.own ?? [])];
  let walls = [];
  const lit = (x) => {
      for (; x; x = x.parent) if (!x.visible) return false;
      return true;
    },
    look = () => {
      me.root.updateMatrixWorld(true);
      walls = body.filter((m) => {
        const a = [m.material].flat()[0];
        return (
          m.isMesh &&
          lit(m.parent) &&
          m.matrixWorld.getMaxScaleOnAxis() > 0.01 &&
          !m.userData.stays &&
          !m.isInstancedMesh &&
          a.blending !== T.AdditiveBlending &&
          (painted.has(m) || (m.visible && !a.transparent))
        );
      });
      for (const m of walls) shape(m.geometry);
    };
  const strikes = (which, dir, far) => {
    ray.set(o, dir);
    ray.far = far;
    const hit = ray.intersectObjects(walls, false)[0],
      p = o.clone().addScaledVector(dir, min(hit?.distance ?? 1e9, far)),
      e = makeFight({ joints: J, mounts, core }).hit({ point: p, dir, fresh: true, r: HERO.r })[0];
    return which === 'core' ? e.type === 'crack' : e.type === 'mount' && e.mount === which;
  };
  function level(which, a, f) {
    const r = f.where(which, c);
    if (!r) return false;
    d.set(-sin(a), 0, -cos(a));
    up.set(cos(a), 0, -sin(a));
    return OFF.some(([s, u]) => {
      o.copy(c).addScaledVector(up, s * r);
      o.y = max(LOW, min(HIGH, c.y + u * r));
      o.addScaledVector(d, -12 * SCALE - 3);
      return strikes(which, d, 12 * SCALE + 3);
    });
  }
  function fromGround(which, a, f) {
    const r = f.where(which, c);
    if (!r) return false;
    up.set(cos(a), 0, -sin(a));
    return OFF.some(([s, u]) => {
      const t = c.clone().addScaledVector(up, s * r);
      t.y += u * r;
      o.copy(t).add(d.set(sin(a) * 3, 0, cos(a) * 3));
      o.y = HERO.fist;
      d.subVectors(t, o);
      const l = d.length();
      d.divideScalar(l);
      return l <= HERO.range && strikes(which, d, l);
    });
  }
  const open = (which, ground = true) => {
    const f = makeFight({ joints: J, mounts, core }),
      a = WAYS.find((x) => level(which, x, f));
    return { on: a !== undefined, ground: ground && a !== undefined && WAYS.some((x) => fromGround(which, x, f)) };
  };

  // ---- standing
  stand(3);
  const rest = grow(empty(), solid),
    who = [...mounts.keys(), 'core'],
    share = who.map(() => [0, 0]);
  for (let i = 0; i < 12; i++) {
    look();
    who.forEach((w, k) => {
      share[k][1]++;
      if (open(w, false).on) share[k][0]++;
    });
    for (let j = 0; j < 15; j++) {
      state.time += dt;
      pose();
    }
  }
  // ---- every clip
  const BENIGN = new Set([
      'disarmed',
      'surrender',
      'helps',
      'fidget',
      'march',
      'poke',
      'bounce',
      'shove',
      'tease',
      'wave',
      'waves',
      'change',
    ]),
    WORK = new Set(['disarmed', 'surrender', 'helps']),
    room = empty(),
    litter = empty(),
    clips = [],
    attacks = [],
    windows = {},
    brought = new Set(),
    names2 = Object.keys(REEL);
  let upIn = '';
  const actOf = (s) => s[2]?.extra?.act,
    isStrike = (l) => l.some((s) => s[0] === 'strike') || l.some((s) => s[2]?.boom),
    isTrick = (n, l) => l.some((s) => s[0] === 'act' && !BENIGN.has(actOf(s))) && !/fidget/i.test(n);
  for (const [ci, clip] of names2.entries()) {
    const list = REEL[clip],
      seconds = list.reduce((s, x) => s + x[1], 0),
      after =
        list.some((s) => WORK.has(actOf(s))) || list.some((s) => ['die', 'thrown', 'held', 'edge'].includes(s[0])),
      attack = isStrike(list) && !after,
      trick = !attack && !after && isTrick(clip, list),
      dis = list.some((s) => actOf(s) === 'disarmed');
    clips.push({
      name: clip,
      seconds: n2(seconds),
      steps: list.map((s) => ({
        phase: s[0],
        seconds: n2(s[1]),
        ...(s[2]?.mode ? { mode: s[2].mode } : {}),
        ...(actOf(s) ? { act: actOf(s) } : {}),
        ...(s[2]?.move ? { move: s[2].move } : {}),
      })),
    });
    if (!attack && !trick && after && !dis) continue;
    stand(1);
    const fx = [],
      far = empty(),
      track = [],
      line = [],
      probe = attack || trick;
    let t = 0,
      first = null,
      begin = null,
      end = 0,
      lastStrike = 0;
    sink = (n, e) => fx.push({ n, e, t, phase: state.phase });
    play.play(clip);
    // `on` = the strike; a trick has none, all of it counts
    for (let i = 0; i < 60 * (seconds + 0.5); i++) {
      if (i) {
        state.time += dt;
        t += dt;
        state.flash = max(0, state.flash - 7 * dt);
        if (play.tick(dt)) break;
      }
      pose();
      const on = trick || state.phase === 'strike';
      if (state.phase === 'wind' && first === null) first = t;
      if (on) {
        begin ??= t;
        end = t;
      }
      for (const x of fx)
        if (!x.where) {
          const v = new T.Vector3(...(x.e.at ?? [x.e.x ?? 0, x.e.y ?? 0, x.e.z ?? 0]));
          if (x.e.on) {
            x.e.on.updateWorldMatrix(true, false);
            v.applyMatrix4(x.e.on.matrixWorld);
          }
          x.where = v.toArray();
        }
      if (dis) {
        if (i % 6 === 0) grow(litter);
        continue;
      }
      if (i % 2 === 0 && !(on && attack && false)) {
        const u = room.up;
        grow(room, solid);
        if (room.up > u + 0.01) upIn = clip;
      }
      if (probe && on && i % 2 === 0) {
        const w = grow(empty());
        track.push({ t, w });
        if (w.own) brought.add(w.who);
        if (w.r > far.r) Object.assign(far, w);
      }
      if (probe && i % 6 === 0) {
        look();
        const row = who.map((w) => open(w));
        line.push({ t, row, phase: state.phase });
        if (ci < 2)
          row.forEach((r, k) => {
            share[k][1]++;
            if (r.on) share[k][0]++;
          });
      }
    }
    sink = null;
    if (!probe) continue;
    begin ??= seconds;
    if (!track.length) end = seconds;
    // ---- when and where it hits
    const strong = [['rocket'], ['slam', 'blast'], ['slash', 'clink'], ['sparks', 'chips']],
      pool = fx.filter(
        (x) =>
          (trick || x.phase === 'strike') &&
          x.where?.every(Number.isFinite) &&
          !(x.n === 'clink' && (x.e.r ?? 0.5) < 0.12) &&
          !(['sparks', 'chips'].includes(x.n) && (x.e.n ?? 8) < 10),
      ),
      marks = strong.map((l) => pool.filter((x) => l.includes(x.n))).find((l) => l.length) ?? [],
      hits = [];
    for (const x of marks) {
      const r = x.e.r ?? { slam: 1.6, blast: 2, clink: 0.5, rocket: 0.23 }[x.n] ?? 0.3,
        last = hits.at(-1);
      if (last && x.t - last.t < 0.1) {
        if (r > last.r) Object.assign(last, { at: n1(x.where), r: n2(r), by: x.n });
        continue;
      }
      hits.push({ t: n2(x.t), at: n1(x.where), r: n2(r), by: x.n });
    }
    const boom = list.findIndex((s) => s[2]?.boom);
    if (boom >= 0)
      hits.push({
        t: n2(list.slice(0, boom + 1).reduce((s, x) => s + x[1], 0)),
        at: [0, n2(rest.up / 2), 0],
        r: 2,
        by: 'blast',
      });
    if (!hits.length && track.length && attack) {
      const x = track.find((y) => y.w.r >= 0.95 * far.r),
        s = new T.Sphere();
      x.w.mesh.geometry.computeBoundingSphere();
      s.copy(x.w.mesh.geometry.boundingSphere).applyMatrix4(x.w.mesh.matrixWorld);
      hits.push({ t: n2(x.t), at: n1(x.w.at), r: n2(min(0.6, s.radius)), by: `reach: ${x.w.who}` });
    }
    let who2 = far.who;
    const tip = far.r;
    for (const h of hits) {
      const r = hypot(h.at[0], h.at[2]) + (h.by === 'slash' ? h.r : h.by.startsWith('reach') ? 0 : h.r);
      if (r > far.r) {
        far.r = r;
        who2 = h.by;
      }
    }
    attacks.push({
      name: clip,
      kind: attack ? 'attack' : 'trick',
      seconds: n2(seconds),
      notice: n2(list[0][0] === 'notice' ? list[0][1] : 0),
      tell: n2(hits[0] ? hits[0].t - (first ?? 0) : 0),
      strike: [n2(begin), n2(max(end, begin))],
      hits: hits.slice(0, 12),
      ...(hits.length > 12 ? { more: hits.length - 12 } : {}),
      far: n2(far.r),
      who: who2,
      full: {
        t: n2(track.find((y) => y.w.r === far.r)?.t ?? track.find((y) => y.w.r >= tip)?.t ?? hits[0]?.t ?? 0),
        at: n1(far.at),
      },
    });
    windows[clip] = who.map((_, k) => {
      const l = [];
      let w = null;
      for (const { t: x, row } of line) {
        if (row[k].on) {
          if (!w) l.push((w = { from: x, to: x, g: 0, n: 0 }));
          w.to = x + 1 / HZ;
          w.g += row[k].ground;
          w.n++;
        } else w = null;
      }
      return l.map((x) => ({ from: n2(x.from), to: n2(min(seconds, x.to)), ground: x.g >= x.n / 2 }));
    });
  }
  // The best opening: the longest after the last strike of the main attack, cut at the strike's end.
  const main = attacks[0],
    best = (k) => {
      const e = main?.strike[1] ?? 0,
        l = (windows[main?.name]?.[k] ?? [])
          .map((w) => ({ from: max(w.from, n2(e)), to: w.to, ground: w.ground }))
          .filter((w) => w.to - w.from > 0.15)
          .sort((x, y) => y.to - y.from - x.to + x.from)[0];
      if (l) return { clip: main.name, ...l, seconds: n2(l.to - l.from) };
      // He that bursts has no "after": then it is the time until he does.
      const hit = main?.strike[0] ?? 0,
        w =
          main && main.strike[1] >= main.seconds - 0.1
            ? (windows[main.name]?.[k] ?? [])
                .map((x) => ({ ...x, to: min(x.to, hit) }))
                .filter((x) => x.to - x.from > 0.15)
                .sort((x, y) => y.to - y.from - x.to + x.from)[0]
            : null;
      return w
        ? { clip: main.name, from: w.from, to: w.to, ground: w.ground, seconds: n2(w.to - w.from), before: true }
        : { seconds: 0 };
    };
  // ---- when the game lets him be disarmed (kit/open.js): { clip: [[mount, from, to]] }. In every `recover` of an attack, as long as a fist can get there, and a breath before he is ready again the metal goes dull.
  const allowed = {};
  for (const a of attacks) {
    const list = REEL[a.name],
      own = JOKE[name]?.[a.name];
    let at = 0,
      spans = [];
    for (const [phase, sec] of list) {
      if (phase === 'recover') spans.push([at, at + sec - (sec > OPEN + 0.2 ? 0.15 : 0)]);
      at += sec;
    }
    if (own?.instead) spans = [];
    allowed[a.name] = [];
    const put = (k, x, y) => {
      for (const w of windows[a.name][k]) {
        const p = max(x, w.from),
          q = min(y, w.to);
        if (q - p > 0.3) allowed[a.name].push([k, n2(p), n2(q)]);
      }
    };
    mounts.forEach((_, k) => {
      for (const [x, y] of spans) put(k, x, y);
      for (const [x, y, only] of own?.at ?? []) if (only === undefined || only === k) put(k, x, y);
    });
    // What touches is one window.
    allowed[a.name] = allowed[a.name]
      .sort((x, y) => x[0] - y[0] || x[1] - y[1])
      .reduce((l, w) => {
        const v = l.at(-1);
        if (v && v[0] === w[0] && w[1] <= v[2] + 0.25) v[2] = max(v[2], w[2]);
        else l.push(w);
        return l;
      }, []);
  }
  // ---- the angle and the height at the best moment (or while he stands)
  const views = who.map((w, k) => {
    const at = best(k);
    if (at.seconds) {
      stand(1);
      play.play(main.name);
      const until = (at.from + at.to) / 2;
      for (let t = 0; t < until; t += dt) {
        state.time += dt;
        if (t && play.tick(dt)) break;
        pose();
      }
    } else stand(1);
    look();
    const f = makeFight({ joints: J, mounts, core });
    f.where(w, c);
    const y = c.y,
      mine = atan2(c.x, c.z);
    let x = 0,
      z = 0,
      n = 0;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 2 * PI;
      if (level(w, a, f)) {
        x += sin(a);
        z += cos(a);
        n++;
      }
    }
    return { y: n2(y), at: n2(n && hypot(x, z) > 0.05 ? atan2(x, z) : mine), wide: n2((n / 16) * PI) };
  });
  // Two on one joint: named after what falls off; is that the same too, they are numbered.
  const first = (m) => [m.tool ?? m.node].flat()[0],
    alone = (f, m) => mounts.filter((x) => f(x) === f(m)).length < 2,
    label = (m, i) =>
      alone((x) => x.node, m)
        ? m.node
        : alone(first, m)
          ? first(m)
          : `${m.node}${mounts.slice(0, i + 1).filter((x) => x.node === m.node).length}`;
  // ---- one fight on paper: what falls and what he plays
  const D = Object.values(REEL)
    .flat()
    .find((s) => actOf(s) === 'disarmed');
  stand(1);
  const falls = D ? fallTimes(me, act, mounts, D[1], { span: D[1] }) : null,
    early = mounts.length > 1 && D ? fallTimes(me, act, mounts, D[1]) : undefined;
  stand(1);
  const fight = makeFight({ joints: J, mounts, core, falls: early }),
    at = V(),
    told = [];
  const parts = mounts.map((m, i) => {
    let n = 0,
      l = [],
      then = '';
    const done = fight.record.mounts[i] <= 0;
    for (; !done && n < 9 && fight.record.mounts[i] > 0;) {
      me.root.updateMatrixWorld(true);
      fight.where(i, at);
      l = fight.hit({ point: at.clone(), dir: [0, 0, -1], fresh: true });
      if (!l.some((e) => e.type === 'mount' && e.mount === i)) {
        n = 0;
        l = fight.disarm(i);
        break;
      }
      n++;
    }
    const tough = l.find((e) => e.type === 'tough');
    then = done
      ? 'goes with the one above'
      : l.some((e) => e.type === 'surrender')
        ? 'Surrender'
        : tough
          ? (l.some((e) => e.type === 'loose') ? 'it sags; ' : '') +
            (tough.play === 'gasp' ? 'Gasp, fights on' : `Disarmed for ${n2(tough.until)} s, fights on`)
          : '';
    const k = falls?.[i];
    return {
      name: label(m, i),
      on: m.node,
      tool: [m.tool ?? m.node].flat(),
      hp: m.hits ?? 2,
      hits: done ? 1 : n,
      r: n2(m.r * SCALE),
      ...views[i],
      ground: undefined,
      share: n2(share[i][0] / share[i][1]),
      best: best(i),
      open: Object.fromEntries(
        Object.entries(windows).map(([c2, l2]) => [c2, l2[i].map((w) => [w.from, w.to, w.ground ? 'ground' : 'jump'])]),
      ),
      falls: Number.isFinite(k) ? n2(k) : null,
      then,
    };
  });
  const K = who.length - 1,
    tricky = attacks.reduce((r, a) => max(r, a.far), 0);
  let speed = null;
  if (CARD.pace > 0) {
    speed = CARD.pace;
    told.push('speed');
  }
  if (CARD.needs) told.push('needs');
  console.log(
    JSON.stringify({
      id: name,
      name: CARD.name ?? name,
      line: CARD.line ?? '',
      weapon: CARD.weapon ?? '',
      tool: CARD.tool ?? '',
      helps: CARD.helps ?? '',
      giant: !!CARD.giant,
      height: n2(rest.up),
      r: n2(rest.r),
      reach: n2(tricky),
      speed,
      triangles: null,
      draws: null,
      room: {
        radius: n2(max(rest.r, room.r)),
        height: n2(max(rest.up, room.up)),
        up: upIn,
        flat: n2(max(rest.flat, room.flat)),
        litter: n2(litter.r),
      },
      needs: CARD.needs ?? [],
      brings: [...brought],
      clips,
      attacks,
      mounts: parts,
      face: {
        hp: 6,
        ...views[K],
        share: n2(share[K][0] / share[K][1]),
        best: best(K),
        open: Object.fromEntries(
          Object.entries(windows).map(([c2, l2]) => [
            c2,
            l2[K].map((w) => [w.from, w.to, w.ground ? 'ground' : 'jump']),
          ]),
        ),
      },
      told,
      windows: allowed,
      stamp,
      rules,
    }),
  );
}
