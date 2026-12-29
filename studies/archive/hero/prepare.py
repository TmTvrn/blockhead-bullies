# python3 studies/archive/hero/prepare.py : makes the small copies in textures/ from the
# painted originals, and works around their known flaws. Needs Pillow and numpy.
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
SRC = HERE.parent.parent.parent / 'assets/requests/hero-textures/v1'
OUT = HERE / 'textures'


def load(name, mode='RGB'):
    return np.asarray(Image.open(SRC / f'{name}.jpg').convert(mode), np.float32)


def save(name, a, size, q=86):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    im.resize((size, size), Image.LANCZOS).save(OUT / f'{name}.jpg', quality=q, optimize=True)


def join(a, axis, band=200):
    """Hide a seam: fade each edge into what continues past the other one."""
    n = a.shape[axis]
    a = np.moveaxis(a, axis, 0)
    keep = a[: n - band].copy()
    t = np.linspace(0, 1, band).reshape(-1, *[1] * (a.ndim - 1))
    t = t * t * (3 - 2 * t)
    keep[:band] = a[n - band :] * (1 - t) + a[:band] * t
    return np.moveaxis(keep, 0, axis)


def gray(a, lo, hi):
    """Stretch a dim map so that its darkest and brightest marks fill the range."""
    x, y = np.percentile(a, (lo, hi))
    return np.clip((a - x) / (y - x), 0, 1) * 255


for n in ('01-black-vinyl', '02-white-vinyl', '03-pink-enamel', '06-white-rubber'):
    save(n, load(n), 512)
save('04-horn-resin', join(join(load('04-horn-resin'), 0), 1), 512)
save('05-brushed-steel', join(load('05-brushed-steel'), 1), 512)
# The iris fills 974 of 1024 pixels.
save('07-iris', load('07-iris')[25:999, 25:999], 512, 90)
save('09-scratches', gray(load('09-scratches', 'L'), 60, 99.8), 1024, 78)
# These two already repeat twice inside the picture. One quarter tiles by
# itself, so lay it over a larger, turned copy of itself.
for n in ('08-smudges', '10-grime'):
    q = load(n, 'L')[:512, :512]
    big = np.rot90(np.asarray(Image.fromarray(q.astype(np.uint8)).resize((1024, 1024), Image.BICUBIC), np.float32))
    save(n, gray(np.tile(q, (2, 2)) * 0.5 + big * 0.7, 5, 99.7), 1024, 78)

# Three more layers that no picture was painted for yet.
rng = np.random.default_rng(7)
N = 1024


def pits(count, small, large, long):
    """Soft, round or slightly stretched hollows that continue across the seams."""
    out = np.zeros((N, N), np.float32)
    for _ in range(count):
        x, y, a = rng.integers(0, N), rng.integers(0, N), rng.uniform(0, 6.28)
        r = small + (large - small) * rng.random() ** 3
        far = r * (1 + long * rng.random())
        w = int(far) + 2
        dy, dx = np.mgrid[-w : w + 1, -w : w + 1]
        u, v = dx * np.cos(a) + dy * np.sin(a), dy * np.cos(a) - dx * np.sin(a)
        pit = np.clip(1 - (u / far) ** 2 - (v / r) ** 2, 0, 1) ** 1.5 * rng.uniform(0.4, 1)
        spot = np.ix_((y + np.arange(-w, w + 1)) % N, (x + np.arange(-w, w + 1)) % N)
        out[spot] = np.maximum(out[spot], pit)
    return out


save('11-dings', np.maximum(pits(26, 9, 34, 1.2), pits(130, 2, 7, 2) * 0.7) * 255, 1024, 84)
# The painted chip mask repeats inside itself, so mix it with a turned copy.
chips = np.asarray(Image.open(SRC.parent.parent / 'world-textures/v1/20-chip-mask.jpg').convert('L'), np.float32)
save('12-chips', np.maximum(chips, np.rot90(np.roll(chips, (211, 97), (0, 1))) * 0.8), 1024, 84)
specks = pits(900, 1.2, 4, 1.5) * 0.9
soft = np.asarray(Image.open(OUT / '10-grime.jpg').convert('L'), np.float32)
save('13-dust', np.clip(np.rot90(soft, 2) * 0.55 + specks * 255 + rng.normal(0, 9, (N, N)), 0, 255), 1024, 74)
