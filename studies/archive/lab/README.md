# The slime lab

The second approved picture, rebuilt as a place to run around in. Look at `compare.jpg`.

    node studies/archive/common/build.mjs lab     # one page: studies/archive/lab/dist/lab.html
    node studies/archive/shot.cjs lab out.png     # the opening view as a picture

**The new version with finer parts is in [goo-room](../../goo-room/README.md).**

- `place.js` is the shared layout: the camera, the floor plane and the outline of the hole. The camera was found by laying a
  grid over the picture until it lay on the painted floor. Do this first for every new stage.
- `pose.js` puts every part of the characters on a pixel of the picture. It holds until somebody plays.
- `goo*.js` slime, `machines*.js` tanks, pipes and hall, `ground*.js` floor, melted lip, foam and the spots that acid eats.
- `relief.js` turns an outline in pixels of the picture into a solid shape that has exactly that outline. The melted lip
  (`lip.js`), the loaves of foam (`loaves.js`), the slime pulled up around Saw and Bomb and the broken dome are made this way.
- `floor-light.js` holds soft pools of light on the floor, fitted so that its colors agree with the picture.
- `light.js` is the light every shader shares: the great lamp at the back with its cool rim, the lime from the slime below,
  what shiny things mirror, and painted steel. It works from places in the world, so it holds when the camera moves.
- `main.js` lamps, `mist.js` haze and the bullies' lacquer, `build.js` puts it together and says where one can stand.

The gimmick, in a first version: stand on a glowing spot and the floor softens, melts open and drops you into the slime.

Not tested: real phones, frame rate, Safari and Firefox. Medium draws about 303,700 triangles in 59 calls; the limit is 325,000 and 80.
Difference from the picture by `studies/diff.py`: 14.2 (0 is the same). Worst cells: E6 19.4, A2 19.2, A1 18.8, C1 18.2.
