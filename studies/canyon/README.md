# The car canyon

Scene C (`assets/requests/toy-scenes/v1/scene-C-car-canyon.png`) as a place to drive in.
Build: `node studies/common/build.mjs canyon`, then open `studies/canyon/dist/canyon.html` (works offline).

- **Toy class:** toy cars and orange track. **Gimmick:** the chrome booster rollers: drive through them and they shoot him ahead.
- The road is not flat: it climbs away from the camera and banks up to the left (`road` in `place.js`). That was measured on the picture.
- `track*.js` the closed lap, rails, loop, boosters and painted reflections · `cars*.js` race car, truck, sparks, dust ·
  `canyon*.js` cliffs, buttes, sky · `pose.js` the moment of the picture, and how he sits in his car while driving · `main.js` light.
- `compare.jpg`: the picture above, ours below. `studies/diff.py` shows where they differ.

Weak: the bully with four legs still has round lamps and hex knees instead of red clamps; the hero's horn is thinner than
painted and his spring is mostly hidden; the bullies have too many chips; the loop is for show, one cannot drive through it.
Untested: real phones, Safari, Firefox, frame rate, reduced motion, High quality.
