"""The letters on the tools' pictures."""

from PIL import ImageFont

BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def font(size, name=BOLD):
    try:
        return ImageFont.truetype(name, size)
    except OSError:
        return ImageFont.load_default()


def label(draw, x, y, text, size):
    """White letters with a dark edge, readable on any picture."""
    letters = font(size, "DejaVuSans.ttf")
    draw.text((x + 1, y + 1), text, (20, 20, 20), font=letters)
    draw.text((x, y), text, (245, 245, 245), font=letters)
