# The hero in 3D

A viewer for the hero, modelled off `assets/requests/hero-final/v1/hero-final.png`.
It is one page that works offline. It is a study and is not in the game.

![The sheet above, the model below, at the same scale](compare.jpg)

Build it with `npm ci` in `game/` once, then:

```bash
node studies/hero/build.mjs
```

That writes `studies/hero/dist/hero.html`.

Drag to spin, pinch or scroll to zoom. The buttons are idle, jump, run, punch
(hold to charge) and the game camera. Keys: I, Space, R, P, G. With reduced
motion set on the device, the sway and wobble are cut down and he does not turn
by himself.

## Files

- `hero.js`: the shape, in units of 100 sheet pixels
- `surface.js`: the materials, and drawn stand-ins for the ten textures
- `solid.js`: turns blended balls and rods into the hands and boots
- `main.js`: light, camera, buttons and the springs that move him

## Painted textures

Put the finished pictures from `assets/requests/hero-textures` in `textures/`
under the names asked for there (`01-black-vinyl.jpg` … `10-grime.jpg`; PNG and
WebP also work) and build again. Any that are missing keep their stand-in. Scale
them to 1024 px first, because they are packed into the page.

## Cost

At most about 87,000 triangles and 47 draw calls, counting the shadow pass, which draws
him a second time. That suits a viewer. In the game he should be merged and
thinned out.

## The game camera

The button puts the camera 17 back and 8.67 up with the 46 degree lens, and
scales for Pip's height (1.52 units to the top of the head). The white band is
then about 2 pixels tall in a window 1170 pixels high, and 1 to 2 in one of 780. It
shows as a thin bright line between black and pink, not as a band.
