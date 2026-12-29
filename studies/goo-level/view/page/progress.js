// The bar while the page is built. Each step fills its share (seconds on a middling machine), and the page gets a moment to draw it.
const SHARE = {
  slime: 0.4,
  scenery: 0.2,
  sponges: 0.1,
  things: 0.3,
  finds: 0.1,
  chute: 0.1,
  decor: 0.4,
  bake: 0.1,
  hero: 1,
  crew: 0.5, // only the shapes, as a rule: see people/crew.js
  settle: 0.5, // until the helpers beside the page are done: engine/cut.js
  shaders: 2,
};
const ALL = Object.values(SHARE).reduce((a, b) => a + b);

export function makeProgress(bar) {
  const times = { before: Math.round(performance.now()) }; // milliseconds of each step
  let done = 0,
    part = 0,
    last = performance.now();
  return {
    times,
    // this step is finished; `share`: how much of it the bar shows
    lap(name, share = 1) {
      done += (SHARE[name] ?? 0) * share;
      part = 0;
      const now = performance.now();
      times[name] = Math.round(now - last);
      last = now;
    },
    // some of a long step, nobody knows how much of it
    creep(name) {
      part += (SHARE[name] - part) * 0.09;
    },
    pause: () =>
      new Promise((resolve) => {
        bar.style.setProperty('--p', Math.min(1, (done + part) / ALL));
        if (document.hidden) setTimeout(resolve, 0);
        else requestAnimationFrame(() => setTimeout(resolve, 0));
      }),
  };
}
