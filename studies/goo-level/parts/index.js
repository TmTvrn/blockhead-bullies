// The course in order. Each file is one part; nobody but its owner edits it.
import p1 from './p1.js';
import p2 from './p2.js';
import p3 from './p3.js';
import p4 from './p4.js';
import p5 from './p5.js';
import p6 from './p6.js';
import slide from './slide.js';
import drain from './drain.js';
import pump from './pump.js';
export const PARTS = { p1, p2, p3, p4, p5, p6, slide, drain, pump };
export default function course(k) {
  for (const f of Object.values(PARTS)) f(k);
}
