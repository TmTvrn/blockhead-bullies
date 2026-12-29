# The car canyon

Scene C (`assets/requests/toy-scenes/v1/scene-C-car-canyon.png`) as a place to drive in.
Build: `node studies/archive/common/build.mjs canyon`, then open `studies/archive/canyon/dist/canyon.html` (works offline).

- **Toy class:** toy cars and orange track. **Gimmick:** the chrome booster rollers: drive through them and they shoot him ahead.
- The road is not flat: it climbs away from the camera and banks up to the left (`road` in `place.js`). That was measured on the picture.
- `track*.js` the closed lap, rails, loop, boosters and painted reflections · `cars*.js` race car, truck, sparks, dust ·
  `canyon*.js` cliffs, buttes, sky · `pose.js` the moment of the picture, and how he sits in his car while driving · `main.js` light.
- `compare.jpg`: the picture above, ours below. `studies/diff.py` shows where they differ.

- `rider.js`, `face.js` the hero of the opening picture (his ordinary parts return while driving) · `walker.js`, `toys.js`,
  `toy-paint.js` the bullies and their lacquer · `cars-marks.js` stripes, seams and wear on the car.

Weak: the drums show their open end more than painted; the spring is thinner; the buttes are plainer; the car has softer
reflections; the loop is for show, one cannot drive through it.
Untested: real phones, Safari, Firefox, frame rate, reduced motion.
