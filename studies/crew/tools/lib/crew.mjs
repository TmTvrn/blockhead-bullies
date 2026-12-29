// What the tools of the crew share: where the bullies are, who is finished, and what every measuring under node starts with.
import { existsSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CREW = fileURLToPath(new URL('../..', import.meta.url));
export const DIST = join(CREW, 'dist');
export const ORIGINALS = ['saw', 'bomb', 'walker'];
export const folderOf = (name) => join(CREW, 'cast', name);

/** The names in cast/ that have these files. A folder that begins with _ is a try-out and nobody. */
export const everybody = (files = ['model.js', 'acting.js']) =>
  readdirSync(join(CREW, 'cast'))
    .filter((name) => !/^[_.]/.test(name) && files.every((file) => existsSync(join(folderOf(name), file))))
    .sort();

/** Answers `import { CREW } from 'the-crew'` in a page with these folders. Each one wakes up on his own, so that a broken bully cannot take the page down. */
export function crewPlugin(folders, factsOf) {
  const line = (folder) => {
    const id = basename(folder);
    const facts = factsOf ? `facts:${JSON.stringify(factsOf(id))},` : '';
    const part = (file) => `...await import(${JSON.stringify(join(folder, file))})`;
    return `{id:${JSON.stringify(id)},${facts}load:async()=>({${part('model.js')},${part('acting.js')}})}`;
  };
  return {
    name: 'the-crew',
    setup(build) {
      build.onResolve({ filter: /^the-crew$/ }, () => ({ path: 'the-crew', namespace: 'crew' }));
      build.onLoad({ filter: /.*/, namespace: 'crew' }, () => ({
        contents: `export const CREW=[${folders.map(line).join(',\n')}];`,
        resolveDir: CREW,
      }));
    },
  };
}

/** A small dice that always falls the same way. */
export const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** The camera of the bullies' bench, for what turns towards it. */
export function benchCamera(T) {
  const camera = new T.PerspectiveCamera(24, 1, 0.05, 100);
  camera.position.set(3.4, 1.8, 6.1);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld();
  return camera;
}

/** What acting.js is asked for while he only stands there. */
export const standing = () => ({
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
  extra: { calm: true },
});

/** Effects that nobody sees. `emit` may listen. */
export const noEffects = (emit = () => {}) => ({ emit, attach: () => ({ free() {}, turn: () => 0 }) });
