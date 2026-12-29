// What tool.mjs and cubes.mjs share: a browser that looks at a bench.
//   pathOf('dist', name)   a file beside this one
//   await look(page, query, async (p) => { ... })      p = the page in the browser, once it is ready. Whatever it complains about is an error here.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, openPage, urlOf } from '../tools/browser.mjs';
const here = fileURLToPath(new URL('.', import.meta.url));
export const pathOf = (...path) => join(here, ...path);
export async function look(page, query, work) {
  const browser = await launch('--no-sandbox'),
    errors = new Set(),
    check = () => {
      if (errors.size) throw new Error([...errors].join('\n'));
    };
  try {
    const p = await openPage(browser, urlOf(page, query), {
      width: 640,
      height: 480,
      tell: (text) => errors.add(text),
    }).catch((late) => {
      check(); // if it never gets ready, its own error says more than the timeout
      throw late;
    });
    check();
    await work(p);
    check();
  } finally {
    await browser.close();
  }
}
