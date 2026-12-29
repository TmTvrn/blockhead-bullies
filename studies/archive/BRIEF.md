# Building a stage study

The whole method, step by step: [PIPELINE.md](../PIPELINE.md).

A stage study turns one approved picture into a small 3D place to run around in. `valley/` is the
finished example: read its README and source before starting.

## Goal

Someone who sees the approved picture and the opening view side by side knows at once that they are the
same place: same composition, same colors, same light, same mood. After that, the place is fun to run through.

## Order of work

1. **Composition.** Place the camera first. Read positions off the picture in pixels and cast them into
   space, as `valley/place.js` does. Block out all big shapes in flat color and compare before adding detail.
2. **Color and light.** Match the background, the haze, the key light and the two or three main colors.
   Compare small, blurred copies of both pictures: the big patches of light, dark and color must agree.
3. **Models.** Big, simple toy shapes with narrow, rounded edges that catch light. No visible facets on round
   things. Large screws, rivets and gears set the scale.
4. **Surfaces.** Layered procedural PBR: noise at several scales for color drift, grain, roughness and height
   (as normals), then scratches, chips along edges, grime in corners, dust, fingerprints. Mix in the painted
   pictures from `assets/requests/world-textures/v1` where they fit. No flat, single-color surfaces, and no
   pattern that repeats visibly.
5. **Mixing.** Everything belongs to one place: shared light color, haze, contact shadows, colored light
   bouncing between neighbors, glow on the floor. A final gentle grade is fine.
6. **Life.** The gimmick of the stage works. Things move with weight, overshoot and settle.

Look at your own renders after every step and fix the biggest difference first. Expect many rounds.

## Shared parts

Import the hero from `hero/`, and `pip.js`, `bullies.js`, `shapes.js` from `valley/`. Do not edit them. If one needs
to behave differently, wrap it or copy the part into your folder. The bullies' finish is on hold until new
pictures arrive, so spend no time on it, but pose them as in the picture.

## Rules

- One folder per stage, one owner per file. Change nothing in `game/`.
- New stages use `common/stage.js` (cameras, controls, bullies, loop), `common/pbr.js` (materials from noise) and
  `node studies/archive/common/build.mjs <stage>`. A stage holds `page.html`, `main.js`, `place.js`, its parts, `README.md` and
  `compare.jpg`. `dist/` is ignored.
- One offline page of a few MB. Light, Medium and High. At most 190 draw calls and 300,000 triangles on Medium,
  with shadows. Phone-minded: instancing, merged statics, few transparent layers, no extra full-screen passes on Light.
- Same controls as the valley, by keyboard and touch. He cannot get lost, stuck or fall for good. Reduced motion respected.
- `?still` stops the loop, and `window.<stage>` offers `pose()` and `shot(dt)` as in the valley.
  `node studies/archive/shot.cjs <stage> out.png` takes a picture.
- Report draws and triangles per quality, page errors, network requests, what is weak and what is untested.

## Matching the picture, cell by cell

`python3 studies/diff.py <picture> <ours> <folder> [cell]` lays our render over the picture: the difference in black and
white, both outlines on top of each other, and a score for each of 48 cells. Render at 1536 by 1024 for it. Go through
the cells from the top left, fix shape first, then light and color, and never let a finished cell get worse.
