// Runs in the page of lists.mjs, which puts everything it needs on window.X.

/** Works out the far version of a bully as the game has him. -> { mark, data, soft: what lists/<name>.js holds, stats } or only { mark } */
export async function farList({ name, onlyMark, poses }) {
  const { T, dress, far, pack, packSoft, cast, standing, noEffects } = window.X;
  const { M, A, R } = await cast[name]();
  const model = M.makeModel();
  const paint = { size: 1024, scars: model.marks ?? [], rays: 1 };
  const me = { ...model, ...dress(null, name, model.nodes, model.parts, paint) };
  me.live ??= {};
  me.fx = noEffects();
  const scene = new T.Scene();
  scene.add(me.root);
  me.act = A.makeActing(me);
  const f = far(me, { lists: null });
  const { known, stats } = f;
  if (onlyMark) return { mark: known.mark };
  f.set(true);
  playAll(A.REEL ?? R ?? {});
  const soft = [...known.soft].map(([key, { index, from }]) => [key, packSoft({ index: index.array, from })]);
  const { triangles, draws } = stats;
  return { mark: known.mark, data: pack(known.cut), soft: Object.fromEntries(soft), stats: { triangles, draws } };

  /** All his clips once, so that everything that shows up late has been seen. */
  function playAll(reel) {
    const camera = new T.PerspectiveCamera();
    const state = standing();
    const step = 1 / poses;
    for (const [phase, seconds, o = {}] of Object.values(reel).flat())
      for (let i = 0; i <= seconds * poses; i++) {
        state.time += step;
        Object.assign(state, {
          phase,
          p: Math.min(1, i / poses / seconds),
          move: o.move ?? 0,
          mode: o.mode ?? '',
          extra: { calm: !!o.calm, from: 0.6, ...o.extra },
        });
        me.act.pose(state);
        me.act.tick?.(step, camera);
        scene.updateMatrixWorld();
      }
  }
}
