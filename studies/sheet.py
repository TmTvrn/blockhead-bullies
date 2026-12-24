"""Cut a painted material sheet into repeating PBR maps, and check it. Needs: pip install pillow numpy

  python3 studies/sheet.py sheet.json

Adapted from make-maps.py of the Weaver in Silk. sheet.json names the three sheets, the grid and each square in
reading order (see assets/requests/toy-sheet/sheet.json). Paths are relative to that file. Settings of a square, all optional:
  even       0 to 1: how much uneven painted light is taken out (0.6)
  relief     strength of the normal map (1)
  rough      middle roughness, 0 mirror to 1 matte (0.5), and spread: how much the painted map moves it (0.6)
  metal      0 or close to 1 (0), gain: brightness of the color (1)
  scratched  true where bright hairlines are scratches, so that they go in and not out
Writes for each square <name>-c.jpg color, <name>-n.jpg normal (+Y up), <name>-m.jpg red hollows, green roughness,
blue metal. Also proof-<name>.jpg: the color four times, then one corner as color, height and roughness.
"""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
book = Path(sys.argv[1]).resolve()
cfg = json.loads(book.read_text(encoding='utf-8'))
size, cols, squares = cfg.get('size', 1024), cfg.get('columns', 4), cfg['squares']
rows = -(-len(squares) // cols)
out = book.parent / cfg.get('out', 'maps')
out.mkdir(parents=True, exist_ok=True)
sheets = {k: Image.open(book.parent / cfg[k]).convert('RGB') for k in ('color', 'height', 'roughness')}


def cut(kind, i):
    im = sheets[kind]
    w, h, (r, c) = im.width / cols, im.height / rows, divmod(i, cols)
    m = .016 * w  # leave the gray lines out
    box = tuple(round(v) for v in (c * w + m, r * h + m, (c + 1) * w - m, (r + 1) * h - m))
    a = np.asarray(im.crop(box).resize((round(size * 1.12),) * 2, Image.LANCZOS), np.float32) / 255
    return a if kind == 'color' else a.mean(2, keepdims=True)


def resize(t, s):
    return np.stack([np.asarray(Image.fromarray(c).resize((s, s), Image.LANCZOS)) for c in t.transpose(2, 0, 1)], -1)


def wide(t, r):
    """Heavy blur, done small."""
    z = resize(t, 96)
    k = np.exp(-.5 * (np.arange(-int(2.5 * r), int(2.5 * r) + 1) / r) ** 2)
    k /= k.sum()
    p = len(k) // 2
    z = np.pad(z, ((p, p), (p, p), (0, 0)), 'symmetric')
    for ax in (0, 1):
        z = np.apply_along_axis(np.convolve, ax, z, k, 'valid')
    return resize(z.astype(np.float32), t.shape[0])


def join(t, ax, b):
    """Fold the last b rows over the first b, so that the square repeats."""
    if ax:
        t = t.transpose(1, 0, 2)
    n = len(t) - b
    w = np.linspace(0, 1, b, dtype=np.float32)[:, None, None]
    w = w * w * (3 - 2 * w)
    o, m = t[:n].copy(), t[:n].mean((0, 1))
    o[:b] = m + ((t[n:] - m) * (1 - w) + (t[:b] - m) * w) / np.sqrt(w * w + (1 - w) ** 2)
    return o.transpose(1, 0, 2) if ax else o


def repeat(t):
    b = round(len(t) * .1)
    return resize(join(join(t, 0, b), 1, b), size)


def soft(t, r):
    f = np.fft.fftfreq(len(t))
    return np.fft.ifft2(np.fft.fft2(t) * np.exp(-2 * (np.pi * r) ** 2 * (f[:, None] ** 2 + f[None] ** 2))).real


def fit(a, b):
    """Do the outlines agree? 1 is a perfect fit. Also how far they are shifted, in percent of the square."""
    def e(g):
        g = np.asarray(Image.fromarray(g).resize((484, 484), Image.LANCZOS))
        y, x = np.gradient(g)
        m = np.hypot(x, y)
        return (m - m.mean()) / (m.std() or 1)
    c = np.fft.ifft2(np.fft.fft2(e(a)) * np.conj(np.fft.fft2(e(b)))).real / 484 ** 2
    y, x = np.unravel_index(c.argmax(), c.shape)
    return c.max(), max(min(v, 484 - v) for v in (x, y)) / 4.84


def twice(g):
    """How much the square looks like itself when moved, 1 at most. Only the part that overlaps counts, so the trimmed
    edge does no harm. Moves along one axis are left out: straight grain does that."""
    n = min(1024, len(g))
    g = np.asarray(Image.fromarray(g).resize((n, n), Image.LANCZOS))
    q = np.fft.fftfreq(n) * n
    d = np.fft.ifft2(np.fft.fft2(g - g.mean()) * (1 - np.exp(-(np.hypot(*np.meshgrid(q, q)) / 6) ** 2))).real
    d = np.clip(d, -4 * d.std(), 4 * d.std())  # one loud mark must not decide
    pad = lambda t: np.fft.rfft2(t, (2 * n, 2 * n))
    f, e, o = pad(d), pad(d * d), pad(np.ones_like(d))
    back = lambda x, y: np.fft.irfft2(x * np.conj(y), (2 * n, 2 * n))
    c = back(f, f) / np.sqrt(np.maximum(back(e, o) * back(o, e), 1e-12))
    away = np.abs(np.fft.fftfreq(2 * n) * 2 * n)
    off = (away < n // 10) | (away > n * .62)
    c[off[:, None] | off[None, :]] = 0
    return c.max()


def save(name, a):
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')).save(out / f'{name}.jpg', quality=92, subsampling=0)


bad = 0
for i, q in enumerate(squares):
    name, relief = q['name'], q.get('relief', 1)
    col, hei, rou = (cut(k, i) for k in ('color', 'height', 'roughness'))
    gray = col.mean(2)
    (fh, sh), (fr, sr), again = fit(gray, hei[..., 0]), fit(gray, rou[..., 0]), twice(gray)
    faults = [t for t, no in (('HEIGHT DOES NOT FIT', relief and (fh < .3 or sh > .6)), ('ROUGHNESS DOES NOT FIT', fr < .3 or sr > .6), ('REPEATS INSIDE', again > .3)) if no]
    bad += bool(faults)
    corner = [np.broadcast_to(a, a.shape[:2] + (3,))[:size // 2, :size // 2] for a in (col, hei, rou)]
    lo = wide(col, 15)
    col = col * (1 + q.get('even', .6) * (lo.mean((0, 1)) / np.maximum(lo, .016) - 1))
    hei, rou = hei - wide(hei, 12), rou - wide(rou, 15) * .8
    if q.get('scratched'):
        hei = hei - 2 * np.maximum(hei - resize(resize(hei, size // 6), len(hei)), 0)
    col, hei, rou = repeat(col), repeat(hei)[..., 0], repeat(rou)[..., 0]
    rou = np.clip(q.get('rough', .5) + (rou - rou.mean()) * q.get('spread', .6), .04, 1)
    h = soft(hei, size / 1400) * relief * size / 80
    n = np.stack([np.roll(h, 1, 1) - np.roll(h, -1, 1), np.roll(h, -1, 0) - np.roll(h, 1, 0), np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    hollow = np.clip(1 + (hei - soft(hei, size / 40)) * 2.2 * min(relief, 1.6), .25, 1)
    save(name + '-c', col * q.get('gain', 1))
    save(name + '-n', n * .5 + .5)
    save(name + '-m', np.stack([hollow, rou, np.full_like(hei, q.get('metal', 0))], -1))
    s = 512
    four = np.tile(resize(np.float32(col), s), (2, 2, 1))
    small = [resize(np.float32(a), s) for a in corner]
    save('proof-' + name, np.concatenate([four, np.concatenate(small[:2], 0), np.concatenate([small[2], np.full((s, s, 3), .5)], 0)], 1))
    print(f'{name:10} height fits {fh:.2f}  roughness fits {fr:.2f}  inner repeat {again:.2f}  ' + ', '.join(faults), flush=True)
print(f'{len(squares)} squares, {bad} to look at. Open every proof: a soft seam or painted light does not show in numbers.')
