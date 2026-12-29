// node studies/crew/tools/noise.mjs [names...]       does every bully make the right noise at the right moment? All his clips, under node, without a loudspeaker: what noise/ear.js would play.
//   For every blow of crew.json (time and kind of effect) there must be a noise within 90 ms; every clip needs noises; no gap longer than 1.6 s inside an attack; no more than 14 starts in any second, without ticks and beds (20 when he falls apart).
//   --list     prints the noises of each clip with their times          --cost     time of the ear per frame, eight bullies in their attacks together
// node studies/crew/tools/noise.mjs --board [out.jpg]   renders every noise through the real desk into an OfflineAudioContext (Chromium), measures it against what the real thing should have, and draws a picture of its spectrum;
//   then ten bullies in their attack and in a whole fight, and a line-up, as the page plays them: peak and loudness. The board -> reviews/noise.jpg, the numbers -> the console (--all: of every noise, --quick: only one bully)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { importBundle } from '../../tools/bundle.mjs';
import { standInDocument, standInWindow } from '../../tools/stand-in.mjs';
import { board } from '../noise/board.mjs';
import { benchCamera, CREW, everybody, noEffects, seeded, standing } from './lib/crew.mjs';

const DT = 1 / 60;
const BEDS = new Set(['hiss', 'rocket', 'sizzle', 'grind', 'whir', 'rush', 'rubble', 'marbles', 'slosh', 'unwind']);
const args = process.argv.slice(2);
const finished = everybody();
const asked = args.filter((arg) => finished.includes(arg));
const names = asked.length ? asked : finished;

if (args.includes('--board')) await board(CREW, args);
else {
  standInWindow();
  standInDocument();
  const contents =
    `export * as T from 'three'; export { rough } from '../bullies-v2/rig.js'; export { player } from '../bullies-v2/reel.js'; export { makeNoise, MIX } from './noise/ear.js'; export * as V from './noise/voices.js'; export { makeBurst } from './kit/burst.js';` +
    names
      .map((n) => `export * as M_${n} from './cast/${n}/model.js'; export * as A_${n} from './cast/${n}/acting.js';`)
      .join('');
  const X = await importBundle({ contents, resolveDir: CREW }, { logLevel: 'silent' });
  if (args.includes('--cost')) cost(X);
  else process.exitCode = listen(X) ? 1 : 0;
}

/** One bully in plain paint whom the ear watches. */
function raise(X, name, noise, fx) {
  const { makeModel, CARD } = X[`M_${name}`];
  const A = X[`A_${name}`];
  const model = makeModel();
  const me = { ...model, ...X.rough(name, model.nodes, model.parts) };
  me.live ??= {};
  me.fx = fx;
  new X.T.Scene().add(me.root);
  const state = { ...standing(), time: 0 };
  const act = A.makeActing(me);
  const bully = { id: name, me, state, CARD: A.CARD ?? CARD, REEL: A.REEL, player: X.player(A.REEL, state), act };
  bully.step = (dt, camera) => {
    state.time += dt;
    state.flash = Math.max(0, state.flash - dt * 7);
    const said = bully.player.tick(dt);
    act.pose(state);
    act.tick?.(dt, camera);
    me.root.updateMatrixWorld(true);
    return said;
  };
  act.pose(state);
  me.root.updateMatrixWorld(true);
  noise.watch(bully);
  return bully;
}

/** Everybody's clips. Returns how many things are wrong. */
function listen(X) {
  const facts = JSON.parse(readFileSync(join(CREW, 'crew.json'), 'utf8')).bullies;
  const camera = benchCamera(X.T);
  const blows = { all: 0, heard: 0 };
  const usedBy = new Map(); // noise -> names of those who make it
  const typos = wrongWords(X);
  for (const typo of typos) console.log(`voices.js: ${typo}`);
  let wrong = typos.length;
  for (const name of names) {
    const { total, said } = listenTo(X, name, { attacks: facts[name]?.attacks ?? [], camera, blows, usedBy });
    wrong += said.length;
    console.log(`${name.padEnd(12)} ${String(total).padStart(4)} noises  ${said.length ? said.join('; ') : 'good'}`);
  }
  const often = [...usedBy].sort((a, b) => b[1].size - a[1].size).map(([noise, who]) => `${noise} ${who.size}`);
  console.log(
    `\nblows with their noise: ${blows.heard} of ${blows.all}. Points: ${wrong}. Used by how many: ${often.join('  ')}`,
  );
  const never = Object.keys(X.MIX).filter((noise) => !usedBy.has(noise));
  if (names === finished) console.log('not in any clip: ' + never.join(' '));
  return wrong;
}

/** Noises and bullies in voices.js that do not exist. */
function wrongWords({ V, MIX }) {
  const found = [];
  for (const line of [V.COMMON, ...Object.values(V.LINES)])
    for (const [when, what] of Object.entries(line)) {
      if (typeof what !== 'string') continue;
      for (const choice of what.split('|')) {
        const noise = choice
          .trim()
          .split(/\s+/)
          .find((word) => /^[a-z]/.test(word));
        if (noise && !MIX[noise]) found.push(`no noise called "${noise}" (${when})`);
      }
    }
  for (const id of Object.keys(V.LINES)) if (!finished.includes(id)) found.push(`nobody is called ${id}`);
  return found;
}

/** Moments his line in voices.js names and none of his clips has. */
function neverPlayed(line, REEL) {
  const steps = Object.values(REEL).flat();
  const names = ([phase, , o = {}]) => [
    phase,
    phase + (o.mode ? '/' + o.mode : '') + (o.extra?.act ? ':' + o.extra.act : ''),
    'act:' + o.extra?.act,
  ];
  return Object.keys(line)
    .filter((when) => /^(wind|strike|recover|notice|act:)/.test(when))
    .filter((when) => !steps.some((step) => names(step).includes(when)));
}

function listenTo(X, name, { attacks, camera, blows, usedBy }) {
  Math.random = seeded(5);
  const noise = X.makeNoise();
  const fx = noEffects();
  let t = 0;
  let heard = []; // [second, noise, how loud, pitch]
  noise.hear(fx);
  noise.log = (n, gain, pitch, x, y, z, later) => {
    heard.push([t + (later || 0), n, gain * X.MIX[n][0], pitch]);
    if (!usedBy.has(n)) usedBy.set(n, new Set());
    usedBy.get(n).add(name);
  };
  const bully = raise(X, name, noise, fx);
  const { REEL } = bully;
  const said = neverPlayed(X.V.LINES[name] ?? {}, REEL).map((when) => `his line has "${when}", his clips have not`);
  let total = 0;
  for (const clip of Object.keys(REEL)) {
    const seconds = lengthOf(REEL[clip]);
    bully.player = X.player(REEL, bully.state);
    bully.state.time = 0;
    t = 0;
    for (let i = 0; i < 20; i++) {
      bully.step(DT, camera);
      noise.tick(DT, camera);
    }
    heard = [];
    t = 0;
    bully.player.play(clip);
    while (t < seconds + 0.05) {
      t += DT;
      const end = bully.step(DT, camera);
      if (end === 'boom' || end === 'gone') fx.emit('blast', { x: 0, y: 1, z: 0, r: 2 });
      if (end) break;
      noise.tick(DT, camera);
    }
    heard.sort((a, b) => a[0] - b[0]);
    total += heard.length;
    if (args.includes('--list')) printClip(name, clip, REEL[clip], heard);
    const main = clip === Object.keys(REEL)[0];
    const attack = attacks.find((x) => x.name === clip);
    said.push(...judge(clip, { heard, seconds, attack, main, blows }).map((what) => `${clip}: ${what}`));
  }
  return { total, said };
}

function lengthOf(steps) {
  return steps.reduce((sum, step) => sum + step[1], 0);
}

function printClip(name, clip, steps, heard) {
  const phases = steps.map(([phase, seconds, o]) => {
    const act = o?.extra?.act;
    return `${phase}${o?.mode ? '/' + o.mode : ''}${act ? ':' + act : ''} ${seconds}`;
  });
  const strength = (gain) => {
    if (gain < 0.2) return '-';
    return gain > 0.8 ? '!' : '';
  };
  const noises = heard.map(([second, noise, gain]) => `${second.toFixed(2)} ${noise}${strength(gain)}`);
  console.log(`${name} ${clip} (${lengthOf(steps).toFixed(1)} s)\n   ${phases.join(', ')}\n   ${noises.join('  ')}`);
}

/** What is wrong with the noises of one clip. */
function judge(clip, { heard, seconds, attack, main, blows }) {
  const said = [];
  const loud = heard.filter(([, , gain]) => gain > 0.12);
  for (const hit of attack?.hits ?? []) {
    blows.all++;
    if (loud.some(([second, , gain]) => Math.abs(second - hit.t) < 0.09 && gain > 0.2)) blows.heard++;
    else said.push(`silent blow at ${hit.t} (${hit.by})`);
  }
  if (main) {
    const end = Math.min(seconds, attack?.strike[1] ?? seconds);
    const { gap, from } = longestGap([...loud.map(([second]) => second), end]);
    if (gap > 1.6) said.push(`nothing for ${gap.toFixed(1)} s from ${from.toFixed(1)}`);
  }
  if (!/fidget/i.test(clip) && !loud.length) said.push('no noise at all');
  const starts = loud
    .filter(([, noise, gain]) => gain > 0.2 && !BEDS.has(noise) && !/^(tick|tock)$/.test(noise))
    .map(([second]) => second);
  const most = /knocked/i.test(clip) ? 20 : 14;
  const crowded = starts.find((from) => starts.filter((second) => second >= from && second < from + 1).length > most);
  if (crowded !== undefined) said.push(`more than 14 in the second after ${crowded.toFixed(1)}`);
  return said;
}

function longestGap(seconds) {
  let last = 0;
  let gap = 0;
  let from = 0;
  for (const second of seconds) {
    if (second - last > gap) {
      gap = second - last;
      from = last;
    }
    last = Math.max(last, second);
  }
  return { gap, from };
}

/** Milliseconds the ear takes per frame while eight bullies attack. */
function cost(X) {
  const camera = benchCamera(X.T);
  const fx = noEffects();
  const noise = X.makeNoise();
  noise.hear(fx);
  noise.log = () => {};
  const all = names.slice(0, 8).map((name) => raise(X, name, noise, fx));
  const attack = (bully) => bully.player.play(Object.keys(bully.REEL)[0]);
  const frames = 720;
  // The same frame counts with its quickest pass: another program on this machine does not count.
  const best = new Float64Array(frames).fill(1e9);
  for (let pass = 0; pass < 9; pass++) {
    for (const bully of all) {
      bully.player.stop();
      bully.state.time = 0;
      attack(bully);
    }
    for (let i = 0; i < frames; i++) {
      for (const bully of all) {
        bully.step(DT, camera);
        if (!bully.player.name) attack(bully);
      }
      const start = performance.now();
      noise.tick(DT, camera);
      best[i] = Math.min(best[i], performance.now() - start);
    }
  }
  best.sort();
  console.log(
    `the ear for ${all.length} bullies in their attacks: ${best[frames >> 1].toFixed(4)} ms in the middle, ${best[frames - 1].toFixed(4)} ms in the worst frame`,
  );
}
