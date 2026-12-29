"""Pastes the pictures of sheet.cjs into one sheet, three a row, under 395 KB.

python3 sheet.py <folder with 0.png, 1.png ...> <out.jpg> <size of a picture> <[[text, note], ...] as JSON>
"""

import json
import os
import sys
from PIL import Image, ImageDraw
from fonts import font, label

folder, out, cell, words = sys.argv[1], sys.argv[2], int(sys.argv[3]), json.loads(sys.argv[4])
rows = (len(words) + 2) // 3
sheet = Image.new("RGB", (cell * 3 + 2, cell * rows + 2 * (rows - 1)), (40, 40, 40))
draw = ImageDraw.Draw(sheet)
for i, (text, note) in enumerate(words):
    x = i % 3 * (cell + 1)
    y = i // 3 * (cell + 2)
    sheet.paste(Image.open(f"{folder}/{i}.png").convert("RGB"), (x, y))
    label(draw, x + 8, y + cell - 26, text, 15)
    if note:
        draw.rectangle((x, y, x + cell - 1, y + 24), fill=(190, 20, 15))
        draw.text((x + 8, y + 4), note, (255, 255, 255), font=font(15, "DejaVuSans.ttf"))
for quality in range(90, 30, -4):
    sheet.save(out, quality=quality, optimize=True, progressive=True)
    if os.path.getsize(out) < 395000:
        break
print(out, sheet.size[0], "x", sheet.size[1], os.path.getsize(out) // 1024, "KB")
