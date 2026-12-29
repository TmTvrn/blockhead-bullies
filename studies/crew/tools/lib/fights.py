"""Pastes the pictures of fights.cjs into one strip, five a row.

python3 fights.py <folder with 0.png, 1.png ...> <out.jpg> <size of a picture> <[text, ...] as JSON>
"""

import json
import sys
from PIL import Image, ImageDraw
from fonts import label

COLUMNS = 5

folder, out, cell, words = sys.argv[1], sys.argv[2], int(sys.argv[3]), json.loads(sys.argv[4])
rows = (len(words) + COLUMNS - 1) // COLUMNS
strip = Image.new("RGB", ((cell + 2) * COLUMNS, (cell + 2) * rows), (40, 40, 40))
draw = ImageDraw.Draw(strip)
for i, text in enumerate(words):
    x = i % COLUMNS * (cell + 2)
    y = i // COLUMNS * (cell + 2)
    strip.paste(Image.open(f"{folder}/{i}.png").convert("RGB"), (x, y))
    label(draw, x + 6, y + cell - 23, text, 14)
strip.save(out, quality=84)
