# The magnet fortress

Scene D (`assets/requests/toy-scenes/v1/scene-D-magnet-fortress.png`) as a place to climb around in.
Build: `node studies/archive/common/build.mjs fortress`, then open `studies/archive/fortress/dist/fortress.html` (works offline).

- **Toy class:** perforated steel construction toys. **Gimmick:** the magnet holds girders up as a staircase, lets them sink, lifts them again.
- `place.js` the camera, which stands at the hero's waist and looks up (measured on the holes of the floor) · `walls*.js` · `magnet*.js` ·
  `floor*.js` · `sky*.js` · `toys*.js` the bullies, built by the pixels of the picture · `main.js` light and the beams on the big one's lamps.
- `hero-*.js` is the hero of the opening picture only: real shapes, but his light is painted for that one camera. As soon as somebody
  plays, the ordinary hero of `studies/archive/hero` takes over, and one can see the change. The ordinary hero should learn this look.
- `compare.jpg`: the picture above, ours below. Score of `studies/diff.py`: 9.0.

Untested: the whole staircase in live play, real phones, Safari, Firefox, frame rate, High quality.
