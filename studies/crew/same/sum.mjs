// Checksums: 53 bits of anything, made of numbers bit by bit. -0 counts as 0, and one NaN is like another.
const f = new Float64Array(1),
  w = new Int32Array(f.buffer),
  { imul } = Math;
export class Sum {
  constructor() {
    this.a = 0x9e3779b9 | 0;
    this.b = 0x243f6a88;
    this.n = 0;
  }
  word(x) {
    let a = this.a ^ imul(x, 0xcc9e2d51),
      b = this.b ^ imul(x, 0x85ebca6b);
    a = (a << 13) | (a >>> 19);
    b = (b << 17) | (b >>> 15);
    this.a = (imul(a, 5) + 0xe6546b64) | 0;
    this.b = (imul(b, 9) + 0x52dce729 + (this.a >>> 7)) | 0;
    this.n++;
  }
  number(x) {
    f[0] = x !== x ? NaN : x + 0;
    this.word(w[0]);
    this.word(w[1]);
  }
  text(s) {
    this.word(s.length);
    for (let i = 0; i < s.length; i++) this.word(s.charCodeAt(i));
    return this;
  }
  list(l, n = l.length) {
    this.word(n);
    for (let i = 0; i < n; i++) this.number(l[i]);
    return this;
  }
  get value() {
    let a = this.a ^ this.n,
      b = this.b ^ (this.a >>> 3);
    a = imul(a ^ (a >>> 16), 0x85ebca6b);
    b = imul(b ^ (b >>> 15), 0xc2b2ae35);
    a ^= b >>> 13;
    return (a >>> 0) * 2097152 + (b >>> 11);
  }
}
export const sumOf = (x) => (typeof x === 'string' ? new Sum().text(x) : new Sum().list(x)).value;
// three.js throws the dice four times for the name of every thing it makes. One joint less, and everything random would come out differently. So names get dice of their own.
export function quiet(core) {
  const from = core.indexOf('function generateUUID('),
    to = core.indexOf('\n}', from),
    body = core.slice(from, to),
    mine = body.replaceAll('Math.random()', 'nameDice()');
  if (from < 0 || mine === body)
    throw new Error('three.js names its things in another way now: see quiet() in same/sum.mjs');
  return `let nameSeed = 1; const nameDice = () => (nameSeed = (nameSeed * 48271) % 2147483647) / 2147483647;\n${core.slice(0, from)}${mine}${core.slice(to)}`;
}
