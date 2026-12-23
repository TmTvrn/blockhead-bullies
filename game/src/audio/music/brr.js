// Sample packing in the manner of the console this score looks up to: 16 steps in
// 9 bytes, each step a 4-bit guess correction against the two steps before it.
const BLOCK = 16;
const PREDICT = [[0, 0], [15 / 16, 0], [61 / 32, -15 / 16], [115 / 64, -13 / 16]];
const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.-:+=^!/*?&_()[]{}@%~#,';

const clip = (x) => (x > 32767 ? 32767 : x < -32768 ? -32768 : x);

export function unpack(bytes, at, count, out) {
  let a = 0, b = 0;
  for (let i = 0; i < count; i += BLOCK) {
    const head = bytes[at++];
    const step = 1 << (head >> 4);
    const [p, q] = PREDICT[head & 3];
    for (let j = 0; j < BLOCK; j += 2) {
      const pair = bytes[at++];
      for (let k = 0; k < 2; k++) {
        const nibble = k ? pair & 15 : pair >> 4;
        const x = clip((nibble > 7 ? nibble - 16 : nibble) * step + a * p + b * q);
        b = a;
        a = x;
        if (i + j + k < count) out[i + j + k] = x / 32768;
      }
    }
  }
}

export function pack(data) {
  const blocks = Math.ceil(data.length / BLOCK);
  const out = new Uint8Array(blocks * 9);
  let a = 0, b = 0;
  const trial = new Uint8Array(BLOCK);
  const best = new Uint8Array(BLOCK);
  for (let n = 0; n < blocks; n++) {
    let least = Infinity, head = 0, endA = 0, endB = 0;
    for (let f = 0; f < 4; f++) {
      const [p, q] = PREDICT[f];
      for (let s = 0; s < 13; s++) {
        const step = 1 << s;
        let u = a, v = b, err = 0;
        for (let i = 0; i < BLOCK && err < least; i++) {
          const want = (data[n * BLOCK + i] ?? 0) * 32767;
          const guess = u * p + v * q;
          const nibble = Math.max(-8, Math.min(7, Math.round((want - guess) / step)));
          const got = clip(nibble * step + guess);
          err += (got - want) ** 2;
          trial[i] = nibble & 15;
          v = u;
          u = got;
        }
        if (err < least) {
          least = err; head = s << 4 | f; endA = u; endB = v;
          best.set(trial);
        }
      }
    }
    a = endA; b = endB;
    out[n * 9] = head;
    for (let i = 0; i < 8; i++) out[n * 9 + 1 + i] = best[i * 2] << 4 | best[i * 2 + 1];
  }
  return out;
}

// Bytes as text, five characters for four of them, none of which a script or an
// HTML page minds.
export function fromText(text) {
  const value = new Uint8Array(128);
  for (let i = 0; i < 85; i++) value[DIGITS.charCodeAt(i)] = i;
  const out = new Uint8Array(text.length / 5 * 4);
  for (let i = 0, o = 0; i < text.length; i += 5) {
    let n = 0;
    for (let k = 0; k < 5; k++) n = n * 85 + value[text.charCodeAt(i + k)];
    out[o++] = n >>> 24; out[o++] = n >>> 16; out[o++] = n >>> 8; out[o++] = n;
  }
  return out;
}
