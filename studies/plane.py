"""Lay a floor grid over a picture to find the camera that painted it.

python3 studies/plane.py <picture.png> <out.png> "horizon,eye,f,yaw[,roll[,tile]]" [more settings, up to 4]

  horizon  pixel row of the horizon, for a picture 1536 by 1024 (may lie anywhere, also far below the middle)
  eye      height of the camera above the floor
  f        focal length in pixels (1000 to 1100 fits most of our pictures)
  yaw      turn of the floor's seams in degrees, roll: tilt of the camera, tile: size of a square

Red is the horizon, yellow and cyan are the seams. The grid is right when it runs parallel to the painted seams everywhere.
"""
import sys, math
from PIL import Image, ImageDraw

W, H = 1536, 1024
picture = Image.open(sys.argv[1]).convert('RGB').resize((W, H))


def draw(horizon, eye, f=1100, yaw=20, roll=0, tile=3):
    im = picture.copy()
    d = ImageDraw.Draw(im)
    t = math.atan((H / 2 - horizon) / f)
    c, s = math.cos(t), math.sin(t)
    cr, sr = math.cos(math.radians(roll)), math.sin(math.radians(roll))
    cy, sy = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))

    def pixel(x, y, z):
        up, deep = (y - eye) * c - z * s, -z * c - (y - eye) * s
        if deep < .5:
            return None
        return W / 2 + f * (x * cr - up * sr) / deep, H / 2 - f * (x * sr + up * cr) / deep

    def line(a, b, color):
        last = None
        for i in range(161):
            u, v = (a[n] + (b[n] - a[n]) * i / 160 for n in (0, 1))
            x, z = u * cy - v * sy, u * sy + v * cy - 14
            p = pixel(x, 0, z) if -28 <= z < -1 and abs(x) < 26 else None
            if p and last:
                d.line([last, p], fill=color, width=2)
            last = p

    for i in range(-12, 13):
        line((i * tile, -40), (i * tile, 40), (255, 255, 0))
        line((-40, i * tile), (40, i * tile), (0, 255, 255))
    d.line([pixel(-60, eye, -60), pixel(60, eye, -60)], fill=(255, 0, 0), width=3)
    d.text((10, 10), f'horizon {horizon} eye {eye} f {f} yaw {yaw} roll {roll} tile {tile}', fill='white')
    return im


tries = [draw(*map(float, a.split(','))) for a in sys.argv[3:7]]
if len(tries) == 1:
    tries[0].save(sys.argv[2])
else:
    out = Image.new('RGB', (W + 4, H + 4 if len(tries) > 2 else H // 2))
    for n, im in enumerate(tries):
        out.paste(im.resize((W // 2, H // 2)), ((n % 2) * (W // 2 + 4), (n // 2) * (H // 2 + 4)))
    out.save(sys.argv[2])
