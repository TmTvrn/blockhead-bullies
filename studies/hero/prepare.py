# python3 studies/hero/prepare.py : makes the small copies in textures/ from the
# painted originals, and works around their known flaws. Needs Pillow and numpy.
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
SRC = HERE.parent.parent / 'assets/requests/hero-textures/v1'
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
