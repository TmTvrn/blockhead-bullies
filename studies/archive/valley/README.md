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
| Jump | Space, hold to go higher | Jump |
| Punch | Hold J, let go | Hold Punch, let go |
| Look | Drag, wheel to go nearer | Drag |
| Start over, picture view, quality | R, C, Q | Buttons at the top |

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
- `pip.js`: how he runs, jumps and punches. `main.js`: light, cameras, controls, quality, loop.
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
