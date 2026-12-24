# The wind-up valley

A small place to run around in, built to look like
`assets/requests/toy-scenes/v1/scene-A-wind-up-valley.png`. `compare.jpg` shows that picture on
the left and the opening view on the right.

```bash
node studies/valley/build.mjs
```

This needs `npm ci` in `game/` first. It writes `dist/valley.html`, one page of 3.3 MB that works
offline. He is imported from `studies/hero`, so build again when he changes.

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

## Bullies: placeholders

**The finish of Saw, Bomb and Walker is on hold until the 8K material pictures arrive.** What stands
here is measured off the sheets, with bevels, chips, dents and turning keys, but has not been
polished. They are there to try the place and the punch. Bomb's star has six points, as on the sheet and
in the game. There is no health and nobody attacks: a punch dents, throws chips and knocks a bully
back, and later it hops home.

## Files

- `place.js`: the layout. Points are read off the picture in pixels and thrown into space through a
  matching camera, so to move a thing, change its pixel.
- `coat.js`: planks, hills, brass, river, sky and haze.
- `pip.js`: how he runs, jumps and punches. `main.js`: light, cameras, controls, quality, loop.
- `bullies.js`, `shapes.js`: the placeholders and the bevelled solids they are made of.
- `prepare.py`: makes `textures/` from `assets/requests/world-textures/v1`, hiding the twin that most of
  those pictures carry half a tile away. `compare.py` makes `compare.jpg`.

## Cost

Whole frame with shadows, opening view:

| Quality | Draw calls | Triangles | Pixel ratio up to | Shadow map | Mirror in the planks |
| --- | --- | --- | --- | --- | --- |
| Light | 63 | 273,308 | 1 | 1024, every other frame | Painted glow |
| Medium | 64 | 273,514 | 1.5 | 2048 | Painted glow |
| High | 92 | 339,674 | 2 | 4096 | Him and the bullies |

`?still` stops the loop for scripts, `?q=light` picks a quality, `?calm` acts as if less motion were asked for.
