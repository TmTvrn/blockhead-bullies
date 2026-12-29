"""Pastes pictures of one size into one: two a row for four of them, else three.

python3 studies/tools/grid.py <out.png> <picture.png> ...
"""

import sys
from PIL import Image

out, *files = sys.argv[1:]
pictures = [Image.open(file).convert("RGB") for file in files]
columns = 2 if len(pictures) == 4 else min(len(pictures), 3)
rows = -(-len(pictures) // columns)
width, height = pictures[0].size
grid = Image.new("RGB", (width * columns, height * rows))
for i, picture in enumerate(pictures):
    grid.paste(picture, (i % columns * width, i // columns * height))
grid.save(out)
