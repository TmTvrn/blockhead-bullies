"""How far is our render from the picture? Cell by cell.

python3 studies/diff.py <picture.png> <ours.png> <out folder> [cell]

  map.png     the difference in black and white: black is the same, white is far off, with the grid and scores
  lines.png   the outlines on top of each other: picture red, ours cyan, white where they meet
  scores.txt  the cells, worst first (0 is the same, 100 as far off as can be)
  <cell>.png  with a cell such as B3 (or a range such as B3:C4): picture, ours, difference and outlines, large
Rows are letters from the top, columns are numbers from the left. The grid is 8 by 6.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

COLS, ROWS, W, H = 8, 6, 1536, 1024
ref, our, out = Image.open(sys.argv[1]).convert('RGB').resize((W, H)), Image.open(sys.argv[2]).convert('RGB').resize((W, H)), Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)
arr = lambda i, r=2: np.asarray(i.filter(ImageFilter.GaussianBlur(r)), np.float32) / 255


def edges(i):
    g = np.asarray(i.convert('L').filter(ImageFilter.GaussianBlur(1.6)), np.float32) / 255
    gy, gx = np.gradient(g)
    m = np.hypot(gx, gy)
    return np.clip(m / (np.percentile(m, 97) + 1e-6), 0, 1)


a, b = arr(ref), arr(our)
light = lambda x: x @ np.array([.299, .587, .114], np.float32)
diff = np.clip(np.abs(a - b).mean(2) * 1.6, 0, 1)
ea, eb = edges(ref), edges(our)
wide = lambda e: np.asarray(Image.fromarray((e * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)), np.float32) / 255
miss = np.clip(np.maximum(ea - wide(eb), eb - wide(ea)), 0, 1)  # lines with no partner within a few pixels
mapped = Image.fromarray((diff * 255).astype(np.uint8)).convert('RGB')
lines = Image.fromarray((np.dstack([ea, eb, eb]) * 255).astype(np.uint8))
cw, ch = W // COLS, H / ROWS
box = lambda r, c, r2=None, c2=None: (c * cw, int(r * ch), ((c2 if c2 is not None else c) + 1) * cw, int(((r2 if r2 is not None else r) + 1) * ch))
rows, d1, d2 = [], ImageDraw.Draw(mapped), ImageDraw.Draw(lines)
for r in range(ROWS):
    for c in range(COLS):
        x0, y0, x1, y1 = box(r, c)
        s = np.s_[y0:y1, x0:x1]
        color, shape = diff[s].mean() * 100, miss[s].mean() * 100 * 2.5
        tone = (light(b[s]).mean() - light(a[s]).mean()) * 100
        rows.append((color * .6 + shape * .4, f'{"ABCDEF"[r]}{c + 1}', color, shape, tone, (b[s].mean((0, 1)) - a[s].mean((0, 1))) * 100))
        for d in (d1, d2):
            d.rectangle((x0, y0, x1, y1), outline=(70, 90, 160))
        d1.text((x0 + 5, y0 + 4), f'{rows[-1][1]} {rows[-1][0]:.0f}', fill=(255, 210, 0))
mapped.save(out / 'map.png')
lines.save(out / 'lines.png')
total = np.mean([r[0] for r in rows])
text = [f'all {total:.1f}', 'cell score color shape brighter(+)/darker(-)  red green blue too much(+)']
text += [f'{n}  {t:5.1f} {k:5.1f} {s:5.1f} {l:+6.1f}   ' + ' '.join(f'{v:+5.1f}' for v in rgb) for t, n, k, s, l, rgb in sorted(rows, key=lambda r: -r[0])]
(out / 'scores.txt').write_text('\n'.join(text) + '\n')
print('\n'.join(text[:14]))
if len(sys.argv) > 4:
    p = (sys.argv[4] + ':' + sys.argv[4]).split(':')[:2]
    (r, c), (r2, c2) = [('ABCDEF'.index(q[0].upper()), int(q[1]) - 1) for q in p]
    q = box(r, c, r2, c2)
    k = min(4, 1500 / (2 * (q[2] - q[0])), 1500 / (2 * (q[3] - q[1])))
    big = [i.crop(q).resize((int((q[2] - q[0]) * k), int((q[3] - q[1]) * k)), Image.LANCZOS) for i in (ref, our, mapped, lines)]
    w, h = big[0].size
    o = Image.new('RGB', (w * 2 + 6, h * 2 + 6), 'white')
    for n, i in enumerate(big):
        o.paste(i, ((n % 2) * (w + 6), (n // 2) * (h + 6)))
    o.save(out / f'{sys.argv[4].replace(":", "-")}.png')
