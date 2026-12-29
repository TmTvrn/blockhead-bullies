# The hero in 3D

A viewer for the hero, modelled off `assets/requests/hero-final/v1/hero-final.png`.
It is one page that works offline. It is a study and is not in the game.

![The sheet above, the model below, at the same scale](compare.jpg)

Build it with `npm ci` in `game/` once, then:

```bash
node studies/archive/common/build.mjs hero
```

That writes `studies/archive/hero/dist/hero.html`.

Drag to spin, pinch or scroll to zoom. The buttons are idle, jump, run, punch
(hold to charge), the game camera, and the light: studio, or early sun on a
lacquered floor. Keys: I, Space, R, P, G, L. With reduced motion set on the
device, the sway and wobble are cut down and he does not turn by himself.

![Run, leap, charge, punch, and the morning light](moves.jpg)

## Files

- `hero.js`: the shape, in units of 100 sheet pixels. `BAND` at the top is the
  height of the white band on the bowl: 0.125 now, 0.07 in the first model.
- `surface.js`: the materials and the wear, with drawn stand-ins for missing textures
- `solid.js`: turns blended balls and rods into the hands and boots
- `main.js`: light, camera, buttons and the springs that move him
- `prepare.py`: makes the small pictures in `textures/`

## Textures

`textures/` holds small copies of the paintings in
`assets/requests/hero-textures/v1`, made by `python3 studies/archive/hero/prepare.py`
(needs Pillow and numpy). The copies hide the seams in 04 and 05, crop 07 to the
iris, and break up the repeats in 08 and 10. The shader stretches the pupil from
53 to 62 percent. The originals are not touched. Edges and hollows are worked
out from the shape, and wear and dirt gather there.

## Cost

| Light | Draw calls | Triangles |
| --- | --- | --- |
| Studio | 48 | 92,092 |
| Morning | 78 | about 144,000 (estimated) |

Both count the shadow pass. Morning also draws him a third time for the floor's
reflection. That suits a viewer. In the game he should be merged and thinned out.

## The game camera

The button puts the camera 17 back and 8.67 up with the 46 degree lens, and
scales for Pip's height (1.52 units to the top of the head). The white band is
then about 4 pixels tall in a window 1170 pixels high, and 2 to 3 in one of 780.
It now reads as a white stripe from the front and from behind.

## Hands and horn

- **Hands:** the palm has a ball of the thumb, a heel and a cushion under the fingers, around a shallow hollow. Fingers and thumb have two joints and fold into it in eight steps, from open to fist: `hand(t)` in `hero.js`.
- **Horn:** the one part with subsurface scattering. Light sinks into the pink resin, spreads, and shines through from behind. It is worked out from the width of the horn in its own shader, without extra passes. `dye` sets how fast each color is swallowed.

## Surface layers

![Wear off and on, and close up](layers.jpg)

Every part stacks the same layers on its color picture. The Wear button turns them off, and `LAYERS` in `surface.js` holds their strength.

| Layer | Where it comes from |
| --- | --- |
| Drifts of tone | `10-grime`, very large |
| Relief (normals): grain, scratches, dings, chips | Worked out in the shader from the height of the pictures |
| Paint chips with primer line, bare metal and rust | `12-chips`, mostly along edges |
| Edge wear | How sharply the mesh bends |
| Smudges, scratches (roughness) | `08-smudges`, `09-scratches` |
| Grime in corners, dust on top | `10-grime`, `13-dust` |
| Rust on steel | `10-grime`, in corners |
| Ambient occlusion | `shade.js`, worked out once while loading |
| Clear lacquer | Over enamel and vinyl, gone where it chipped |
| Subsurface scattering, glow | Horn only |

Not there: decals, sheen, brushed-metal stretch of highlights, pearl. Dings and dust are drawn by `prepare.py` until the 8K pictures of `assets/requests/pbr-8k/` arrive. The shader reads many pictures per pixel, which is too much for a phone: bake the layers into one color, normal and roughness picture per part before he goes into the game.
