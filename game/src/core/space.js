// How far things stand apart, how large they are at least, and how close to the
// edge they may come. The reasons are in docs/DESIGN.md.

// Every gap on a page, in the units the page is laid out in. Inside one thing:
// `hair` and `tight`. Between things that belong together: `snug`. Between
// groups: `group` and `block`. Between the parts of a page: `part` and `page`.
export const GAP = { hair: 4, tight: 8, snug: 16, group: 24, block: 40, part: 64, page: 96 };

// These three are about fingers and eyes, so they are pixels on the glass and
// do not shrink with the page.
export const PRESS = 44;
export const APART = 8;
export const READ = 11;

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
const { max, min } = Math;

// What there is room for. It asks for the space, never for the device.
export const shapeOf = (w, h) => ({ tall: h > w, short: h <= w && h < 560, small: min(w, h) < 560 });

// `size` units, or as many as it takes to be `px` pixels on the glass.
export const atLeast = (size, px, u) => max(size, px / u);

// The part of a page that words and buttons stay inside, in units: away from
// the edge, and out from under a notch. Pictures and paper may run past it.
export function roomOf(w, h, u, safe = NONE) {
  const edge = min(max(min(w, h) * 0.04, 16), 48);
  const side = (name) => max(edge, (safe[name] || 0) + APART) / u;
  const [top, right, bottom, left] = [side('top'), side('right'), side('bottom'), side('left')];
  return { top, left, right: w / u - right, bottom: h / u - bottom };
}
