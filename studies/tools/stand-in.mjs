// What code made for a browser finds under node: a window of no size and canvases that swallow everything painted on them. Enough to build a bully and to move him.
const paint = new Proxy(function () {}, {
  get: (_, key) => {
    if (key === Symbol.toPrimitive) return () => 0;
    return key === 'data' ? new Uint8ClampedArray(4) : paint;
  },
  apply: () => paint,
  set: () => true,
});
const element = () => ({
  style: {},
  width: 1,
  height: 1,
  getContext: () => paint,
  append() {},
  addEventListener() {},
  setAttribute() {},
});

export function standInWindow() {
  globalThis.location ??= { search: '' };
  globalThis.matchMedia ??= () => ({ matches: false });
  globalThis.devicePixelRatio ??= 1;
}

export function standInDocument() {
  globalThis.document ??= {
    createElement: element,
    createElementNS: element,
    body: element(),
    addEventListener() {},
  };
}

/** Whoever draws his own pictures while he is built needs a document. The others are built without one, as in the game's own tests. */
export function withDocumentIfAsked(build) {
  try {
    return build();
  } catch (e) {
    if (!/document/.test(e.message)) throw e;
    standInDocument();
    return build();
  }
}
