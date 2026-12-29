# The wind-up valley

A small place to run around in, built to look like
`assets/requests/toy-scenes/v1/scene-A-wind-up-valley.png`. `compare.jpg` shows that picture
above and the opening view below. Everything is real geometry, light and noise; nothing is pasted
from the picture. Measured with `studies/diff.py` the opening scores 13.8 (it was 23.2), and no cell is
above 22.

```bash
node studies/archive/common/build.mjs valley
```

This needs `npm ci` in `game/` first. It writes `dist/valley.html`, one page of 3.3 MB that works
offline. He is imported from `studies/archive/hero`, so build again when he changes.

## Playing

| | Keys | Touch |
| --- | --- | --- |
| Run | Arrows or WASD | Stick |
| Jump, then hand-up | C or Space, hold to go higher | Jump |
| Left, right, both | Tap V, J or left click | Punch |
| Clap nearby to charge both fists | X, K or right click | Clap, let go |
| Look | Drag, wheel to go nearer | Drag |
| Start over, picture view, quality | R, F, Q | Buttons at the top |

On a standard pad, use the left stick, A for jump, X or B for punch, and Y or RB for clap. The four studies share the same controls. In the car, the free hand steers.

Double jump once per airtime. Hitting a small bully in midair bounces Pip up and gives him another hand-up. A close clap throws nearby bullies back. While the hands glow, tap punch for a charged double. There are no incoming attacks to catch in these studies.

Falling in the river puts him back on the last plank he stood on. Everything else can be walked on,
and an unseen wall runs around the valley. The path leads over two raised pieces and a slab on a
spring to Walker's hill.

## Saw, Bomb and Walker

Built from the pixels of the picture and hooked in through `MODELS`, on the joints of `bullies.js`, so
they walk, fight and take dents like the others. There is no health and nobody attacks: a punch dents,
throws chips and knocks a bully back, and later it hops home.

## The opening

The picture shows him from behind in mid-stride with a long horn. `runner.js` is a model made for that
view; it stands there until the first key, then the ordinary Pip takes over. The dust the picture has at
his heel is left out on purpose.

## Files

- `shot.js`: the camera of the picture. It looks level, 7 up, with the horizon on row 200 and a focal
  length of 1500 pixels; the frame is shifted, not tilted.
- `place.js`: the layout. Points are read off the picture in pixels and thrown into space through that
  camera, so to move a thing, change its pixel.
- `paint.js`: planks, hills, brass, steel, trees, river, sky, haze and glare. `turned.js`: trees, coils,
  gears and the round hill on the right.
- `toys.js`, `pixels.js`, `toy-paint.js`: the three bullies and their paint. `pose.js` holds them in the
  pose of the picture during the opening. `runner.js`: him in the opening.
- `pip.js`: how he runs, jumps and punches. `main.js`: light, cameras, quality, loop. Shared input and flying fists live in ../common/controls.js and ../common/mitts.js.
- `bullies.js`, `shapes.js`, `coat.js`: joints, bevelled solids and older paints. The other scenes use
  them too, so do not change what they do.
- `prepare.py`: makes `textures/` from `assets/requests/world-textures/v1`, hiding the twin that most of
  those pictures carry half a tile away. `compare.py` makes `compare.jpg`.

## Cost

Whole frame with shadows, opening view:

| Quality | Draw calls | Triangles | Pixel ratio up to | Shadow map | Mirror in the planks |
| --- | --- | --- | --- | --- | --- |
| Light | 54 | 299,866 | 1 | 1024, every other frame | Painted glow |
| Medium | 54 | 299,866 | 1.5 | 2048 | Painted glow |
| High | 58 | 317,754 | 2 | 4096 | Him and the bullies |

`?still` stops the loop for scripts, `?q=light` picks a quality, `?calm` acts as if less motion were asked for.
