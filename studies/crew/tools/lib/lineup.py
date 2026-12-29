"""The boards of lineup.cjs: every bully at his true size beside the others.

python3 lineup.py <folder with the pictures> <folder for the boards> <names in their order> <pixels a metre> <pixels under the floor> <late names>
ONLY=<file name> writes the small board alone, under that name.
"""

import json
import os
import sys
from PIL import Image, ImageDraw
from fonts import font

ORIGINALS = ("saw", "bomb", "walker")
# As big as in the game: the play camera (46 degrees, 13 m behind Pip, 4 to 5 m more with a bully) in a window 600 to 700 high.
GAME_PIXELS_PER_METRE = 40

shots, out = sys.argv[1], sys.argv[2]
PIXELS_PER_METRE, FOOT = int(sys.argv[4]), int(sys.argv[5])
order = [name for name in sys.argv[3].split(",") if os.path.exists(f"{shots}/{name}.json")]


def height_of(name):
    with open(f"{shots}/{name}.json") as file:
        return json.load(file)["high"]


def picture_of(name, black=False):
    return Image.open(f"{shots}/{name}{'-black' if black else ''}.png").convert("RGB")


def place_of(name):
    """Where he is in his picture, from the outline."""
    return picture_of(name, True).convert("L").point(lambda v: 255 if v < 128 else 0).getbbox()


heights = {name: height_of(name) for name in order}
places = {name: place_of(name) for name in order}
FULL_HEIGHT = picture_of(order[0]).height


def cut_out(name, scale, black, low):
    x0, y0, x1, _ = places[name]
    picture = picture_of(name, black)
    air = 24
    box = (max(0, x0 - air), max(0, y0 - air), min(picture.width, x1 + air), min(picture.height, low))
    part = picture.crop(box)
    size = (max(1, round(part.width * scale)), max(1, round(part.height * scale)))
    return part.resize(size, Image.LANCZOS)


def board(names_by_row, scale, file, black=False, gap=26, quality=84, text=22, limit=700000):
    least = 14 * text // 2  # room for the name under him
    rows = []
    for names in names_by_row:
        low = max([FULL_HEIGHT - FOOT + 60] + [places[name][3] + 8 for name in names])
        rows.append([(name, cut_out(name, scale, black, low)) for name in names])
    wide = max(sum(max(c.width, least) + gap for _, c in row) for row in rows) + gap
    high = sum(max(c.height for _, c in row) + text * 3 for row in rows) + 10
    background = (255, 255, 255) if black else picture_of(order[0]).getpixel((6, 6))
    sheet = Image.new("RGB", (wide, high), background)
    draw = ImageDraw.Draw(sheet)
    letters = font(text)
    y = 8
    for row in rows:
        top = max(c.height for _, c in row)
        used = sum(max(c.width, least) for _, c in row)
        space = min((wide - used) / (len(row) + 1), gap * 3)
        x = (wide - (used + space * (len(row) - 1))) / 2
        for name, c in row:
            width = max(c.width, least)
            sheet.paste(c, (round(x + (width - c.width) / 2), y + top - c.height))
            words = f"{name}  {heights[name]:.1f} m"
            color = (150, 20, 15) if name in ORIGINALS else (25, 25, 25)
            half = draw.textlength(words, font=letters) / 2
            draw.text((x + width / 2 - half, y + top + 4), words, color, font=letters)
            x += width + space
        y += top + text * 3
    for q in range(quality, 30, -5):
        sheet.save(f"{out}/{file}", quality=q, optimize=True, progressive=True)
        if os.path.getsize(f"{out}/{file}") < limit:
            break
    print(file, sheet.size, os.path.getsize(f"{out}/{file}") // 1024, "KB")


def small_board(file):
    scale = GAME_PIXELS_PER_METRE / PIXELS_PER_METRE
    board(in_rows(everybody, 12), scale, file, text=12, gap=14, limit=400000, quality=92)


def in_rows(items, n):
    return [items[i : i + n] for i in range(0, len(items), n)]


late = [name for name in sys.argv[6].split(",") if name in heights]
passing = [name for name in ORIGINALS if name in heights]
passing += [name for name in order if name not in ORIGINALS and name not in late]
everybody = passing + late

only = os.environ.get("ONLY")
if only:
    small_board(only)
    sys.exit()
for file in os.listdir(out):
    if file.startswith("lineup-") and file != "lineup-high.jpg":
        os.remove(f"{out}/{file}")
for i, rows in enumerate(in_rows(in_rows(passing, 8), 2)):
    board(rows, 0.85, f"lineup-{i + 1}.jpg", limit=480000)
if late:
    board(in_rows(late, 6), 0.85, "lineup-not-passing.jpg", limit=480000)
board(in_rows(everybody, 12), 0.3, "lineup-black.jpg", black=True, text=12, gap=14, limit=330000)
small_board("lineup-small.jpg")
