# The slime lab

The second approved picture, rebuilt as a place to run around in. Look at `compare.jpg`.

    node studies/common/build.mjs lab     # one page: studies/lab/dist/lab.html
    node studies/shot.cjs lab out.png     # the opening view as a picture

- `place.js` is the shared layout: the camera, the floor plane and the outline of the hole. The camera was found by laying a
  grid over the picture until it lay on the painted floor. Do this first for every new stage.
- `pose.js` puts every part of the characters on a pixel of the picture. It holds until somebody plays.
- `goo*.js` slime, `machines*.js` tanks, pipes and hall, `ground*.js` floor, melted lip, foam and the spots that acid eats.
- `main.js` light, `mist.js` haze, `build.js` puts it together and says where one can stand.

The gimmick, in a first version: stand on a glowing spot and the floor softens, melts open and drops you into the slime.

Not tested: real phones, frame rate, Safari and Firefox. Medium draws about 325,000 triangles in 55 calls; the limit is 330,000 and 100.
