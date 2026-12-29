// The program of the helper beside the page: see cut.js. Where he fails he answers null, or the page would wait for ever.
import { cut, NAMES } from './cut.js';

self.onmessage = async ({ data }) => {
  try {
    const answer = await cut(data);
    self.postMessage(
      answer,
      answer.lots.flatMap((lot) => [...NAMES, 'index'].map((name) => lot[name].buffer)),
    );
  } catch {
    self.postMessage(null);
  }
};
