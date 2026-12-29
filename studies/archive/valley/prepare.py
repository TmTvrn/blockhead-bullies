# python3 studies/archive/valley/prepare.py : makes the small copies in textures/ from the
# painted originals, which stay as they are. Needs Pillow and numpy.
# Most originals show everything twice, half a tile apart on the diagonal. A soft
# random mask lets one of the twins through and hides the other.
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
SRC = HERE.parent.parent.parent / 'assets/requests/world-textures/v1'
OUT = HERE / 'textures'
N = 1024


def load(name, mode='RGB'):
    return np.asarray(Image.open(SRC / f'{name}.jpg').convert(mode), np.float32)


def save(name, a, size, q=82):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    im.resize((size, size), Image.LANCZOS).save(OUT / f'{name}.jpg', quality=q, optimize=True, subsampling=0 if name == 'chips' else 2)


def cloud(seed, waves=5):
    """Soft noise from 0 to 1 that tiles, with a hard-ish edge between its halves."""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:N, 0:N] * (2 * np.pi / N)
    a = np.zeros((N, N), np.float32)
    for _ in range(14):
        i, j = r.integers(-waves, waves + 1, 2)
        a += np.sin(i * x + j * y + r.random() * 6.3).astype(np.float32) / (1 + np.hypot(i, j) * 0.4)
    a = (a - np.median(a)) / a.std()
    return np.clip(a * 1.2 + 0.5, 0, 1)


def single(a, seed):
    m = cloud(seed)
    m = m[..., None] if a.ndim == 3 else m
    return a * m + np.roll(a, (N // 4 + 37, N // 2 - 90), (0, 1)) * (1 - m)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    save('14-path-wood', single(load('14-path-wood'), 3), 512)
    save('15-hill-paint', load('15-hill-paint'), 512)
    save('16-brass', single(load('16-brass'), 5), 512)
    # The painted metal of the bullies: one picture for all colours.
    # Red: bare spots. Green: lighter and darker paint, scratches. Blue: rust.
    mask = load('20-chip-mask', 'L')
    yellow = load('13-chipped-yellow')
    bare = np.clip((150 - (yellow[..., 0] - yellow[..., 2])) / 90, 0, 1) * 255
    chips = np.maximum(mask * cloud(11), np.roll(bare, (190, 77), (0, 1)) * (1 - cloud(12)))
    blue = load('12-chipped-blue', 'L') + load('11-chipped-red', 'L')
    tone = 128 + np.clip((blue - np.median(blue)) * 2.2, -120, 120)
    steel = load('19-rusty-steel')
    rust = np.clip((steel[..., 0] - steel[..., 2] - 12) / 70, 0, 1) * 255
    save('chips', np.dstack([chips, single(tone, 13), single(rust, 14)]), 1024, 78)
