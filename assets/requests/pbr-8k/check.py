"""Check the finished pictures and make the copies for the repository. Needs: pip install pillow numpy

python3 assets/requests/pbr-8k/check.py <folder with the untouched originals> [name ...]

Looks at every picture whose name matches a prompt here. Prints one line for each and writes to assets/requests/pbr-8k/v1/:
  <name>.jpg      the copy for the repository, at most 4096 pixels
  checks.txt      the same lines, for the README
  proofs/         <name>.jpg: four copies side by side, small. <material>-lines.jpg: color, height and roughness next to each other.
Originals are only read. The numbers point at problems, they do not decide: always look at the proof as well.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
here = Path(__file__).resolve().parent
names = [p.stem for p in sorted(here.glob('*.txt'))]
folder = Path(sys.argv[1])
if len(sys.argv) > 2:
    names = [n for n in names if n in sys.argv[2:]]
out, proofs = here / 'v1', here / 'v1' / 'proofs'
proofs.mkdir(parents=True, exist_ok=True)


def find(name):
    hits = [p for p in folder.iterdir() if p.stem == name and p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp')]
    return hits[0] if hits else None


def detail(gray):
    """Fine marks only: the picture without its slow changes of tone, worked out on a wrapping square."""
    f = np.fft.fft2(gray - gray.mean())
    n = gray.shape[0]
    r = np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n))
    return np.fft.ifft2(f * (1 - np.exp(-(r / 6) ** 2))).real


def twice(gray):
    """How much the picture looks like itself when moved: 1 is a perfect inner repeat. Moves along one axis are
    left out, because straight grain always looks like itself that way."""
    d = detail(gray)
    c = np.fft.ifft2(np.abs(np.fft.fft2(d)) ** 2).real
    c /= c[0, 0] or 1
    n, k = len(c), len(c) // 10
    away = np.minimum(np.arange(n), n - np.arange(n))
    c[(away[:, None] < k) | (away[None, :] < k)] = 0
    y, x = np.unravel_index(c.argmax(), c.shape)
    return c[y, x], x / n, y / n


def edges(gray):
    y, x = np.gradient(gray)
    e = np.hypot(x, y)
    return (e - e.mean()) / (e.std() or 1)


def shift(a, b):
    """Where b's outlines lie compared with a's: agreement from 0 to 1, and the shift in percent of the picture."""
    c = np.fft.ifft2(np.fft.fft2(edges(a)) * np.conj(np.fft.fft2(edges(b)))).real / a.size
    n = len(c)
    y, x = np.unravel_index(c.argmax(), c.shape)
    y, x = (v - n if v > n / 2 else v for v in (y, x))
    return c.max(), 100 * max(abs(x), abs(y)) / n


lines, small = [], {}
for name in names:
    path = find(name)
    if not path:
        continue
    im = Image.open(path)
    alpha = ' HAS TRANSPARENCY' if im.mode in ('RGBA', 'LA') and im.getchannel('A').getextrema()[0] < 255 else ''
    im = im.convert('RGB')
    w, h = im.size
    note = [f'{w}x{h}' + alpha]
    if w != h:
        note.append('NOT SQUARE')
    if w < 7680:
        note.append('smaller than 8K')
    a = np.asarray(im.resize((1024, 1024), Image.LANCZOS)).astype(float)
    gray = a.mean(axis=2)
    small[name] = (im.resize((768, 768), Image.LANCZOS), gray)
    left, right = (np.asarray(im.crop(b).convert('L')).astype(float) for b in ((0, 0, 9, h), (w - 9, 0, w, h)))
    top, low = (np.asarray(im.crop(b).convert('L')).astype(float) for b in ((0, 0, w, 9), (0, h - 9, w, h)))
    # The jump across the outer edge, compared with the usual jump between neighbors: 1 is seamless.
    # Always at 1024 pixels, so that sizes compare. A soft seam slips through: look at the proof.
    s = max(np.abs(gray[:, 0] - gray[:, -1]).mean() / (np.abs(np.diff(gray, axis=1)).mean() + 0.5), np.abs(gray[0] - gray[-1]).mean() / (np.abs(np.diff(gray, axis=0)).mean() + 0.5))
    note.append(f'seam {s:.1f}' + (' VISIBLE?' if s > 2.5 else ''))
    r, x, y = twice(gray)
    note.append(f'inner repeat {r:.2f}' + (f' REPEATS at {x:.2f},{y:.2f}' if r > .3 else ''))
    tone = np.asarray(im.resize((4, 4), Image.BOX).convert('L')).astype(float)
    note.append(f'tone spread {np.ptp(tone):.0f}' + (' UNEVEN?' if np.ptp(tone) > 26 else ''))
    if not name.endswith('-color'):
        c = np.ptp(a, axis=2).mean()
        note.append('gray' if c < 4 else f'HAS COLOR ({c:.0f})')
    kind = name.rsplit('-', 1)
    if kind[-1] in ('height', 'roughness') and find(kind[0] + '-color'):
        base = small.get(kind[0] + '-color')
        if not base:
            b = Image.open(find(kind[0] + '-color')).convert('RGB')
            base = small[kind[0] + '-color'] = (b.resize((768, 768), Image.LANCZOS), np.asarray(b.resize((1024, 1024), Image.LANCZOS)).astype(float).mean(axis=2))
        k, off = shift(base[1], gray)
        note.append(f'fits color {k:.2f}, shift {off:.1f}%' + (' DOES NOT LINE UP?' if k < .15 or off > .3 else ''))
    side = min(4096, w)
    im.resize((side, round(h * side / w)), Image.LANCZOS).save(out / f'{name}.jpg', quality=92, subsampling=0)
    four = Image.new('RGB', (1536, 1536))
    for i in range(4):
        four.paste(small[name][0], (768 * (i % 2), 768 * (i // 2)))
    four.save(proofs / f'{name}.jpg', quality=85)
    lines.append(f'{name}: ' + ', '.join(note))
    print(lines[-1], flush=True)

for m in sorted({n.rsplit('-', 1)[0] for n in small if n.endswith('-color')}):
    three = [small[f'{m}-{k}'][0] for k in ('color', 'height', 'roughness') if f'{m}-{k}' in small]
    if len(three) > 1:
        o = Image.new('RGB', (768 * len(three), 768))
        for i, p in enumerate(three):
            # The same corner, enlarged, so that shifted marks show.
            o.paste(p.crop((0, 0, 256, 256)).resize((768, 768), Image.LANCZOS), (768 * i, 0))
        o.save(proofs / f'{m}-lines.jpg', quality=88)

book = out / 'checks.txt'
old = {l.split(':')[0]: l for l in book.read_text().splitlines()} if book.exists() else {}
old.update({l.split(':')[0]: l for l in lines})
book.write_text('\n'.join(old[k] for k in sorted(old)) + '\n')
missing = [n for n in names if not find(n)]
print(f'{len(lines)} checked, {len(missing)} not there yet' + (': ' + ', '.join(missing) if missing else ''))
