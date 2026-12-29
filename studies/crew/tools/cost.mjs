// node studies/crew/tools/cost.mjs [names...]      what a bully costs the processor per frame -> reviews/cost.md (all) or the console (some)
//   Each one alone in a process of his own, in plain paint, without a page: pose(state) and tick(1/60) in his main attack, standing, and in Surrender.
//   Every clip runs WARM times, then PASSES times. The same frame counts with its quickest pass, so that another program on this machine does not count; from these the median and the worst frame.
//   Garbage: heap before and after 2000 frames of standing and of the attack, without a collection in between. Springs: turns of the 1/240 s loop per frame. Not in here: drawing, effects, bones of the welded mesh, the browser.
//   WITH=<folder> before it: measures him with the files of that folder instead (laid out as for --same), to try a change without touching his own files.
// node studies/crew/tools/cost.mjs --where [names...]   which functions take the time and leave the garbage while he stands and in his attack
// node studies/crew/tools/cost.mjs --same <folder> [names...]   is he still the same? <folder> holds the old files under their place in studies/crew (kit/stuff.js, cast/drum/acting.js, ../../game/... as game/...). He is built twice,
//   with the old and the new files, and asked for 160 random poses and all his clips: joints, meshes, bent geometry, face, lamps, effects. Anything more than 1e-9 apart is told; corners and normals of bent surfaces are 32-bit numbers, whose last digit is 1e-7, so there it is 1e-6.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importBundle } from '../../tools/bundle.mjs';
import { standInDocument, standInWindow } from '../../tools/stand-in.mjs';
import { benchCamera, CREW, everybody, noEffects, seeded, standing } from './lib/crew.mjs';

const REPO = join(CREW, '../..');
const WARM = 3;
const PASSES = 7;
const DT = 1 / 60;
const args = process.argv.slice(2);
const sameAt = args.indexOf('--same');
const oldDir = sameAt >= 0 ? resolve(args.splice(sameAt, 2)[1]) : '';
const child = args[0] === '--one';
const where = args.includes('--where');
const names = args.filter((arg) => !arg.startsWith('--'));

if (!child) {
  const rows = [],
    bad = [],
    list = names.length ? names : everybody();
  for (const n of list) {
    const r = spawnSync(
        process.execPath,
        [
          '--expose-gc',
          '--max-semi-space-size=256',
          '--min-semi-space-size=256',
          fileURLToPath(import.meta.url),
          '--one',
          n,
          ...(where ? ['--where'] : []),
          ...(oldDir ? ['--same', oldDir] : []),
        ],
        { encoding: 'utf8', timeout: 240000, maxBuffer: 1 << 26 },
      ),
      line = r.stdout?.split('\n').find((l) => l.startsWith('{'));
    if (!line) {
      bad.push(n);
      console.log(
        `${n}: ${
          (r.stderr || r.error?.message || 'nothing came back')
            .split('\n')
            .filter((l) => /Error|error/.test(l))[0]
            ?.slice(0, 300) ?? r.stderr?.slice(0, 300)
        }`,
      );
      continue;
    }
    const x = JSON.parse(line);
    if (where) {
      console.log(`${n}\n  time     ${x.time}\n  garbage  ${x.waste}`);
      continue;
    }
    if (oldDir) {
      console.log(
        `${n}: ${x.bad.length ? 'NOT THE SAME  ' + x.bad.join('; ') : `the same in ${x.poses} pictures, ${x.numbers} numbers`}`,
      );
      if (x.bad.length) bad.push(n);
    } else {
      rows.push(x);
      console.log(brief(x));
    }
  }
  if (!oldDir && rows.length) {
    const t = table(rows);
    if (names.length) console.log('\n' + t);
    else {
      const file = join(CREW, 'reviews/cost.md'),
        was = existsSync(file) ? readFileSync(file, 'utf8') : '',
        a = '<!-- table -->',
        z = '<!-- end -->',
        block = `${a}\n${t}\n${z}`;
      writeFileSync(
        file,
        was.includes(a)
          ? was.slice(0, was.indexOf(a)) + block + was.slice(was.indexOf(z) + z.length)
          : `# What a bully costs per frame\n\n${block}\n`,
      );
      console.log(file);
    }
  }
  if (bad.length) console.log(`${bad.length} of ${list.length} with a problem: ${bad.join(', ')}`);
  process.exit(+!!bad.length);
}
function brief(x) {
  return `${x.name.padEnd(12)} idle ${x.idle.mid.toFixed(3)} / ${x.idle.top.toFixed(3)}   attack ${x.attack.mid.toFixed(3)} / ${x.attack.top.toFixed(3)}   surrender ${x.surrender.mid.toFixed(3)} / ${x.surrender.top.toFixed(3)} ms   ${x.idle.waste.toFixed(1)} / ${x.attack.waste.toFixed(1)} KB   ${x.springs} spring steps`;
}
function table(rows) {
  const f = (x) => x.toFixed(3),
    sort = [...rows].sort((a, b) => b.attack.mid + b.idle.mid - a.attack.mid - a.idle.mid),
    over = (x) => (x.idle.mid > 0.15 || x.attack.mid > 0.4 ? '**' : ''),
    mid = (k) => {
      const l = rows.map(k).sort((a, b) => a - b);
      return l[l.length >> 1];
    };
  return [
    `node ${process.version}, times in ms per frame (pose + tick), median / worst frame. Goal: idle under .15, attack under .4. Bold: over it.`,
    '',
    '| bully | idle | attack | surrender | garbage KB per frame, idle / attack | spring steps | joints | meshes |',
    '|---|---|---|---|---|---|---|---|',
    ...sort.map(
      (x) =>
        `| ${over(x)}${x.name}${over(x)} | ${f(x.idle.mid)} / ${f(x.idle.top)} | ${f(x.attack.mid)} / ${f(x.attack.top)} | ${f(x.surrender.mid)} / ${f(x.surrender.top)} | ${x.idle.waste.toFixed(1)} / ${x.attack.waste.toFixed(1)} | ${x.springs} | ${x.joints} | ${x.meshes} |`,
    ),
    '',
    `All ${rows.length}: the middle one takes ${f(mid((x) => x.idle.mid))} standing and ${f(mid((x) => x.attack.mid))} in his attack; ${rows.filter((x) => over(x)).length} over the goal. Eight of the dearest in their attack together: ${sort
      .slice(0, 8)
      .reduce((s, x) => s + x.attack.mid, 0)
      .toFixed(2)} ms.`,
  ].join('\n');
}

// ---- in the process of one bully
const [name] = names;

/** Reads his files, but from the folder `old` where it has them, and lets the springs count their steps. */
const otherFiles = (old, count) => ({
  name: 'other-files',
  setup(build) {
    build.onLoad({ filter: /\.js$/ }, ({ path }) => {
      if (path.includes('node_modules')) return;
      const instead = old && join(old, placeOf(path));
      const contents = readFileSync(instead && existsSync(instead) ? instead : path, 'utf8');
      const counting = contents.replace(/-= 1 \/ (?:240|120)\) \{/g, (loop) => `${loop} globalThis.STEPS++;`);
      return { contents: count ? counting : contents, loader: 'js' };
    });
  },
});

/** Where a file lies in the folder of --same: seen from studies/crew, others from studies, those of the game from the top. */
function placeOf(path) {
  const inCrew = relative(CREW, path);
  if (!inCrew.startsWith('..')) return inCrew;
  return relative(inCrew.startsWith('../../game') ? REPO : join(REPO, 'studies'), path);
}

function load(old = '', count = false) {
  standInWindow();
  standInDocument();
  const contents = `export * as T from 'three'; export { rough } from '../bullies-v2/rig.js'; export { player } from '../bullies-v2/reel.js'; export * as M from './cast/${name}/model.js'; export * as A from './cast/${name}/acting.js';`;
  return importBundle({ contents, resolveDir: CREW }, { logLevel: 'silent', plugins: [otherFiles(old, count)] });
}

function raise(X, emit) {
  Math.random = seeded(5);
  const { T, M, A } = X,
    model = M.makeModel(),
    rig = X.rough(name, model.nodes, model.parts),
    me = Object.assign({}, model, rig);
  me.live ??= {};
  me.fx = noEffects(emit);
  new T.Scene().add(me.root);
  const camera = benchCamera(T);
  const act = A.makeActing(me),
    state = standing(),
    play = X.player(A.REEL, state);
  return {
    me,
    act,
    state,
    play,
    camera,
    REEL: A.REEL,
    T,
    step(dt) {
      state.time += dt;
      state.flash = Math.max(0, state.flash - dt * 7);
      play.tick(dt);
      act.pose(state);
      act.tick?.(dt, camera);
    },
  };
}
const find = (R, r) => Object.keys(R).find((c) => r.test(c)),
  length = (l) => l.reduce((s, x) => s + x[1], 0);
if (oldDir) await same();
else if (where) await look();
else await cost();

async function look() {
  const { Session } = await import('node:inspector/promises'),
    X = await load(),
    b = raise(X, () => {}),
    s = new Session(),
    clip = Object.keys(b.REEL)[0],
    file = (f) => /[/]bundle-\w+[/]bundle\.mjs$/.test(f.url),
    run = (n) => {
      for (let i = 0; i < n; i++) {
        if (i % 1200 === 0) {
          b.play.stop();
          b.state.time = 3;
        }
        if (i % 1200 === 600) b.play.play(clip);
        b.step(DT);
      }
    };
  s.connect();
  run(2400);
  const top = (m) => {
      const all = [...m.values()].reduce((x, y) => x + y, 0);
      return [...m]
        .sort((x, y) => y[1] - x[1])
        .slice(0, 9)
        .map(([k, v]) => `${k} ${Math.round((v / all) * 100)}%`)
        .join('  ');
    },
    add = (m, f, v) =>
      m.set(f.functionName || `(line ${f.lineNumber})`, (m.get(f.functionName || `(line ${f.lineNumber})`) ?? 0) + v);
  await s.post('Profiler.enable');
  await s.post('Profiler.setSamplingInterval', { interval: 200 });
  await s.post('Profiler.start');
  run(4800);
  const { profile: p } = await s.post('Profiler.stop'),
    id = new Map(p.nodes.map((n) => [n.id, n.callFrame])),
    time = new Map(),
    waste = new Map();
  p.samples.forEach((n, i) => {
    if (file(id.get(n))) add(time, id.get(n), p.timeDeltas[i]);
  });
  await s.post('HeapProfiler.startSampling', {
    samplingInterval: 2048,
    includeObjectsCollectedByMajorGC: true,
    includeObjectsCollectedByMinorGC: true,
  });
  run(2400);
  const { profile: h } = await s.post('HeapProfiler.stopSampling');
  (function go(n) {
    if (file(n.callFrame)) add(waste, n.callFrame, n.selfSize);
    n.children.forEach(go);
  })(h.head);
  console.log(JSON.stringify({ time: top(time), waste: top(waste) }));
}

async function cost() {
  const X = await load(process.env.WITH ? resolve(process.env.WITH) : ''),
    b = raise(X, () => {}),
    { REEL } = b,
    clips = { idle: '', attack: Object.keys(REEL)[0], surrender: find(REEL, /surrender/i) },
    out = { name };
  const reset = (clip) => {
      b.play.stop();
      b.state.time = 3;
      if (clip) b.play.play(clip);
    },
    frames = (clip) => Math.max(60, Math.round((clip ? length(REEL[clip]) : 8) / DT) - 2);
  for (const clip of Object.values(clips))
    for (let i = 0; i < WARM; i++) {
      reset(clip);
      for (let n = frames(clip); n > 0; n--) b.step(DT);
    }
  for (const [k, clip] of Object.entries(clips)) {
    const n = frames(clip),
      best = new Float64Array(n).fill(1e9);
    for (let i = 0; i < PASSES; i++) {
      reset(clip);
      for (let j = 0; j < n; j++) {
        const t = performance.now();
        b.step(DT);
        const d = performance.now() - t;
        if (d < best[j]) best[j] = d;
      }
    }
    const s = [...best].sort((x, y) => x - y);
    out[k] = { mid: s[n >> 1], top: s[n - 1] };
    if (k !== 'surrender') {
      gc();
      const h = process.memoryUsage().heapUsed;
      let done = 0;
      while (done < 2000) {
        reset(clip);
        for (let j = 0; j < n && done < 2000; j++, done++) b.step(DT);
      }
      out[k].waste = Math.max(0, (process.memoryUsage().heapUsed - h) / 2000 / 1024);
    }
  }
  out.joints = Object.keys(b.me.joints).length;
  out.meshes = b.me.meshes.length;
  const C = raise(await load('', true), () => {});
  globalThis.STEPS = 0;
  for (let i = 0; i < 60; i++) C.step(DT);
  out.springs = Math.round(globalThis.STEPS / 60);
  console.log(JSON.stringify(out));
}

async function same() {
  const said = [[], []],
    both = [
      raise(await load(oldDir), (n, o) => said[0].push([n, o])),
      raise(await load(), (n, o) => said[1].push([n, o])),
    ],
    bad = new Map();
  let poses = 0,
    numbers = 0;
  // Every number of a thing, in a fixed order: plain ones, lists, vectors, uniforms.
  const walk = (x, l, deep, seen) => {
    if (typeof x === 'number') l.push(x);
    else if (typeof x === 'boolean') l.push(+x);
    else if (typeof x === 'string') {
      let h = 0;
      for (let i = 0; i < x.length; i++) h = (h * 31 + x.charCodeAt(i)) % 1e9;
      l.push(h);
    } else if (ArrayBuffer.isView(x)) for (let i = 0; i < x.length; i++) l.push(x[i]);
    else if (x && typeof x === 'object' && deep > 0 && !seen.has(x)) {
      seen.add(x);
      if (x.isTexture || x.isObject3D || x.isBufferGeometry) return l;
      for (const k of Object.keys(x)) if (!/^(uuid|id|version|_)/.test(k)) walk(x[k], l, deep - 1, seen);
    }
    return l;
  };
  const look = (b, s) => {
    b.me.root.updateMatrixWorld(true);
    const out = [];
    b.me.root.traverse((o) => {
      const l = [+o.visible, ...o.matrixWorld.elements];
      if (o.isMesh) {
        const m = [o.material].flat()[0],
          v = o.geometry.attributes.position,
          n = o.geometry.drawRange.count;
        walk(m.uniforms, l, 4, new Set());
        if (m.color) l.push(m.color.r, m.color.g, m.color.b, m.opacity, m.emissiveIntensity ?? 0);
        l.push(n === Infinity ? -1 : n);
        if (o.isInstancedMesh) out.push([`${o.name || o.type} surface`, [o.count, ...o.instanceMatrix.array]]);
        // Bent by him, not once and for all: its corners were sent again.
        if (v?.version) {
          const f = [];
          for (const a of ['position', 'normal', 'color'])
            if (o.geometry.attributes[a]) for (const x of o.geometry.attributes[a].array) f.push(x);
          if (o.geometry.boundingBox)
            f.push(...o.geometry.boundingBox.min.toArray(), ...o.geometry.boundingBox.max.toArray());
          out.push([`${o.name || o.type} surface`, f]);
        }
      }
      out.push([o.name || o.type, l]);
    });
    out.push(
      ['his lamps', walk(b.me.live, [], 4, new Set())],
      ['his face', walk(b.me.face, [], 4, new Set())],
      ['effects', s.flatMap(([n, o]) => walk([n, { ...o, on: o?.on?.name }], [], 4, new Set()))],
    );
    s.length = 0;
    return out;
  };
  const check = (when) => {
    const [a, z] = both.map((b, i) => look(b, said[i]));
    poses++;
    if (a.length !== z.length) {
      bad.set('parts', `${when}: ${a.length} parts, now ${z.length}`);
      return;
    }
    a.forEach(([n, l], i) => {
      const m = z[i][1];
      numbers += l.length;
      let d = l.length === m.length ? 0 : Infinity;
      for (let j = 0; j < l.length; j++) {
        const e = Math.abs(l[j] - m[j]);
        if (e > d || (e !== e && l[j] !== m[j] && !(l[j] !== l[j] && m[j] !== m[j]))) d = e === e ? e : Infinity;
      }
      if (d > (n.endsWith(' surface') ? 1e-6 : 1e-9) && !(bad.get(n)?.d >= d)) bad.set(n, { d, when });
    });
  };
  const steps = Object.values(both[0].REEL).flat(),
    dice = seeded(11),
    order = Array.from({ length: 160 }, () => {
      const s = steps[Math.floor(dice() * steps.length)],
        o = s[2] ?? {};
      return {
        time: dice() * 40,
        phase: s[0],
        p: dice(),
        move: o.move ?? 0,
        mode: o.mode ?? '',
        flash: dice() < 0.2 ? dice() : 0,
        yaw: dice() - 0.5,
        reduce: dice() < 0.1,
        extra: { calm: !!o.calm, from: dice() * 6, ...(o.fuse ? { fuse: dice() } : {}), ...o.extra },
      };
    });
  const each = (f) =>
    both.forEach((b) => {
      Math.random = seeded(poses + 77);
      f(b);
    });
  order.forEach((s, i) => {
    each((b) => {
      Object.assign(b.state, structuredClone(s));
      b.act.pose(b.state);
      if (i % 3 === 0) b.act.tick?.(DT, b.camera);
    });
    check(`pose ${i}, ${s.phase} ${s.extra.act ?? ''} ${s.p.toFixed(2)}`);
  });
  for (const c of Object.keys(both[0].REEL)) {
    each((b) => {
      b.play.stop();
      b.state.flash = 0;
      b.state.time = 3;
      b.play.play(c);
    });
    const n = Math.round(length(both[0].REEL[c]) / DT) + 20;
    for (let i = 0; i < n; i++) {
      each((b) => b.step(DT));
      if (i === 40) each((b) => b.act.punch?.([0.4, 0, -0.9], 1));
      if (i % 9 === 0) check(`${c} ${(i * DT).toFixed(2)} s`);
    }
  }
  console.log(
    JSON.stringify({
      poses,
      numbers,
      bad: [...bad]
        .slice(0, 6)
        .map(([n, x]) =>
          x.d === undefined
            ? x
            : `${n} ${x.d === Infinity ? 'has other numbers' : `${x.d.toExponential(1)} apart`} (${x.when})`,
        ),
    }),
  );
}
