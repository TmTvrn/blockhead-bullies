# python3 studies/archive/valley/compare.py shot.png : the picture and the opening view, the picture above, ours below.
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
size = (1200, 800)
both = Image.new('RGB', (size[0], size[1] * 2 + 12), 'white')
for i, p in enumerate((HERE.parent.parent.parent / 'assets/requests/toy-scenes/v1/scene-A-wind-up-valley.png', sys.argv[1])):
    both.paste(Image.open(p).convert('RGB').resize(size, Image.LANCZOS), (0, i * (size[1] + 12)))
both.save(HERE / 'compare.jpg', quality=88, optimize=True)
