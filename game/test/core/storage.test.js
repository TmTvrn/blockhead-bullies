import test from 'node:test';
import assert from 'node:assert/strict';
import { load, readNonNegInt, save } from '../../src/core/storage.js';

function withLocalStorage(mock, fn) {
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const prev = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    value: mock,
    configurable: true,
    writable: true,
  });
  try {
    fn();
  } finally {
    if (had) {
      Object.defineProperty(globalThis, 'localStorage', {
        value: prev,
        configurable: true,
        writable: true,
      });
    } else {
      delete globalThis.localStorage;
    }
  }
}

test('storage load/save namespaces keys and degrades cleanly when storage throws', () => {
  const store = new Map();
  withLocalStorage({
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  }, () => {
    save('arcadeBest', 1234);
    assert.equal(store.get('bb.arcadeBest'), '1234');
    assert.equal(load('arcadeBest'), '1234');
    assert.equal(load('missing'), null);
  });

  withLocalStorage({
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('quota'); },
  }, () => {
    assert.doesNotThrow(() => save('arcadeBest', 99));
    assert.equal(load('arcadeBest'), null);
  });
});

test('readNonNegInt rejects Infinity, negatives, floats, blanks, and garbage', () => {
  const store = new Map();
  withLocalStorage({
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  }, () => {
    assert.equal(readNonNegInt('arcadeBest'), 0);
    for (const bad of ['', '   ', 'Infinity', '-Infinity', '-5', '12.5', 'NaN', 'abc', '9007199254740993']) {
      store.set('bb.arcadeBest', bad);
      assert.equal(readNonNegInt('arcadeBest'), 0, `expected 0 for ${JSON.stringify(bad)}`);
    }
    store.set('bb.arcadeBest', '0');
    assert.equal(readNonNegInt('arcadeBest'), 0);
    store.set('bb.arcadeBest', '4200');
    assert.equal(readNonNegInt('arcadeBest'), 4200);
  });
});
