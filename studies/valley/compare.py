# python3 studies/valley/compare.py shot.png : the picture and the opening view, side by side.
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
size = (900, 600)
both = Image.new('RGB', (size[0] * 2 + 12, size[1]), 'white')
for i, p in enumerate((HERE.parent.parent / 'assets/requests/toy-scenes/v1/scene-A-wind-up-valley.png', sys.argv[1])):
    both.paste(Image.open(p).convert('RGB').resize(size, Image.LANCZOS), (i * (size[0] + 12), 0))
both.save(HERE / 'compare.jpg', quality=88, optimize=True)
