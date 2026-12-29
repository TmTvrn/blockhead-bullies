"""The board of damage.cjs: one row for each bully, from fresh to his last blow.

python3 damage.py <folder with the pictures> <0 or 1: small, 40 pixels a metre> <out.jpg> <name> ...
"""

import json
import sys
from PIL import Image, ImageDraw
from fonts import font

GAME_PIXELS_PER_METRE = 40
HEAD = 22

folder, small, out, names = sys.argv[1], sys.argv[2] == "1", sys.argv[3], sys.argv[4:]
columns = [
    ("0", "fresh"),
    ("1", "three blows"),
    ("2", "one tool lost"),
    ("3", "all lost, given up"),
    ("4", "one blow before he bursts"),
]
if not small:
    columns.append(("face", "that face"))
cell = 150 if small else 300


def as_small_as_in_the_game(picture, pixels_per_metre):
    scale = GAME_PIXELS_PER_METRE / pixels_per_metre
    picture = picture.resize((round(picture.width * scale), round(picture.height * scale)), Image.LANCZOS)
    framed = Image.new("RGB", (cell, cell), picture.getpixel((2, 2)))
    framed.paste(picture, ((cell - picture.width) // 2, (cell - picture.height) // 2))
    return framed


board = Image.new("RGB", (cell * len(columns), HEAD + cell * len(names)), (40, 40, 40))
draw = ImageDraw.Draw(board)
for i, (_, head) in enumerate(columns):
    draw.text((i * cell + 6, 4), head, (240, 240, 240), font=font(9 if small else 13))
for row, name in enumerate(names):
    with open(f"{folder}/{name}.json") as file:
        pixels_per_metre = json.load(file)["px"]
    top = HEAD + row * cell
    for i, (which, _) in enumerate(columns):
        picture = Image.open(f"{folder}/{name}-{which}.png").convert("RGB")
        if small:
            picture = as_small_as_in_the_game(picture, pixels_per_metre)
        else:
            picture = picture.resize((cell, cell), Image.LANCZOS)
        board.paste(picture, (i * cell, top))
    draw.text((6, top + 2), name, (255, 255, 255), font=font(10 if small else 15))
board.save(out, quality=86)
print(out, board.size)
