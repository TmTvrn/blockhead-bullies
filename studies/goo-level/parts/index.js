// The course in order. Each file is one part; nobody but its owner edits it.
import p1 from './p1/play.js';
import p2 from './p2/play.js';
import p3 from './p3/play.js';
import p4 from './p4/play.js';
import p5 from './p5/play.js';
import p6 from './p6/play.js';
import slide from './home/play.js';
import drain from './drain/play.js';
import pump from './pump/play.js';
export const PARTS = { p1, p2, p3, p4, p5, p6, slide, drain, pump };
export default function course(k) {
  for (const f of Object.values(PARTS)) f(k);
}
